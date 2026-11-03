'use strict';
// Private in-progress inspections. Completed records still use the existing inspection API.
const {randomUUID,createHash}=require('node:crypto'),M=require('../frontend/model');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const uuid=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v),text=(v,max)=>typeof v==='string'&&v.length<=max;
const statuses=['Draft','Submitted','Archived'];
function snapshot(t){return {templateId:t.id,name:t.name,area:t.area||'',items:t.items.split(/\r?\n/),nextDue:t.nextDue};}
function fingerprint(s){return createHash('sha256').update(JSON.stringify([s.templateId,s.name,s.area,s.items])).digest('hex');}
function values(v,items){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['results','owner','due','nextDue'].includes(k)))fail(400,'Use recognized checklist draft fields. Evidence is attached after submission.');
 if(!Array.isArray(v.results)||v.results.length!==items.length||v.results.some(r=>!r||Object.keys(r).some(k=>!['result','notes'].includes(k))||!['','Pass','Fail','Not applicable'].includes(r.result)||!text(r.notes,10000)))fail(400,'Retain one valid partial answer for every checklist item.');
 if(!text(v.owner,10000)||!text(v.due,10)||v.due&&!M.validDate(v.due)||!text(v.nextDue,10)||v.nextDue&&!M.validDate(v.nextDue))fail(400,'Use valid optional draft dates and a responsible employee label.');
 return structuredClone(v);
}
function validateStored(db,state){
 if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='inspection_drafts'").get())return;
 const active=new Set();for(const row of db.prepare('SELECT * FROM inspection_drafts').all()){
  const d=JSON.parse(row.body),s=d?.snapshot;if(!d||Object.keys(d).some(k=>!['id','userId','templateId','status','snapshot','fingerprint','createdAt','updatedAt','version','values','inspectionId'].includes(k))||d.id!==row.id||d.userId!==row.userId||d.templateId!==row.templateId||d.status!==row.status||!uuid(d.id)||!uuid(d.version)||!statuses.includes(d.status)||!db.prepare('SELECT id FROM users WHERE id=?').get(d.userId)||!s||s.templateId!==d.templateId||!text(s.name,10000)||!s.name.trim()||!text(s.area,150)||!Array.isArray(s.items)||!s.items.length||s.items.length>100||s.items.some(v=>!text(v,10000)||!v.trim())||!M.validDate(s.nextDue)||d.fingerprint!==fingerprint(s)||![d.createdAt,d.updatedAt].every(v=>typeof v==='string'&&Number.isFinite(Date.parse(v))))throw Error('Invalid private inspection draft history.');
  values(d.values,s.items);
  if(d.status==='Draft'){const key=d.userId+'|'+d.templateId;if(active.has(key))throw Error('Duplicate private inspection drafts.');active.add(key);}
  if(d.status==='Draft'&&!state.templates.some(t=>t.id===d.templateId))throw Error('Inspection draft has no retained checklist.');
  if(d.status==='Submitted'&&!state.inspections.some(i=>i.id===d.inspectionId&&i.templateId===d.templateId&&i.name===s.name&&(i.area||'')===s.area&&JSON.stringify(i.results.map(r=>({result:r.result,notes:r.notes})))===JSON.stringify(d.values.results)))throw Error('Inspection draft submission receipt is missing.');
 }
}
function owned(db,user,id){const row=db.prepare('SELECT body FROM inspection_drafts WHERE id=? AND userId=?').get(id,user.id);if(!row)fail(404,'Inspection draft not found.');return JSON.parse(row.body);}
function assertTemplate(state,data){if(data.templateSnapshot===undefined)return;const t=state.templates.find(t=>t.id===data.templateId);if(!t||!data.templateSnapshot||fingerprint(snapshot(t))!==fingerprint(data.templateSnapshot))fail(409,'The checklist changed after you opened it. Your answers are kept; review the current checklist before submitting.');}
function markSubmitted({db,state,user,data,inspectionId,audit}){
 if(!data.draftId)return;
 const d=owned(db,user,data.draftId);if(d.status!=='Draft')fail(409,'This draft was already submitted or archived. Reload it to review its saved receipt.');if(data.draftVersion!==d.version)fail(409,'The inspection draft changed in another session. Your entries are kept; reload the saved draft before submitting.');
 const t=state.templates.find(t=>t.id===d.templateId);if(data.templateId!==d.templateId||!t||fingerprint(snapshot(t))!==d.fingerprint)fail(409,'The approved checklist changed. Review the retained draft and start a current checklist; no inspection was submitted.');
 const before=structuredClone(d),record=state.inspections.find(i=>i.id===inspectionId),task=state.tasks.find(t=>t.inspectionId===inspectionId);if(!record)fail(409,'The submitted inspection is missing.');d.values={results:record.results.map(r=>({result:r.result,notes:r.notes})),owner:task?.owner||'',due:task?.due||'',nextDue:user.role==='employee'?'':data.nextDue||''};d.status='Submitted';d.inspectionId=inspectionId;d.updatedAt=new Date().toISOString();d.version=randomUUID();db.prepare('UPDATE inspection_drafts SET status=?,body=? WHERE id=?').run(d.status,JSON.stringify(d),d.id);audit(user.username,'Submit saved inspection draft',before,d);
}
function createInspectionDrafts({db,load,transaction,audit,portal}){
 db.exec(`CREATE TABLE IF NOT EXISTS inspection_drafts(id TEXT PRIMARY KEY,userId TEXT NOT NULL,templateId TEXT NOT NULL,status TEXT NOT NULL,body TEXT NOT NULL);
 CREATE UNIQUE INDEX IF NOT EXISTS inspection_drafts_active_owner ON inspection_drafts(userId,templateId) WHERE status='Draft';`);
 function authorized(user){if(user.role==='employee'){const p=portal.profile(user),row=db.prepare('SELECT body FROM employee_permissions WHERE staffId=?').get(p.id);if(!row||JSON.parse(row.body).inspections!==true)fail(403,'Supervisor permission is required for checklist drafts.');}else if(!['admin','manager','operator'].includes(user.role))fail(403,'Your role cannot use inspection drafts.');}
 function publicDraft(d,state){const t=state.templates.find(t=>t.id===d.templateId);return {...d,stale:!t||fingerprint(snapshot(t))!==d.fingerprint};}
 function store(d){db.prepare('INSERT INTO inspection_drafts VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,body=excluded.body').run(d.id,d.userId,d.templateId,d.status,JSON.stringify(d));}
 function handle(route,req,user,data){
  authorized(user);const match=route.match(/^\/api\/inspection-drafts(?:\/([a-f0-9-]{36})(?:\/(archive))?)?$/);if(!match)fail(404,'Inspection draft route not found.');
  if(req.method==='GET'){const {state}=load();if(match[1])return {draft:publicDraft(owned(db,user,match[1]),state)};const rows=db.prepare("SELECT body FROM inspection_drafts WHERE userId=? AND status='Draft' ORDER BY rowid DESC").all(user.id).map(r=>publicDraft(JSON.parse(r.body),state));return {drafts:rows.map(d=>({id:d.id,version:d.version,templateId:d.templateId,name:d.snapshot.name,area:d.snapshot.area,updatedAt:d.updatedAt,answered:d.values.results.filter(r=>r.result).length,total:d.values.results.length,stale:d.stale}))};}
  if(req.method!=='POST')fail(405,'Use the supported inspection draft actions.');
  return transaction(()=>{
   authorized(user);const {state}=load();if(match[2]==='archive'){const d=owned(db,user,match[1]);if(d.status!=='Draft'||d.version!==data.version)fail(409,'This draft changed. Reload it before archiving.');const before=structuredClone(d);d.status='Archived';d.updatedAt=new Date().toISOString();d.version=randomUUID();store(d);audit(user.username,'Archive inspection draft',before,d);return {draft:publicDraft(d,state)};}
   if(match[1])fail(404,'Use Save draft to update incomplete results.');const t=state.templates.find(t=>t.id===data.templateId);if(!t)fail(400,'Choose a retained approved checklist.');if(!data.id&&data.templateSnapshot===undefined)fail(400,'Include the checklist snapshot you reviewed before saving a new draft.');assertTemplate(state,data);const s=snapshot(t),draftValues=values(data.values,s.items);let d,before=null;
   if(data.id){d=owned(db,user,data.id);if(d.status!=='Draft'||d.version!==data.version)fail(409,'The draft changed in another session. Your entries are kept; reload its current version.');if(d.templateId!==t.id||d.fingerprint!==fingerprint(s))fail(409,'The checklist changed. Retain this draft and review the current checklist before continuing.');before=structuredClone(d);}else{const existing=db.prepare("SELECT id FROM inspection_drafts WHERE userId=? AND templateId=? AND status='Draft'").get(user.id,t.id);if(existing)fail(409,'You already have a saved draft for this checklist. Resume it instead of creating a duplicate.');if(db.prepare("SELECT count(*) n FROM inspection_drafts WHERE userId=? AND status='Draft'").get(user.id).n>=100)fail(400,'Review your existing 100 saved drafts before starting another.');d={id:randomUUID(),userId:user.id,templateId:t.id,status:'Draft',snapshot:s,fingerprint:fingerprint(s),createdAt:new Date().toISOString()};}
   d.values=draftValues;d.updatedAt=new Date().toISOString();d.version=randomUUID();store(d);audit(user.username,'Save private inspection draft',before,d);return {draft:publicDraft(d,state)};
  });
 }
 return {handle};
}
module.exports={createInspectionDrafts,markSubmitted,validateStored,assertTemplate};
