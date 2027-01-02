'use strict';

const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { test } = require('node:test');
const { createTimeEntries, validateStored, overnight } = require('../backend/time-entries');

const employeePath = '/api/employee/time-entries';
const managementPath = '/api/management/time-entries';
const iso = (day, time) => `2026-11-${day}T${time}:00.000Z`;
const alice = { id: 'alice-account', username: 'fiction.alice', role: 'employee' };
const bob = { id: 'bob-account', username: 'fiction.bob', role: 'employee' };
const manager = { id: 'manager-account', username: 'fiction.manager', role: 'manager' };
const operator = { id: 'operator-account', username: 'fiction.operator', role: 'operator' };

function fixture(t, initial) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  let timestamp = initial;
  const audit = [];
  const { handle } = createTimeEntries({ db, now: () => Date.parse(timestamp),
    portal: { profile: user => ({ id: user.id }) },
    load: () => ({ state: { facilityProfile: { timezone: 'America/Toronto' } } }),
    transaction: fn => { db.exec('BEGIN IMMEDIATE'); try { const value = fn(); db.exec('COMMIT'); return value; } catch (error) { db.exec('ROLLBACK'); throw error; } },
    audit: (...args) => audit.push(args),
  });
  return { db, audit, time: next => { timestamp = next; }, call: (user, path, data) =>
    handle(new URL(path, 'http://localhost'), { method: data === undefined ? 'GET' : 'POST' }, user, data) };
}

const clockIn = (f, user = alice) => f.call(user, employeePath + '/clock-in', {});
const clockOut = (f, entry, user = alice) => f.call(user, `${employeePath}/${entry.id}/clock-out`, { version: entry.version });
const correction = (f, entry, start, end) => f.call(alice, `${employeePath}/${entry.id}/correction`, { version: entry.version, start, end, note: 'Fictional adjustment' });
const review = (f, entry, decision) => f.call(manager, `${managementPath}/${entry.id}/review`, { version: entry.version, decision, note: 'Reviewed fictional times' });

test('clock entries are server stamped, scoped to the linked employee, and protected from double punches', t => {
  const f = fixture(t, iso('01', '02:00'));
  assert.throws(() => f.call(alice, employeePath + '/clock-in', { staffId: bob.id }), { status: 400 });
  const entry = clockIn(f), other = clockIn(f, bob);
  assert.equal(entry.start, iso('01', '02:00'));
  assert.equal(entry.end, null);
  assert.deepEqual(f.call(alice, `${employeePath}?staffId=${bob.id}`).entries.map(e => e.id), [entry.id]);
  assert.deepEqual(f.call(manager, `${managementPath}?staffId=${bob.id}`).entries.map(e => e.id), [other.id]);
  assert.throws(() => f.call(operator, managementPath), { status: 403 });
  assert.throws(() => f.call(bob, `${employeePath}/${entry.id}`), { status: 404 });
  assert.throws(() => clockOut(f, entry, bob), { status: 404 });
  assert.throws(() => clockIn(f), { status: 409 });
  assert.throws(() => clockOut(f, entry), { status: 409 });
  f.time(iso('01', '06:00'));
  const closed = clockOut(f, entry);
  assert.equal(closed.overnight, true);
  assert.equal(closed.end, iso('01', '06:00'));
  assert.throws(() => clockOut(f, entry), { status: 409 });
  assert.deepEqual(closed.history.map(e => e.type), ['clock-in', 'clock-out']);
  assert.doesNotThrow(() => validateStored(f.db));
});

