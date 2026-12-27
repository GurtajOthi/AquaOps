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
const password = 'fictional-rotation-test-password';
const route = '/api/scheduling/rotations/preview';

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

test('rotation preview is supervisor-only, revision checked, and never changes the workspace', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-rotation-'));
  const server = createServer({ dataDir });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const admin = client(base), manager = client(base), employee = client(base), operator = client(base);
  await admin('/api/setup', 'POST', {
    token: fs.readFileSync(path.join(dataDir, 'setup-token.txt'), 'utf8'), username: 'fiction.admin', name: 'Fiction Admin', password,
  });
  const state = blank();
  state.staff = ['alex', 'morgan', 'casey'].map(id => ({ id, name: `Fiction ${id}`, role: 'Lifeguard', status: 'Active', email: '', notes: '' }));
  state.shifts = state.staff.map(({ id }) => ({ id: `shift-${id}`, staffId: id, start: time('09:00'), end: time('12:00'), location: id === 'casey' ? 'Teaching Pool' : 'Main Pool', requirements: 'Lifeguard' }));
  state.qualifications = state.staff.map(({ id }) => ({ id: `qual-${id}`, staffId: id, name: 'Lifeguard', expiry: id === 'morgan' ? '2029-12-31' : '2040-01-01', reference: '' }));
  await admin('/api/import', 'POST', { revision: (await admin('/api/workspace')).revision, state, files: [] });
  for (const [role, req, staffId] of [['manager', manager], ['employee', employee, 'alex'], ['operator', operator]]) {
    const username = `fiction.${role}`;
    await admin('/api/users', 'POST', { username, name: `Fiction ${role}`, password, role, ...(staffId ? { staffId } : {}) }, 201);
    await req('/api/login', 'POST', { username, password });
  }
  const before = await admin('/api/workspace');
  const row = (id, staffId, start, end) => ({ id, kind: 'stand', staffId, start: time(start), end: time(end), zoneId: 'deep' });
  const plan = {
    start: time('10:00'), end: time('11:00'), zones: [{ id: 'deep', minimum: 1 }],
    rows: [row('covered', 'alex', '10:00', '10:20'), row('expired', 'morgan', '10:20', '10:40'), row('off-area', 'casey', '10:40', '11:00')],
  };
  const request = { revision: before.revision, anchorShiftId: 'shift-alex', plan };
  await employee(route, 'POST', request, 403);
  await operator(route, 'POST', request, 403);
  await manager(route, 'POST', { ...request, revision: -1 }, 409);
  await manager(route, 'POST', { ...request, anchorShiftId: 'unsaved' }, 400);
  const preview = await manager(route, 'POST', request);
  assert.equal(preview.previewOnly, true);
  assert.equal(preview.revision, before.revision);
  assert.match(preview.rowIssues.find(r => r.rowId === 'expired').issues.join(), /expiring certifications/);
  assert.match(preview.rowIssues.find(r => r.rowId === 'off-area').issues.join(), /saved shift/);
  assert.deepEqual(preview.gaps, [{ zoneId: 'deep', start: time('10:20'), end: time('11:00'), assigned: 0, missing: 1 }]);
  assert.deepEqual(preview.conflicts, []);
  assert.deepEqual(preview.warnings, []);
  const after = await admin('/api/workspace');
  assert.deepEqual({ revision: after.revision, state: after.state }, { revision: before.revision, state: before.state });
});
