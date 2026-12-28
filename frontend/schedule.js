'use strict';
const AquaSchedule={
  filters:null,events:[],requests:[],drafts:[],tones:new Map(),pixelsPerMinute:0.8,
  reset(){this.filters=null;this.events=[];this.requests=[];this.drafts=[];this.tones.clear();},
  tone(area){return this.tones.get(area)??AquaCalendarModel.areaTone(area);},
  async load(){
    const marker=++portalLoad,epoch=sessionEpoch,valid=()=>marker===portalLoad&&epoch===sessionEpoch&&isSupervisor()&&location.hash==='#schedule';
    $('#content').innerHTML=card('Team Schedule','<p role="status">Loading the latest assignments and staffing requirements…</p>');
    try{
      await refresh();const team=await api('/api/management'),planning=await api('/api/scheduling');if(!valid())return;this.drafts=planning.drafts.filter(d=>d.status==='Draft');
      this.requests=team.requests;const f=this.filters||{date:today(),mode:'Week',staff:'',area:''};this.filters=f;
      const areas=[...new Set([...(state.facilityConfig?.areas||[]),...[...state.shifts,...state.coverage,...this.drafts.flatMap(d=>d.rows)].map(s=>s.location)])].sort((a,b)=>a.localeCompare(b));
      this.tones=new Map();const used=new Set();for(const area of areas){let tone=AquaCalendarModel.areaTone(area);if(used.size<8)while(used.has(tone))tone=(tone+1)%8;used.add(tone);this.tones.set(area,tone);}
      if(!state.staff.some(p=>p.id===f.staff))f.staff='';if(!areas.includes(f.area))f.area='';
      $('#content').innerHTML=`<section class="card schedule-page"><header class="schedule-title"><div><p class="schedule-eyebrow">AQUAOPS · STAFFING</p><h2>Team Schedule</h2><p class="muted">Assignments, coverage gaps and replacement requests in one calendar.</p></div><button type="button" class="schedule-create" data-recurring-mode="new">+ Add Shift</button></header><div class="schedule-draft-actions"><button type="button" data-recurring-mode="new">↻ Recurring shifts</button><button type="button" data-recurring-mode="copy">Copy Week</button><button type="button" data-recurring-mode="templates">Apply Template</button><button type="button" data-recurring-mode="drafts">Review Draft Schedule</button><button type="button" data-open-rotation-preview>Preview rotations and breaks</button><button type="button" data-open-time-entries>Review time entries</button></div><div class="schedule-toolbar"><div class="schedule-navigation"><button type="button" data-schedule-nav="previous" aria-label="Previous week">‹</button><button type="button" data-schedule-nav="today">Today</button><button type="button" data-schedule-nav="next" aria-label="Next week">›</button><h3 id="schedule-range-title"></h3></div><label class="schedule-view-label">View<select id="team-schedule-view"><option ${f.mode==='Week'?'selected':''}>Week</option><option ${f.mode==='Day'?'selected':''}>Day</option></select></label></div><div class="schedule-filters"><label>Date<input id="team-schedule-date" type="date" value="${esc(f.date)}"></label><label>Employee<select id="team-schedule-staff"><option value="">All employees</option>${state.staff.map(p=>`<option value="${esc(p.id)}" ${f.staff===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><label>Area<select id="team-schedule-area"><option value="">All areas</option>${areas.map(a=>`<option value="${esc(a)}" ${f.area===a?'selected':''}>${esc(a)}</option>`).join('')}</select></label><button type="button" data-portal-action="schedule-export">Export displayed schedule CSV</button><button type="button" data-schedule-refresh>Refresh schedule</button></div><details class="schedule-urgency"><summary>Coverage urgency settings</summary><p>Red marks unfilled coverage; orange means offers or approvals are pending, not that coverage is filled. Active gaps are always critical. The starting-soon window is configurable; its default is 120 minutes and is not a staffing or safety rule.</p><form data-kind="portal-coverage-policy" class="editor"><label>Critical within (minutes; 0 = active gaps only)<input name="criticalWithinMinutes" type="number" min="0" max="10080" step="1" required value="${AquaCoverageStatus.policy(state).criticalWithinMinutes}"></label><button type="submit">Save coverage urgency</button></form></details><div id="schedule-legend" class="schedule-legend" aria-label="Pool area and event status legend"></div><p id="schedule-context" class="schedule-context"></p><div id="schedule-coverage-actions" class="schedule-coverage-actions" aria-label="Coverage in the displayed period"></div><div id="team-schedule-grid"></div><p class="schedule-links"><a href="#recommendations">Intelligent Shift Recommendations →</a><a href="#staff">Manage availability, qualifications and coverage requirements →</a></p><p class="muted">${esc(AquaFormat.scheduleContext())} Scheduled shifts do not confirm attendance or safe staffing. Scroll the grid for all 24 hours; use Day view or the agenda for dense schedules.</p></section><dialog id="schedule-detail" class="schedule-dialog" aria-labelledby="schedule-detail-title"></dialog><div id="schedule-event-preview" class="schedule-event-preview" role="tooltip" hidden></div>`;
      this.render(true);
    }catch(error){if(valid()){$('#content').innerHTML=card('Team Schedule',`<div class="schedule-load-error" role="alert"><h3>Unable to load the schedule</h3><p>${esc(error.message)}</p><button type="button" data-schedule-refresh>Retry schedule</button></div>`);notice(error.message);}}
  },
  render(initial=false){
    const C=AquaCalendarModel,root=$('#team-schedule-grid');if(!root||!isSupervisor())return;
    try{
      const f={date:$('#team-schedule-date').value,mode:$('#team-schedule-view').value,staff:$('#team-schedule-staff').value,area:$('#team-schedule-area').value},r=C.range(f.date,f.mode),start=r.first+'T00:00',end=r.end+'T00:00';this.filters=f;
      const oldScroll=$('.schedule-scroll'),scroll=oldScroll?{top:oldScroll.scrollTop,left:oldScroll.scrollLeft}:null;
      const shifts=state.shifts.filter(s=>s.start<end&&s.end>start&&(!f.staff||s.staffId===f.staff)&&(!f.area||s.location===f.area)).sort((a,b)=>a.start.localeCompare(b.start)||a.id.localeCompare(b.id));AquaPortal.scheduleRows=shifts;
      const events=shifts.map(s=>({key:'shift:'+s.id,kind:'shift',id:s.id,staffId:s.staffId,start:s.start,end:s.end,location:s.location,recurring:s.recurring===true,name:state.staff.find(p=>p.id===s.staffId)?.name||'Former employee',issues:M.schedulingIssues(state,s.staffId,s),request:(this.requests||[]).find(q=>q.kind==='Coverage'&&q.status==='Pending'&&q.targetId===s.id&&q.staffId===s.staffId)}));
      for(const event of events){event.approved=state.assignments.some(a=>a.shiftId===event.id&&a.staffId===event.staffId);if(event.request)event.coverageState=AquaCoverageStatus.assess(state.shifts.find(s=>s.id===event.id),this.requests,AquaCoverageStatus.policy(state),Date.now(),{sourceId:event.request.id});}
      // Gap warnings remain facility-level while an employee filter is selected; never imply they belong to that employee.
      const gapRules=state.coverage.filter(c=>c.start<end&&c.end>start&&(!f.area||c.location===f.area));
      for(const rule of gapRules){let merged=[];for(const gap of M.coverageGaps(state,rule)){const previous=merged.at(-1);if(previous&&previous.end===gap.start&&previous.missing===gap.missing&&previous.assigned===gap.assigned)previous.end=gap.end;else merged.push({...gap});}for(const [i,gap]of merged.entries())events.push({key:'gap:'+rule.id+':'+i,kind:'gap',id:rule.id,start:gap.start,end:gap.end,location:rule.location,name:'Needs coverage',position:rule.position||'',missing:gap.missing,issues:[],coverageState:AquaCoverageStatus.assess(rule,this.requests,AquaCoverageStatus.policy(state),Date.now(),{interval:gap})});}
      for(const d of this.drafts)for(const row of d.rows)if(row.disposition!=='Skip'&&row.start<end&&row.end>start&&(!f.staff||row.staffId===f.staff)&&(!f.area||row.location===f.area))events.push({key:'draft:'+d.id+':'+row.key,kind:'draft',id:d.id,start:row.start,end:row.end,location:row.location,name:'Draft · '+(state.staff.find(p=>p.id===row.staffId)?.name||row.position),issues:[],disposition:row.disposition});
      this.events=events;$('#schedule-range-title').textContent=AquaFormat.date(r.first)+(r.dates.length>1?' – '+AquaFormat.date(r.last):'');
      $('[data-schedule-nav="previous"]').setAttribute('aria-label',f.mode==='Day'?'Previous day':'Previous week');$('[data-schedule-nav="next"]').setAttribute('aria-label',f.mode==='Day'?'Next day':'Next week');
      const areas=[...new Set([...state.shifts,...state.coverage].map(s=>s.location))].filter(a=>!f.area||a===f.area).sort((a,b)=>a.localeCompare(b));
      $('#schedule-legend').innerHTML=areas.map(a=>`<span class="schedule-legend-area area-tone-${this.tone(a)}"><i aria-hidden="true"></i>${esc(a)}</span>`).join('')+'<span class="schedule-status draft">Draft — manager only</span><span class="schedule-status published">Published</span><span class="schedule-legend-gap">⚠ Unfilled / critical coverage</span><span class="schedule-legend-pending">◷ Offer / approval pending</span><span class="schedule-legend-resolved">✓ Approved replacement</span><span>! Review assignment</span>';
      const gapCount=events.filter(e=>e.kind==='gap').length;$('#schedule-context').textContent=`${shifts.length} assignments · ${gapCount} gap intervals${f.staff?' · Gaps are facility-wide, not limited to this employee':''}. Drafts are visible to managers only. CSV exports unique published shifts. ${!events.length?'No saved assignments or uncovered requirements match these filters.':''}`;
      const actionGaps=events.filter(e=>e.kind==='gap'&&Date.parse(e.end)>Date.now()).sort((a,b)=>Number(b.coverageState.critical)-Number(a.coverageState.critical)||a.start.localeCompare(b.start)),gapTargets=[...actionGaps.reduce((map,e)=>map.has(e.id)?map:map.set(e.id,e),new Map()).values()];$('#schedule-coverage-actions').innerHTML=gapTargets.length?`<strong>${gapTargets.length} staffing requirements need coverage</strong><span>${actionGaps.length} active / upcoming uncovered intervals in this view${f.staff?' · facility-wide':''}</span><div>${gapTargets.slice(0,3).map(e=>`<a href="#recommendations" data-recommendation-target="coverage:${esc(e.id)}">${esc(e.location)} · ${esc(AquaFormat.dateTime(e.start))} → Find replacements</a>`).join('')}${gapTargets.length>3?'<a href="#recommendations">Review all coverage periods →</a>':''}</div>`:'<span>No active or upcoming uncovered requirements in this view. Historical intervals remain in the calendar; this is not staffing certification.</span>';
      const days=r.dates.map(date=>{const dst=C.transitions(date),segments=C.layout(events.flatMap(e=>C.split(e,[date])));return {date,dst,segments};});
      root.innerHTML=`${!events.length?'<div class="schedule-empty"><strong>No shifts or coverage gaps in this period</strong><p>Try another week or clear the employee/area filters. Existing records are preserved.</p><a href="#staff" data-quick-target="shifts">Assign a shift →</a></div>':''}${AquaTimeGrid.html(days,f.mode,s=>this.block(s))}<details class="schedule-agenda"><summary>Accessible agenda · ${shifts.length} assignments and ${gapCount} gap intervals</summary>${this.agenda(events)}</details>`;
      AquaTimeGrid.paint(root,days,f.mode,this.pixelsPerMinute);
      this.updateNow();const viewport=$('.schedule-scroll');if(scroll&&!initial){viewport.scrollTop=scroll.top;viewport.scrollLeft=scroll.left;}else{const earliest=Math.min(480,...days.flatMap(d=>d.segments.map(s=>s.startMinute)));viewport.scrollTop=Math.max(0,(earliest-60)*this.pixelsPerMinute);}
    }catch(error){AquaPortal.scheduleRows=[];this.events=[];root.innerHTML=`<div class="schedule-load-error" role="alert"><p>${esc(error.message)}</p><p>Choose a valid date or refresh to retry. No schedule records were changed.</p><button type="button" data-schedule-refresh>Refresh schedule</button></div>`;}
  },
  formatTime(value){return AquaFormat.time(value);},
  block(s){
    if(s.kind==='draft')return `<button type="button" class="schedule-event calendar-draft" data-event-key="${esc(s.key)}" data-schedule-event="${esc(s.key)}" aria-label="${esc(s.name+' '+s.start+' '+s.end+' '+s.location+' '+s.disposition+' — not published. Review draft.')}"><strong>${esc(s.name)}</strong><span>${esc(AquaFormat.time(s.start)+' – '+AquaFormat.time(s.end))}</span><span>${esc(s.location)}</span><small>Draft · ${esc(s.disposition)}</small></button>`;
    const C=AquaCalendarModel,review=C.timeReview(s),gap=s.kind==='gap',coverage=s.coverageState,label=gap?coverage.label+' · '+s.missing+' '+(s.position?s.position+' ':'')+'unfilled':(s.recurring?'↻ ':'')+s.name,status=gap?'⚠ '+coverage.label:s.request?coverage?.tone==='orange'?'◷ '+coverage.label:'↗ Coverage requested':s.issues.length||review.warnings.length?'! Review assignment':s.approved?'✓ Approved replacement':s.recurring?'↻ Recurring · Published':'Published',full=label+'. '+s.location+'. '+s.start+' to '+s.end+'. '+status+'. '+[...s.issues,...review.warnings].join('; ')+(coverage?' '+coverage.reason:'')+(gap?' Open Intelligent Shift Recommendations.':' Open shift details.'),parts=s.name.split(' '),compact=gap?'⚠ '+s.missing+' unfilled':parts[0]+(parts.length>1?' '+parts.at(-1)[0]+'.':''),initials=gap?'⚠ '+s.missing:parts.map(p=>p[0]).slice(0,2).join('');
    return `<button type="button" class="schedule-event ${gap?'coverage-gap coverage-'+coverage.status:'calendar-shift area-tone-'+this.tone(s.location)} ${s.endMinute-s.startMinute<45?'short-event':''} ${s.issues.length||review.warnings.length?'needs-review':''}" data-event-key="${esc(s.key)}" data-schedule-event="${esc(s.key)}" data-coverage-state="${esc(gap?coverage.status:s.approved?'resolved':coverage?.status||'assigned')}" aria-label="${esc(full)}" title="${esc(full)}"><strong class="event-full">${s.continuedBefore?'← ':''}${esc(label)}${s.continuedAfter?' →':''}</strong><strong class="event-compact" aria-hidden="true">${s.continuedBefore?'← ':''}${esc(compact)}${s.continuedAfter?' →':''}</strong><strong class="event-initials" aria-hidden="true">${s.continuedBefore?'←':''}${esc(initials)}${s.continuedAfter?'→':''}</strong><span class="event-time-full">${esc(this.formatTime(s.start))} – ${esc(this.formatTime(s.end))}${s.start.slice(0,10)!==s.end.slice(0,10)?' · overnight':''}</span><span class="event-time-compact" aria-hidden="true">${esc(AquaFormat.time(s.start,{compact:true}))}–${esc(AquaFormat.time(s.end,{compact:true}))}</span><span class="schedule-event-area">${esc(s.location)}</span><small class="${s.approved?'coverage-resolved-label':coverage?.tone==='orange'?'coverage-pending-label':''}">${status}</small></button>`;

  },
  agenda(events){return table(['Employee / status','Facility-local period','Area','Action'],events.map(e=>`<tr><td>${e.kind==='gap'?'':AquaEmployees.avatar(e.staffId,e.name)} ${esc(e.kind==='gap'?'⚠ '+e.missing+' unfilled':e.name)}</td><td>${esc(e.start)} – ${esc(e.end)}</td><td>${esc(e.location)}</td><td><button type="button" data-schedule-event="${esc(e.key)}">${e.kind==='gap'?'Find replacements':e.kind==='draft'?'Review draft':'View shift'}</button></td></tr>`));},
  show(key){
    this.hidePreview();const event=this.events.find(e=>e.key===key);if(!event)return;
    if(event.kind==='gap'){AquaRecommendations.target='coverage:'+event.id;location.hash='recommendations';return;}
    if(event.kind==='draft'){AquaRecurring.openDraft(event.id).catch(error=>notice(error.message));return;}
    const s=state.shifts.find(s=>s.id===event.id);if(!s)return;const review=AquaCalendarModel.timeReview(s),issues=[...event.issues,...review.warnings],dialog=$('#schedule-detail');
    dialog.innerHTML=`<div class="schedule-detail-heading"><h2 id="schedule-detail-title">${AquaEmployees.avatar(s.staffId,event.name)} ${esc(event.name)}</h2><button type="button" data-schedule-close aria-label="Close shift details">×</button></div><p><strong>${esc(s.location)}</strong></p><dl><dt>Starts · facility local</dt><dd>${esc(AquaFormat.dateTime(s.start))}</dd><dt>Ends · facility local</dt><dd>${esc(AquaFormat.dateTime(s.end))}</dd><dt>Elapsed duration</dt><dd>${review.elapsedHours===null?'Ambiguous or nonexistent local endpoint — review required':Math.round(review.elapsedHours*100)/100+' hours'}</dd><dt>Required qualifications</dt><dd>${esc(s.requirements||'Not configured')}</dd></dl>${issues.length?`<div class="schedule-load-error"><strong>Review assignment</strong><ul>${issues.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div>`:'<p>No recorded scheduling conflicts. Confirm facility policies and credentials independently.</p>'}${event.request?`<p><a href="#recommendations" data-recommendation-target="request:${esc(event.request.id)}" data-schedule-close>Review requested replacement →</a></p>`:''}<div class="toolbar">${button('edit','shifts',s.id,'Edit shift')}<button type="button" data-schedule-close>Close</button></div>`;dialog.showModal();
  },
  preview(button){const event=this.events.find(e=>e.key===button.dataset.scheduleEvent),box=$('#schedule-event-preview');if(!event||!box)return;box.textContent=event.kind==='gap'?event.coverageState.label+' · '+event.missing+' unfilled · '+event.location+' · '+event.start+' – '+event.end:event.name+' · '+event.location+' · '+event.start+' – '+event.end+(event.issues.length?' · '+event.issues.join('; '):'');box.hidden=false;const rect=button.getBoundingClientRect(),width=Math.min(330,innerWidth-24);box.style.width=width+'px';box.style.left=Math.max(12,Math.min(innerWidth-width-12,rect.left))+'px';box.style.top=Math.max(12,Math.min(innerHeight-box.offsetHeight-12,rect.bottom+6))+'px';button.setAttribute('aria-describedby','schedule-event-preview');},
  hidePreview(){const box=$('#schedule-event-preview');if(box){box.hidden=true;box.textContent='';}document.querySelectorAll('[aria-describedby="schedule-event-preview"]').forEach(n=>n.removeAttribute('aria-describedby'));},
  updateNow(){const line=$('.schedule-now');if(!line)return;const now=new Date();line.style.top=(now.getHours()*60+now.getMinutes())*this.pixelsPerMinute+'px';line.hidden=line.parentElement.dataset.date!==AquaCalendarModel.dateKey(now);}
};
document.addEventListener('change',e=>{if(['team-schedule-date','team-schedule-view','team-schedule-staff','team-schedule-area'].includes(e.target.id))AquaSchedule.render();});
document.addEventListener('click',e=>{
  const close=e.target.closest('[data-schedule-close],#schedule-detail [data-action="edit"]');if(close)$('#schedule-detail')?.close();
  const event=e.target.closest('[data-schedule-event]');if(event&&isSupervisor()&&!busy)AquaSchedule.show(event.dataset.scheduleEvent);
  if(e.target.closest('[data-schedule-refresh]')&&isSupervisor()&&!busy)AquaSchedule.load();
  const expand=e.target.closest('[data-grid-expand-day]');if(expand&&isSupervisor()&&!busy){$('#team-schedule-date').value=expand.dataset.gridExpandDay;$('#team-schedule-view').value='Day';AquaSchedule.render();}
  const nav=e.target.closest('[data-schedule-nav]');if(!nav||!isSupervisor()||busy)return;
  const input=$('#team-schedule-date'),mode=$('#team-schedule-view').value;try{input.value=nav.dataset.scheduleNav==='today'?today():AquaCalendarModel.addDays(input.value,(nav.dataset.scheduleNav==='next'?1:-1)*(mode==='Week'?7:1));AquaSchedule.render();}catch(error){notice(error.message);}
});
setInterval(()=>{if(user&&location.hash==='#schedule')AquaSchedule.updateNow();},60000);

document.addEventListener('focusin',e=>{const button=e.target.closest('.schedule-event');if(button)AquaSchedule.preview(button);});
document.addEventListener('focusout',e=>{if(e.target.closest('.schedule-event'))AquaSchedule.hidePreview();});
document.addEventListener('pointerover',e=>{const button=e.target.closest('.schedule-event');if(button&&!button.contains(e.relatedTarget))AquaSchedule.preview(button);});
document.addEventListener('pointerout',e=>{const button=e.target.closest('.schedule-event');if(button&&!button.contains(e.relatedTarget)&&document.activeElement!==button)AquaSchedule.hidePreview();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')AquaSchedule.hidePreview();});

AquaSchedule.editShift=function(id){
 editing={kind:'shifts',id};$('#schedule-edit-sheet')?.remove();$('#content').insertAdjacentHTML('beforeend',`<dialog id="schedule-edit-sheet" class="operations-sheet" aria-labelledby="schedule-edit-title"><header><h2 id="schedule-edit-title">Edit published shift</h2><button type="button" data-close-shift-editor aria-label="Close shift editor">×</button></header><p>Changes apply to this assignment after current qualification, availability and conflict checks.</p>${form('shifts')}</dialog>`);const dialog=$('#schedule-edit-sheet'),close=()=>{if(formHasChanges(dialog.querySelector('form'))&&!confirm('Discard unsaved shift changes?'))return;editing=null;dialog.close();dialog.remove();$('.schedule-create')?.focus();};dialog.querySelector('[data-close-shift-editor]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.showModal();
};

// Temporary inputs belong to this dialog only. The preview route does not save them.
function openRotationPreview(trigger) {
  const id = 'schedule-rotation-preview';
  if (!isSupervisor() || location.hash !== '#schedule' || document.getElementById(id)) return;
  const snapshotRevision = revision;
  const roster = state.shifts.filter(s => s.scheduleStatus !== 'Draft' && s.scheduleStatus !== 'Cancelled');
  const visible = new Set(AquaPortal.scheduleRows.map(s => s.id));
  const shifts = roster.filter(s => visible.has(s.id));
  const staffNames = new Map(state.staff.filter(s => s.status !== 'Inactive').map(s => [s.id, s.name]));
  const person = id => staffNames.get(id) || 'Staff record unavailable';
  const formatTime = value => AquaFormat.dateTime(value);
  const period = (start, end) => `${formatTime(start)} to ${formatTime(end)}`;
  const normalize = value => String(value ?? '').trim().toLowerCase();
  const option = (value, label) => `<option value="${esc(value)}">${esc(label)}</option>`;
  const dialog = document.createElement('dialog');
  dialog.id = id;
  dialog.className = 'operations-sheet rotation-preview-sheet';
  dialog.setAttribute('aria-labelledby', 'rotation-preview-title');
  dialog.innerHTML = `<header><h2 id="rotation-preview-title">Preview rotations and breaks</h2><button type="button" data-rotation-close>Close</button></header>
    <p>Check a proposed plan against saved shifts, keep it as a draft, then publish it when it is ready. Publishing shares the stands and breaks with the employees named in it. Coverage is a comparison with the minimums you enter, not a staffing or safety determination.</p>
    ${shifts.length ? `<section class="rotation-coverage" aria-label="Rotations in the displayed schedule"><h3>Rotations in the displayed schedule</h3><p class="muted">Publishing covers one shift at a time; a recurring series can be published across its upcoming shifts.</p><div data-rotation-coverage><p class="muted">Loading rotations…</p></div></section><section class="rotation-saved" aria-label="Saved rotation drafts"><h3>Saved rotation drafts</h3><div data-rotation-saved><p class="muted">Loading saved drafts…</p></div></section><form class="rotation-preview-form">
      <fieldset><legend>Saved shift and preview window</legend><div class="rotation-inputs">
        <label class="rotation-anchor">Saved shift<select name="anchor" aria-describedby="rotation-anchor-details" required>${shifts.map(s => option(s.id, `${s.location} | ${person(s.staffId)} | ${period(s.start, s.end)}`)).join('')}</select></label><p id="rotation-anchor-details" class="rotation-anchor muted"></p>
        <label>Window starts<input name="start" type="datetime-local" required></label>
        <label>Window ends<input name="end" type="datetime-local" required></label>
      </div></fieldset>
      <fieldset><legend>Stand coverage minimums</legend><p>Use your facility's reviewed minimum for each stand or zone.</p><div data-rotation-zones></div><button type="button" data-rotation-add-zone>Add a stand or zone</button></fieldset>
      <fieldset><legend>Assignments and breaks</legend><p>Enter one row per person and interval. For overnight work, choose the next date for the end time.</p><div data-rotation-rows></div><button type="button" data-rotation-add-row>Add an assignment or break</button></fieldset>
      <button type="submit">Check draft coverage</button>
      <div class="rotation-save-row"><label>Draft name<input data-rotation-title maxlength="150" placeholder="Example: Tuesday morning rotation"></label><button type="button" data-rotation-save disabled>Save draft</button><button type="button" data-rotation-publish disabled>Publish rotation</button><label class="rotation-series-scope" hidden><input type="checkbox" data-rotation-series> Also publish the upcoming shifts in this recurring series</label><button type="button" data-rotation-start-new hidden>Start a new draft</button></div>
    </form><p data-rotation-status role="status" aria-live="polite"></p><section data-rotation-result aria-label="Rotation preview result" hidden></section>` : '<p role="status">No saved shifts in the displayed schedule. Change the calendar date or filters, then reopen the preview.</p>'}`;
  document.querySelector('#content').append(dialog);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dialog.close(); });
  dialog.addEventListener('close', () => { dialog.remove(); if (trigger.isConnected) trigger.focus(); });
  dialog.querySelector('[data-rotation-close]').addEventListener('click', () => dialog.close());
  if (!shifts.length) { dialog.showModal(); return; }

  const form = dialog.querySelector('form');
  const zones = form.querySelector('[data-rotation-zones]');
  const rows = form.querySelector('[data-rotation-rows]');
  const status = dialog.querySelector('[data-rotation-status]');
  const results = dialog.querySelector('[data-rotation-result]');
  const anchor = () => shifts.find(s => s.id === form.elements.anchor.value);
  const savedRegion = dialog.querySelector('[data-rotation-saved]'),
    coverageRegion = dialog.querySelector('[data-rotation-coverage]');
  const titleInput = dialog.querySelector('[data-rotation-title]');
  const saveButton = dialog.querySelector('[data-rotation-save]');
  const publishButton = dialog.querySelector('[data-rotation-publish]');
  const seriesScope = dialog.querySelector('[data-rotation-series]'),
    seriesLabel = dialog.querySelector('.rotation-series-scope');
  const newButton = dialog.querySelector('[data-rotation-start-new]');
  let zoneSerial = 0, rowSerial = 0, generation = 0, currentDraft = null, lastChecked = null;
  function clearResult(text = '') {
    if ((!results.hidden || form.getAttribute('aria-busy') === 'true') && !text) text = 'Draft changed. Run the preview again.';
    if (text || !results.hidden) status.textContent = text;
    results.hidden = true;
    results.replaceChildren();
    generation++;
    lastChecked = null;
    saveButton.disabled = true;
    publishButton.disabled = true;
  }
  function updateChoices() {
    const s = anchor();
    const candidates = [...new Set(roster.filter(r => normalize(r.location) === normalize(s.location) && r.start < s.end && r.end > s.start && staffNames.has(r.staffId)).map(r => r.staffId))];
    const people = '<option value="">Choose staff</option>' + candidates.map(id => option(id, person(id))).join('');
    const stands = '<option value="">Choose a stand or zone</option>' + [...zones.children].map(z => option(z.dataset.key, z.querySelector('[data-zone-name]').value.trim() || `Unnamed zone ${z.dataset.key.slice(1)}`)).join('');
    for (const row of rows.children) {
      for (const [control, choices] of [[row.querySelector('[data-row-who]'), people], [row.querySelector('[data-row-zone]'), stands]]) {
        const value = control.value;
        control.innerHTML = choices;
        if ([...control.options].some(o => o.value === value)) control.value = value;
      }
      const stand = row.querySelector('[data-row-kind]').value === 'stand';
      const zone = row.querySelector('[data-row-zone]');
      zone.required = stand;
      zone.disabled = !stand;
      zone.closest('label').hidden = !stand;
    }
    form.querySelector('[data-rotation-add-zone]').disabled = zones.children.length >= 24;
    form.querySelector('[data-rotation-add-row]').disabled = rows.children.length >= 200;
    for (const z of zones.children) z.querySelector('[data-rotation-remove]').disabled = zones.children.length === 1;
  }
  function addZone(focus = false) {
    if (zones.children.length >= 24) return;
    const key = `z${++zoneSerial}`;
    zones.insertAdjacentHTML('beforeend', `<div class="rotation-inputs rotation-item" data-key="${key}"><label>Stand or zone name<input data-zone-name maxlength="80" required></label><label>Reviewed minimum<input type="number" data-zone-min min="1" max="200" step="1" required></label><button type="button" data-rotation-remove>Remove zone</button></div>`);
    updateChoices();
    if (focus) zones.lastElementChild.querySelector('input').focus();
  }
  function addRow() {
    if (rows.children.length >= 200) return;
    const key = `r${++rowSerial}`;
    rows.insertAdjacentHTML('beforeend', `<fieldset class="rotation-item" data-key="${key}"><legend>Row ${key.slice(1)}</legend><div class="rotation-inputs"><label>Staff member<select data-row-who required></select></label><label>Activity<select data-row-kind><option value="stand">Stand assignment</option><option value="break">Break</option></select></label><label>Stand or zone<select data-row-zone required></select></label><label>Row starts<input type="datetime-local" data-row-start required value="${esc(form.elements.start.value)}"></label><label>Row ends<input type="datetime-local" data-row-end required value="${esc(form.elements.end.value)}"></label><button type="button" data-rotation-remove>Remove row</button></div></fieldset>`);
    updateChoices();
    rows.lastElementChild.querySelector('select').focus();
  }
  function setWindow() {
    const s = anchor();
    dialog.querySelector('#rotation-anchor-details').textContent = `${s.location}, ${person(s.staffId)}. ${period(s.start, s.end)}.`;
    seriesLabel.hidden = !s.seriesId;
    if (!s.seriesId) seriesScope.checked = false;
    form.elements.start.value = s.start;
    form.elements.end.value = s.end;
    for (const input of [form.elements.start, form.elements.end]) { input.min = s.start; input.max = s.end; }
    updateChoices();
  }
  setWindow();
  addZone();

  form.addEventListener('input', event => {
    // Naming the draft does not change the plan under review.
    if (event.target.matches('[data-rotation-title], [data-rotation-series]')) return;
    clearResult();
    if (event.target.matches('[data-zone-name]')) updateChoices();
  });
  form.addEventListener('change', event => {
    if (event.target === form.elements.anchor) { setWindow(); clearResult('Saved shift changed. Review the window and staff selections.'); }
    if (event.target.matches('[data-rotation-series]')) return;
    if (event.target.matches('[data-row-kind]')) updateChoices();
  });
  form.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-rotation-add-zone')) { clearResult(); addZone(true); }
    if (button.hasAttribute('data-rotation-add-row')) { clearResult(); addRow(); }
    if (button.hasAttribute('data-rotation-remove')) {
      const item = button.closest('[data-key]'), parent = item.parentNode;
      item.remove();
      clearResult(); updateChoices();
      form.querySelector(parent === zones ? '[data-rotation-add-zone]' : '[data-rotation-add-row]').focus();
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    event.stopPropagation();
    const zoneNames = new Map([...zones.children].map(z => [z.dataset.key, z.querySelector('[data-zone-name]').value.trim()]));
    if ([...zoneNames.values()].some(name => !name) || new Set([...zoneNames.values()].map(normalize)).size !== zoneNames.size) {
      clearResult('Give each stand or zone a different name.'); return;
    }
    const rowLabels = new Map([...rows.children].map(row => [row.dataset.key, row.querySelector('legend').textContent]));
    const plan = { start: form.elements.start.value, end: form.elements.end.value,
      zones: [...zones.children].map(z => ({ id: z.dataset.key, name: z.querySelector('[data-zone-name]').value.trim(), minimum: Number(z.querySelector('[data-zone-min]').value) })),
      rows: [...rows.children].map(row => {
        const kind = row.querySelector('[data-row-kind]').value;
        return { id: row.dataset.key, kind, staffId: row.querySelector('[data-row-who]').value,
          start: row.querySelector('[data-row-start]').value, end: row.querySelector('[data-row-end]').value,
          zoneId: kind === 'stand' ? row.querySelector('[data-row-zone]').value : null };
      }),
    };
    clearResult('Checking the draft against the saved roster…');
    const ticket = generation;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    try {
      const result = await api('/api/scheduling/rotations/preview', 'POST', { revision: snapshotRevision, anchorShiftId: anchor().id, plan });
      if (!dialog.open || !dialog.isConnected || ticket !== generation) return;
      const section = (title, entries, empty) => `<h4>${esc(title)}</h4>${entries.length ? `<p>${entries.length} ${entries.length === 1 ? 'finding' : 'findings'}${entries.length > 100 ? ' (first 100 shown)' : ''}.</p><ul>${entries.slice(0,100).map(entry => `<li>${esc(entry)}</li>`).join('')}</ul>` : `<p>${esc(empty)}</p>`}`;
      results.innerHTML = '<h3 tabindex="-1">Draft review</h3>' +
        (result.warnings.length ? section('Time checks', result.warnings, '') : '') +
        section('Coverage gaps', (result.gaps || []).map(g => `${zoneNames.get(g.zoneId)}: ${period(g.start,g.end)}. Assigned ${g.assigned}; missing ${g.missing}.`), result.gaps === null ? 'Coverage estimates were withheld.' : 'No gaps against the minimums entered.') +
        section('Overlapping rows', result.conflicts.map(c => `${person(c.staffId)}: ${c.rowIds.map(id => rowLabels.get(id)).join(' and ')} overlap from ${period(c.start,c.end)}.`), 'No overlapping rows.') +
        section('Roster or qualification issues', result.rowIssues.flatMap(r => r.issues.map(issue => `${rowLabels.get(r.rowId)}: ${issue}`)), result.gaps === null ? 'Roster eligibility checks were withheld.' : 'No roster or qualification issues found.');
      results.hidden = false;
      status.textContent = 'Draft review ready. Nothing was published.';
      lastChecked = { anchorShiftId: anchor().id, plan: structuredClone(plan) };
      saveButton.disabled = false;
      publishButton.disabled = !currentDraft || currentDraft.status === 'Published' || !samePlan(currentDraft, lastChecked);
      results.querySelector('h3').focus();
      results.scrollIntoView({ block: 'nearest' });
    } catch (error) {
      if (dialog.open && dialog.isConnected && ticket === generation) status.textContent = error.status === 409 ? 'The saved roster changed. Close this preview, refresh the schedule, and open it again.' : error.message;
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
  function loadPlan(draft) {
    const plan = draft.plan, shift = shifts.find(s => s.id === draft.anchorShiftId);
    if (!shift) { status.textContent = 'This saved draft belongs to a shift that is not in the displayed schedule. Change the calendar date to open it.'; return false; }
    form.elements.anchor.value = shift.id;
    form.elements.start.value = plan.start;
    form.elements.end.value = plan.end;
    for (const input of [form.elements.start, form.elements.end]) { input.min = shift.start; input.max = shift.end; }
    dialog.querySelector('#rotation-anchor-details').textContent = `${shift.location}, ${person(shift.staffId)}. ${period(shift.start, shift.end)}.`;
    zones.replaceChildren(); rows.replaceChildren();
    zoneSerial = 0; rowSerial = 0;
    for (const zone of plan.zones) {
      addZone();
      const item = zones.lastElementChild;
      item.dataset.key = zone.id;
      item.querySelector('[data-zone-name]').value = zone.name || '';
      item.querySelector('[data-zone-min]').value = zone.minimum;
      const serial = Number(String(zone.id).replace(/\D/g, ''));
      if (Number.isFinite(serial)) zoneSerial = Math.max(zoneSerial, serial);
    }
    for (const row of plan.rows) {
      addRow();
      const item = rows.lastElementChild;
      item.dataset.key = row.id;
      item.querySelector('[data-row-who]').value = row.staffId;
      item.querySelector('[data-row-kind]').value = row.kind;
      item.querySelector('[data-row-start]').value = row.start;
      item.querySelector('[data-row-end]').value = row.end;
      const serial = Number(String(row.id).replace(/\D/g, ''));
      if (Number.isFinite(serial)) rowSerial = Math.max(rowSerial, serial);
    }
    updateChoices();
    for (const row of rows.children) {
      const source = plan.rows.find(r => r.id === row.dataset.key);
      if (source?.zoneId) row.querySelector('[data-row-zone]').value = source.zoneId;
    }
    titleInput.value = draft.title;
    currentDraft = draft;
    newButton.hidden = false;
    return true;
  }
  // Publishing sends the checked plan to employees, so the saved draft must match it.
  function samePlan(draft, checked) {
    return !!draft && draft.anchorShiftId === checked.anchorShiftId && JSON.stringify(draft.plan) === JSON.stringify(checked.plan);
  }
  async function publishSaved() {
    if (!currentDraft || !lastChecked) { status.textContent = 'Save this rotation draft, then publish it.'; return; }
    if (!samePlan(currentDraft, lastChecked)) { status.textContent = 'Save the checked plan before publishing it.'; return; }
    const gaps = currentDraft.summary?.gaps, series = !seriesLabel.hidden && seriesScope.checked;
    const prompt = `Publish "${currentDraft.title}"${series ? ' for this shift and the upcoming shifts in its recurring series' : ''}? Employees in this rotation will see their stands and breaks${gaps ? `, including ${gaps} recorded coverage ${gaps === 1 ? 'gap' : 'gaps'}` : ''}.`;
    if (!confirm(prompt)) return;
    publishButton.disabled = true;
    try {
      const done = await publish(currentDraft, snapshotRevision, false);
      await refreshSaved(done.publications?.length > 1 ? `Rotation published to ${done.publications.length} shifts. Employees assigned to them can see their stands and breaks.` : 'Rotation published. Employees assigned to it can see their stands and breaks.');
    } catch (error) {
      if (error.status === 409 && /warnings/i.test(error.message) && confirm(`${error.message}\n\nPublish anyway?`)) {
        try {
          const retried = await publish(currentDraft, snapshotRevision, true);
          await refreshSaved(retried.publications?.length > 1 ? `Rotation published to ${retried.publications.length} shifts after confirming the time warnings.` : 'Rotation published after confirming the time warnings.');
        } catch (retry) { if (dialog.open && dialog.isConnected) status.textContent = retry.message; }
      } else if (dialog.open && dialog.isConnected) status.textContent = error.status === 409 ? `${error.message} Reload the draft and check it again.` : error.message;
    } finally {
      if (dialog.open && dialog.isConnected) publishButton.disabled = !currentDraft || currentDraft.status === 'Published';
    }
  }
  async function publish(draft, revision, acknowledgeWarnings) {
    const scope = !seriesLabel.hidden && seriesScope.checked ? 'series' : 'shift';
    const result = await api(`/api/scheduling/rotations/${encodeURIComponent(draft.id)}/publish`, 'POST', { version: draft.version, revision, scope, ...(acknowledgeWarnings ? { acknowledgeWarnings: true } : {}) });
    currentDraft = result.draft;
    return result;
  }
  function summarize(summary) {
    if (!summary) return 'No saved review.';
    return `${summary.gaps === null ? 'coverage withheld' : summary.gaps + ' coverage ' + (summary.gaps === 1 ? 'gap' : 'gaps')}, ${summary.conflicts} overlapping, ${summary.rowIssues} roster issues`;
  }
  function renderSaved(rotations) {
    if (!rotations.length) { savedRegion.innerHTML = '<p class="muted">No saved rotation drafts yet. Check a draft, name it, and save.</p>'; return; }
    savedRegion.innerHTML = `<ul class="rotation-saved-list">${rotations.map(draft => `<li><div><strong>${esc(draft.title)}</strong>${draft.status === 'Published' ? ' <span class="rotation-published-tag">Published</span>' : ''}<p>${esc(summarize(draft.summary))} · ${draft.status === 'Published' ? 'published' : 'saved'} ${esc(AquaFormat.dateTime(draft.publishedAt || draft.updatedAt))} by ${esc(draft.publishedBy || draft.updatedBy)}</p></div><div class="rotation-saved-actions"><button type="button" data-rotation-open="${esc(draft.id)}">Open</button>${draft.publicationId ? `<a href="/api/scheduling/rotations/publications/${esc(draft.publicationId)}/pdf" download>PDF</a>` : ''}${draft.status === 'Published' ? '' : `<button type="button" data-rotation-discard="${esc(draft.id)}">Discard</button>`}</div></li>`).join('')}</ul>`;
  }
  // The planner works one shift at a time, so the view shows which shifts in the
  // displayed roster already carry a published rotation and which do not.
  function renderCoverage(publications) {
    const byShift = new Map(publications.map(publication => [publication.anchorShiftId, publication]));
    const rows = shifts.slice().sort((a, b) => a.start.localeCompare(b.start));
    coverageRegion.innerHTML = `<ul class="rotation-coverage-list">${rows.map(shift => {
      const publication = byShift.get(shift.id);
      return `<li><div><strong>${esc(period(shift.start, shift.end))}</strong><p>${esc(shift.location)} · ${esc(person(shift.staffId))}</p></div><div class="rotation-coverage-actions"><span class="${publication ? 'rotation-published-tag' : 'rotation-missing-tag'}">${publication ? 'Published' : 'No rotation'}</span><button type="button" data-rotation-pick="${esc(shift.id)}">Plan this shift</button></div></li>`;
    }).join('')}</ul>`;
  }
  // Choosing a shift here saves hunting for it in the calendar first.
  coverageRegion.addEventListener('click', event => {
    const pick = event.target.closest('[data-rotation-pick]');
    if (!pick) return;
    const shift = shifts.find(s => s.id === pick.dataset.rotationPick);
    if (!shift) return;
    form.elements.anchor.value = shift.id;
    setWindow();
    clearResult(`Planner moved to ${shift.location} on ${shift.start.slice(0, 10)}. Check the draft before publishing.`);
    form.elements.start.focus();
  });
  async function refreshCoverage() {
    try {
      const scheduling = await api('/api/scheduling');
      if (!dialog.open || !dialog.isConnected) return;
      renderCoverage(scheduling.publishedRotations || []);
    } catch (error) {
      if (dialog.open && dialog.isConnected) coverageRegion.innerHTML = `<p class="muted">${esc(error.message)}</p>`;
    }
  }
  async function refreshSaved(message = '') {
    try {
      const result = await api('/api/scheduling/rotations');
      if (!dialog.open || !dialog.isConnected) return;
      renderSaved(result.rotations);
      await refreshCoverage();
      if (message) status.textContent = message;
    } catch (error) {
      if (dialog.open && dialog.isConnected) savedRegion.innerHTML = `<p class="muted">${esc(error.message)}</p>`;
    }
  }
  function clearDraftState() {
    currentDraft = null;
    titleInput.value = '';
    newButton.hidden = true;
    clearResult();
  }
  async function openSaved(draftId) {
    try {
      const loaded = await api(`/api/scheduling/rotations/${encodeURIComponent(draftId)}`);
      if (!dialog.open || !dialog.isConnected) return;
      if (!loadPlan(loaded.draft)) return;
      if (loaded.stale) { clearResult(`This draft can no longer be checked: ${loaded.stale}`); return; }
      clearResult('Saved draft loaded. Check it to refresh findings.');
      renderSaved((await api('/api/scheduling/rotations')).rotations);
    } catch (error) { if (dialog.open && dialog.isConnected) status.textContent = error.message; }
  }
  async function discardSaved(draftId) {
    if (!confirm('Discard this saved rotation draft? Saved schedules are not affected.')) return;
    try {
      const list = await api('/api/scheduling/rotations');
      const target = list.rotations.find(rotation => rotation.id === draftId);
      if (!target) throw Error('That draft is no longer saved.');
      await api(`/api/scheduling/rotations/${encodeURIComponent(draftId)}/discard`, 'POST', { version: target.version });
      if (currentDraft?.id === draftId) clearDraftState();
      await refreshSaved('Rotation draft discarded.');
    } catch (error) { if (dialog.open && dialog.isConnected) status.textContent = error.message; }
  }
  async function saveDraft() {
    if (!lastChecked) { status.textContent = 'Check the draft before saving it.'; return; }
    const title = titleInput.value.trim();
    if (!title) { status.textContent = 'Name this rotation draft before saving.'; titleInput.focus(); return; }
    saveButton.disabled = true;
    try {
      if (currentDraft) {
        const saved = await api(`/api/scheduling/rotations/${encodeURIComponent(currentDraft.id)}`, 'POST', { version: currentDraft.version, revision: snapshotRevision, title, anchorShiftId: lastChecked.anchorShiftId, plan: lastChecked.plan });
        currentDraft = saved.draft;
        await refreshSaved('Rotation draft updated. Nothing was published.');
      } else {
        const saved = await api('/api/scheduling/rotations', 'POST', { clientKey: crypto.randomUUID(), revision: snapshotRevision, title, anchorShiftId: lastChecked.anchorShiftId, plan: lastChecked.plan });
        currentDraft = saved.draft;
        newButton.hidden = false;
        await refreshSaved('Rotation draft saved. Nothing was published.');
      }
    } catch (error) {
      if (dialog.open && dialog.isConnected) status.textContent = error.status === 409 ? `${error.message} Reload the draft before saving again.` : error.message;
    } finally {
      if (dialog.open && dialog.isConnected) saveButton.disabled = !lastChecked;
    }
  }
  saveButton.addEventListener('click', saveDraft);
  publishButton.addEventListener('click', publishSaved);
  newButton.addEventListener('click', () => { clearDraftState(); status.textContent = 'Started a new draft. The saved one is untouched.'; });
  savedRegion.addEventListener('click', event => {
    const open = event.target.closest('[data-rotation-open]'), discard = event.target.closest('[data-rotation-discard]');
    if (open) openSaved(open.dataset.rotationOpen);
    else if (discard) discardSaved(discard.dataset.rotationDiscard);
  });
  refreshSaved();

  dialog.showModal();
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-open-rotation-preview]');
  if (trigger) openRotationPreview(trigger);
});
