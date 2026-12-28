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
const password = 'fictional-rotation-pdf-password';

function client(base) {
  let cookie = '', csrf = '';
  return async (url, method = 'GET', data, status = 200) => {
    const result = await fetch(base + url, {
      method,
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-AquaOps-Client': '1', 'X-CSRF-Token': csrf },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
    if (result.headers.has('set-cookie')) cookie = result.headers.get('set-cookie').split(';')[0];
    if (status === 'pdf') return { response: result, bytes: Buffer.from(await result.arrayBuffer()) };
    const body = await result.json();
    if (body.csrf) csrf = body.csrf;
    assert.equal(result.status, status, JSON.stringify(body));
    return body;
  };
}

test('a published rotation can be downloaded as a one-page PDF sheet', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-rotation-pdf-'));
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
    start: time('09:00'), end: time('11:00'), zones: [{ id: 'deep', name: 'Deep end', minimum: 1 }],
    rows: [
      { id: 'r1', kind: 'stand', staffId: 'alex', start: time('09:00'), end: time('10:00'), zoneId: 'deep' },
      { id: 'r2', kind: 'break', staffId: 'alex', start: time('10:00'), end: time('10:30'), zoneId: null },
      { id: 'r3', kind: 'stand', staffId: 'morgan', start: time('10:30'), end: time('11:00'), zoneId: 'deep' },
    ],
  };
  const draft = await manager('/api/scheduling/rotations', 'POST', { clientKey: 'fiction-pdf', revision: before.revision, title: 'Fictional morning rotation', anchorShiftId: 'shift-alex', plan });

  // Nothing is downloadable before the rotation is published.
  await manager(`/api/scheduling/rotations/publications/${draft.draft.id}/pdf`, 'GET', undefined, 404);

  const published = await manager(`/api/scheduling/rotations/${draft.draft.id}/publish`, 'POST', { version: draft.draft.version, revision: before.revision });
  const publicationId = published.publication.id;
  const sheet = await manager(`/api/scheduling/rotations/publications/${publicationId}/pdf`, 'GET', undefined, 'pdf');
  assert.equal(sheet.response.status, 200);
  assert.equal(sheet.response.headers.get('content-type'), 'application/pdf');
  assert.match(sheet.response.headers.get('content-disposition') || '', /attachment; filename="rotation-2030-02-04\.pdf"/);
  assert.equal(sheet.response.headers.get('cache-control'), 'no-store');
  assert.equal(sheet.bytes.subarray(0, 5).toString(), '%PDF-');
  assert.ok(sheet.bytes.length > 800, 'the sheet carries real content');
  assert.ok(sheet.bytes.subarray(-6).toString().includes('%%EOF'), 'the PDF is complete');

  // A longer rotation makes a longer sheet, so the rows are really rendered.
  const wider = {
    ...plan,
    rows: [
      ...plan.rows,
      { id: 'r4', kind: 'stand', staffId: 'morgan', start: time('09:00'), end: time('10:00'), zoneId: 'deep' },
      { id: 'r5', kind: 'break', staffId: 'morgan', start: time('10:00'), end: time('10:30'), zoneId: null },
    ],
  };
  const second = await manager('/api/scheduling/rotations', 'POST', { clientKey: 'fiction-pdf-2', revision: before.revision, title: 'Fictional longer rotation', anchorShiftId: 'shift-alex', plan: wider });
  const publishedSecond = await manager(`/api/scheduling/rotations/${second.draft.id}/publish`, 'POST', { version: second.draft.version, revision: before.revision });
  const longer = await manager(`/api/scheduling/rotations/publications/${publishedSecond.publication.id}/pdf`, 'GET', undefined, 'pdf');
  assert.ok(longer.bytes.length > sheet.bytes.length, 'more rows render more content');

  // Employees and anonymous callers cannot pull the sheet.
  await employee(`/api/scheduling/rotations/publications/${publicationId}/pdf`, 'GET', undefined, 403);
  const anonymous = await fetch(base + `/api/scheduling/rotations/publications/${publicationId}/pdf`);
  assert.equal(anonymous.status, 401);
  await manager('/api/scheduling/rotations/publications/does-not-exist/pdf', 'GET', undefined, 404);
});
