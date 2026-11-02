'use strict';
/* Progressive disclosure around existing forms, records and authorization. */
const AquaSimplicity={
 trigger:null,
 reset(){this.trigger=null;document.querySelector('#chemistry-entry')?.remove();},
 recent(rows,timestamp,limit=5){const value=r=>{const n=timestamp(r);return Number.isFinite(n)?n:-Infinity;};return [...rows].sort((a,b)=>value(b)-value(a)).slice(0,limit);},
 certifications(){
  const rows=M.currentQualifications(state).filter(q=>state.staff.find(p=>p.id===q.staffId)?.status!=='Inactive'&&(Date.parse(q.expiry)-Date.parse(today()))/86400000<=30).sort((a,b)=>a.expiry.localeCompare(b.expiry));
  return `<p class="simple-summary"><strong>${rows.length}</strong> credentials need review${rows.length?' · '+rows.filter(q=>q.expiry<today()).length+' expired':''}</p>${rows.slice(0,3).map(q=>`<div class="simple-reminder certification-reminder"><div><a href="#staff" data-alert-kind="qualifications" data-alert-record="${esc(q.id)}">${esc(state.staff.find(p=>p.id===q.staffId)?.name)} · ${esc(q.name)}</a><small>${q.expiry<today()?'Expired':'Expires'} ${esc(AquaFormat.date(q.expiry))} · ${esc(q.verificationStatus||'Recorded, unverified')}</small></div>${isSupervisor()?`<button type="button" data-ux-reminder="${esc(q.id)}">Send Reminder</button>`:''}</div>`).join('')}<a href="#staff" data-quick-target="qualifications">Review all certifications →</a>`;
 },
 inspections(){const failures=state.inspections.flatMap(i=>i.results).filter(r=>r.result==='Fail'&&state.tasks.find(t=>t.id===r.taskId)?.status!=='Completed').length,due=state.templates.filter(t=>t.nextDue<=today()).length;return `<p class="simple-summary">${state.inspections.length?'<strong>'+failures+'</strong> unresolved corrective actions':'No inspection recorded'} · ${due} checklists due</p><p class="muted">Completed work may still require supervisor verification; review linked evidence.</p><a href="#inspections">Review inspections & corrective work →</a>`;},
 openChemistry(trigger,{edit=false}={}){
  if(!user||!canWrite('chemistry'))throw Error('Chemistry recording is not authorized for this account.');
  edit=edit||editing?.kind==='chemistry';const existing=document.querySelector('#chemistry-entry');if(existing){existing.querySelector('input')?.focus();return;}
  this.trigger=trigger||document.activeElement;
  document.querySelector('#content').insertAdjacentHTML('beforeend',`<dialog id="chemistry-entry" class="operations-sheet chemistry-entry" aria-labelledby="chemistry-entry-title"><header><div><h2 id="chemistry-entry-title">${edit?'Edit Chemistry Reading':'Record Chemistry Reading'}</h2><p>Facility measurements · saved with your account and timestamp</p></div><button type="button" data-close-chemistry aria-label="Close chemistry entry">×</button></header><p class="muted">Record measured values using approved procedures. Configured thresholds are review prompts, not proof of safety.</p>${form('chemistry','+ Save Chemistry Reading')}</dialog>`);
  const d=document.querySelector('#chemistry-entry'),f=d.querySelector('form'),optional=[...f.querySelectorAll('label')].filter(l=>l.querySelector('[name="measuredAt"]'));
  if(optional.length){const details=document.createElement('details');details.className='simple-optional';details.innerHTML='<summary>Backdated measurement time (optional)</summary>';for(const label of optional)details.append(label);details.open=edit&&optional.some(l=>l.querySelector('input,textarea')?.value);f.querySelector(':scope > .toolbar')?.before(details);if(!details.isConnected)f.append(details);}
  const close=()=>{if(formHasChanges(f)&&!confirm('Discard the unfinished chemistry reading?'))return;d.close();d.remove();if(editing?.kind==='chemistry')editing=null;if(this.trigger?.isConnected)this.trigger.focus();else document.querySelector('[data-record-reading]')?.focus();this.trigger=null;};
  d.querySelector('[data-close-chemistry]').onclick=close;d.addEventListener('cancel',e=>{e.preventDefault();close();});d.showModal();f.querySelector('input:not([type=hidden])')?.focus();
 },
 focusHistory(kind){const selector=kind==='inspections'?'[data-inspection]':'[data-record-list="'+kind+'"]',epoch=sessionEpoch,focus=()=>{if(epoch!==sessionEpoch)return false;const target=document.querySelector(selector);if(!target)return false;target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'});return true;};if(focus())return;const observer=new MutationObserver(()=>{if(focus())observer.disconnect();});observer.observe(document.querySelector('#content'),{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),5000);},
 afterChemistrySave(){this.trigger=null;document.querySelector('[data-record-reading]')?.focus();}
};
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest('[data-record-reading]');if(!b)return;e.preventDefault();try{AquaSimplicity.openChemistry(b);}catch(error){notice(error.message);}});
if(typeof module!=='undefined'&&module.exports)module.exports={recent:AquaSimplicity.recent};

if(typeof document!=='undefined')document.addEventListener('click',e=>{const history=e.target.closest('[data-simplicity-history]');if(history)AquaSimplicity.focusHistory(history.dataset.simplicityHistory);const quick=e.target.closest('#quick-actions a[data-quick-target="chemistry"]');if(!quick||!canWrite('chemistry'))return;e.preventDefault();e.stopImmediatePropagation();AquaMenus.closeAll();try{AquaSimplicity.openChemistry(document.querySelector('#quick-actions>summary'));}catch(error){notice(error.message);}},true);
