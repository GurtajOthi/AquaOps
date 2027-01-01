'use strict';

function openTimeEntries(trigger) {
  const employee = user?.role === 'employee';
  if ((!employee && !isSupervisor()) || document.getElementById('time-entry-sheet')) return;
  const root = employee ? '/api/employee/time-entries' : '/api/management/time-entries';
  const title = employee ? 'My time entries' : 'Review time entries';
  const names = new Map(state.staff.map(person => [person.id, person.name]));
  const dialog = document.createElement('dialog');
  dialog.id = 'time-entry-sheet';
  dialog.className = 'operations-sheet time-entry-sheet';
  dialog.setAttribute('aria-labelledby', 'time-entry-title');
  dialog.innerHTML = `<header><h2 id="time-entry-title">${title}</h2><button type="button" data-time-close>Close</button></header>
    <p>Recorded punches and reviewed corrections. These records are not payroll totals.</p>
    <div class="time-entry-toolbar" data-time-toolbar></div>
    <p data-time-status role="status" aria-live="polite"></p>
    <div data-time-content></div>`;
  document.querySelector('#content').append(dialog);
  dialog.addEventListener('cancel', event => { event.preventDefault(); if (!writing) dialog.close(); });
  dialog.addEventListener('close', () => { dialog.remove(); if (trigger.isConnected) trigger.focus(); });
  const close = dialog.querySelector('[data-time-close]');
  close.addEventListener('click', () => { if (!writing) dialog.close(); });
  const content = dialog.querySelector('[data-time-content]');
  const toolbar = dialog.querySelector('[data-time-toolbar]');
  const facilityDay=()=>AquaFormat.day(Date.now(),{zone:AquaFormat.timeZone})||today();
  const mondayOf=day=>{const date=new Date(day+'T12:00');date.setDate(date.getDate()-((date.getDay()+6)%7));return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;};
  // An employee checking their own hours before payday: closed entries only, from this week's Monday.
  const weekSoFar=(entries)=>{
    const today=facilityDay(),monday=mondayOf(today);
    const closed=entries.filter(entry=>entry.end&&AquaFormat.day(entry.start,{zone:entry.zone||AquaFormat.timeZone})>=monday&&AquaFormat.day(entry.start,{zone:entry.zone||AquaFormat.timeZone})<=today);
    const hours=closed.reduce((total,entry)=>total+(Date.parse(entry.end)-Date.parse(entry.start))/3600000,0);
    return `<p class="time-entry-week"><strong>${hours.toFixed(2)} hours recorded this week</strong> · ${closed.length} closed entr${closed.length===1?'y':'ies'} since ${esc(monday)}. Recorded hours, not payable hours.</p>`;
  };
  if(!employee){
    const period=document.createElement('div');
    period.className='toolbar';
    period.innerHTML='<label>Pay period start<input type="date" required></label><label>Through (inclusive)<input type="date" required></label><button type="button" data-time-review>Review recorded hours</button><button type="button" data-time-export>Export recorded hours CSV</button><small>Closed punches only, with approved changes. Facility dates (UTC if unset). Excludes open entries. Reviewing shows the same rows the CSV contains.</small>';
    dialog.querySelector('header').after(period);
    const reviewed=document.createElement('div');
    reviewed.className='time-entry-reviewed';
    reviewed.hidden=true;
    period.after(reviewed);
    const [fromField,throughField]=Array.from(period.querySelectorAll('input'));
    // A pay period is normally this week so far, not an empty form the supervisor has to type twice.
    fromField.value=mondayOf(facilityDay());
    throughField.value=facilityDay();
    for(const field of [fromField,throughField])field.addEventListener('change',()=>{reviewed.hidden=true;reviewed.innerHTML='';});
    const readPeriod=async(download)=>{
      const from=fromField.value,through=throughField.value;
      if(!from||!through){status.textContent='Choose both pay period dates.';return;}
      if(through<from){status.textContent='The pay period must end on or after the day it starts.';return;}
      const result=await api(root+'/recorded-hours?'+new URLSearchParams({from,through}));
      if(!activeDialog())return;
      const hours=result.rows.reduce((total,row)=>total+row.hours,0);
      reviewed.hidden=false;
      reviewed.innerHTML=`<h4>Recorded hours · ${esc(from)} to ${esc(through)}</h4>
        <p>${result.rows.length} employee${result.rows.length===1?'':'s'} with closed punches · ${hours.toFixed(2)} hours in total · ${esc(result.zone)}</p>
        ${result.rows.length?table(['Staff member','Recorded hours'],result.rows.map(row=>`<tr><td>${esc(names.get(row.staffId)||'Former employee')}</td><td>${row.hours.toFixed(2)}</td></tr>`)):'<p>No closed punches fall inside this pay period.</p>'}
        <p class="muted">These are recorded hours, not payable hours: no rounding, breaks or overtime. Approving a correction changes them.</p>`;
      if(!download){status.textContent='Reviewed recorded hours for '+from+' to '+through+'.';return;}
      exportCsv('recorded-hours-'+from+'-'+through+'.csv',
        ['Staff ID','Staff member','From','Through','Time zone','Recorded hours'],
        result.rows.map(r=>[r.staffId,names.get(r.staffId)||'Former employee',from,through,result.zone,r.hours.toFixed(4)]));
      status.textContent=result.rows.length+' recorded hours rows exported.';
    };
    period.querySelector('[data-time-review]').onclick=()=>operate(()=>readPeriod(false),'Reading recorded hours…');
    period.querySelector('[data-time-export]').onclick=()=>operate(()=>readPeriod(true),'Preparing recorded hours…');
  }
  const status = dialog.querySelector('[data-time-status]');
  const activeDialog = () => dialog.open && dialog.isConnected;
  const timestamp = (value, zone) => value ? AquaFormat.instant(value, { zone: zone || 'UTC' }) : 'Not clocked out';
  const titleFor = entry => employee ? timestamp(entry.start, entry.zone) : `${names.get(entry.staffId) || 'Former or unavailable employee'} | ${timestamp(entry.start, entry.zone)}`;
  const entryState = entry => entry.pendingCorrection ? 'Correction awaiting review' : entry.end ? 'Clocked out' : 'Clocked in';
  const subtitles = entry => `${entryState(entry)}${entry.overnight ? ' · Overnight' : ''}`;
  const noteField = label => `<label>${label}<textarea name="note" maxlength="800" required rows="3"></textarea></label>`;
  const eventName = type => ({ 'clock-in': 'Clocked in', 'clock-out': 'Clocked out', 'correction-requested': 'Correction requested',
    'correction-approved': 'Correction approved', 'correction-rejected': 'Correction rejected' })[type] || 'Recorded update';
  let filterPending = false, next = null, current = null, openEntry = null, pending = false, writing = false, focusTarget = null;

  async function operate(task, progress, { allowRetry = false, write = false } = {}) {
    if (pending || !activeDialog()) return;
    pending = true; writing = write; close.disabled = write;
    status.textContent = progress;
    content.inert = toolbar.inert = true;
    try { await task(); }
    catch (error) {
      if (!activeDialog()) return;
      status.textContent = error.status === 409 ? `${error.message} Reload the entry before retrying if it changed.` : error.message;
      if (allowRetry) content.innerHTML = '<button type="button" data-time-reload>Try again</button>';
    } finally {
      pending = false; writing = false; close.disabled = false; content.inert = toolbar.inert = false;
      if (focusTarget?.isConnected && activeDialog()) focusTarget.focus();
      focusTarget = null;
    }
  }

  const listItem = entry => `<li class="time-entry-item"><div><strong>${esc(titleFor(entry))}</strong><p>${esc(subtitles(entry))}</p></div><button type="button" data-time-id="${esc(entry.id)}" aria-label="${esc('View entry: ' + titleFor(entry))}">View entry</button></li>`;
  function listToolbar() {
    toolbar.innerHTML = employee ? (openEntry ? `<strong>${esc(openEntry.pendingCorrection ? 'Open entry awaiting review' : 'You are clocked in')}</strong>` : '<button type="button" data-time-clock-in>Clock in now</button>')
      : `<label><input type="checkbox" data-time-pending ${filterPending ? 'checked' : ''}> Pending corrections only</label>`;
  }
  async function list({ append = false, message = '' } = {}) {
    const query = new URLSearchParams();
    if (filterPending) query.set('pending', 'true');
    if (append && next) for (const [key, value] of Object.entries(next)) query.set(key, value);
    const page = await api(`${root}?${query}`);
    if (!activeDialog()) return;
    current = null;
    next = page.next;
    if (!append) {
      openEntry = employee ? page.entries.find(entry => !entry.end) : null;
      listToolbar();
      if(employee) toolbar.insertAdjacentHTML('beforeend', weekSoFar(page.entries));
      content.innerHTML = `<h3 tabindex="-1">${filterPending ? 'Pending corrections' : 'Recorded entries'}</h3><ul class="time-entry-list"></ul>${page.entries.length ? '' : '<p>No entries to show.</p>'}`;
    }
    content.querySelector('ul').insertAdjacentHTML('beforeend', page.entries.map(listItem).join(''));
    content.querySelector('[data-time-next]')?.remove();
    if (next) content.insertAdjacentHTML('beforeend', '<button type="button" data-time-next>Show older entries</button>');
    status.textContent = message || (append ? 'Older entries loaded.' : '');
  }
  async function detail(id, message = '') {
    const entry = await api(`${root}/${encodeURIComponent(id)}`);
    renderDetail(entry, message);
  }
  function renderDetail(entry, message) {
    if (!activeDialog()) return;
    current = entry;
    toolbar.innerHTML = '<button type="button" data-time-back>Back to entries</button><button type="button" data-time-reload>Reload entry</button>';
    const action = employee ? `<div class="time-entry-toolbar">${!entry.end && !entry.pendingCorrection ? '<button type="button" data-time-clock-out>Clock out now</button>' : ''}</div>
      ${!entry.pendingCorrection ? `<details><summary>Request a correction</summary><form class="time-entry-form" data-time-form="correction">
        <p>Use UTC below. The times shown on the entry use its recorded facility zone when available.</p>
        <label>Proposed start (UTC)<input name="start" type="datetime-local" step="1" value="${esc(entry.start.slice(0,19))}" required></label>
        <label>Proposed end (UTC)<input name="end" type="datetime-local" step="1" ${entry.end ? `value="${esc(entry.end.slice(0,19))}"` : ''} required></label>
        ${noteField('Reason for correction')}<button type="submit">Send for review</button></form></details>` : '<p>Your recorded times stay the same until a supervisor approves your correction.</p>'}`
      : entry.pendingCorrection ? `<form class="time-entry-form" data-time-form="review"><label>Decision<select name="decision" required><option value="">Choose a decision</option><option value="approve">Approve correction</option><option value="reject">Reject correction</option></select></label>${noteField('Reason for decision')}<button type="submit">Record decision</button></form>` : '';
    content.innerHTML = `<h3 tabindex="-1">${esc(titleFor(entry))}</h3><p>${esc(subtitles(entry))}</p>
      <dl class="time-entry-summary"><dt>Effective clock-in</dt><dd>${esc(timestamp(entry.start, entry.zone))}</dd><dt>Effective clock-out</dt><dd>${esc(timestamp(entry.end, entry.zone))}</dd></dl>
      <h4>History</h4><ol class="time-entry-list">${entry.history.map(e => `<li class="time-entry-item"><div><strong>${esc(eventName(e.type))}</strong><p>${esc(timestamp(e.at, entry.zone))} · ${esc(e.actor)}</p>${e.start ? `<p>Proposed: ${esc(timestamp(e.start, entry.zone))} to ${esc(timestamp(e.end, entry.zone))}</p>` : ''}${e.note ? `<p>${esc(e.note)}</p>` : ''}</div></li>`).join('')}</ol>${action}`;
    status.textContent = message;
    focusTarget = content.querySelector('h3');
  }

  dialog.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || pending) return;
    if (button.dataset.timeId) operate(() => detail(button.dataset.timeId), 'Loading entry…');
    else if (button.hasAttribute('data-time-back')) operate(() => list(), 'Loading entries…');
    else if (button.hasAttribute('data-time-next')) operate(() => list({ append: true }), 'Loading older entries…');
    else if (button.hasAttribute('data-time-reload')) operate(() => current ? detail(current.id) : list(), 'Loading saved entries…', { allowRetry: !current });
    else if (employee && button.hasAttribute('data-time-clock-in')) operate(async () => {
      const entry = await api(`${root}/clock-in`, 'POST', {});
      renderDetail(entry, 'Clock-in recorded.');
    }, 'Recording clock-in…', { write: true });
    else if (employee && current && button.hasAttribute('data-time-clock-out')) operate(async () => {
      const entry = await api(`${root}/${encodeURIComponent(current.id)}/clock-out`, 'POST', { version: current.version });
      renderDetail(entry, 'Clock-out recorded.');
    }, 'Recording clock-out…', { write: true });
  });
  dialog.addEventListener('change', event => {
    if (!employee && event.target.matches('[data-time-pending]')) {
      filterPending = event.target.checked;
      operate(() => list(), 'Loading entries…', { allowRetry: true });
    }
  });
  dialog.addEventListener('submit', event => {
    const kind = event.target.dataset.timeForm;
    if (!kind) return;
    event.preventDefault();
    event.stopPropagation();
    if (!current || (employee ? kind !== 'correction' : kind !== 'review')) return;
    const form = new FormData(event.target);
    const toUtc = (value, existing) => {
      const timestamp = new Date(value + 'Z').toISOString();
      return existing?.slice(0,19) === timestamp.slice(0,19) ? existing : timestamp;
    };
    operate(async () => {
      const payload = { version: current.version, note: form.get('note') };
      if (employee) { payload.start = toUtc(form.get('start'), current.start); payload.end = toUtc(form.get('end'), current.end); }
      else payload.decision = form.get('decision');
      const entry = await api(`${root}/${encodeURIComponent(current.id)}/${kind}`, 'POST', payload);
      renderDetail(entry, employee ? 'Correction submitted for supervisor review.' : 'Decision recorded.');
    }, employee ? 'Submitting correction…' : 'Recording decision…', { write: true });
  });
  dialog.showModal();
  operate(() => list(), 'Loading recorded entries…', { allowRetry: true });
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-open-time-entries]');
  if (trigger) openTimeEntries(trigger);
});
