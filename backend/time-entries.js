'use strict';

const { randomUUID } = require('node:crypto');
const supervisor = user => ['admin', 'manager'].includes(user.role);
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const instant = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
const validRange = (start, end) => instant(start) && instant(end) && start < end;
const identifier = value => typeof value === 'string' && /^[a-zA-Z0-9._-]{1,120}$/.test(value);
const validZone = zone => {
  if (typeof zone !== 'string' || !zone || zone.length > 100) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: zone }); return true; } catch { return false; }
};

function overnight(start, end, zone) {
  if (!end || !validZone(zone)) return null;
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: zone, dateStyle: 'short' });
  return day.format(new Date(start)) !== day.format(new Date(end));
}

function validateStored(db) {
  if (!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='time_entries'").get()) return;
  const reject = () => { throw Error('Invalid time-entry history in backup.'); };
  let previous;
  for (const row of db.prepare('SELECT * FROM time_entries ORDER BY staffId,start,id').iterate()) {
    if (previous?.staffId === row.staffId && (!previous.end || row.start < previous.end)) reject();
    const events = JSON.parse(row.history);
    if (!identifier(row.id) || typeof row.staffId !== 'string' || !row.staffId ||
      (row.zone !== null && !validZone(row.zone)) || !Array.isArray(events) || !events.length) reject();
    let start, end = null, pending = null;
    for (const [index, event] of events.entries()) {
      if (!event || !instant(event.at) || typeof event.actor !== 'string' || !event.actor) reject();
      if (index === 0) {
        if (event.type !== 'clock-in') reject();
        start = event.at;
      } else if (event.type === 'clock-out') {
        if (end || pending || !validRange(start, event.at)) reject();
        end = event.at;
      } else if (event.type === 'correction-requested') {
        if (pending || !validRange(event.start, event.end) || event.end > event.at ||
          typeof event.note !== 'string' || !event.note.trim() || event.note.length > 800) reject();
        pending = event;
      } else if (['correction-approved', 'correction-rejected'].includes(event.type)) {
        if (!pending || typeof event.note !== 'string' || !event.note.trim() || event.note.length > 800) reject();
        if (event.type === 'correction-approved') ({ start, end } = pending);
        pending = null;
      } else reject();
    }
    if (start !== row.start || end !== row.end || events.length !== row.version || Number(!!pending) !== row.pending) reject();
    previous = row;
  }
}

function createTimeEntries({ db, load, transaction, portal, audit, now = Date.now }) {
  db.exec(`CREATE TABLE IF NOT EXISTS time_entries(
    id TEXT PRIMARY KEY, staffId TEXT NOT NULL, start TEXT NOT NULL, end TEXT,
    zone TEXT, version INTEGER NOT NULL, pending INTEGER NOT NULL, history TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS time_entries_active_staff ON time_entries(staffId) WHERE end IS NULL;
  CREATE INDEX IF NOT EXISTS time_entries_staff_start ON time_entries(staffId, start DESC, id DESC);
  CREATE INDEX IF NOT EXISTS time_entries_start ON time_entries(start DESC, id DESC);`);

  const get = db.prepare('SELECT * FROM time_entries WHERE id=?');
  const active = db.prepare('SELECT * FROM time_entries WHERE staffId=? AND end IS NULL');
  const overlap = db.prepare(`SELECT id FROM time_entries WHERE staffId=? AND id<>?
    AND (? IS NULL OR start<?) AND (end IS NULL OR end>?) LIMIT 1`);
  const insert = db.prepare('INSERT INTO time_entries VALUES(?,?,?,?,?,?,?,?)');
  const update = db.prepare('UPDATE time_entries SET start=?,end=?,version=?,pending=?,history=? WHERE id=?');
  const publicEntry = ({ history, pending, ...entry }, includeHistory = false) => ({
    ...entry, pendingCorrection: Boolean(pending), overnight: overnight(entry.start, entry.end, entry.zone),
    ...(includeHistory ? { history: JSON.parse(history) } : {}),
  });
  const note = value => {
    if (typeof value !== 'string' || !value.trim() || value.length > 800) fail(400, 'Enter a reason of up to 800 characters.');
    return value.trim();
  };
  const fields = (data, allowed) => {
    if (!data || Object.keys(data).some(key => !allowed.includes(key))) fail(400, 'Unexpected time-entry fields.');
  };
  const checkOverlap = (staffId, id, start, end) => {
    if (overlap.get(staffId, id, end, end, start)) fail(409, 'This overlaps another recorded time entry. Review the existing times first.');
  };
  const readEntry = (id, staffId) => {
    const entry = get.get(id);
    if (!entry || (staffId && entry.staffId !== staffId)) fail(404, 'Time entry not found.');
    return entry;
  };
  const append = (entry, event, changes = {}) => {
    const next = { ...entry, ...changes, version: entry.version + 1,
      history: JSON.stringify([...JSON.parse(entry.history), event]) };
    update.run(next.start, next.end, next.version, next.pending, next.history, next.id);
    audit(event.actor, 'Time entry: ' + event.type, { id: entry.id, version: entry.version }, { id: entry.id, version: next.version });
    return publicEntry(next, true);
  };

  // Facility civil periods: the first instant on each side of a local day, so 23- and 25-hour
  // days are measured correctly. Shared by the recorded-hours report and the employee week total.
  const facilityZone = () => { const configured = load().state.facilityProfile?.timezone; return validZone(configured) ? configured : 'UTC'; };
  function periodBounds(from, through) {
    const zone = facilityZone(), fmt = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
    function boundary(date, after) {
      let lo = Date.parse(date) - 86400000, hi = lo + 3 * 86400000;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2), local = fmt.format(mid);
        if (local < date || (after && local === date)) lo = mid + 1; else hi = mid;
      }
      return lo;
    }
    return { zone, start: boundary(from, false), end: boundary(through, true) };
  }
  const facilityDay = at => new Intl.DateTimeFormat('sv-SE', { timeZone: facilityZone(), year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
  const mondayOf = day => { const date = new Date(day + 'T12:00:00Z'); date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7)); return date.toISOString().slice(0, 10); };
  // One staff member's closed hours inside a facility period, clipped to the period edges.
  function staffHours(staffId, from, through) {
    const { start, end } = periodBounds(from, through);
    const rows = db.prepare('SELECT start,end FROM time_entries WHERE staffId=? AND end IS NOT NULL AND start<? AND end>?')
      .all(staffId, new Date(end).toISOString(), new Date(start).toISOString());
    let ms = 0;
    for (const row of rows) ms += Math.min(end, Date.parse(row.end)) - Math.max(start, Date.parse(row.start));
    return { from, through, entries: rows.length, hours: ms / 3600000 };
  }

  function handle(url, req, user, data) {
    const employeePath = url.pathname.startsWith('/api/employee/time-entries');
    const prefix = employeePath ? '/api/employee/time-entries' : '/api/management/time-entries';
    const route = url.pathname.slice(prefix.length);
    if (employeePath ? user.role !== 'employee' : !supervisor(user)) fail(403, employeePath ? 'Employee access required.' : 'Supervisor access required.');
    const staffId = employeePath ? portal.profile(user).id : null;
    const at = () => new Date(now()).toISOString();
    const actor = user.username;
    if (!employeePath && req.method==='GET' && route==='/recorded-hours') {
      const from=url.searchParams.get('from'), through=url.searchParams.get('through');
      if (![from,through].every(d=>instant(d+'T00:00:00.000Z')) || through<from || Date.parse(through)-Date.parse(from)>365*86400000)
        fail(400,'Select a pay period of 1 to 366 days.');
      const { zone, start, end } = periodBounds(from, through);
      const rows=db.prepare(`SELECT staffId,start,end FROM time_entries
        WHERE end IS NOT NULL AND start<? AND end>? ORDER BY staffId`)
        .all(new Date(end).toISOString(),new Date(start).toISOString());
      const totals=new Map();
      for(const r of rows){
        const elapsed=Math.min(end,Date.parse(r.end))-Math.max(start,Date.parse(r.start));
        totals.set(r.staffId,(totals.get(r.staffId)||0)+elapsed);
      }
      return {zone,rows:Array.from(totals,([staffId,ms])=>({staffId,hours:ms/3600000}))};
    }

    if (req.method === 'GET' && route === '') {
      const requestedStaff = staffId || url.searchParams.get('staffId');
      if (requestedStaff && requestedStaff.length > 120) fail(400, 'Invalid employee filter.');
      const before = url.searchParams.get('before');
      const beforeId = url.searchParams.get('beforeId');
      if ((before || beforeId) && (!instant(before) || !identifier(beforeId))) fail(400, 'Use both fields from a valid time-entry page cursor.');
      const pendingOnly = url.searchParams.get('pending');
      if (pendingOnly !== null && (employeePath || pendingOnly !== 'true')) fail(400, 'Only supervisors can request pending corrections.');
      const where = [requestedStaff && 'staffId=?', before && '(start<? OR (start=? AND id<?))', pendingOnly && 'pending=1'].filter(Boolean);
      const params = [...(requestedStaff ? [requestedStaff] : []), ...(before ? [before, before, beforeId] : [])];
      const rows = db.prepare(`SELECT id,staffId,start,end,zone,version,pending FROM time_entries ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY start DESC,id DESC LIMIT 51`).all(...params);
      const today = facilityDay(now());
      return { entries: rows.slice(0, 50).map(row => publicEntry(row)),
        ...(employeePath ? { week: staffHours(staffId, mondayOf(today), today) } : {}),
        next: rows.length === 51 ? { before: rows[49].start, beforeId: rows[49].id } : null };
    }

    if (employeePath && req.method === 'POST' && route === '/clock-in') {
      fields(data, []);
      return transaction(() => {
        const start = at(), id = randomUUID();
        if (active.get(staffId)) fail(409, 'Clock out of the open entry first.');
        checkOverlap(staffId, id, start, null);
        const configured = load().state.facilityProfile?.timezone;
        const zone = validZone(configured) ? configured : null;
        const history = JSON.stringify([{ type: 'clock-in', at: start, actor }]);
        insert.run(id, staffId, start, null, zone, 1, 0, history);
        audit(actor, 'Time entry: clock-in', null, { id, version: 1 });
        return publicEntry(get.get(id), true);
      });
    }

    const match = route.match(/^\/([a-zA-Z0-9._-]{1,120})(?:\/(clock-out|correction|review))?$/);
    if (!match) fail(404, 'Time-entry operation not found.');
    const [, id, action] = match;
    if (req.method === 'GET' && !action) return publicEntry(readEntry(id, staffId), true);
    if (req.method !== 'POST' || !action || (employeePath ? action === 'review' : action !== 'review')) fail(404, 'Time-entry operation not found.');

    return transaction(() => {
      const entry = readEntry(id, staffId), timestamp = at();
      if (!Number.isInteger(data.version) || data.version !== entry.version) fail(409, 'Time entry changed. Reload it before making changes.');
      if (action === 'clock-out') {
        fields(data, ['version']);
        if (entry.end || entry.pending || !validRange(entry.start, timestamp)) fail(409, 'Clock out requires an open entry without a pending correction and a later server time.');
        return append(entry, { type: 'clock-out', at: timestamp, actor }, { end: timestamp });
      }
      if (action === 'correction') {
        fields(data, ['version', 'start', 'end', 'note']);
        if (entry.pending) fail(409, 'A supervisor must review the pending correction first.');
        if (!validRange(data.start, data.end) || data.end > timestamp) fail(400, 'Provide real UTC start and end instants in order, ending no later than now.');
        if (data.start === entry.start && data.end === entry.end) fail(400, 'A correction must change the recorded times.');
        const reason = note(data.note);
        checkOverlap(entry.staffId, id, data.start, data.end);
        return append(entry, { type: 'correction-requested', at: timestamp, actor, start: data.start, end: data.end, note: reason }, { pending: 1 });
      }
      fields(data, ['version', 'decision', 'note']);
      if (!entry.pending) fail(409, 'No correction is awaiting review.');
      if (!['approve', 'reject'].includes(data.decision)) fail(400, 'Choose approve or reject.');
      const reason = note(data.note);
      if (data.decision === 'reject') return append(entry, { type: 'correction-rejected', at: timestamp, actor, note: reason }, { pending: 0 });
      const { start, end } = JSON.parse(entry.history).at(-1);
      checkOverlap(entry.staffId, id, start, end);
      return append(entry, { type: 'correction-approved', at: timestamp, actor, note: reason }, { start, end, pending: 0 });
    });
  }
  return { handle };
}

module.exports = { createTimeEntries, validateStored, overnight };
