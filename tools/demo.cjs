'use strict';
// Fictional demo generations are isolated from data/. Reset creates a new
// generation and retains the old one; it never deletes a database.
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {createServer}=require('../server'),M=require('../frontend/model');
const defaultRoot=path.join(__dirname,'../demo-data'),password='AquaOps-Demo-2026!';
// Resolve existing ancestors as well as the requested leaf: junctions/symlinks
// must not turn a supposedly isolated demo path into the facility directory.
function canonicalPath(value){const candidate=path.resolve(value);let ancestor=candidate;while(!fs.existsSync(ancestor))ancestor=path.dirname(ancestor);const resolved=path.resolve(fs.realpathSync.native(ancestor),path.relative(ancestor,candidate));return process.platform==='win32'?resolved.toLowerCase():resolved;}
function within(candidate,parent){return candidate===parent||candidate.startsWith(parent+path.sep);}
function resolveGeneration(root){const manifest=path.join(root,'current.json');if(!fs.existsSync(manifest))return null;const config=JSON.parse(fs.readFileSync(manifest,'utf8'));if(!/^run-[a-f0-9-]{36}$/.test(config.generation))throw Error('Invalid demo generation.');const dataDir=path.join(root,config.generation),marker=JSON.parse(fs.readFileSync(path.join(dataDir,'demo-marker.json'),'utf8'));if(marker.kind!=='aquaops-fictional-demo')throw Error('This directory is not an AquaOps demo.');return dataDir;}
const local=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
function makeState(clock=Date.now()){
  const state=M.blank();state.demo=true;const now=new Date(clock),at=now.toISOString(),date=local(now).slice(0,10),dateAt=(days,hour)=>{const d=new Date(now);d.setDate(d.getDate()+days);d.setHours(hour,0,0,0);return local(d);},meta={createdAt:at,updatedAt:at,createdBy:'demo.manager',updatedBy:'demo.manager'};
  const names=['Alex Morgan','Jordan Patel','Taylor Chen','Casey Brooks','Riley Singh','Morgan Ellis','Jamie Rivera','Cameron Lee','Avery Wilson','Quinn Parker','Reese Campbell','Skyler Bennett'];
  state.staff=names.map((name,i)=>({id:'demo-staff-'+i,name,role:i===0?'Head Lifeguard':i>8?'Aquatic Instructor':'Lifeguard',email:'employee'+i+'@aquaops.example.test',notes:'Fictional demonstration employee',status:'Active',...meta}));
  for(const [i,p] of state.staff.entries())for(const name of ['Lifeguard','First Aid'])state.qualifications.push({id:randomUUID(),staffId:p.id,name,expiry:i===10?date:new Date(now.getTime()+(i===11?12:365)*86400000).toISOString().slice(0,10),reference:'DEMO-NOT-A-CREDENTIAL-'+i,...meta});
  state.availability=state.staff.map(p=>({id:randomUUID(),staffId:p.id,start:dateAt(-7,0),end:dateAt(30,23),type:'Available',notes:'Fictional confirmed availability',...meta}));
  // A whole day of shift blocks, not only the block around seeding time: a visitor who
  // opens the demo at any hour should see the block that is running now, and the
  // blocks match the ones seeded for the rest of the week.
  const dayStart=dateAt(0,8),dayEnd=dateAt(0,12);
  for(let i=0;i<3;i++)state.shifts.push({id:randomUUID(),staffId:state.staff[i].id,start:dateAt(0,8+i*4),end:dateAt(0,12+i*4),location:'Main Pool',requirements:'Lifeguard\nFirst Aid',...meta});
  for(let day=1;day<=7;day++)for(let i=0;i<3;i++)state.shifts.push({id:randomUUID(),staffId:state.staff[(day+i)%8].id,start:dateAt(day,8+i*4),end:dateAt(day,12+i*4),location:i===2?'Teaching Pool':'Main Pool',requirements:'Lifeguard\nFirst Aid',...meta});
  state.coverage=[{id:randomUUID(),location:'Main Pool',start:dayStart,end:dayEnd,minimum:2,requirements:'Lifeguard\nFirst Aid',...meta},{id:randomUUID(),location:'Main Pool',start:dateAt(1,8),end:dateAt(1,12),minimum:2,requirements:'Lifeguard\nFirst Aid',...meta},{id:randomUUID(),location:'Teaching Pool',start:dateAt(2,12),end:dateAt(2,16),minimum:1,requirements:'Lifeguard',...meta}];
  state.coverage.push({id:'demo-coverage-drill',location:'Demo Coverage Drill',start:dateAt(3,12),end:dateAt(3,16),minimum:1,requirements:'Lifeguard\nFirst Aid',...meta});
  state.availability.push({id:randomUUID(),staffId:'demo-staff-3',start:dateAt(3,12),end:dateAt(3,16),type:'Unavailable',notes:'Fictional conflict for the coverage walkthrough',...meta});
  state.facility=[{id:'demo-facility',name:'Harbour Aquatic Centre — FICTIONAL DEMO',status:'Restricted',notes:'Fictional training scenario. Teaching pool lane closure under review.',chemistryInterval:120,batherLimit:120,...meta}];
  state.facilitySetup={areas:'Main Pool, Teaching Pool',operatingHours:'Demo: daily 06:00–22:00',staffRoles:'Lifeguard, Head Lifeguard, Aquatic Instructor',certificationRequirements:'Fictional: Lifeguard and First Aid',maintenanceCategories:'Pumps, filtration, cleaning',inventoryCategories:'Chemicals, rescue equipment, first aid',reviewedAt:at,reviewedBy:'demo.manager'};
  // Explicitly fictional demonstration limits; never copied to a real facility.
  state.thresholds=[{id:randomUUID(),measurement:'chlorine',minimum:1,maximum:3,notes:'DEMO ONLY — not facility operating or regulatory guidance',...meta},{id:randomUUID(),measurement:'ph',minimum:7.2,maximum:7.8,notes:'DEMO ONLY — review actual facility procedures independently',...meta}];
  for(let i=12;i>=0;i--){const when=new Date(now.getTime()-i*3600000);state.chemistry.push({id:randomUUID(),chlorine:i===0?3.4:Number((2.2+(i%4)/10).toFixed(1)),ph:Number((7.3+(i%3)/10).toFixed(1)),temperature:28+(i%3)/2,alkalinity:90,notes:i===0?'Fictional high reading: supervisor retest pending':'Fictional scheduled chemistry reading',recordedAt:when.toISOString(),...meta});}
  state.tasks=[['Filter Clean & Backwash','Scheduled','High',-1],['Chemical Delivery','Confirmed','Normal',1],['Heater Inspection','In Progress','High',0],['Restock rescue supplies','Scheduled','Normal',2],['Deck cleaning round','In Progress','Normal',-1]].map(([name,status,priority,due],i)=>({id:'demo-task-'+i,name,status,priority,due:dateAt(due,0).slice(0,10),owner:state.staff[i].name,category:'Maintenance',...meta}));
  // Total chlorine, plus the two inputs the water balance index needs, so neither the
  // supplemental-measurement view nor the index shows an empty state on a cold visit.
  state.chemistryParameters=[{id:'demo-total-chlorine',name:'Total chlorine',unit:'ppm',minimum:0,maximum:5,notes:'FICTIONAL DEMO RANGE ONLY. Not facility or regulatory operating guidance.',required:false,active:true},{id:'demo-calcium-hardness',name:'Calcium hardness',unit:'ppm as CaCO3',minimum:150,maximum:400,notes:'FICTIONAL DEMO RANGE ONLY. Not facility or regulatory operating guidance.',required:false,active:true},{id:'demo-tds',name:'TDS',unit:'ppm',minimum:200,maximum:1500,notes:'FICTIONAL DEMO RANGE ONLY. Not facility or regulatory operating guidance.',required:false,active:true}];
  for(const reading of state.chemistry)reading.additional=M.captureAdditional(state,[{parameterId:'demo-total-chlorine',value:Number((reading.chlorine+0.4).toFixed(1))},{parameterId:'demo-calcium-hardness',value:250},{parameterId:'demo-tds',value:800}]);
  state.equipment=[['Circulation pumps','Running'],['Heater','Needs attention'],['Chemical feed','Running'],['First aid kit','Needs attention']].map(([name,status])=>({id:randomUUID(),name,status,notes:'Fictional demo status',nextDue:date,...meta}));
  // Explicit relationships in new fictional generations only; retained demos are never rewritten.
  state.tasks[0].equipmentId=state.equipment[0].id;state.tasks[2].equipmentId=state.equipment[1].id;
  state.inventory=[['Chlorine test reagents',2,'kits',4],['Disposable gloves',12,'boxes',5],['Rescue tubes',3,'units',4],['pH test tablets',8,'packs',3]].map(([name,quantity,unit,threshold])=>({id:randomUUID(),name,quantity,unit,threshold,...meta}));
  state.adjustments=state.inventory.map(i=>({id:randomUUID(),itemId:i.id,name:i.name,delta:i.quantity,unit:i.unit,reason:'Fictional initial stock',recordedAt:at,actor:'demo.manager'}));
  state.adjustments[1].delta+=1;state.adjustments.push({id:randomUUID(),itemId:state.inventory[1].id,name:state.inventory[1].name,delta:-1,unit:state.inventory[1].unit,reason:'Fictional glove consumption',recordedAt:new Date(now.getTime()-86400000).toISOString(),actor:'demo.employee3'});
  state.templates=[{id:'demo-opening',name:'Opening safety check — DEMO',items:'Review emergency equipment\nCheck pool deck\nRecord chemistry',nextDue:dateAt(-1,0).slice(0,10),...meta},{id:'demo-closing',name:'Closing check — DEMO',items:'Confirm all bathers have left\nSecure chemicals and equipment\nRecord outstanding concerns',nextDue:date,...meta}];
  const inspectionId=randomUUID(),correctiveId=randomUUID();state.tasks.push({id:correctiveId,name:'Corrective action: replace worn rescue tube',status:'Scheduled',priority:'High',due:date,owner:state.staff[0].name,category:'Inspection',inspectionId,...meta});state.inspections=[{id:inspectionId,templateId:'demo-opening',name:'Opening safety check — DEMO',owner:'Demo Manager',createdBy:'demo.manager',recordedAt:at,results:[{label:'Emergency equipment',result:'Fail',notes:'Fictional worn rescue tube',taskId:correctiveId},{label:'Pool deck',result:'Pass',notes:'Fictional clear deck'}]}];
  state.incidents=[{id:randomUUID(),title:'Fictional minor deck slip',occurredAt:dateAt(-1,14),location:'Main Pool deck',severity:'Low',description:'Fictional training scenario; no real person or medical information.',response:'Demo supervisor reviewed deck conditions.',status:'Under review',recordedAt:at,...meta}];
  state.reports=[{id:randomUUID(),category:'Maintenance',title:'Fictional weekly equipment review',owner:'Demo Manager',notes:'Review heater and rescue equipment in this demonstration.',recordedAt:at,...meta}];
  const fileId=randomUUID();state.documents=[{id:randomUUID(),name:'Demo operating procedure — fictional',category:'Procedures',url:'',fileId,fileName:'demo-procedure.txt',access:'All staff',...meta}];
  const artId=randomUUID();state.documents.push({id:randomUUID(),name:'Fictional plant-room illustration',category:'Maintenance photos',url:'',fileId:artId,fileName:'demo-maintenance-illustration.png',access:'All staff',taskId:'demo-task-2',...meta});state.taskupdates.push({id:randomUUID(),taskId:'demo-task-2',notes:'Code-drawn fictional demonstration illustration, not real equipment evidence.',completion:45,fileId:artId,fileName:'demo-maintenance-illustration.png',recordedAt:at,actor:'demo.manager'});
  return {state:M.validate(state),files:[{id:fileId,name:'demo-procedure.txt',base64:Buffer.from('AQUAOPS FICTIONAL DEMO\nThis is sample content, not a facility procedure. Follow actual approved procedures and emergency plans.').toString('base64')},{id:artId,name:'demo-maintenance-illustration.png',base64:require('./demo-art.cjs').demoIllustration().toString('base64')}]};
}
async function initializeDemo({root=defaultRoot,reset=false}={}){
  const absolute=path.resolve(root),resolved=canonicalPath(absolute),protectedRoots=[path.resolve(__dirname,'../data'),process.env.AQUAOPS_DATA_DIR].filter(Boolean).map(canonicalPath);if(protectedRoots.some(actual=>within(resolved,actual)))throw Error('Demo must be outside the real data directory.');fs.mkdirSync(absolute,{recursive:true});const current=resolveGeneration(absolute);if(current){const generationPath=canonicalPath(current);if(!within(generationPath,resolved)||protectedRoots.some(actual=>within(generationPath,actual)))throw Error('Demo generation must remain inside its isolated directory and outside facility data.');}if(current&&!reset)return {dataDir:current,created:false,accounts:['demo.admin','demo.manager','demo.employee'],password};
  const generation='run-'+randomUUID(),dataDir=path.join(absolute,generation);fs.mkdirSync(dataDir);fs.writeFileSync(path.join(dataDir,'demo-marker.json'),JSON.stringify({kind:'aquaops-fictional-demo',createdAt:new Date().toISOString()}));
  const server=createServer({dataDir});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;let cookie='',csrf='';
  async function req(route,data){const r=await fetch(base+route,{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json','X-AquaOps-Client':'1','X-CSRF-Token':csrf},body:JSON.stringify(data)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const body=await r.json();if(!r.ok)throw Error(body.error);if(body.csrf)csrf=body.csrf;return body;}
  async function optional(route,data){try{return await req(route,data);}catch(error){console.warn('Demo seed skipped '+route+': '+error.message);return null;}}
  try{
    await req('/api/setup',{token:fs.readFileSync(path.join(dataDir,'setup-token.txt'),'utf8'),username:'demo.admin',name:'Demo Administrator',password});const seeded=makeState();let result=await req('/api/import',{revision:0,...seeded});
    await req('/api/users',{username:'demo.manager',name:'Demo Manager',role:'manager',password});
    for(let i=0;i<12;i++)await req('/api/users',{username:i===0?'demo.employee':'demo.employee'+(i+1),name:seeded.state.staff[i].name,role:'employee',staffId:seeded.state.staff[i].id,password});
    // A published rotation, so the rotation view shows real content on the first visit
    // instead of an empty planner. It goes through the same publish path a manager uses.
    const adminSession={cookie,csrf};
    await req('/api/login',{username:'demo.manager',password});
    // Prefer the shift running right now, so the rotation is visible on the first visit
    // whatever time the demo is opened; otherwise the next one, then the latest.
    const nowMs=Date.now(),mine=seeded.state.shifts.filter(shift=>shift.staffId==='demo-staff-0');
    const anchor=mine.find(shift=>Date.parse(shift.start)<=nowMs&&Date.parse(shift.end)>nowMs)
      ||mine.filter(shift=>Date.parse(shift.start)>nowMs).sort((a,b)=>a.start.localeCompare(b.start))[0]
      ||mine.slice().sort((a,b)=>b.start.localeCompare(a.start))[0]||seeded.state.shifts[0];
    const rotationDraft=await req('/api/scheduling/rotations',{clientKey:'demo-published-rotation',revision:result.revision,title:'Fictional demonstration rotation',anchorShiftId:anchor.id,plan:{start:anchor.start,end:anchor.end,zones:[{id:'z1',name:'Main pool deep end',minimum:1}],rows:[{id:'r1',kind:'stand',staffId:'demo-staff-0',start:anchor.start,end:anchor.end,zoneId:'z1'}]}});
    result=await req('/api/scheduling/rotations/'+rotationDraft.draft.id+'/publish',{version:rotationDraft.draft.version,revision:rotationDraft.revision});
    cookie=adminSession.cookie;csrf=adminSession.csrf;
    result=await req('/api/management/task-assignment',{revision:result.revision,taskId:'demo-task-0',staffId:'demo-staff-0'});
    result=await req('/api/tasks/demo-task-4/progress',{revision:result.revision,notes:'Fictional demonstration completion; not real facility evidence.',completion:100});
    await req('/api/management/permissions',{staffId:'demo-staff-0',chemistry:true,inspections:true});await req('/api/management/announcements',{title:'Welcome to the fictional demo',body:'Try scheduling, coverage offers and employee tasks. These are fictional records, never facility data.'});
    const original={cookie,csrf},upcoming=upcomingShift(seeded.state,'demo-staff-0',Date.now()),requestedShift=upcoming||seeded.state.shifts[0];
    await req('/api/login',{username:'demo.employee',password});
    // A coverage offer only exists for a shift that has not started yet, so this must hold at
    // any hour. Both requests are fictional flavour: a refusal is logged and never stops the
    // demo from booting, because the hosted demo re-seeds every time it starts.
    if(upcoming)await optional('/api/employee/request',{kind:'Coverage',targetId:upcoming.id,notes:'Fictional coverage request for demonstration'});
    await optional('/api/employee/request',{kind:'Time off',start:requestedShift.start,end:requestedShift.end,notes:'Fictional pending time off'});
    cookie=original.cookie;csrf=original.csrf;
    const pending=path.join(absolute,generation+'.pending');fs.writeFileSync(pending,JSON.stringify({generation},null,2));fs.renameSync(pending,path.join(absolute,'current.json'));return {dataDir,created:true,accounts:['demo.admin','demo.manager','demo.employee'],password};
  }finally{await new Promise(r=>server.close(r));}
}
if(require.main===module){const command=process.argv[2]||'init';Promise.resolve().then(async()=>{if(!['init','reset','start','serve'].includes(command))throw Error('Usage: node tools/demo.cjs init | reset | start | serve');const presentation=process.argv.includes('--presentation'),port=presentation?8002:8001;const result=await initializeDemo({root:presentation?path.join(defaultRoot,'presentation'):defaultRoot,reset:command==='reset'});if(command==='start'){const server=createServer({dataDir:result.dataDir});server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Demo port '+port+' is already in use. Stop that specific preview before launching a different generation.':e.message);server.close();process.exitCode=1;});server.listen(port,'127.0.0.1',()=>console.log('FICTIONAL DEMO: http://127.0.0.1:'+port+'\nAccounts: '+result.accounts.join(', ')+'\nPassword: '+password+'\nKeep this terminal open.'));}else if(command==='serve'){
    // Hosted demo: seed once, then listen on the address the platform provides.
    const port=Number(process.env.PORT||8001),host=process.env.HOST||'0.0.0.0',server=createServer({dataDir:result.dataDir});
    server.on('error',e=>{console.error('Demo server failed: '+e.message);server.close();process.exitCode=1;});
    server.listen(port,host,()=>console.log('FICTIONAL DEMO on http://'+host+':'+server.address().port+'\nAccounts: '+result.accounts.join(', ')+'\nFictional records only.'));
    for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
  }else console.log(JSON.stringify(result,null,2));}).catch(e=>{console.error(e.message);process.exitCode=1;});}
function upcomingShift(state,staffId,clock=Date.now()){
  return state.shifts.filter(s=>s.staffId===staffId&&Date.parse(s.start)>clock).sort((a,b)=>a.start.localeCompare(b.start))[0]||null;
}
module.exports={initializeDemo,resolveGeneration,makeState,upcomingShift,password};
