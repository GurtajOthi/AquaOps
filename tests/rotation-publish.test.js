'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createServer } = require('../server');
const { blank } = require('../frontend/model');

const date = '2030-02-04';
const time = hours => `${date}T${hours}`;
const password = 'fictional-rotation-publish-password';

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

async function fixture(t, day = date, timezone, options = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-rotation-publish-'));
  const server = createServer({ dataDir });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const admin = client(base), manager = client(base), alex = client(base), morgan = client(base);
  await admin('/api/setup', 'POST', {
    token: fs.readFileSync(path.join(dataDir, 'setup-token.txt'), 'utf8'), username: 'fiction.admin', name: 'Fiction Admin', password,
  });
  const state = blank();
  state.staff = ['alex', 'morgan'].map(id => ({ id, name: `Fiction ${id}`, role: 'Lifeguard', status: 'Active', email: '', notes: '' }));
  state.shifts = state.staff.map(({ id }) => ({
    id: `shift-${id}`, staffId: id, start: `${day}T09:00`, end: `${day}T12:00`, location: 'Main Pool', requirements: 'Lifeguard',
    ...(options.series && id === 'alex' ? { seriesId: options.series } : {}),
  })).concat(options.extraShifts || []);
  state.qualifications = state.staff.map(({ id }) => ({ id: `qual-${id}`, staffId: id, name: 'Lifeguard', expiry: '2040-01-01', reference: '' }));
  if (timezone) state.facilityProfile = { timezone, contactName: 'Fiction contact', contactEmail: 'fiction@example.invalid', contactPhone: '555-0100', certificationTypes: ['Lifeguard'] };
  // Recurring shifts need their series row to exist before the import links them.
  if (options.series) {
    const db = new DatabaseSync(path.join(dataDir, 'aquaops.sqlite'));
    db.prepare('INSERT INTO schedule_series(id,body) VALUES(?,?)').run(options.series, JSON.stringify({
      id: options.series, name: 'Fictional recurring series', rule: { frequency: 'Weekly' }, source: 'recurrence',
      version: 'fiction-series-version', updatedAt: new Date().toISOString(), updatedBy: 'fiction.admin',
    }));
    db.close();
  }
  await admin('/api/import', 'POST', { revision: (await admin('/api/workspace')).revision, state, files: [] });
  for (const [role, req, staffId] of [['manager', manager], ['employee', alex, 'alex'], ['employee', morgan, 'morgan']]) {
    const username = `fiction.${role}.${staffId || ''}`;
    await admin('/api/users', 'POST', { username, name: `Fiction ${role}`, password, role, staffId }, 201);
    await req('/api/login', 'POST', { username, password });
  }
  return { admin, manager, alex, morgan, day };
}

const at = (day, hours) => `${day}T${hours}`;

