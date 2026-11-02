'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {initializeDemo,password}=require('../tools/demo.cjs'),{createServer}=require('../server');
test('search is bounded, relevant, authenticated and scoped without exposing private fields or query logs',async()=>{
 const root=fs.mkdtempSync(path.resolve('test-data/search-api-')),fixture=await initializeDemo({root}),server=createServer({dataDir:fixture.dataDir});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const client=()=>({cookie:'',csrf:'',async req(route,method='GET',data,status=200){const r=await fetch(base+route,{method,headers:{Cookie:this.cookie,'Content-Type':'application/json','X-AquaOps-Client':'1','X-CSRF-Token':this.csrf},...(data?{body:JSON.stringify(data)}:{})});if(r.headers.get('set-cookie'))this.cookie=r.headers.get('set-cookie').split(';')[0];const body=await r.json();if(body.csrf)this.csrf=body.csrf;assert.equal(r.status,status,JSON.stringify(body));return body;},search(query){return this.req('/api/search','POST',{query});}});
 const manager=client(),employee=client(),viewer=client(),operator=client();
 try{
  await client().req('/api/search','POST',{query:'staff'},401);
  await manager.req('/api/login','POST',{username:'demo.manager',password});await employee.req('/api/login','POST',{username:'demo.employee',password});
  const admin=client();await admin.req('/api/login','POST',{username:'demo.admin',password});const generated=crypto.randomUUID()+'!';for(const role of ['viewer','operator'])await admin.req('/api/users','POST',{username:'search.'+role,name:'Fiction '+role,role,password:generated},201);await viewer.req('/api/login','POST',{username:'search.viewer',password:generated});await operator.req('/api/login','POST',{username:'search.operator',password:generated});
  const w=await manager.req('/api/workspace'),beforeShifts=JSON.stringify(w.state.shifts);let revision=w.revision;
  const insert=async(kind,record)=>{const r=await manager.req('/api/records/'+kind,'POST',{revision,record});revision=r.revision;return r.state[kind].at(-1);};
  await insert('staff',{name:'Fiction Search Person',role:'Lifeguard',email:'SEARCH-PRIVATE-EMAIL@example.test',notes:'SEARCH-PRIVATE-STAFF-NOTES',status:'Active'});
  await insert('staff',{name:'Élodie Fiction',role:'Guard',email:'',notes:'',status:'Active'});assert.ok((await manager.search('élodie')).results.some(r=>r.title==='Élodie Fiction'));
  await insert('incidents',{title:'SEARCH-PRIVATE-INCIDENT',occurredAt:'2026-10-01T12:00',location:'Private location',severity:'Low',description:'SEARCH-PRIVATE-INCIDENT-BODY',response:'Fictional response',status:'Open'});
  await insert('documents',{name:'SEARCH-PRIVATE-INCIDENT-FILE',category:' Incident records ',url:'https://example.test/incident'});
  const document=await manager.req('/api/documents/upload','POST',{revision,name:'Restricted supervisor procedure',category:'Procedures',access:'Supervisors',file:{name:'fiction.txt',base64:Buffer.from('Fictional sample only').toString('base64')}},201);revision=document.revision;
  const auditBefore=await admin.req('/api/audit');
  const exact=await manager.search('Heater');assert.equal(exact.results[0].title,'Heater');assert.ok(exact.results.some(r=>r.kind==='equipment'));assert.ok(exact.results.some(r=>r.kind==='tasks'));assert.ok(exact.results.length<=30);assert.equal(exact.limit,30);
  for(const term of ['SEARCH-PRIVATE-EMAIL','SEARCH-PRIVATE-STAFF-NOTES','SEARCH-PRIVATE-INCIDENT','SEARCH-PRIVATE-INCIDENT-BODY','SEARCH-PRIVATE-INCIDENT-FILE'])assert.deepEqual((await manager.search(term)).results,[]);
  assert.ok((await manager.search('Restricted supervisor procedure')).results.some(r=>r.kind==='documents'));assert.deepEqual((await employee.search('Restricted supervisor procedure')).results,[]);assert.deepEqual((await viewer.search('Restricted supervisor procedure')).results,[]);
  assert.ok((await manager.search('Alex shifts')).results.some(r=>r.kind==='shifts'));assert.deepEqual((await employee.search('Jordan shifts')).results,[]);assert.ok((await manager.search('uncovered shift')).results.some(r=>r.kind==='coverage'));
  assert.ok((await manager.search('Add Employee')).results.some(r=>r.title==='Add Staff'&&r.target==='staff'));const employeeCommands=(await employee.search('')).results;assert.ok(employeeCommands.every(r=>r.route.startsWith('my-')||['alerts','settings'].includes(r.route)));assert.ok(!employeeCommands.some(r=>['Add Shift','View Staff','Continue Facility Setup'].includes(r.title)));
  assert.deepEqual((await employee.search('Jordan Patel')).results,[]);assert.deepEqual((await employee.search('Heater')).results,[]);assert.ok((await employee.search('Filter Clean')).results.some(r=>r.kind==='tasks'));assert.deepEqual((await employee.search('Chemical Delivery')).results,[]);
  const own=await employee.req('/api/employee');for(const r of (await employee.search('Main Pool')).results)if(r.kind==='shifts')assert.ok(own.shifts.some(s=>s.id===r.recordId));
  assert.ok((await manager.search('coverage')).results.some(r=>r.kind==='coverage'&&r.recommendationTarget));assert.deepEqual((await employee.search('coverage gaps')).results,[]);
  for(const c of [viewer,operator])assert.ok(!(await c.search('')).results.some(r=>r.planning||r.title==='Continue Facility Setup'));assert.ok(!(await viewer.search('')).results.some(r=>r.group==='Actions'));
  assert.deepEqual((await manager.search('NoSuchFictionalRecord839920')).results,[]);assert.deepEqual((await manager.search("'); DROP TABLE users; --")).results,[]);await manager.req('/api/search','POST',{query:'x'.repeat(101)},400);await manager.req('/api/search','POST',{query:['staff']},400);await manager.req('/api/search','POST',{query:'one two three four five six seven eight nine'},400);const savedCsrf=employee.csrf;employee.csrf='wrong';await employee.req('/api/search','POST',{query:'staff'},403);employee.csrf=savedCsrf;
  assert.deepEqual(await admin.req('/api/audit'),auditBefore);assert.equal(JSON.stringify((await manager.req('/api/workspace')).state.shifts),beforeShifts);
  // A second facility with identical fictional names never receives the first facility's records.
  const other=createServer({dataDir:path.join(root,'separate-facility')});await new Promise(r=>other.listen(0,'127.0.0.1',r));try{const r=await fetch('http://127.0.0.1:'+other.address().port+'/api/search',{method:'POST',headers:{Cookie:manager.cookie,'Content-Type':'application/json','X-AquaOps-Client':'1','X-CSRF-Token':manager.csrf},body:JSON.stringify({query:'Heater'})});assert.equal(r.status,401);}finally{await new Promise(r=>other.close(r));}
 }finally{await new Promise(r=>server.close(r));}
});
