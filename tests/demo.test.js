'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {initializeDemo,password}=require('../tools/demo.cjs'),{createServer}=require('../server'),{createBackup,restoreBackup}=require('../tools/storage.cjs');
test('fictional demo generations, private roles, import isolation and recovered demo identity',async()=>{
  const root=path.join(__dirname,'../test-data');fs.mkdirSync(root,{recursive:true});const directory=fs.mkdtempSync(path.join(root,'demo-suite-')),demoRoot=path.join(directory,'fictional'),realDir=path.join(directory,'real');const real=createServer({dataDir:realDir});await new Promise(r=>real.listen(0,'127.0.0.1',r));let demo;
  const makeClient=base=>({base,cookie:'',csrf:'',async req(route,method='GET',data,status=200){const response=await fetch(base+route,{method,headers:{Cookie:this.cookie,'Content-Type':'application/json','X-AquaOps-Client':'1','X-CSRF-Token':this.csrf},...(data?{body:JSON.stringify(data)}:{})});if(response.headers.get('set-cookie'))this.cookie=response.headers.get('set-cookie').split(';')[0];const body=await response.json();assert.equal(response.status,status,JSON.stringify(body));if(body.csrf)this.csrf=body.csrf;return body;}});
  try{
    const before=fs.readFileSync(path.join(realDir,'aquaops.sqlite')),first=await initializeDemo({root:demoRoot}),again=await initializeDemo({root:demoRoot});assert.equal(again.dataDir,first.dataDir);assert.equal(again.created,false);assert.deepEqual(fs.readFileSync(path.join(realDir,'aquaops.sqlite')),before);
    demo=createServer({dataDir:first.dataDir});await new Promise(r=>demo.listen(0,'127.0.0.1',r));let c=makeClient(`http://127.0.0.1:${demo.address().port}`);assert.equal((await c.req('/api/session')).demo,true);const demoEntry=await c.req('/api/demo-entry','POST',{});assert.equal(demoEntry.user.username,'demo.manager');assert.equal(demoEntry.user.role,'manager');assert.ok(demoEntry.csrf);assert.equal((await c.req('/api/session')).user.username,'demo.manager');await c.req('/api/login','POST',{username:'demo.admin',password});const backup=await c.req('/api/backup');assert.equal(backup.state.staff.length,12);assert.equal(backup.state.demo,true);assert.ok(backup.state.chemistry.length>10);assert.ok(backup.state.inspections.length&&backup.files.length);assert.ok(backup.state.coverage.length);assert.equal(backup.state.tasks.find(t=>t.id==='demo-task-2').equipmentId,backup.state.equipment[1].id);
    // A visitor opens the demo at an arbitrary hour, so the seeded day needs every block,
    // not only the one around seeding time, and readings must not claim a measurement time
    // the browser will read as being in the future.
    const seedDay=backup.state.shifts[0].start.slice(0,10),seedDayBlocks=[...new Set(backup.state.shifts.filter(r=>r.start.slice(0,10)===seedDay).map(r=>r.start.slice(11)))].sort();
    assert.deepEqual(seedDayBlocks,['08:00','12:00','16:00']);
    assert.ok(backup.state.chemistry.every(r=>r.measuredAt===undefined));
    assert.equal(require('../frontend/model').chemistryRecency(backup.state).future,false);
    // The demo has to show a working water balance index and a bather maximum, not empty states.
    assert.equal(backup.state.facility[0].batherLimit,120);
    assert.deepEqual(backup.state.chemistryParameters.map(p=>p.name).sort(),['Calcium hardness','TDS','Total chlorine']);
    assert.ok(backup.state.chemistry.every(r=>r.additional&&r.additional.length===3));
    assert.ok(Number.isFinite(require('../frontend/daybook').saturation(backup.state.chemistry.at(-1)).value));
    const realClient=makeClient(`http://127.0.0.1:${real.address().port}`);await realClient.req('/api/setup','POST',{token:fs.readFileSync(path.join(realDir,'setup-token.txt'),'utf8'),username:'actual.admin',name:'Actual admin test',password:'real-test-password'});await realClient.req('/api/demo-entry','POST',{},404);await realClient.req('/api/import','POST',backup,409);assert.equal((await realClient.req('/api/workspace')).state.staff.length,0);
    // Simulate a browser's shared cookie jar across localhost ports.
    assert.notEqual(c.cookie.split('=')[0],realClient.cookie.split('=')[0]);
    const sharedCookies=c.cookie+'; '+realClient.cookie;
    const sharedSession=async base=>(await (await fetch(base+'/api/session',{headers:{Cookie:sharedCookies}})).json()).user;
    assert.equal((await sharedSession(c.base)).username,'demo.admin');
    assert.equal((await sharedSession(realClient.base)).username,'actual.admin');
    await c.req('/api/logout','POST',{});
    assert.equal(await sharedSession(c.base),null);
    assert.equal((await sharedSession(realClient.base)).username,'actual.admin');
    await c.req('/api/login','POST',{username:'demo.admin',password});
    const actual=await realClient.req('/api/backup');await c.req('/api/import','POST',actual,409);
    await c.req('/api/login','POST',{username:'demo.manager',password});assert.ok((await c.req('/api/management')).requests.length);const demoRotations=await c.req('/api/scheduling');assert.equal(demoRotations.publishedRotations.length,1);assert.equal(demoRotations.rotations[0].status,'Published');assert.equal(demoRotations.publishedRotations[0].title,'Fictional demonstration rotation');await c.req('/api/users','GET',null,403);
    await c.req('/api/login','POST',{username:'demo.employee',password});const employee=await c.req('/api/employee');assert.equal(employee.profile.id,'demo-staff-0');assert.equal(employee.tasks.length,1);assert.equal(employee.permissions.chemistry,true);assert.equal(employee.rotations.length,1);assert.equal(employee.rotations[0].stands.length,1);await c.req('/api/workspace','GET',null,403);
    const full=await createBackup({dataDir:first.dataDir}),restoreDir=path.join(directory,'restored-demo');restoreBackup(full.file,restoreDir);await new Promise(r=>demo.close(r));demo=createServer({dataDir:restoreDir});await new Promise(r=>demo.listen(0,'127.0.0.1',r));c=makeClient(`http://127.0.0.1:${demo.address().port}`);assert.equal((await c.req('/api/session')).demo,true);await c.req('/api/login','POST',{username:'demo.employee',password});assert.equal((await c.req('/api/employee')).profile.id,'demo-staff-0');
    const reset=await initializeDemo({root:demoRoot,reset:true});assert.notEqual(reset.dataDir,first.dataDir);assert.ok(fs.existsSync(path.join(first.dataDir,'aquaops.sqlite')));assert.equal(fs.existsSync(path.join(realDir,'demo-marker.json')),false);
  }finally{if(demo?.listening)await new Promise(r=>demo.close(r));await new Promise(r=>real.close(r));}
});
test('the seeded coverage offer stays valid at any hour of the day',()=>{
  const {makeState,upcomingShift}=require('../tools/demo.cjs'),day=Date.parse('2026-12-28T00:00:00Z');
  for(const hour of [0,6,8,11,12,13,16,20,23]){
    const clock=day+hour*3600000,state=makeState(clock).state,target=upcomingShift(state,'demo-staff-0',clock);
    assert.ok(target,'no shift was left to offer at '+hour+':00');
    assert.ok(Date.parse(target.start)>clock,'the offered shift had already started at '+hour+':00');
    assert.ok(state.shifts.some(s=>s.id===target.id&&s.staffId==='demo-staff-0'),'the offer must belong to the demo employee');
  }
});
test('presentation generations reset independently without changing the retained normal demo',async()=>{
  const base=path.join(__dirname,'../test-data');fs.mkdirSync(base,{recursive:true});const root=fs.mkdtempSync(path.join(base,'presentation-isolation-')),normal=await initializeDemo({root}),manifest=fs.readFileSync(path.join(root,'current.json')),presentation=await initializeDemo({root:path.join(root,'presentation')});
  assert.notEqual(presentation.dataDir,normal.dataDir);const replay=await initializeDemo({root:path.join(root,'presentation'),reset:true});assert.notEqual(replay.dataDir,presentation.dataDir);assert.deepEqual(fs.readFileSync(path.join(root,'current.json')),manifest);assert.equal((await initializeDemo({root})).dataDir,normal.dataDir);assert.ok(fs.existsSync(path.join(presentation.dataDir,'aquaops.sqlite')));
});
test('demo refuses an alias into a configured facility directory before writing',async()=>{
  const base=path.join(__dirname,'../test-data');fs.mkdirSync(base,{recursive:true});const root=fs.mkdtempSync(path.join(base,'demo-path-')),protectedDir=path.join(root,'facility'),alias=path.join(root,'alias');fs.mkdirSync(protectedDir);fs.writeFileSync(path.join(protectedDir,'sentinel.txt'),'retain');fs.symlinkSync(protectedDir,alias,process.platform==='win32'?'junction':'dir');const prior=process.env.AQUAOPS_DATA_DIR;
  try{process.env.AQUAOPS_DATA_DIR=protectedDir;await assert.rejects(initializeDemo({root:path.join(alias,'nested')}),/outside the real data/);assert.deepEqual(fs.readdirSync(protectedDir),['sentinel.txt']);assert.equal(fs.readFileSync(path.join(protectedDir,'sentinel.txt'),'utf8'),'retain');}finally{if(prior===undefined)delete process.env.AQUAOPS_DATA_DIR;else process.env.AQUAOPS_DATA_DIR=prior;}
});