test('publishing a rotation draft gives the assigned employees their stands and breaks', async t => {
  const { admin, manager, alex, morgan, day } = await fixture(t);
  const before = await admin('/api/workspace');
  const plan = {
    start: at(day, '09:00'), end: at(day, '11:00'), zones: [{ id: 'deep', name: 'Deep end', minimum: 1 }],
    rows: [
      { id: 'r1', kind: 'stand', staffId: 'alex', start: at(day, '09:00'), end: at(day, '10:00'), zoneId: 'deep' },
      { id: 'r2', kind: 'break', staffId: 'alex', start: at(day, '10:00'), end: at(day, '10:20'), zoneId: null },
      { id: 'r3', kind: 'stand', staffId: 'morgan', start: at(day, '10:00'), end: at(day, '11:00'), zoneId: 'deep' },
    ],
  };
  const draft = { clientKey: 'fictional-publish-request', revision: before.revision, title: 'Fictional morning rotation', anchorShiftId: 'shift-alex', plan };
  const saved = await manager('/api/scheduling/rotations', 'POST', draft);
  assert.equal(saved.draft.status, 'Draft');

  await alex(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: saved.draft.version, revision: before.revision }, 403);
  await manager(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: 'stale-version', revision: before.revision }, 409);
  await manager(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: saved.draft.version, revision: before.revision + 5 }, 409);

  const published = await manager(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: saved.draft.version, revision: before.revision });
  assert.equal(published.draft.status, 'Published');
  assert.equal(published.draft.publicationId, published.publication.id);
  assert.equal(published.publication.location, 'Main Pool');
  assert.equal(published.publication.rows.length, 3);
  assert.equal(published.publication.rows.find(row => row.id === 'r1').zoneName, 'Deep end');
  assert.deepEqual(published.publication.gaps, []);

  const scheduling = await manager('/api/scheduling');
  assert.equal(scheduling.publishedRotations.length, 1);
  assert.equal(scheduling.rotations[0].status, 'Published');

  // The rotation belongs to the employees in it, and each sees only their own rows.
  const alexView = (await alex('/api/employee')).rotations;
  assert.equal(alexView.length, 1);
  assert.equal(alexView[0].title, 'Fictional morning rotation');
  assert.deepEqual(alexView[0].stands, [{ zoneName: 'Deep end', start: at(day, '09:00'), end: at(day, '10:00') }]);
  assert.deepEqual(alexView[0].breaks, [{ start: at(day, '10:00'), end: at(day, '10:20') }]);
  const morganView = (await morgan('/api/employee')).rotations;
  assert.equal(morganView.length, 1);
  assert.deepEqual(morganView[0].stands, [{ zoneName: 'Deep end', start: at(day, '10:00'), end: at(day, '11:00') }]);
  assert.deepEqual(morganView[0].breaks, []);

  // A published draft is history: no silent edits, no discard, no second publish.
  await manager(`/api/scheduling/rotations/${saved.draft.id}`, 'POST', { version: published.draft.version, revision: before.revision, title: 'Renamed', anchorShiftId: 'shift-alex', plan }, 409);
  await manager(`/api/scheduling/rotations/${saved.draft.id}/discard`, 'POST', { version: published.draft.version }, 409);
  await manager(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: published.draft.version, revision: before.revision }, 409);

  // Republishing the same shift window replaces the previous rotation.
  const replacement = { ...draft, clientKey: 'fictional-publish-replacement', title: 'Fictional revised rotation' };
  const second = await manager('/api/scheduling/rotations', 'POST', replacement);
  const republished = await manager(`/api/scheduling/rotations/${second.draft.id}/publish`, 'POST', { version: second.draft.version, revision: before.revision });
  assert.equal(republished.publication.title, 'Fictional revised rotation');
  const afterReplace = await manager('/api/scheduling');
  assert.equal(afterReplace.publishedRotations.length, 1);
  assert.equal(afterReplace.publishedRotations[0].title, 'Fictional revised rotation');
  assert.equal((await alex('/api/employee')).rotations[0].title, 'Fictional revised rotation');

  // The saved roster itself is untouched: publishing a rotation never edits shifts.
  const after = await admin('/api/workspace');
  assert.deepEqual(after.state.shifts, before.state.shifts);
});

test('publishing refuses overlapping assignments and needs warning acknowledgement', async t => {
  const { admin, manager, day } = await fixture(t);
  const before = await admin('/api/workspace');
  const overlapping = {
    start: at(day, '09:00'), end: at(day, '11:00'), zones: [{ id: 'deep', name: 'Deep end', minimum: 1 }],
    rows: [
      { id: 'r1', kind: 'stand', staffId: 'alex', start: at(day, '09:00'), end: at(day, '10:30'), zoneId: 'deep' },
      { id: 'r2', kind: 'break', staffId: 'alex', start: at(day, '10:00'), end: at(day, '10:20'), zoneId: null },
    ],
  };
  const conflict = await manager('/api/scheduling/rotations', 'POST', { clientKey: 'fictional-conflict', revision: before.revision, title: 'Fictional conflicting rotation', anchorShiftId: 'shift-alex', plan: overlapping });
  assert.equal(conflict.draft.summary.conflicts, 1);
  const blocked = await manager(`/api/scheduling/rotations/${conflict.draft.id}/publish`, 'POST', { version: conflict.draft.version, revision: before.revision }, 409);
  assert.match(blocked.error, /overlapping assignment/);
  assert.equal((await manager('/api/scheduling')).publishedRotations.length, 0);

  // A facility timezone that differs from the workstation leaves coverage
  // unestimated until the supervisor confirms the warning.
  const elsewhere = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Australia/Sydney' ? 'America/Los_Angeles' : 'Australia/Sydney';
  const far = await fixture(t, date, elsewhere);
  const farBefore = await far.admin('/api/workspace');
  const plan = {
    start: at(date, '09:00'), end: at(date, '11:00'), zones: [{ id: 'deep', name: 'Deep end', minimum: 1 }],
    rows: [{ id: 'r1', kind: 'stand', staffId: 'alex', start: at(date, '09:00'), end: at(date, '11:00'), zoneId: 'deep' }],
  };
  const saved = await far.manager('/api/scheduling/rotations', 'POST', { clientKey: 'fictional-timezone', revision: farBefore.revision, title: 'Fictional clock-change rotation', anchorShiftId: 'shift-alex', plan });
  assert.equal(saved.draft.summary.warnings, 1);
  assert.equal(saved.draft.summary.gaps, null);
  const unconfirmed = await far.manager(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: saved.draft.version, revision: farBefore.revision }, 409);
  assert.match(unconfirmed.error, /timezone/);
  const confirmed = await far.manager(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: saved.draft.version, revision: farBefore.revision, acknowledgeWarnings: true });
  assert.equal(confirmed.publication.warnings.length, 1);
  assert.deepEqual(confirmed.publication.gaps, []);
  assert.equal((await far.alex('/api/employee')).rotations.length, 1);
});

