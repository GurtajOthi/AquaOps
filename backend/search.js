'use strict';
// Search projects explicit safe fields; it never indexes audit, account secrets,
// incident bodies, staff notes/contact details, or private request attachments.
const M=require('../frontend/model');
const supervisor=u=>['admin','manager'].includes(u.role);
function catalog(user,permissions={}){
 const employee=user.role==='employee',management=supervisor(user),write=user.role!=='viewer';
 const rows=[],add=(title,route,group='Pages',target='',planning='')=>rows.push({id:group+':'+title,title,route,group,target,planning,kind:'command',detail:group==='Pages'?'Open '+title:title==='Add Staff'?'Add Employee · start guided staff setup':'Start an authorized workflow'});
 if(employee){
  for(const [title,route]of [['My Dashboard','my-dashboard'],['My Schedule','my-schedule'],['My Tasks','my-tasks'],['Requests','my-requests'],['Availability','my-availability'],['Certifications','my-certifications'],['Daily Operations','my-operations'],['Facility Documents','my-documents']])add(title,route);
  add('Update Availability','my-availability','Actions','portal-availability');add('Request Shift Coverage','my-requests','Actions','portal-request');add('Report Maintenance Issue','my-operations','Actions','portal-request');
  if(permissions.chemistry)add('Log Chemistry','my-operations','Actions','portal-chemistry');
  if(permissions.inspections)add('Start Inspection','my-operations','Actions','portal-inspection');
 }else{
  for(const [title,route]of [['Dashboard','dashboard'],['View Staff','staff'],['Certifications','staff'],['Maintenance Tasks','tasks'],['Inspections','inspections'],['Pool Operations','operations'],['Chemistry Logs','operations'],['Inventory','inventory'],['Documents','documents'],['Reports','reports']])add(title,route);
  if(management){add('Open Schedule','schedule');add('Find Replacement','recommendations','Actions');add('Continue Facility Setup','onboarding','Actions');add('Requests & Team','people');add('Add Shift','schedule','Actions','','new');add('Add Staff','staff','Actions','staff');}
  if(write){add('Log Chemistry','operations','Actions','chemistry');add('Create Maintenance Task','tasks','Actions','tasks');add('Start Inspection','inspections','Actions','inspection-template');}
 }
 add('Notifications','alerts');add('My Account & Settings','settings');return rows;
}
function createSearch({db,load,portal}){
 const requests=new Map(),fold=value=>String(value??'').normalize('NFKC').toLowerCase();
 db.function('aqua_search_fold',{deterministic:true},fold);
 function search(user,query){
  if(typeof query!=='string'||query.length>100||/[\u0000-\u001f]/.test(query))throw Object.assign(Error('Enter up to 100 printable search characters.'),{status:400});
  const now=Date.now(),entry=requests.get(user.id);if(entry&&now-entry.start<60000){if(++entry.count>90)throw Object.assign(Error('Search is busy. Wait a moment and try again.'),{status:429});}else requests.set(user.id,{start:now,count:1});
  if(requests.size>1000)for(const [id,value]of requests)if(now-value.start>60000)requests.delete(id);
  const q=fold(query).trim(),tokens=q.split(/\s+/).filter(Boolean).slice(0,8),employee=user.role==='employee',staffId=employee?portal.profile(user).id:'',permissions=employee?JSON.parse(db.prepare('SELECT body FROM employee_permissions WHERE staffId=?').get(staffId)?.body||'{}'):{};
  if(q.split(/\s+/).filter(Boolean).length>8)throw Object.assign(Error('Use up to eight search words.'),{status:400});
  const commands=catalog(user,permissions),rank=row=>{const title=fold(row.title),text=fold(title+' '+row.group+' '+row.detail);return tokens.every(t=>text.includes(t))?(title===q?1000:title.startsWith(q)?700:tokens.every(t=>title.includes(t))?500:200)+(row.group==='Actions'?20:0):-1;};
  let result=commands;if(q){
   result=[...commands];
   const restrictedDuplicate=supervisor(user)?"lower(trim(coalesce(json_extract(d.value,'$.category'),'')))='incident records'":"(json_extract(d.value,'$.access')='Supervisors' OR lower(trim(coalesce(json_extract(d.value,'$.category'),'')))='incident records')";
   const documentScope="lower(trim(coalesce(json_extract(j.value,'$.category'),'')))!='incident records' AND NOT EXISTS(SELECT 1 FROM json_each(w.body,'$.documents') d WHERE json_extract(d.value,'$.fileId')=json_extract(j.value,'$.fileId') AND "+restrictedDuplicate+")"+(supervisor(user)?'':" AND coalesce(json_extract(j.value,'$.access'),'All staff')!='Supervisors'")+(employee?" AND (coalesce(json_extract(j.value,'$.taskId'),'')='' OR EXISTS(SELECT 1 FROM task_staff t WHERE t.taskId=json_extract(j.value,'$.taskId') AND t.staffId=?))":'');
   const specs=[
    ['staff','Staff','staff',['name','role'],employee?'json_extract(j.value,\'$.id\')=?':'1',employee?[staffId]:[]],
    ['shifts','Shifts',employee?'my-schedule':'staff',['location','start','end','position','staffName'],employee?'json_extract(j.value,\'$.staffId\')=?':'1',employee?[staffId]:[]],
    ['tasks','Maintenance tasks',employee?'my-tasks':'tasks',['name','status','priority','due'],employee?"EXISTS(SELECT 1 FROM task_staff t WHERE t.taskId=json_extract(j.value,'$.id') AND t.staffId=?)":'1',employee?[staffId]:[]],
    ['documents','Documents',employee?'my-documents':'documents',['name','category'],documentScope,employee?[staffId]:[]],
    ['inspections','Inspections',employee?'my-operations':'inspections',['name','recordedAt'],employee?"json_extract(j.value,'$.staffId')=? AND json_extract(j.value,'$.createdBy')=?":'1',employee?[staffId,user.username]:[]],
    ['templates','Inspection templates',employee?'my-operations':'inspections',['name','nextDue'],employee&&!permissions.inspections?'0':'1',[]],
    ['qualifications','Certifications',employee?'my-certifications':'staff',['name','expiry'],employee?"json_extract(j.value,'$.staffId')=?":'1',employee?[staffId]:[]],
    ...(!employee?[['chemistry','Chemistry','operations',['measuredAt','recordedAt','chlorine','ph','temperature'],'1',[]]]:[]),
    ...(!employee?[['equipment','Equipment','operations',['name','status','nextDue'],'1',[]],['inventory','Inventory','inventory',['name','unit','quantity'],'1',[]]]:[])
   ];
   for(const [kind,group,route,fields,scope,params]of specs){
    // Only trusted collection/field names enter SQL; terms and identities are bound.
    const expression=k=>k==='staffName'?"(SELECT json_extract(person.value,'$.name') FROM json_each(w.body,'$.staff') person WHERE json_extract(person.value,'$.id')=json_extract(j.value,'$.staffId') LIMIT 1)":"json_extract(j.value,'$."+k+"')";
    const text="aqua_search_fold(? || ' ' || "+fields.map(k=>"coalesce(CAST("+expression(k)+" AS TEXT),'')").join(" || ' ' || ")+")",where=tokens.map(()=>`instr(${text},?)>0`).join(' AND '),values=tokens.flatMap(t=>[group.toLowerCase(),t]);
    const rows=db.prepare(`SELECT json_extract(j.value,'$.id') id,${fields.map((k,i)=>`${expression(k)} f${i}`).join(',')} FROM workspace w,json_each(w.body,'$.${kind}') j WHERE w.id=1 AND (${scope}) AND ${where} ORDER BY CASE WHEN aqua_search_fold(json_extract(j.value,'$.${fields[0]}'))=? THEN 0 WHEN instr(aqua_search_fold(json_extract(j.value,'$.${fields[0]}')),?)=1 THEN 1 ELSE 2 END, aqua_search_fold(json_extract(j.value,'$.${fields[0]}')) LIMIT 12`).all(...params,...values,q,q);
    for(const row of rows){const title=String(row.f0||(group==='Chemistry'?'Chemistry reading':group)).slice(0,160),detail=fields.slice(1).map((_,i)=>row['f'+(i+1)]).filter(v=>v!==null&&v!==undefined&&v!=='').join(' · ').slice(0,200);result.push({id:kind+':'+row.id,recordId:row.id,kind,group,title,detail,...(kind==='shifts'?{date:row.f1.slice(0,10)}:{}),route:employee&&kind==='staff'?'my-dashboard':route});}
   }
   if(supervisor(user)){
    const rows=db.prepare("SELECT j.value FROM workspace w,json_each(w.body,'$.coverage') j WHERE w.id=1 AND "+tokens.map(()=>"instr(aqua_search_fold('coverage gaps uncovered unfilled staffing shift schedule ' || coalesce(json_extract(j.value,'$.location'),'') || ' ' || coalesce(json_extract(j.value,'$.position'),'') || ' ' || coalesce(json_extract(j.value,'$.start'),'') || ' ' || coalesce(json_extract(j.value,'$.end'),'')),?)>0").join(' AND ')+' LIMIT 8').all(...tokens);let state;
    for(const row of rows){const c=JSON.parse(row.value);if(Date.parse(c.end)<=now)continue;state??=load().state;const gaps=M.coverageGaps(state,c);if(gaps.length)result.push({id:'coverage:'+c.id,recordId:c.id,kind:'coverage',group:'Coverage gaps',title:c.location,detail:'Uncovered shift / staffing period · '+(c.position?c.position+' · ':'')+c.start+' – '+c.end+' · '+Math.max(...gaps.map(g=>g.missing))+' unfilled',route:'recommendations',recommendationTarget:'coverage:'+c.id});}
   }
  }
  return {results:result.map(row=>({...row,score:rank(row)})).filter(r=>r.score>=0).sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title)).slice(0,30),limit:30};
 }
 return {search};
}
module.exports={createSearch,catalog};
