'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('../server');
const { previewTeamsAlert, simulateTeamsAlert } = require('../backend/teams-preview');

const alert = { severity: 'warning', category: 'Maintenance', recordKind: 'tasks',
  id: 'private-record-id', title: 'Fiction Worker at Fiction Pool', explanation: 'Private record narrative' };

test('opt-in is strict; informational and incident alerts do not create a card', () => {
  for (const optedIn of [undefined, false, 'true', 1]) {
    assert.deepEqual(previewTeamsAlert({ optedIn, alerts: [alert] }), { mode: 'preview', status: 'disabled', message: null });
  }
  const alerts = [{ ...alert, severity: 'info' }, { ...alert, category: 'Incidents' }, { ...alert, recordKind: 'incidents' }];
  assert.deepEqual(previewTeamsAlert({ optedIn: true, alerts }), { mode: 'preview', status: 'no-follow-up', message: null });
});

test('eligible follow-ups produce one static card without record details, links, or counts', () => {
  const one = previewTeamsAlert({ optedIn: true, alerts: [alert] });
  assert.equal(one.status, 'ready');
  assert.deepEqual(one, previewTeamsAlert({ optedIn: true, alerts: [alert, { ...alert, severity: 'critical', title: 'Another private title' }] }));
  assert.deepEqual(one.message, { type: 'message', attachments: [{
    contentType: 'application/vnd.microsoft.card.adaptive', content: {
      type: 'AdaptiveCard', version: '1.2', body: [{ type: 'TextBlock',
        text: 'AquaOps has a supervisor follow-up. Sign in to AquaOps to review it.', wrap: true }],
    },
  }] });
});

test('simulation hands a card to the fake sender only when eligible, with generic failure status', async () => {
  const sent = [];
  const fake = async message => sent.push(message);
  await simulateTeamsAlert({ optedIn: false, alerts: [alert] }, fake);
  await simulateTeamsAlert({ optedIn: true, alerts: [] }, fake);
  assert.deepEqual(sent, []);
  assert.equal((await simulateTeamsAlert({ optedIn: true, alerts: [alert] }, fake)).status, 'accepted-by-test-sender');
  assert.deepEqual(sent, [previewTeamsAlert({ optedIn: true, alerts: [alert] }).message]);
  assert.deepEqual(await simulateTeamsAlert({ optedIn: true, alerts: [alert] }, async () => { throw Error('Private transport error'); }),
    { mode: 'simulation', status: 'test-sender-failed' });
});

function client(base) {
  let cookie = '', csrf = '';
  return async (url, method = 'GET', data, status = 200) => {
    const result = await fetch(base + url, { method,
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-AquaOps-Client': '1', 'X-CSRF-Token': csrf },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
    if (result.headers.has('set-cookie')) cookie = result.headers.get('set-cookie').split(';')[0];
    const body = await result.json();
    if (body.csrf) csrf = body.csrf;
    assert.equal(result.status, status, JSON.stringify(body));
    return body;
  };
}

test('Teams preview endpoint is supervisor-only, validates input, and does not change the workspace', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-teams-preview-'));
  const server = createServer({ dataDir: dir });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const admin = client(base), manager = client(base), operator = client(base), guest = client(base);
  const password = 'fictional-teams-test-password';
  await admin('/api/setup', 'POST', {
    token: fs.readFileSync(path.join(dir, 'setup-token.txt'), 'utf8'),
    username: 'fiction.admin', name: 'Fiction Admin', password,
  });
  for (const [role, request] of [['manager', manager], ['operator', operator]]) {
    const username = `fiction.${role}`;
    await admin('/api/users', 'POST', { username, name: `Fiction ${role}`, password, role }, 201);
    await request('/api/login', 'POST', { username, password });
  }
  const route = '/api/management/teams-alerts/preview';
  await guest(route, 'POST', { optedIn: true }, 401);
  await operator(route, 'POST', { optedIn: true }, 403);
  await manager(route, 'POST', { optedIn: 'true' }, 400);
  await manager(route, 'POST', { optedIn: true, destination: 'fictional' }, 400);
  await manager(route, 'POST', [], 400);
  const before = await admin('/api/workspace');
  assert.deepEqual(await manager(route, 'POST', {}), { mode: 'preview', status: 'disabled', message: null });
  // A blank fixture has no chemistry reading and therefore a supervisor follow-up.
  const result = await manager(route, 'POST', { optedIn: true });
  assert.deepEqual(result, previewTeamsAlert({ optedIn: true, alerts: [alert] }));
  await manager('/api/management/teams-alerts/send', 'POST', { optedIn: true }, 404);
  const after = await admin('/api/workspace');
  assert.deepEqual({ revision: after.revision, state: after.state }, { revision: before.revision, state: before.state });
});
