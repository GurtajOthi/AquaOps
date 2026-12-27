'use strict';

const SAFETY_NOTICE = 'AquaOps has a supervisor follow-up. Sign in to AquaOps to review it.';

// Generate a generic Adaptive Card, never a serialization of an internal alert.
function previewTeamsAlert({ optedIn, alerts }) {
  if (optedIn !== true) return { mode: 'preview', status: 'disabled', message: null };
  const actionable = alerts.some(alert =>
    ['warning', 'critical'].includes(alert.severity) &&
    (alert.kind === undefined || alert.kind === 'Action required') &&
    alert.category !== 'Incidents' && alert.recordKind !== 'incidents'
  );
  if (!actionable) return { mode: 'preview', status: 'no-follow-up', message: null };
  return {
    mode: 'preview', status: 'ready', message: {
      type: 'message', attachments: [{
        contentType: 'application/vnd.microsoft.card.adaptive',
        content: {
          type: 'AdaptiveCard', version: '1.2',
          body: [{ type: 'TextBlock', text: SAFETY_NOTICE, wrap: true }],
        },
      }],
    },
  };
}

// Contract check for a future adapter. Not wired to a transport or HTTP route.
async function simulateTeamsAlert(options, fakeSender) {
  const preview = previewTeamsAlert(options);
  if (preview.status !== 'ready') return { mode: 'simulation', status: preview.status };
  if (typeof fakeSender !== 'function') throw new TypeError('A test sender is required.');
  try {
    await fakeSender(preview.message);
    return { mode: 'simulation', status: 'accepted-by-test-sender' };
  } catch {
    return { mode: 'simulation', status: 'test-sender-failed' };
  }
}

module.exports = { previewTeamsAlert, simulateTeamsAlert };
