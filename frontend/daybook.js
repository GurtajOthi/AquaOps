'use strict';
const Daybook = (() => {
  const model = typeof module === 'object' ? require('./model') : M;
  function summary(s, date, now = Date.now()) {
    const start = date + 'T00:00', end = date + 'T24:00';
    const overlaps = r => r.start < end && r.end > start;
    const roles = new Map(s.staff.map(p => [p.id, p.role]));
    const guards = new Set(s.shifts.filter(r => overlaps(r) && /guard/i.test(r.position || roles.get(r.staffId))).map(r => r.staffId));
    const gaps = s.coverage.filter(overlaps).flatMap(r => model.coverageGaps(s,r).filter(overlaps).map(g => ({...g,rule:r})));
    const due = s.tasks.filter(t => t.status !== 'Completed' && t.due && t.due <= date).sort((a,b)=>a.due.localeCompare(b.due));
    const reading = model.latestChemistry(s), timing = model.chemistryRecency(s,now);
    const limits = s.thresholds.length + (s.chemistryParameters || []).filter(p=>p.active).length;
    const issues = model.chemistryAlerts(s,reading);
    const chemistry = !reading ? 'No reading' : !limits ? 'No limits' : issues.length ? 'Review limits' :
      timing.future || timing.overdue || s.thresholds.some(t=>!Number.isFinite(reading[t.measurement])) ? 'Review reading' :
      !(s.thresholds.length || reading.additional?.some(r=>s.chemistryParameters?.some(p=>p.active && p.id===r.parameterId))) ? 'No match' : 'Within limits';
    return {guards:guards.size,gaps,due,overdue:due.filter(t=>t.due<date).length,reading,chemistry,issues};
  }

  function dashboard() {
    const date = AquaFormat.day(new Date());
    const d = summary(state,date);
    const stat = (name,value,tone='') => `<div class="${tone}"><strong>${value}</strong>${name}</div>`;
    const todo = [
      ...state.closures.filter(r=>!r.reopened).map(r=>`<a href="#closures" class="critical">${esc(r.area)} · Closure open</a>`),
      ...d.gaps.map(g => {
        const label = esc(g.rule.location+' · '+AquaFormat.dateTime(g.start)+' · '+g.missing+' short');
        return isSupervisor() ? button('candidates','coverage',g.rule.id,label) : '<span>'+label+'</span>';
      }),
      ...d.due.map(t=>button('progress','tasks',t.id,esc(t.name+' · '+AquaFormat.date(t.due)+(t.repeatDays?' · every '+t.repeatDays+' days':'')))),
    ];
    if (d.chemistry !== 'Within limits') todo.push(d.reading ?
      `<button data-chemistry-detail="${esc(d.reading.id)}">Chemistry · ${d.chemistry}</button>` : '<a href="#operations">Record chemistry</a>');
    return `<section class="day-strip" aria-label="Today’s figures">
      ${stat('Guards scheduled today',d.guards)}
      ${stat('Uncovered intervals',d.gaps.length,d.gaps.length?'critical':'ok')}
      ${stat('Overdue tasks',d.overdue,d.overdue?'critical':'ok')}
      ${stat('Chemistry alerts · '+d.chemistry,d.issues.length || (d.chemistry==='Within limits' ? 0 : '—'),d.issues.length?'critical':d.chemistry==='Within limits'?'ok':'warning')}
      </section><section class="today-list"><h2>Today · ${esc(AquaFormat.date(date))}</h2>
      ${todo.length?todo.join(''):'No items due.'}</section>`;
  }
  function bathers(){
    const limit=state.facility[0]?.batherLimit;
    const rows=[...state.bathers].sort((a,b)=>b.date.localeCompare(a.date));
    return card('Daily bathers',`<p>One total per facility day. Current maximum: ${limit||'not configured'}. <a href="#operations">Facility settings</a></p>`+
      form('bathers','Save daily count')+pagedTable('bathers',['Day','Total / saved limit','Check','Notes','Supervisor review','Actions'],rows,r=>{
        const over=r.limit && r.count>r.limit;
        const review=r.reviewedBy?esc(r.reviewedBy)+' · '+esc(AquaFormat.dateTime(r.reviewedAt)):
          isSupervisor()?`<button data-count-review="${esc(r.id)}">Mark reviewed</button>`:'Pending';
        return `<tr><td>${esc(AquaFormat.date(r.date))}</td><td>${r.count} / ${r.limit||'—'}</td><td>${!r.limit?'No limit':over?'Above maximum':'Within limit'}</td>
          <td>${esc(r.notes)}</td><td>${review}</td><td>${canWrite('bathers')?button('edit','bathers',r.id,'Edit'):''}</td></tr>`;
      }));
  }
  function totals(rows){
    const result=new Map();
    for(const row of rows)for(const id of row.attendees.split('\n')) result.set(id,(result.get(id)||0)+row.hours);
    return result;
  }
  function training(){
    const hours=totals(state.training);
    return card('In-service training and drills',form('training','Log session')+
      recordTable('training',[...state.training].sort((a,b)=>b.date.localeCompare(a.date))))+
      card('Total training hours by employee',table(['Staff member','Recorded training hours'],state.staff.map(p=>
        `<tr><td>${esc(p.name)}</td><td>${(hours.get(p.id)||0).toFixed(2)}</td></tr>`)));
  }
  // TCEQ, Langelier Saturation Index, DAM-11 RTCR L1A student guide p.225.
  // Use only snapshots on this reading; never substitute a later measurement.
  function saturation(r){
    function measurement(names,units){
      const matches=(r.additional||[]).filter(x=>names.includes(x.name.trim().toLowerCase()));
      if(matches.length!==1 || !units.includes(matches[0].unit.trim().toLowerCase().replaceAll('₃','3')))return null;
      return matches[0].value;
    }
    const calcium=measurement(['calcium hardness','calcium hardness as caco3'],['ppm','mg/l','ppm as caco3','mg/l as caco3']);
    const tds=measurement(['tds','total dissolved solids'],['mg/l','ppm']);
    const {ph,temperature,alkalinity}=r;
    let value=null;
    if([calcium,tds,alkalinity].every(n=>Number.isFinite(n)&&n>0)&&Number.isFinite(temperature)&&temperature>-273&&Number.isFinite(ph)&&ph>=0&&ph<=14){
      const a=(Math.log10(tds)-1)/10, b=34.55-13.12*Math.log10(temperature+273);
      const c=Math.log10(calcium)-0.4, d=Math.log10(alkalinity);
      value=ph-(9.3+a+b-c-d);
    }
    return {calcium,tds,value};
  }
  function lsiPanel(r){
    const {calcium,tds,value}=saturation(r);
    return `<section class="today-list"><h3>Langelier Saturation Index · calculation</h3>
      <strong>${value===null?'Unavailable':value.toFixed(2)}</strong>
      <p>pH ${r.ph} · ${r.temperature} °C · Alkalinity ${r.alkalinity} ppm as CaCO₃ · Calcium hardness ${calcium??'—'} ppm as CaCO₃ · TDS ${tds??'—'} ppm</p>
      <p>Approximation using recorded alkalinity without stabilizer correction. Not a safety determination.</p>
      ${value===null?'<p>Record positive alkalinity, Calcium hardness (as CaCO₃) and TDS on the same reading. Configure “Calcium hardness” and “TDS” as additional parameters in ppm or mg/L.</p>':''}</section>`;
  }
  function closures(){
    const rows=[...state.closures].sort((a,b)=>b.closed.localeCompare(a.closed));
    return card('Pool closure log','<p>Record facility-local times. Edit an open entry to document checks and reopening. This log does not authorize reopening or change equipment status.</p>'+
      (isSupervisor()?form('closures','Record closure'):'')+recordTable('closures',rows));
  }
  function guardDay(d,now=new Date()){
    const format=typeof module==='object'?require('./format'):AquaFormat;
    const zone=d.timezone||undefined, date=format.day(now,{zone});
    const clock=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
    const at=date+'T'+clock.format(now);
    const current=(d.rotations||[]).flatMap(r=>[
      ...r.stands.map(s=>({...s,label:s.zoneName})),
      ...r.breaks.map(s=>({...s,label:'Break'}))
    ]).filter(s=>s.start<=at&&at<s.end);
    const station=current.length>1?'Conflicting rotations · check with supervisor':current[0]?.label||'No published station now';
    const next=d.shifts.filter(s=>s.start>at).sort((a,b)=>a.start.localeCompare(b.start))[0];
    const checks=d.permissions.inspections?d.templates.filter(t=>t.nextDue&&t.nextDue<=date):[];
    const expiring=model.currentQualifications(d).filter(q=>Date.parse(q.expiry)-Date.parse(date)<=30*86400000);
    return {station,next,checks,expiring,date};
  }
  function guardHome(d){
    const {station,next,checks,expiring,date}=guardDay(d);
    return `<section class="guard-home" aria-label="Guard workday">
      <a href="#my-schedule"><strong>Current station</strong>${esc(station)}</a>
      <a href="#my-schedule"><strong>Next shift</strong>${next?esc(next.location+' · '+AquaFormat.dateTime(next.start)):'No upcoming shift'}</a>
      ${d.permissions.inspections?`<a href="#my-operations"><strong>${checks.length} checklists due</strong>${checks.map(t=>esc(t.name)).join(' · ')||'View daily operations'}</a>`:''}
      <a href="#my-certifications"><strong>Certification expiry</strong>${expiring.map(q=>esc(q.name+(q.expiry<date?' expired ':' expires ')+AquaFormat.date(q.expiry))).join(' · ')||'No recorded expiries within 30 days'}</a>
    </section>`;
  }
  return {summary,guardDay,guardHome,closures,saturation,lsiPanel,totals,training,bathers,dashboard};
})();
if (typeof module === 'object') module.exports = Daybook;

if(typeof document!=='undefined') document.addEventListener('click',async event=>{
  const review=event.target.closest('[data-count-review]');
  if(!review||busy||hasUnsavedChanges())return;
  try{
    await mutate('/api/records/bathers/'+review.dataset.countReview,'PUT',{record:{review:true}});
    render();
  }catch(e){notice(e.message);}
});