test('employee proposals do not replace punches until supervisor approval, and rejections preserve the original', t => {
  const f = fixture(t, iso('02', '10:00'));
  const entry = clockIn(f);
  f.time(iso('02', '12:00'));
  const closed = clockOut(f, entry);
  f.time(iso('02', '15:00'));
  assert.throws(() => correction(f, closed, '2026-11-02T09:00', iso('02', '13:00')), { status: 400 });
  assert.throws(() => correction(f, closed, iso('02', '09:00'), iso('02', '16:00')), { status: 400 });
  const pending = correction(f, closed, iso('02', '09:00'), iso('02', '13:00'));
  assert.equal(pending.pendingCorrection, true);
  assert.equal(pending.start, entry.start);
  assert.equal(pending.end, closed.end);
  assert.throws(() => f.call(alice, `${managementPath}/${entry.id}/review`, { version: pending.version, decision: 'approve', note: 'No' }), { status: 403 });
  const rejected = review(f, pending, 'reject');
  assert.deepEqual([rejected.start, rejected.end], [closed.start, closed.end]);
  const pendingAgain = correction(f, rejected, iso('02', '09:00'), iso('02', '13:00'));
  assert.throws(() => review(f, pending, 'approve'), { status: 409 });
  const approved = review(f, pendingAgain, 'approve');
  assert.deepEqual([approved.start, approved.end, approved.pendingCorrection], [iso('02', '09:00'), iso('02', '13:00'), false]);
  assert.deepEqual(approved.history.map(e => e.type), ['clock-in', 'clock-out', 'correction-requested', 'correction-rejected', 'correction-requested', 'correction-approved']);
  assert.equal(f.audit.length, approved.history.length);
  assert.doesNotThrow(() => validateStored(f.db));
  f.db.prepare('UPDATE time_entries SET start=? WHERE id=?').run(iso('02', '11:00'), entry.id);
  assert.throws(() => validateStored(f.db), /Invalid time-entry history/);
});

test('overlaps are checked at proposal and again at approval; adjacent entries are allowed', t => {
  const f = fixture(t, iso('03', '10:00'));
  const entry = clockIn(f);
  f.time(iso('03', '12:00'));
  const closed = clockOut(f, entry);
  f.time(iso('03', '15:00'));
  const pending = correction(f, closed, iso('03', '10:00'), iso('03', '14:00'));
  // Simulate a workstation whose clock was corrected backward after the proposal.
  f.time(iso('03', '13:00'));
  const other = clockIn(f);
  f.time(iso('03', '15:00'));
  assert.throws(() => review(f, pending, 'approve'), { status: 409 });
  const rejected = review(f, pending, 'reject');
  assert.throws(() => correction(f, rejected, iso('03', '10:00'), iso('03', '14:00')), { status: 409 });
  const adjacent = correction(f, rejected, iso('03', '10:00'), other.start);
  assert.equal(review(f, adjacent, 'approve').end, other.start);
});

test('an approved missed clock-out closes the open entry while retaining the actual clock-in', t => {
  const f = fixture(t, iso('04', '10:00'));
  const entry = clockIn(f);
  f.time(iso('04', '16:00'));
  const pending = correction(f, entry, entry.start, iso('04', '15:00'));
  assert.throws(() => clockOut(f, pending), { status: 409 });
  const approved = review(f, pending, 'approve');
  assert.equal(approved.end, iso('04', '15:00'));
  assert.deepEqual(approved.history[0], entry.history[0]);
  assert.doesNotThrow(() => validateStored(f.db));
  assert.notEqual(clockIn(f).id, entry.id);
});

test('overnight uses the recorded facility time zone, and reports unknown without it', () => {
  assert.equal(overnight(iso('01', '03:00'), iso('01', '08:00'), 'America/Toronto'), true);
  assert.equal(overnight(iso('01', '03:00'), iso('01', '08:00'), 'UTC'), false);
  assert.equal(overnight(iso('01', '03:00'), null, 'UTC'), null);
  assert.equal(overnight(iso('01', '03:00'), iso('01', '08:00'), null), null);
});

