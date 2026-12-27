'use strict';

const { validDate, transitions } = require('../frontend/calendar');
const { schedulingIssues } = require('../frontend/model');

class RotationInputError extends Error {}

const MAX_ROWS = 200;
const MAX_ZONES = 24;
const id = value => typeof value === 'string' && /^[a-zA-Z0-9._-]{1,100}$/.test(value);
const civilMinute = value => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
  && validDate(value.slice(0, 10));
const orderedWindow = entry => civilMinute(entry?.start) && civilMinute(entry?.end) && entry.start < entry.end;
const byWindow = (a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end);

function checkDraft(plan) {
  if (!orderedWindow(plan)) throw new RotationInputError('Choose a valid rotation window with explicit start and end dates.');
  // Appending Z here bounds the size of the civil window; it does not convert any saved schedule to an instant.
  if (Date.parse(plan.end + 'Z') - Date.parse(plan.start + 'Z') > 86_400_000) throw new RotationInputError('Review one day of rotations at a time.');
  if (!Array.isArray(plan.zones) || !plan.zones.length || plan.zones.length > MAX_ZONES) throw new RotationInputError(`Choose 1–${MAX_ZONES} reviewed zones.`);
  if (!Array.isArray(plan.rows) || plan.rows.length > MAX_ROWS) throw new RotationInputError(`Use at most ${MAX_ROWS} rotation rows.`);
  const zones = new Set();
  for (const zone of plan.zones) {
    if (!id(zone?.id) || zones.has(zone.id) || !Number.isSafeInteger(zone.minimum) || zone.minimum < 1 || zone.minimum > MAX_ROWS) {
      throw new RotationInputError('Each zone needs a unique ID and a positive recorded staffing minimum.');
    }
    zones.add(zone.id);
  }
  const rows = new Set();
  for (const row of plan.rows) {
    if (!id(row?.id) || rows.has(row.id) || !id(row.staffId) || !orderedWindow(row) || row.start < plan.start || row.end > plan.end) {
      throw new RotationInputError('Each row needs a unique ID, a staff ID, and a valid window inside the draft.');
    }
    if ((row.kind === 'stand' && !zones.has(row.zoneId)) || (row.kind === 'break' && row.zoneId != null) || !['stand', 'break'].includes(row.kind)) {
      throw new RotationInputError('Stand rows require a reviewed zone; break rows must not have a zone.');
    }
    rows.add(row.id);
  }
}

function appendGap(gaps, period) {
  const previous = gaps.at(-1);
  if (previous && previous.end === period.start && previous.assigned === period.assigned) previous.end = period.end;
  else gaps.push(period);
}

// Review intervals and draft coverage only. This neither verifies staff eligibility nor publishes a schedule.
function reviewRotationDraft(plan, excludedRows = new Set()) {
  checkDraft(plan);
  const byStaff = new Map();
  for (const row of plan.rows) {
    if (!byStaff.has(row.staffId)) byStaff.set(row.staffId, []);
    byStaff.get(row.staffId).push(row);
  }
  const conflicts = [];
  for (const [staffId, rows] of byStaff) {
    const sorted = rows.slice().sort(byWindow);
    for (const [index, a] of sorted.entries()) {
      for (let j = index + 1; j < sorted.length && sorted[j].start < a.end; j++) {
        const b = sorted[j];
        conflicts.push({ staffId, rowIds: [a.id, b.id], start: b.start, end: a.end < b.end ? a.end : b.end });
      }
    }
  }

  const windows = [...new Set([plan.start, plan.end, ...plan.rows.flatMap(row => [row.start, row.end])])].sort();
  const gapsByZone = new Map(plan.zones.map(zone => [zone.id, []]));
  for (let i = 0; i < windows.length - 1; i++) {
    const start = windows[i], end = windows[i + 1];
    const assignments = new Map();
    for (const row of plan.rows) {
      if (row.start > start || row.end < end) continue;
      // Multiple active rows for a person are a conflict, even if both name the same zone.
      if (assignments.has(row.staffId)) assignments.set(row.staffId, null);
      else assignments.set(row.staffId, row.kind === 'stand' && !excludedRows.has(row.id) ? row.zoneId : null);
    }
    const counts = new Map();
    for (const zoneId of assignments.values()) {
      if (zoneId !== null) counts.set(zoneId, (counts.get(zoneId) || 0) + 1);
    }
    for (const zone of plan.zones) {
      const assigned = counts.get(zone.id) || 0;
      if (assigned < zone.minimum) appendGap(gapsByZone.get(zone.id), { zoneId: zone.id, start, end, assigned, missing: zone.minimum - assigned });
    }
  }
  return { conflicts, gaps: [...gapsByZone.values()].flat() };
}

const normalize = value => String(value ?? '').trim().toLowerCase();

function reviewAgainstPublishedRoster(state, anchorShiftId, plan) {
  checkDraft(plan);
  const roster = state.shifts.filter(shift => shift.scheduleStatus !== 'Draft' && shift.scheduleStatus !== 'Cancelled');
  const anchor = roster.find(shift => shift.id === anchorShiftId);
  if (!anchor || !normalize(anchor.location) || plan.start < anchor.start || plan.end > anchor.end) {
    throw new RotationInputError('Choose a saved shift and a rotation window inside it.');
  }
  const warnings = [];
  const workstationZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (state.facilityProfile?.timezone && state.facilityProfile.timezone !== workstationZone) {
    warnings.push('Review the facility and workstation timezone mismatch before estimating coverage.');
  }
  if ([...new Set([plan.start.slice(0, 10), plan.end.slice(0, 10)])].some(date => transitions(date).changes.length)) {
    warnings.push('The rotation window touches a daylight-saving transition date; review times before estimating coverage.');
  }
  const rowIssues = [];
  if (!warnings.length) for (const row of plan.rows) {
    const matching = roster.filter(shift => shift.staffId === row.staffId && normalize(shift.location) === normalize(anchor.location)
      && shift.start <= row.start && shift.end >= row.end);
    const issues = matching.length === 1 ? schedulingIssues(state, row.staffId, matching[0])
      : ['Choose staff with one saved shift covering this interval at the selected facility area.'];
    if (issues.length) rowIssues.push({ rowId: row.id, issues });
  }
  const result = reviewRotationDraft(plan, new Set(rowIssues.map(row => row.rowId)));
  return { ...result, gaps: warnings.length ? null : result.gaps, rowIssues, warnings, previewOnly: true };
}

module.exports = { RotationInputError, reviewRotationDraft, reviewAgainstPublishedRoster };