test('publishing a rotation for a recurring series repeats it on each upcoming shift', async t => {
  const series = 'fiction-recurring-series';
  const extraShifts = [
    { id: 'shift-alex-week2', staffId: 'alex', seriesId: series, start: '2030-02-11T09:00', end: '2030-02-11T12:00', location: 'Main Pool', requirements: 'Lifeguard' },
    { id: 'shift-alex-week3', staffId: 'alex', seriesId: series, start: '2030-02-18T09:00', end: '2030-02-18T12:00', location: 'Main Pool', requirements: 'Lifeguard' },
    // Same series but a different area: it is a different rotation, so it is left alone.
    { id: 'shift-alex-kiddie', staffId: 'alex', seriesId: series, start: '2030-02-25T09:00', end: '2030-02-25T12:00', location: 'Kiddie Pool', requirements: 'Lifeguard' },
  ];
  const { admin, manager, alex } = await fixture(t, date, undefined, { series, extraShifts });
  const before = await admin('/api/workspace');
  const plan = {
    start: time('09:00'), end: time('11:00'), zones: [{ id: 'deep', name: 'Deep end', minimum: 1 }],
    rows: [{ id: 'r1', kind: 'stand', staffId: 'alex', start: time('09:00'), end: time('11:00'), zoneId: 'deep' }],
  };
  const draft = { clientKey: 'fiction-series-request', revision: before.revision, title: 'Fictional recurring rotation', anchorShiftId: 'shift-alex', plan };
  const saved = await manager('/api/scheduling/rotations', 'POST', draft);
  assert.equal(saved.draft.summary.gaps, 0);

  await manager(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: saved.draft.version, revision: before.revision, scope: 'monthly' }, 400);

  const published = await manager(`/api/scheduling/rotations/${saved.draft.id}/publish`, 'POST', { version: saved.draft.version, revision: before.revision, scope: 'series' });
  assert.equal(published.publications.length, 3);
  assert.deepEqual(published.publications.map(p => p.anchorShiftId).sort(), ['shift-alex', 'shift-alex-week2', 'shift-alex-week3']);
  assert.deepEqual(published.publications.map(p => p.start).sort(), ['2030-02-04T09:00', '2030-02-11T09:00', '2030-02-18T09:00']);
  assert.deepEqual(published.publications.map(p => p.end).sort(), ['2030-02-04T11:00', '2030-02-11T11:00', '2030-02-18T11:00']);
  assert.equal(published.draft.status, 'Published');
  assert.deepEqual(published.draft.publicationIds.sort(), published.publications.map(p => p.id).sort());
  assert.equal((await manager('/api/scheduling')).publishedRotations.length, 3);

  // The employee sees one stand-and-break rotation per upcoming shift, on the right dates.
  const mine = (await alex('/api/employee')).rotations.sort((a, b) => a.start.localeCompare(b.start));
  assert.equal(mine.length, 3);
  assert.deepEqual(mine.map(r => r.start.slice(0, 10)), ['2030-02-04', '2030-02-11', '2030-02-18']);
  assert.deepEqual(mine[1].stands, [{ zoneName: 'Deep end', start: '2030-02-11T09:00', end: '2030-02-11T11:00' }]);
  assert.deepEqual(mine[1].breaks, []);

  // The shift in another area keeps its own rotation and was not touched.
  assert.equal((await manager('/api/scheduling')).publishedRotations.some(p => p.anchorShiftId === 'shift-alex-kiddie'), false);
  const after = await admin('/api/workspace');
  assert.deepEqual(after.state.shifts, before.state.shifts);

  // A shift outside any series cannot be published as a series.
  const lonely = { ...draft, clientKey: 'fiction-single-request', title: 'Fictional single rotation', anchorShiftId: 'shift-morgan', plan: { ...plan, rows: [{ id: 'r1', kind: 'stand', staffId: 'morgan', start: time('09:00'), end: time('11:00'), zoneId: 'deep' }] } };
  const single = await manager('/api/scheduling/rotations', 'POST', lonely);
  await manager(`/api/scheduling/rotations/${single.draft.id}/publish`, 'POST', { version: single.draft.version, revision: before.revision, scope: 'series' }, 409);
});