test('time-entry API uses a linked employee session and includes persisted history in a verified full backup', async t => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const { createServer } = require('../server');
  const { blank } = require('../frontend/model');
  const { createBackup } = require('../tools/storage.cjs');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-timesheet-'));
  const server = createServer({ dataDir });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  function client() {
    let cookie = '', csrf = '';
    return async (url, method = 'GET', data, status = 200, includeCsrf = true) => {
      const result = await fetch(base + url, { method,
        headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-AquaOps-Client': '1', 'X-CSRF-Token': includeCsrf ? csrf : '' },
        ...(data === undefined ? {} : { body: JSON.stringify(data) }),
      });
      if (result.headers.has('set-cookie')) cookie = result.headers.get('set-cookie').split(';')[0];
      const body = await result.json();
      if (body.csrf) csrf = body.csrf;
      assert.equal(result.status, status, JSON.stringify(body));
      return body;
    };
  }
  const admin = client(), worker = client(), guest = client();
  const password = 'fictional-time-entry-test-password';
  await admin('/api/setup', 'POST', { token: fs.readFileSync(path.join(dataDir, 'setup-token.txt'), 'utf8'),
    username: 'fiction.admin', name: 'Fiction Admin', password });
  const state = blank();
  state.staff = [{ id: 'staff-fiction-alex', name: 'Fiction Alex', role: 'Lifeguard', status: 'Active', email: '', notes: '' }];
  await admin('/api/import', 'POST', { revision: (await admin('/api/workspace')).revision, state, files: [] });
  const username = 'fiction.alex';
  await admin('/api/users', 'POST', { username, name: 'Fiction Alex', password, role: 'employee', staffId: state.staff[0].id }, 201);
  await worker('/api/login', 'POST', { username, password });
  await guest(employeePath, 'GET', undefined, 401);
  await worker(managementPath, 'GET', undefined, 403);
  await worker(employeePath + '/clock-in', 'POST', {}, 403, false);
  const entry = await worker(employeePath + '/clock-in', 'POST', {});
  assert.equal(entry.staffId, state.staff[0].id);
  assert.ok(!Object.hasOwn((await worker(employeePath)).entries[0], 'history'));
  const pending = await worker(`${employeePath}/${entry.id}/correction`, 'POST', {
    version: entry.version, start: '2020-09-02T12:00:00.000Z', end: '2020-09-02T14:00:00.000Z', note: 'Fictional test correction',
  });
  assert.equal(pending.pendingCorrection, true);
  assert.deepEqual((await admin(managementPath + '?pending=true')).entries.map(row => row.id), [entry.id]);
  const saved = await createBackup({ dataDir });
  const copy = new DatabaseSync(saved.file, { readOnly: true });
  try {
    assert.deepEqual(JSON.parse(copy.prepare('SELECT history FROM time_entries WHERE id=?').get(entry.id).history), pending.history);
  } finally { copy.close(); }
});

test('recorded hours clip at Toronto midnight, include repeated hour and apply only approved changes',t=>{
  const f=fixture(t,iso('01','03:00'));
  const path=managementPath+'/recorded-hours?from=2026-11-01&through=2026-11-01';
  const hours=()=>f.call(manager,path).rows;
  const entry=clockIn(f);
  assert.deepEqual(hours(),[]);
  f.time(iso('01','08:00'));
  const closed=clockOut(f,entry);
  assert.equal(hours()[0].hours,4);
  const pending=correction(f,closed,iso('01','05:00'),iso('01','07:00'));
  assert.equal(hours()[0].hours,4);
  review(f,pending,'approve');
  assert.equal(hours()[0].hours,2);
  assert.throws(()=>f.call(alice,path),{status:403});
  assert.throws(()=>f.call(manager,managementPath+'/recorded-hours'),{status:400});
});

test('the employee list reports this facility week from the server, not from one page of entries',t=>{
  const f=fixture(t,'2026-10-30T14:00:00.000Z');
  const earlier=clockIn(f);
  f.time('2026-10-30T18:00:00.000Z');
  clockOut(f,earlier);
  f.time(iso('02','10:00'));
  // Last week's closed entry is outside this week.
  assert.deepEqual(f.call(alice,employeePath).week,{from:'2026-11-02',through:'2026-11-02',entries:0,hours:0});
  const entry=clockIn(f);
  // An open entry is not counted.
  assert.equal(f.call(alice,employeePath).week.hours,0);
  f.time(iso('02','14:00'));
  clockOut(f,entry);
  const week=f.call(alice,employeePath).week;
  assert.deepEqual(week,{from:'2026-11-02',through:'2026-11-02',entries:1,hours:4});
  // A second employee sees only their own week.
  assert.equal(f.call(bob,employeePath).week.hours,0);
  // Supervisors do not receive an employee week on the management list.
  assert.equal(f.call(manager,managementPath).week,undefined);
  // A pending correction does not change the total until it is approved.
  const pending=correction(f,{...entry,version:f.call(alice,`${employeePath}/${entry.id}`).version},iso('02','11:00'),iso('02','13:00'));
  assert.equal(f.call(alice,employeePath).week.hours,4);
  review(f,pending,'approve');
  assert.equal(f.call(alice,employeePath).week.hours,2);
});
