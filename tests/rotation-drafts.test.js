'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('../server');
const { blank } = require('../frontend/model');

const date = '2030-02-04';
const time = hours => `${date}T${hours}`;
const password = 'fictional-rotation-draft-password';

function client(base) {
  let cookie = '', csrf = '';
  return async (url, method = 'GET', data, status = 200) => {
    const result = await fetch(base + url, {
      method,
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

test('rotation drafts save, reload, update and discard without touching the schedule', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-rotation-drafts-'));
  const server = createServer({ dataDir });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const admin = client(base), manager = client(base), employee = client(base);
  await admin('/api/setup', 'POST', {
    token: fs.readFileSync(path.join(dataDir, 'setup-token.txt'), 'utf8'), username: 'fiction.admin', name: 'Fiction Admin', password,
  });
  const state = blank();
  state.staff = ['alex', 'morgan'].map(id => ({ id, name: `Fiction ${id}`, role: 'Lifeguard', status: 'Active', email: '', notes: '' }));
  state.shifts = state.staff.map(({ id }) => ({ id: `shift-${id}`, staffId: id, start: time('09:00'), end: time('12:00'), location: 'Main Pool', requirements: 'Lifeguard' }));
  state.qualifications = state.staff.map(({ id }) => ({ id: `qual-${id}`, staffId: id, name: 'Lifeguard', expiry: '2040-01-01', reference: '' }));
  await admin('/api/import', 'POST', { revision: (await admin('/api/workspace')).revision, state, files: [] });
  for (const [role, req, staffId] of [['manager', manager], ['employee', employee, 'alex']]) {
    const username = `fiction.${role}`;
    await admin('/api/users', 'POST', { username, name: `Fiction ${role}`, password, role, ...(staffId ? { staffId } : {}) }, 201);
    await req('/api/login', 'POST', { username, password });
  }
  const before = await admin('/api/workspace');
  const plan = {
    start: time('09:00'), end: time('11:00'), zones: [{ id: 'deep', minimum: 1 }],
    rows: [
      { id: 'r1', kind: 'stand', staffId: 'alex', start: time('09:00'), end: time('10:00'), zoneId: 'deep' },
      { id: 'r2', kind: 'break', staffId: 'alex', start: time('10:00'), end: time('10:20'), zoneId: null },
    ],
  };
  const draft = { clientKey: 'fictional-rotation-request', revision: before.revision, title: 'Fictional morning rotation', anchorShiftId: 'shift-alex', plan };

  await employee('/api/scheduling/rotations', 'POST', draft, 403);
  await manager('/api/scheduling/rotations', 'POST', { ...draft, revision: -1 }, 409);
  await manager('/api/scheduling/rotations', 'POST', { ...draft, title: '   ' }, 400);
  await manager('/api/scheduling/rotations', 'POST', { ...draft, plan: { ...plan, rows: [{ ...plan.rows[0], zoneId: 'unsaved' }] } }, 400);

  const created = await manager('/api/scheduling/rotations', 'POST', draft);
  assert.equal(created.draft.title, 'Fictional morning rotation');
  assert.equal(created.draft.anchorShiftId, 'shift-alex');
  assert.deepEqual(created.draft.summary, { conflicts: 0, gaps: 1, rowIssues: 0, warnings: 0, previewOnly: true });
  assert.equal(created.revision, before.revision);
  const replay = await manager('/api/scheduling/rotations', 'POST', draft);
  assert.equal(replay.draft.id, created.draft.id);
  await manager('/api/scheduling/rotations', 'POST', { ...draft, title: 'Another title' }, 409);

  const list = await manager('/api/scheduling/rotations');
  assert.equal(list.rotations.length, 1);
  assert.equal(list.rotations[0].id, created.draft.id);
  assert.equal(list.rotations[0].summary.gaps, 1);
  const scheduling = await manager('/api/scheduling');
  assert.equal(scheduling.rotations.length, 1);

  const detail = await manager(`/api/scheduling/rotations/${created.draft.id}`);
  assert.equal(detail.stale, null);
  assert.deepEqual(detail.review.gaps, [{ zoneId: 'deep', start: time('10:00'), end: time('11:00'), assigned: 0, missing: 1 }]);
  assert.equal(detail.revision, before.revision);

  const relaxed = {
    ...plan,
    rows: [
      plan.rows[0],
      { ...plan.rows[1], start: time('10:00'), end: time('10:30') },
      { id: 'r3', kind: 'stand', staffId: 'morgan', start: time('10:00'), end: time('11:00'), zoneId: 'deep' },
    ],
  };
  await manager(`/api/scheduling/rotations/${created.draft.id}`, 'POST', { version: 'stale-version', revision: before.revision, title: 'Renamed rotation', anchorShiftId: 'shift-alex', plan: relaxed }, 409);
  const updated = await manager(`/api/scheduling/rotations/${created.draft.id}`, 'POST', { version: created.draft.version, revision: before.revision, title: 'Renamed rotation', anchorShiftId: 'shift-alex', plan: relaxed });
  assert.equal(updated.draft.title, 'Renamed rotation');
  assert.notEqual(updated.draft.version, created.draft.version);
  assert.equal(updated.draft.summary.gaps, 0);

  // Shortening the anchor shift leaves the saved window outside it, so the
  // stored plan can no longer be checked and the draft is reported stale.
  const moved = await admin('/api/workspace');
  const anchor = moved.state.shifts.find(shift => shift.id === 'shift-alex');
  const shortened = await admin('/api/records/shifts/shift-alex', 'PUT', { revision: moved.revision, record: { ...anchor, end: time('10:30') } });
  const stale = await manager(`/api/scheduling/rotations/${created.draft.id}`);
  assert.equal(stale.review, null);
  assert.match(stale.stale, /saved shift/);

  const discarded = await manager(`/api/scheduling/rotations/${created.draft.id}/discard`, 'POST', { version: updated.draft.version });
  assert.equal(discarded.discarded, true);
  assert.equal((await manager('/api/scheduling/rotations')).rotations.length, 0);
  await manager(`/api/scheduling/rotations/${created.draft.id}`, 'GET', undefined, 404);

  const after = await admin('/api/workspace');
  assert.deepEqual(after.state.shifts, shortened.state.shifts);
  assert.equal(after.state.shifts.find(shift => shift.id === 'shift-alex').end, time('10:30'));
});
