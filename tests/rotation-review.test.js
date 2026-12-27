'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { reviewRotationDraft, reviewAgainstPublishedRoster } = require('../backend/rotation-review');

const minute = value => `2027-02-03T${value}`;
const stand = (id, staffId, zoneId, start, end) => ({ id, staffId, zoneId, start: minute(start), end: minute(end), kind: 'stand' });
const rest = (id, staffId, start, end) => ({ id, staffId, start: minute(start), end: minute(end), kind: 'break' });
const plan = rows => ({ start: minute('10:00'), end: minute('11:00'), zones: [{ id: 'deep', minimum: 1 }], rows });
const gap = (zoneId, start, end) => ({ zoneId, start: minute(start), end: minute(end), assigned: 0, missing: 1 });

test('adjacent handoffs cover a break without double-counting boundary minutes', () => {
  const draft = plan([
    stand('first', 'alex', 'deep', '10:00', '10:20'),
    rest('break', 'alex', '10:20', '10:40'),
    stand('relief', 'morgan', 'deep', '10:20', '10:40'),
    stand('return', 'alex', 'deep', '10:40', '11:00'),
  ]);
  const before = structuredClone(draft);
  assert.deepEqual(reviewRotationDraft(draft), { conflicts: [], gaps: [] });
  assert.deepEqual(draft, before);
});

test('a break with no relief reports the exact uncovered interval', () => {
  assert.deepEqual(reviewRotationDraft(plan([
    stand('first', 'alex', 'deep', '10:00', '10:20'),
    rest('break', 'alex', '10:20', '10:40'),
    stand('return', 'alex', 'deep', '10:40', '11:00'),
  ])).gaps, [gap('deep', '10:20', '10:40')]);
});

test('overlapping stand and break rows exclude that employee only during the overlap', () => {
  const draft = plan([stand('first', 'alex', 'deep', '10:00', '11:00'), rest('break', 'alex', '10:25', '10:40')]);
  assert.deepEqual(reviewRotationDraft(draft), {
    conflicts: [{ staffId: 'alex', rowIds: ['first', 'break'], start: minute('10:25'), end: minute('10:40') }],
    gaps: [gap('deep', '10:25', '10:40')],
  });
});

test('a person cannot cover two zones at the same time', () => {
  const draft = plan([stand('one', 'alex', 'deep', '10:00', '11:00'), stand('two', 'alex', 'shallow', '10:00', '11:00')]);
  draft.zones.push({ id: 'shallow', minimum: 1 });
  const result = reviewRotationDraft(draft);
  assert.equal(result.conflicts.length, 1);
  assert.deepEqual(result.gaps, [gap('deep', '10:00', '11:00'), gap('shallow', '10:00', '11:00')]);
});

test('coverage uses the configured minimum, coalescing gaps across unrelated row boundaries', () => {
  const draft = plan([stand('only', 'alex', 'deep', '10:00', '11:00'), rest('break', 'morgan', '10:25', '10:40')]);
  draft.zones[0].minimum = 2;
  assert.deepEqual(reviewRotationDraft(draft).gaps, [{ ...gap('deep', '10:00', '11:00'), assigned: 1 }]);
});

test('an overnight draft requires an explicit next date and keeps civil timestamps intact', () => {
  const overnight = { start: '2027-02-03T23:30', end: '2027-02-04T01:00', zones: [{ id: 'deep', minimum: 1 }], rows: [] };
  assert.deepEqual(reviewRotationDraft(overnight).gaps, [{ ...gap('deep', '10:00', '11:00'), start: overnight.start, end: overnight.end }]);
  assert.throws(() => reviewRotationDraft({ ...overnight, end: '2027-02-03T01:00' }), /rotation window/);
});

test('rejects unknown zones, duplicated rows, out-of-window rows, and malformed dates', () => {
  const row = stand('one', 'alex', 'deep', '10:10', '10:30');
  assert.throws(() => reviewRotationDraft(plan([{ ...row, zoneId: 'unknown' }])), /reviewed zone/);
  assert.throws(() => reviewRotationDraft(plan([row, row])), /unique ID/);
  assert.throws(() => reviewRotationDraft(plan([{ ...row, end: minute('11:30') }])), /inside the draft/);
  assert.throws(() => reviewRotationDraft({ ...plan([]), start: '2027-02-31T00:00' }), /rotation window/);
});


test('preview withholds coverage if the facility and workstation timezones disagree', () => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const state = {
    shifts: [{ id: 'anchor', staffId: 'alex', start: minute('10:00'), end: minute('11:00'), location: 'Main Pool' }],
    facilityProfile: { timezone: zone === 'Pacific/Auckland' ? 'America/Toronto' : 'Pacific/Auckland' },
  };
  const result = reviewAgainstPublishedRoster(state, 'anchor', plan([stand('only', 'alex', 'deep', '10:00', '11:00')]));
  assert.equal(result.gaps, null);
  assert.match(result.warnings.join(), /timezone mismatch/);
});
