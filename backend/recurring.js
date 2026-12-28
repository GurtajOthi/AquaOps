'use strict';
const {randomUUID,createHash}=require('node:crypto'),M=require('../frontend/model'),R=require('../frontend/recurrence'),C=require('../frontend/calendar');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fingerprint=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const {RotationInputError,reviewAgainstPublishedRoster,reviewRotationDraft}=require('./rotation-review');
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9._-]{1,100}$/.test(v),supervisor=u=>['admin','manager'].includes(u.role),iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
function validateStored(kind,value){
 if(!value||!id(value.id)||!id(value.version)||!iso(value.updatedAt)||typeof value.updatedBy!=='string')throw Error('Invalid saved scheduling metadata.');
 if(kind==='draft'){
  if(!['Draft','Published','Discarded'].includes(value.status)||typeof value.title!=='string'||!value.title.trim()||value.title.length>150||!Array.isArray(value.rows)||!value.rows.length||value.rows.length>R.MAX_ROWS||!Array.isArray(value.originals)||value.originals.length>R.MAX_ROWS||!id(value.seriesId))throw Error('Invalid saved schedule draft.');
  const keys=new Set(),originalKeys=new Set();for(const o of value.originals){if(!['shifts','coverage'].includes(o.kind)||!id(o.record?.id)||originalKeys.has(o.kind+':'+o.record.id))throw Error('Invalid saved original occurrence.');R.row({...o.record,disposition:o.kind==='coverage'?'Requirement':'Assign'},o.record.id);originalKeys.add(o.kind+':'+o.record.id);}for(const item of value.rows){R.row(item);if(keys.has(item.key)||item.seriesId!==value.seriesId||item.originalId&&!originalKeys.has(item.originalKind+':'+item.originalId))throw Error('Invalid or duplicate saved draft occurrence.');keys.add(item.key);}
 }else if(kind==='rotation'){
  if(typeof value.title!=='string'||!value.title.trim()||value.title.length>150||!id(value.anchorShiftId)||!value.plan||typeof value.plan!=='object'||!Array.isArray(value.plan.zones)||!Array.isArray(value.plan.rows))throw Error('Invalid saved rotation draft.');
  reviewRotationDraft(value.plan);
 }else if(kind==='publication'){
  if(typeof value.title!=='string'||!value.title.trim()||value.title.length>150||!id(value.draftId)||!id(value.anchorShiftId)||!iso(value.publishedAt)||typeof value.publishedBy!=='string'||!value.plan||typeof value.plan!=='object')throw Error('Invalid published rotation.');
  reviewRotationDraft(value.plan);
 }else if(kind==='template')R.template(value);
 else if(kind==='series'){if(typeof value.name!=='string'||!value.rule||typeof value.rule!=='object')throw Error('Invalid saved recurring series.');}
 else if(kind==='archive'){if(!['shifts','coverage'].includes(value.kind)||!id(value.record?.id)||!id(value.seriesId))throw Error('Invalid cancelled occurrence history.');R.row({...value.record,disposition:value.kind==='coverage'?'Requirement':'Assign'},value.record.id);}
 return value;
}
function review(state,draft,now=Date.now()){
 const originals=draft.originals||[],touched=new Set(draft.rows.filter(r=>r.disposition!=='Skip'&&r.originalId).map(r=>r.originalKind+':'+r.originalId)),staged=structuredClone(state);
 for(const kind of ['shifts','coverage'])staged[kind]=staged[kind].filter(r=>!touched.has(kind+':'+r.id));
 const issues=new Map(),add=(r,message)=>issues.get(r.key).push(message);
 for(const r of draft.rows){issues.set(r.key,[]);if(r.disposition==='Skip')continue;if(Date.parse(r.start)<=now)add(r,'Past or active occurrences are retained and cannot be published or changed.');for(const warning of C.timeReview(r).warnings)add(r,warning);
  if(r.originalId){const original=originals.find(o=>o.kind===r.originalKind&&o.record.id===r.originalId);if(!original||!same(state[r.originalKind]?.find(o=>o.id===r.originalId),original.record))add(r,'The original occurrence changed. Create a fresh series edit draft.');if(original&&Date.parse(original.record.start)<=now)add(r,'The original occurrence is already active or historical and must be retained.');}
  else if(r.disposition==='Cancel')add(r,'Only an existing occurrence can be cancelled.');
  if(r.disposition==='Assign')staged.shifts.push({...r,id:r.originalId||'draft-'+r.key});
 }
 for(const r of draft.rows){if(r.disposition==='Skip'||r.disposition==='Cancel')continue;
  if(r.disposition==='Assign'){if(r.minimum!==1)add(r,'One employee assignment fills one position. Split the slot or set its position count to 1.');if(!r.staffId)add(r,'Choose an employee or save an unfilled position.');else for(const issue of M.schedulingIssues(staged,r.staffId,{...r,id:r.originalId||'draft-'+r.key},{explicitAvailability:true}))add(r,issue);}
  else if(['Unfilled','Requirement'].includes(r.disposition)){for(const issue of require('../frontend/facility-config').issues(staged.facilityConfig,r))add(r,issue);const matches=other=>other.location.trim().toLowerCase()===r.location.trim().toLowerCase()&&String(other.position||'').trim().toLowerCase()===r.position.trim().toLowerCase()&&other.start===r.start&&other.end===r.end;if(staged.coverage.some(matches)||draft.rows.some(other=>other.key!==r.key&&other.disposition==='Requirement'&&matches(other)))add(r,'A staffing requirement already exists for this position, area and period. Edit it directly or skip this row.');if(draft.rows.some(other=>other.key!==r.key&&other.disposition==='Unfilled'&&matches(other)&&JSON.stringify(M.requirements(other.requirements).sort())!==JSON.stringify(M.requirements(r.requirements).sort())))add(r,'Equal position/area/time rows need consistent qualifications. Use distinct position names for distinct staffing roles.');}
  if(r.disposition==='Unfilled'){const partial=other=>other.location.trim().toLowerCase()===r.location.trim().toLowerCase()&&String(other.position||'').trim().toLowerCase()===r.position.trim().toLowerCase()&&M.overlaps(other,r)&&(other.start!==r.start||other.end!==r.end);if([...staged.shifts,...staged.coverage].some(partial)||draft.rows.some(other=>other.key!==r.key&&!['Skip','Cancel'].includes(other.disposition)&&partial(other)))add(r,'Partially overlapping additional positions need distinct position names or aligned periods. Otherwise one assignment could incorrectly fill multiple requirements.');}
 }
 const rows=draft.rows.map(r=>({...r,issues:issues.get(r.key),blocked:issues.get(r.key).length>0}));return {rows,blocked:rows.filter(r=>r.blocked).length,active:rows.filter(r=>r.disposition!=='Skip').length,assignments:rows.filter(r=>r.disposition==='Assign').length,unfilled:rows.filter(r=>r.disposition==='Unfilled').reduce((n,r)=>n+r.minimum,0)};
}
function createScheduling({db,load,save,transaction,audit}){
 db.exec(`CREATE TABLE IF NOT EXISTS schedule_drafts(id TEXT PRIMARY KEY,clientKey TEXT UNIQUE NOT NULL,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS schedule_templates(id TEXT PRIMARY KEY,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS schedule_series(id TEXT PRIMARY KEY,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS schedule_archive(id TEXT PRIMARY KEY,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS rotation_drafts(id TEXT PRIMARY KEY,clientKey TEXT UNIQUE NOT NULL,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS rotation_publications(id TEXT PRIMARY KEY,body TEXT NOT NULL);`);
 const all=table=>db.prepare('SELECT body FROM '+table+' ORDER BY rowid DESC').all().map(r=>JSON.parse(r.body));
 const get=(table,key)=>{const row=db.prepare('SELECT body FROM '+table+' WHERE id=?').get(key);if(!row)fail(404,'Schedule record not found.');return JSON.parse(row.body);};
 const put=(table,value)=>{validateStored({schedule_drafts:'draft',schedule_templates:'template',schedule_series:'series',schedule_archive:'archive',rotation_drafts:'rotation',rotation_publications:'publication'}[table],value);db.prepare('UPDATE '+table+' SET body=? WHERE id=?').run(JSON.stringify(value),value.id);};
 const stamp=user=>({version:randomUUID(),updatedAt:new Date().toISOString(),updatedBy:user.username});
 // A saved rotation draft stores the plan the supervisor entered. Its review is
 // always recalculated against the current roster; nothing here publishes a schedule.
 const rotationSummary=review=>({conflicts:review.conflicts.length,gaps:review.gaps===null?null:review.gaps.length,rowIssues:review.rowIssues.length,warnings:review.warnings.length,previewOnly:true});
 const publicRotation=d=>({id:d.id,title:d.title,anchorShiftId:d.anchorShiftId,summary:d.summary,status:d.status||'Draft',publicationId:d.publicationId||null,publishedAt:d.publishedAt||null,publishedBy:d.publishedBy||null,createdAt:d.createdAt,createdBy:d.createdBy,version:d.version,updatedAt:d.updatedAt,updatedBy:d.updatedBy});
 const publicPublication=p=>({id:p.id,draftId:p.draftId,title:p.title,anchorShiftId:p.anchorShiftId,location:p.location,start:p.plan.start,end:p.plan.end,zones:p.plan.zones,rows:p.rows,gaps:p.gaps,warnings:p.warnings,publishedAt:p.publishedAt,publishedBy:p.publishedBy,version:p.version});
 function checkedRotation(state,anchorShiftId,plan){try{return reviewAgainstPublishedRoster(state,anchorShiftId,plan);}catch(error){if(error instanceof RotationInputError)fail(400,error.message);throw error;}}
 // Publishing turns a reviewed draft into the rotation employees see. Overlapping
 // assignments and ineligible staff block it. Recorded coverage gaps do not: they
 // are published as known shortfalls the supervisor already saw in the preview.
 // One rotation covers one shift. Publishing for a recurring series repeats the
 // same stands and breaks on every upcoming shift of that series, one
 // publication per shift, and reviews each shift on its own before writing.
 const civilDay = value => value.slice(0, 10);
 function shiftDays(from, to) {
  return Math.round((Date.parse(civilDay(to) + 'T00:00:00Z') - Date.parse(civilDay(from) + 'T00:00:00Z')) / 86_400_000);
 }
 function shiftPlan(plan, anchorStart, targetStart) {
  const days = shiftDays(anchorStart, targetStart);
  if (!days) return structuredClone(plan);
  const move = value => C.addDays(civilDay(value), days) + value.slice(10);
  return { ...structuredClone(plan), start: move(plan.start), end: move(plan.end), rows: plan.rows.map(row => ({ ...row, start: move(row.start), end: move(row.end) })) };
 }
 function seriesShifts(state, anchor) {
  if (!id(anchor.seriesId || '')) return [];
  const now = Date.now(), area = String(anchor.location).trim().toLowerCase();
  return state.shifts.filter(shift => shift.seriesId === anchor.seriesId && shift.id !== anchor.id
    && shift.scheduleStatus !== 'Draft' && shift.scheduleStatus !== 'Cancelled' && Date.parse(shift.start) > now
    && shift.staffId === anchor.staffId && String(shift.location).trim().toLowerCase() === area)
    .sort((a, b) => a.start.localeCompare(b.start));
 }
 function publishRotation(d,data,user){
  const w=load();
  if(data.revision!==w.revision)fail(409,'Workspace changed. Review this rotation again before publishing.');
  const scope=data.scope===undefined?'shift':data.scope;
  if(!['shift','series'].includes(scope))fail(400,'Choose this shift or the upcoming shifts in its recurring series.');
  const anchor=w.state.shifts.find(s=>s.id===d.anchorShiftId);
  if(!anchor)fail(409,'The saved shift for this rotation is no longer published.');
  const targets=scope==='series'?seriesShifts(w.state,anchor):[];
  if(scope==='series'&&!targets.length)fail(409,'No other upcoming shifts in this series share this employee and facility area. Publish this shift on its own instead.');
  const shifts=[anchor,...targets],plans=shifts.map(shift=>shiftPlan(d.plan,anchor.start,shift.start));
  for(const [index,shift] of shifts.entries()){
   const plan=plans[index];
   if(plan.start<shift.start||plan.end>shift.end)fail(409,'The rotation window does not fit the saved shift on '+civilDay(shift.start)+'. Publish that shift on its own after adjusting the window.');
  }
  const reviews=shifts.map((shift,index)=>{
   const review=checkedRotation(w.state,shift.id,plans[index]),day=civilDay(shift.start);
   if(review.conflicts.length)fail(409,'Resolve '+review.conflicts.length+' overlapping assignment'+(review.conflicts.length===1?'':'s')+' on '+day+' before publishing this rotation.');
   if(review.rowIssues.length)fail(409,review.rowIssues.length+' row'+(review.rowIssues.length===1?'':'s')+' on '+day+' name staff who are not eligible for that saved shift. Correct them before publishing.');
   if(review.warnings.length&&data.acknowledgeWarnings!==true)fail(409,'Review these rotation warnings before publishing: '+review.warnings.join(' '));
   return review;
  });
  const names=new Map(w.state.staff.map(p=>[p.id,p.name])),zones=new Map(d.plan.zones.map(z=>[z.id,z.name||'Stand'])),at=new Date().toISOString(),meta=stamp(user),publications=[];
  for(const [index,shift] of shifts.entries()){
   const plan=plans[index],publication={id:randomUUID(),draftId:d.id,title:d.title,anchorShiftId:shift.id,location:shift.location,plan,
    rows:plan.rows.map(r=>({...r,zoneName:r.zoneId?zones.get(r.zoneId)||'Stand':null,staffName:names.get(r.staffId)||'Unknown employee'})),
    gaps:reviews[index].gaps||[],warnings:reviews[index].warnings,publishedAt:at,publishedBy:user.username,createdAt:at,createdBy:user.username,...meta};
   validateStored('publication',publication);
   for(const previous of all('rotation_publications').filter(p=>p.anchorShiftId===shift.id&&p.plan.start===plan.start&&p.plan.end===plan.end)){
    db.prepare('DELETE FROM rotation_publications WHERE id=?').run(previous.id);
    audit(user.username,'Replace published rotation',{id:previous.id,title:previous.title},{id:publication.id,title:publication.title});
   }
   db.prepare('INSERT INTO rotation_publications VALUES(?,?)').run(publication.id,JSON.stringify(publication));
   publications.push(publication);
  }
  Object.assign(d,{status:'Published',publicationId:publications[0].id,publicationIds:publications.map(p=>p.id),publishedAt:at,publishedBy:user.username},stamp(user));
  validateStored('rotation',d);put('rotation_drafts',d);
  audit(user.username,'Publish rotation',{id:d.id,title:d.title,anchorShiftId:d.anchorShiftId},{id:publications[0].id,title:d.title,shifts:publications.map(p=>p.anchorShiftId),rows:publications[0].rows.length,gaps:publications[0].gaps.length});
  return {draft:d,publication:publicPublication(publications[0]),publications:publications.map(publicPublication),revision:load().revision};
 }
 function plan(state,spec){
  if(!spec||typeof spec!=='object')fail(400,'Choose a scheduling source.');let generated,originals=[];
  if(spec.kind==='recurrence')generated=R.recur(spec);
  else if(spec.kind==='legacy'){const old=M.planPattern(state,spec.pattern);if(!['shifts','coverage'].includes(old.kind))fail(400,'Use the availability pattern workflow for availability.');generated={rows:old.rows.map((r,i)=>R.row({...r.record,position:'Lifeguard',disposition:r.duplicate?'Skip':old.kind==='coverage'?'Requirement':'Assign'},'legacy-'+i)),rule:{pattern:spec.pattern}};}
  else if(spec.kind==='copy')generated=R.copyWeek(state,spec);
  else if(spec.kind==='template'){const template=get('schedule_templates',spec.templateId);if(template.archived)fail(409,'This template is archived.');if(spec.templateVersion!==template.version)fail(409,'Template changed. Reload and review it.');generated=R.applyTemplate(template,spec);}
  else if(spec.kind==='series'){
   get('schedule_series',spec.seriesId);if(!['One','Future','All'].includes(spec.scope))fail(400,'Choose this occurrence, future occurrences, or entire series.');
   if(!['Edit','Cancel'].includes(spec.operation))fail(400,'Choose edit or cancel.');const anchor=state[spec.recordKind]?.find(r=>r.id===spec.recordId&&r.seriesId===spec.seriesId);if(!anchor)fail(404,'Select a saved recurring occurrence.');if(spec.scope==='One'&&Date.parse(anchor.start)<=Date.now())fail(409,'Historical and active occurrences must be retained.');
   for(const kind of ['shifts','coverage'])for(const record of state[kind])if(record.seriesId===spec.seriesId&&Date.parse(record.start)>Date.now()&&(spec.scope==='All'||spec.scope==='Future'&&record.start>=anchor.start||spec.scope==='One'&&record.id===anchor.id&&kind===spec.recordKind))originals.push({kind,record:structuredClone(record)});
   if(!originals.length)fail(409,'No future occurrences remain in this selection.');generated={rows:originals.map(o=>R.row({...o.record,originalId:o.record.id,originalKind:o.kind,disposition:spec.operation==='Cancel'?'Cancel':o.kind==='coverage'?'Requirement':'Assign'},'existing-'+o.kind+'-'+o.record.id)),rule:{scope:spec.scope,operation:spec.operation}};
   if(spec.operation==='Edit'&&spec.patch){const patch=spec.patch;if(!patch||typeof patch!=='object'||Object.keys(patch).some(k=>!['startTime','endTime','location','staffId','requirements'].includes(k))||Object.values(patch).some(v=>typeof v!=='string'))fail(400,'Invalid series changes.');generated.rows=generated.rows.map(r=>{const next={...r};if(patch.location)next.location=patch.location;if(patch.requirements!==undefined)next.requirements=patch.requirements;if(patch.staffId!==undefined&&r.originalKind==='shifts'){next.staffId=patch.staffId;next.disposition=patch.staffId?'Assign':'Unfilled';}if(patch.startTime||patch.endTime){const startTime=patch.startTime||r.start.slice(11),endTime=patch.endTime||r.end.slice(11),day=r.start.slice(0,10);next.start=day+'T'+startTime;next.end=(endTime<=startTime?C.addDays(day,1):day)+'T'+endTime;}return R.row(next);});}
   if(spec.operation==='Edit'&&spec.replacementRule){
    if(spec.scope==='One')fail(400,'Pattern replacement requires future occurrences or entire series. Use occurrence fields for a single change.');
    if(originals.some(o=>o.kind!==spec.recordKind||o.record.staffId!==anchor.staffId||o.record.location!==anchor.location||o.record.requirements!==anchor.requirements))fail(400,'Mixed-position series require individual or bulk row edits rather than replacing one recurrence pattern.');
    const first=generated.rows.slice().sort((a,b)=>a.start.localeCompare(b.start))[0],day=spec.replacementFrom||first.start.slice(0,10),time=R.period(first.start,first.end),replacement=R.recur({...first,originalId:undefined,originalKind:undefined,start:day+'T'+time.startTime,end:C.addDays(day,time.days)+'T'+time.endTime,rule:spec.replacementRule});
    const cancelled=originals.map(o=>R.row({...o.record,originalId:o.record.id,originalKind:o.kind,disposition:'Cancel'},'replace-'+o.kind+'-'+o.record.id));
    generated={rows:[...cancelled,...replacement.rows.map(r=>({...r,key:'new-'+r.key,...(spec.recordKind==='coverage'?{disposition:'Requirement'}:{})}))],rule:{...replacement.rule,replacesFuturePattern:true}};
   }
  }else fail(400,'Unsupported scheduling source.');
  if(!generated.rows.length)fail(400,'The pattern has no occurrences.');if(generated.rows.length>R.MAX_ROWS)fail(400,'Use at most 500 draft rows, including retained cancellation records.');return {...generated,originals};
 }
 async function handle(route,req,user,data){
  if(!supervisor(user))fail(403,'Only an administrator or manager can manage schedule drafts and templates.');
  if(route==='/api/scheduling'&&req.method==='GET'){const w=load();return {revision:w.revision,drafts:all('schedule_drafts'),templates:all('schedule_templates'),series:all('schedule_series'),history:all('schedule_archive'),rotations:all('rotation_drafts').map(publicRotation),publishedRotations:all('rotation_publications').map(publicPublication)};}
  if(route==='/api/scheduling/rotations/preview'&&req.method==='POST'){
   const w=load();if(data?.revision!==w.revision)fail(409,'Workspace changed. Refresh before reviewing rotations.');
   if(!id(data.anchorShiftId))fail(400,'Select a saved shift.');
   try{return {...reviewAgainstPublishedRoster(w.state,data.anchorShiftId,data.plan),revision:w.revision};}
   catch(error){if(error instanceof RotationInputError)fail(400,error.message);throw error;}
  }
  if(route==='/api/scheduling/rotations'&&req.method==='POST')return transaction(()=>{
   if(!id(data?.clientKey))fail(400,'A request identity is required.');
   const title=typeof data.title==='string'?data.title.trim():'';if(!title||title.length>150)fail(400,'Name this rotation draft with up to 150 characters.');
   const hash=fingerprint({title,anchorShiftId:data.anchorShiftId,plan:data.plan}),existing=db.prepare('SELECT body FROM rotation_drafts WHERE clientKey=?').get(data.clientKey);
   if(existing){const d=JSON.parse(existing.body);if(d.requestHash!==hash)fail(409,'This request identity was used for another draft.');return {draft:d,revision:load().revision};}
   const w=load();if(data.revision!==w.revision)fail(409,'Workspace changed. Refresh before saving rotations.');
   if(!id(data.anchorShiftId))fail(400,'Select a saved shift.');
   const review=checkedRotation(w.state,data.anchorShiftId,data.plan),meta=stamp(user),d={id:randomUUID(),clientKey:data.clientKey,requestHash:hash,title,anchorShiftId:data.anchorShiftId,plan:structuredClone(data.plan),savedRevision:w.revision,summary:rotationSummary(review),status:'Draft',createdAt:meta.updatedAt,createdBy:user.username,...meta};
   validateStored('rotation',d);db.prepare('INSERT INTO rotation_drafts VALUES(?,?,?)').run(d.id,d.clientKey,JSON.stringify(d));
   audit(user.username,'Save rotation draft',null,{id:d.id,title:d.title,anchorShiftId:d.anchorShiftId});return {draft:d,revision:w.revision};
  });
  if(route==='/api/scheduling/rotations'&&req.method==='GET')return {rotations:all('rotation_drafts').map(publicRotation),revision:load().revision};
  if(route==='/api/scheduling/preview'&&req.method==='POST'){const w=load();if(data.revision!==w.revision)fail(409,'Workspace changed. Refresh before previewing.');const p=plan(w.state,data.spec);return {...p,...review(w.state,p),revision:w.revision};}
  if(route==='/api/scheduling/drafts'&&req.method==='POST')return transaction(()=>{
   if(!id(data.clientKey))fail(400,'A request identity is required.');const existing=db.prepare('SELECT body FROM schedule_drafts WHERE clientKey=?').get(data.clientKey),hash=fingerprint({title:data.title,spec:data.spec});if(existing){const d=JSON.parse(existing.body);if(d.requestHash!==hash)fail(409,'This request identity was used for another draft.');return {draft:d,revision:load().revision};}
   const w=load();if(data.revision!==w.revision)fail(409,'Workspace changed. Preview again before saving.');const p=plan(w.state,data.spec),seriesId=data.spec.kind==='series'?data.spec.seriesId:randomUUID(),meta=stamp(user),d={id:randomUUID(),clientKey:data.clientKey,requestHash:hash,title:typeof data.title==='string'?data.title.trim():'',status:'Draft',source:data.spec.kind,rule:p.rule,rows:p.rows.map(r=>({...r,seriesId})),originals:p.originals,seriesId,createdAt:meta.updatedAt,createdBy:user.username,...meta};validateStored('draft',d);db.prepare('INSERT INTO schedule_drafts VALUES(?,?,?)').run(d.id,d.clientKey,JSON.stringify(d));audit(user.username,'Save schedule draft',null,d);return {draft:d,revision:w.revision};
  });
  const rotationPdf=route.match(/^\/api\/scheduling\/rotations\/publications\/([a-zA-Z0-9._-]+)\/pdf$/);
  if(rotationPdf&&req.method==='GET'){
   const publication=get('rotation_publications',rotationPdf[1]);
   return require('./rotation-pdf').build(publication,{demo:load().state.demo===true}).then(pdf=>({pdf,filename:'rotation-'+publication.plan.start.slice(0,10)+'.pdf'}));
  }
  const rotationMatch=route.match(/^\/api\/scheduling\/rotations\/([a-zA-Z0-9._-]+)(?:\/(discard|publish))?$/);
  if(rotationMatch){const [,key,action]=rotationMatch,w=load(),d=get('rotation_drafts',key);
   if(req.method==='GET'){let review=null,stale=null;try{review=reviewAgainstPublishedRoster(w.state,d.anchorShiftId,d.plan);}catch(error){if(!(error instanceof RotationInputError))throw error;stale=error.message;}return {draft:d,review,stale,revision:w.revision};}
   if(req.method!=='POST')fail(405,'Use a scheduling POST action.');
   return transaction(()=>{
    if(data.version!==d.version)fail(409,'This rotation draft changed. Reload it before saving.');
    if(d.status==='Published')fail(409,'This rotation draft was already published. Save a new draft to change the rotation.');
    const before={id:d.id,title:d.title,anchorShiftId:d.anchorShiftId};
    if(action==='discard'){db.prepare('DELETE FROM rotation_drafts WHERE id=?').run(d.id);audit(user.username,'Discard rotation draft',before,null);return {discarded:true,revision:load().revision};}
    if(action==='publish')return publishRotation(d,data,user);
    if(action)fail(404,'Unknown rotation draft action.');
    if(data.revision!==w.revision)fail(409,'Workspace changed. Refresh before saving rotations.');
    const title=typeof data.title==='string'?data.title.trim():d.title;if(!title||title.length>150)fail(400,'Name this rotation draft with up to 150 characters.');
    if(!id(data.anchorShiftId))fail(400,'Select a saved shift.');
    const review=checkedRotation(w.state,data.anchorShiftId,data.plan);
    Object.assign(d,{title,anchorShiftId:data.anchorShiftId,plan:structuredClone(data.plan),savedRevision:w.revision,summary:rotationSummary(review)},stamp(user));
    validateStored('rotation',d);put('rotation_drafts',d);audit(user.username,'Update rotation draft',before,{id:d.id,title:d.title,anchorShiftId:d.anchorShiftId});
    return {draft:d,revision:w.revision};
   });
  }
  const match=route.match(/^\/api\/scheduling\/drafts\/([a-zA-Z0-9._-]+)(?:\/(publish|discard|review))?$/);
  if(match){const [,key,action]=match;if(req.method==='GET'){const d=get('schedule_drafts',key),w=load();return {draft:d,review:d.status!=='Draft'&&d.savedReview?d.savedReview:review(w.state,d),revision:w.revision};}
   if(req.method!=='POST')fail(405,'Use a scheduling POST action.');return transaction(()=>{
    const d=get('schedule_drafts',key),w=load();if(d.status!=='Draft')fail(409,'This draft has already been published or discarded.');if(data.version!==d.version)fail(409,'Draft changed. Reload it before saving.');if(data.revision!==w.revision)fail(409,'Workspace changed. Review this draft again before continuing.');const before=structuredClone(d);
    if(!action){if(!Array.isArray(data.rows)||!data.rows.length||data.rows.length>R.MAX_ROWS)fail(400,'Use 1–500 draft rows.');const keys=new Set(d.rows.map(r=>r.key));if(data.rows.length!==d.rows.length||data.rows.some(r=>!keys.has(r.key)))fail(400,'Keep draft identities; skip unwanted occurrences instead.');d.rows=data.rows.map(input=>{const old=d.rows.find(r=>r.key===input.key),next=R.row({...input,seriesId:d.seriesId});if(next.originalId!==old.originalId||next.originalKind!==old.originalKind)fail(400,'Original occurrence links cannot change.');return next;});d.title=typeof data.title==='string'?data.title.trim():d.title;Object.assign(d,stamp(user));put('schedule_drafts',d);audit(user.username,'Edit schedule draft',before,d);return {draft:d,review:review(w.state,d),revision:w.revision};}
    if(action==='discard'){d.savedReview=review(w.state,d);d.status='Discarded';Object.assign(d,stamp(user));put('schedule_drafts',d);audit(user.username,'Discard schedule draft',before,d);return {draft:d,revision:w.revision};}
    if(action!=='publish')fail(404,'Unknown draft action.');const checked=review(w.state,d);if(checked.blocked)fail(409,'Draft has '+checked.blocked+' blocked occurrences. Correct them or choose Skip/Unfilled, save, and review again.');if(!checked.active)fail(409,'Every occurrence is skipped. Nothing to publish.');
    const state=w.state,at=new Date().toISOString(),records=[],unfilled=[];
    for(const r of d.rows){if(r.disposition==='Skip')continue;const old=r.originalId?d.originals.find(o=>o.record.id===r.originalId&&o.kind===r.originalKind):null;
     if(old){const index=state[old.kind].findIndex(x=>x.id===old.record.id);state[old.kind].splice(index,1);const archived={id:randomUUID(),seriesId:d.seriesId,kind:old.kind,record:old.record,reason:r.disposition==='Cancel'?'Cancelled':'Replaced by reviewed schedule',draftId:d.id,...stamp(user)};validateStored('archive',archived);db.prepare('INSERT INTO schedule_archive VALUES(?,?)').run(archived.id,JSON.stringify(archived));}
     if(r.disposition==='Cancel')continue;
    const meta={id:old?.record.id||randomUUID(),seriesId:d.seriesId,position:r.position,recurring:d.source==='recurrence'?d.rule.frequency!=='None':d.source==='series'?(d.rule.replacesFuturePattern?d.rule.frequency!=='None':old?.record.recurring===true):['template','legacy'].includes(d.source),scheduleStatus:'Published',start:r.start,end:r.end,location:r.location,requirements:r.requirements,createdAt:old?.record.createdAt||at,createdBy:old?.record.createdBy||user.username,updatedAt:at,updatedBy:user.username};
     if(r.disposition==='Assign'){const record={...meta,staffId:r.staffId};state.shifts.push(record);records.push({kind:'shifts',record});}
     else if(r.disposition==='Requirement'){const record={...meta,minimum:r.minimum};state.coverage.push(record);records.push({kind:'coverage',record});}
     else unfilled.push({r,meta});
    }
    // Unfilled rows are additional positions, including alongside assignments in
    // this batch. Merge equal rows so one employee cannot fill two separate rules.
    const groups=new Map();for(const {r,meta}of unfilled){const key=JSON.stringify([r.location.trim().toLowerCase(),r.position.trim().toLowerCase(),r.start,r.end,M.requirements(r.requirements).sort()]);if(!groups.has(key))groups.set(key,{r,meta,minimum:0});groups.get(key).minimum+=r.minimum;}
    for(const {r,meta,minimum}of groups.values()){const counted=new Set(state.shifts.filter(s=>s.location.trim().toLowerCase()===r.location.trim().toLowerCase()&&String(s.position||'').trim().toLowerCase()===r.position.trim().toLowerCase()&&s.start<=r.start&&s.end>=r.end&&!M.schedulingIssues(state,s.staffId,{...s,start:r.start,end:r.end,requirements:r.requirements},{explicitAvailability:true}).length).map(s=>s.staffId));const record={...meta,minimum:counted.size+minimum};if(record.minimum>50)fail(400,'This grouped requirement exceeds 50 positions.');state.coverage.push(record);records.push({kind:'coverage',record});}
    if(!db.prepare('SELECT id FROM schedule_series WHERE id=?').get(d.seriesId)){const series={id:d.seriesId,name:d.title,rule:d.rule,source:d.source,...stamp(user)};validateStored('series',series);db.prepare('INSERT INTO schedule_series VALUES(?,?)').run(series.id,JSON.stringify(series));}
    else if(d.rule.replacesFuturePattern){const series=get('schedule_series',d.seriesId);series.rule=d.rule;Object.assign(series,stamp(user));put('schedule_series',series);}
    d.savedReview=checked;d.reviewedRevision=w.revision;d.status='Published';d.publishedAt=at;d.publishedBy=user.username;d.publishedRecords=records.map(r=>({kind:r.kind,id:r.record.id}));Object.assign(d,stamp(user));put('schedule_drafts',d);const result=save(state,w.revision,user,'Publish reviewed schedule',before,{draft:d,records});return {...result,draft:d};
   });
  }
  if(route==='/api/scheduling/templates'&&req.method==='POST')return transaction(()=>{const normalized=R.template(data.template),meta=stamp(user),saved={...normalized,id:randomUUID(),archived:false,...meta};if(all('schedule_templates').some(t=>!t.archived&&t.name.toLowerCase()===saved.name.toLowerCase()))fail(409,'An active template already uses this name.');validateStored('template',saved);db.prepare('INSERT INTO schedule_templates VALUES(?,?)').run(saved.id,JSON.stringify(saved));audit(user.username,'Create schedule template',null,saved);return {template:saved};});
  const templateRoute=route.match(/^\/api\/scheduling\/templates\/([a-zA-Z0-9._-]+)$/);if(templateRoute&&req.method==='POST')return transaction(()=>{const old=get('schedule_templates',templateRoute[1]);if(data.version!==old.version)fail(409,'Template changed. Reload before saving.');const next={...old,...R.template(data.template||old),archived:data.archived===undefined?old.archived:data.archived,...stamp(user)};if(typeof next.archived!=='boolean')fail(400,'Invalid template archive state.');put('schedule_templates',next);audit(user.username,'Update schedule template',old,next);return {template:next};});
  fail(404,'Scheduling route not found.');
 }
 return {handle};
}
module.exports={createScheduling,review,validateStored};
