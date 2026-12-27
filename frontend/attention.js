'use strict';
const AquaAttention={
 filters:null,
 reset(){this.filters=null;},
 async load(){
  const epoch=sessionEpoch,marker=++portalLoad,valid=()=>epoch===sessionEpoch&&marker===portalLoad&&location.hash==='#alerts',manager=isSupervisor(),existing=$('#alert-category');
  if(existing)this.filters={category:existing.value,read:$('#alert-read').value,severity:$('#alert-severity').value,search:$('#alert-search')?.value||''};
  $('#content').innerHTML=card(manager?'Action Required':'Alerts','<p role="status">Loading current authorized issues…</p>');
  try{const result=await api('/api/alerts');if(!valid())return;AquaPortal.alertRows=result.alerts;const filters=this.filters||{category:'All',read:'all',severity:'All',search:''},categories=[...new Set(result.alerts.map(a=>a.category))];if(!categories.includes(filters.category))filters.category='All';
   $('#content').innerHTML=card(manager?'Action Required':'Alerts Center',`<div class="attention-page"><p>${manager?'Unresolved operational issues, ranked by recorded urgency. Marking an issue read does not resolve the underlying work.':'Your assignments, offers, requests and authorized facility announcements.'} Alerts do not certify safety or compliance.</p>${manager?'<div class="toolbar"><button type="button" data-open-teams-preview>Preview Teams reminder</button></div>':''}<div class="attention-counts" id="attention-summary"></div><div class="toolbar attention-filters"><label>Category<select id="alert-category"><option>All</option>${categories.map(c=>`<option ${filters.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Show<select id="alert-read"><option value="all" ${filters.read==='all'?'selected':''}>All alerts</option><option value="unread" ${filters.read==='unread'?'selected':''}>Unread</option><option value="read" ${filters.read==='read'?'selected':''}>Read</option></select></label><label>Severity<select id="alert-severity">${['All','critical','warning','info'].map(s=>`<option ${filters.severity===s?'selected':''}>${s}</option>`).join('')}</select></label><label>Search<input id="alert-search" type="search" value="${esc(filters.search)}" placeholder="Issue, employee or category"></label><button type="button" data-attention-refresh>Refresh issues</button></div><div id="alert-list"></div></div>`);this.render();
  }catch(error){if(valid()){$('#content').innerHTML=card(manager?'Action Required':'Alerts',`<p role="alert">${esc(error.message)}</p><button type="button" data-attention-refresh>Retry current issues</button>`);notice(error.message);}}
 },
 render(){
  if(!$('#alert-list'))return;const all=AquaPortal.alertRows,search=($('#alert-search')?.value||'').trim().toLowerCase(),rows=all.filter(a=>($('#alert-category').value==='All'||a.category===$('#alert-category').value)&&($('#alert-severity').value==='All'||a.severity===$('#alert-severity').value)&&($('#alert-read').value==='all'||a.read===($('#alert-read').value==='read'))&&(!search||(a.title+' '+a.explanation+' '+a.category).toLowerCase().includes(search)));
  $('#attention-summary').innerHTML=[['critical','Critical',all.filter(a=>a.severity==='critical').length],['warning','Needs review',all.filter(a=>a.severity==='warning').length],['approval','Approval workflows',all.filter(a=>a.action==='approval').length],['unread','Unread',all.filter(a=>!a.read).length]].map(([kind,label,count])=>`<span class="attention-count ${kind}"><strong>${count}</strong> ${label}</span>`).join('');
  $('#alert-list').innerHTML=rows.map(a=>`<article class="alert-item ${esc(a.severity)}"><div class="attention-issue"><span class="attention-priority">${a.severity==='critical'?'! Critical':a.severity==='warning'?'△ Needs review':'• Information'} · ${esc(a.category)} · ${a.read?'Read':'Unread'}</span><a href="${esc(a.href)}" data-alert-record="${esc(a.recordId||'')}" data-alert-kind="${esc(a.recordKind||'')}" ${a.recommendationTarget?'data-alert-recommendation="'+esc(a.recommendationTarget)+'"':''}>${esc(a.title)}</a><p>${esc(a.explanation||'Review the associated saved record.')}</p><small>${esc(a.kind||'Action required')} · ${esc(a.timestampKind||'Recorded')} ${esc(AquaUX.time(a.timestamp))}</small></div>${!a.read?`<button type="button" data-portal-action="read-alert" data-id="${esc(a.id)}">Mark read</button>`:'<span class="muted">Read</span>'}</article>`).join('')||'<div class="attention-empty"><strong>No matching issues</strong><p>Change filters or refresh after saving operational records. An empty list does not verify facility safety or compliance.</p></div>';
 }
};
document.addEventListener('input',e=>{if(e.target.id==='alert-search')AquaAttention.render();});
document.addEventListener('click',e=>{if(e.target.closest('[data-attention-refresh]')&&user&&!busy)AquaAttention.load();});

function openTeamsReminderPreview(trigger) {
  if (!isSupervisor() || location.hash !== '#alerts' || $('#teams-reminder-preview')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'teams-reminder-preview';
  dialog.className = 'operations-sheet teams-reminder-preview';
  dialog.setAttribute('aria-labelledby', 'teams-reminder-title');
  dialog.innerHTML = `<header><h2 id="teams-reminder-title">Preview Teams reminder</h2><button type="button" data-teams-close>Close</button></header>
    <p>See what a generic reminder could look like when a supervisor follow-up is needed. AquaOps is not connected to Teams and will not send a message.</p>
    <form class="teams-reminder-form">
      <label><input type="checkbox" name="optedIn"><span>Allow this one-time preview</span></label>
      <button type="submit" disabled>Show preview</button>
    </form>
    <p data-teams-status role="status" aria-live="polite"></p>
    <section class="teams-reminder-card" aria-label="Example Teams card" data-teams-card hidden><h3>Example reminder</h3><p data-teams-text></p></section>`;
  $('#content').append(dialog);
  const form = dialog.querySelector('form');
  const optIn = form.elements.optedIn;
  const submit = form.querySelector('button');
  const status = dialog.querySelector('[data-teams-status]');
  const card = dialog.querySelector('[data-teams-card]');
  const message = dialog.querySelector('[data-teams-text]');
  let generation = 0, pending = false;
  const close = () => dialog.close();
  const clearCard = () => { card.hidden = true; message.textContent = ''; };
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => { generation++; dialog.remove(); if (trigger.isConnected) trigger.focus(); });
  dialog.querySelector('[data-teams-close]').addEventListener('click', close);
  optIn.addEventListener('change', () => {
    generation++;
    clearCard();
    status.textContent = optIn.checked ? '' : 'Preview off. Nothing was sent.';
    submit.disabled = pending || !optIn.checked;
  });
  form.addEventListener('submit', async event => {
    event.preventDefault(); event.stopPropagation();
    if (!optIn.checked || pending) return;
    const ticket = ++generation;
    pending = true; submit.disabled = true;
    clearCard(); status.textContent = 'Checking for a supervisor follow-up…';
    const active = () => dialog.open && dialog.isConnected && ticket === generation;
    try {
      const result = await api('/api/management/teams-alerts/preview', 'POST', { optedIn: true });
      if (!active()) return;
      if (result.mode !== 'preview') throw Error('AquaOps could not read the preview response.');
      if (result.status === 'no-follow-up') { status.textContent = 'No eligible supervisor follow-up. Nothing was sent.'; return; }
      if (result.status !== 'ready') throw Error('AquaOps could not generate a preview.');
      const block = result.message?.attachments?.[0]?.content?.body?.[0];
      if (block?.type !== 'TextBlock' || typeof block.text !== 'string') throw Error('AquaOps could not read the reminder text.');
      message.textContent = block.text;
      card.hidden = false;
      status.textContent = 'Preview only. Nothing was sent.';
    } catch (error) {
      if (active()) status.textContent = `${error.message} Nothing was sent.`;
    } finally {
      pending = false;
      if (dialog.isConnected) submit.disabled = !optIn.checked;
    }
  });
  dialog.showModal();
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-open-teams-preview]');
  if (trigger) openTeamsReminderPreview(trigger);
});
