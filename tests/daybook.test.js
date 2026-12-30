'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const M=require('../frontend/model'), D=require('../frontend/daybook');
test('today counts distinct guards across midnight, due work and missing chemistry',()=>{
  const s=M.blank();
  s.staff=[{id:'a',role:'Head Lifeguard'},{id:'b',role:'Trainer'}];
  const shift={start:'2026-10-02T22:00',end:'2026-10-03T03:00'};
  s.shifts=['a','a','b'].map(staffId=>({...shift,staffId}));
  s.tasks=[{due:'2026-10-01'},{due:'2026-10-03'},{due:'2026-10-01',status:'Completed'}];
  const d=D.summary(s,'2026-10-03');
  assert.deepEqual([d.guards,d.overdue,d.due.length,d.chemistry],[1,1,2,'No reading']);
  s.chemistry=[{recordedAt:'2026-10-03T02:00Z',ph:9}];
  s.thresholds=[{measurement:'ph',minimum:7,maximum:8}];
  assert.equal(D.summary(s,'2026-10-03').chemistry,'Review limits');
});

test('daily totals upgrade older workspaces and reject duplicate days or fractional counts',()=>{
  const old=M.blank();delete old.bathers;
  const s=M.upgrade(old);
  s.bathers.push({id:'first',date:'2026-10-01',count:52,limit:50,notes:''});
  assert.equal(M.upgrade(s).bathers[0].limit,50);
  s.bathers.push({...s.bathers[0],id:'second'});
  assert.throws(()=>M.validate(s),/existing count/);
  s.bathers.pop();s.bathers[0].count=1.5;
  assert.throws(()=>M.validate(s),/whole/);
});

test('training counts each attendee once per session and validates roster links',()=>{
  const s=M.blank();
  s.staff=['a','b'].map(id=>({id,name:id,role:'Guard',notes:'',email:''}));
  const entry={id:'t',date:'2026-10-01',topic:'Rescue',type:'Drill',hours:1.5,attendees:'a\nb'};
  s.training=[entry,{...entry,id:'x',hours:2,attendees:'b'}];
  assert.deepEqual([...D.totals(M.validate(s).training)],[['a',1.5],['b',3.5]]);
  for(const value of ['a\na','c']){
    entry.attendees=value;
    assert.throws(()=>M.validate(s),/distinct/);
  }
});

test('LSI uses one snapshot and rejects missing, zero and incompatible units',()=>{
  const r={ph:7.5,alkalinity:100,temperature:25,additional:[
    {name:'TDS',unit:'mg/L',value:1000},{name:'Calcium hardness',unit:'ppm',value:250}]};
  assert.equal(D.saturation(r).value.toFixed(2),'-0.09');
  assert.equal(D.saturation({...r,alkalinity:0}).value,null);
  r.additional[0].unit='mV';
  assert.equal(D.saturation(r).value,null);
  assert.equal(D.saturation({...r,additional:[]}).value,null);
});

test('maintenance recurrence preserves cadence without copying evidence or duplicating a successor',()=>{
  const {nextMaintenance}=require('../backend/maintenance');
  const s=M.blank(),t={id:'t',name:'Backwash',owner:'',category:'Maintenance',priority:'Normal',due:'2028-02-01',status:'Completed',repeatDays:30};
  s.tasks=[t];
  const next=nextMaintenance(s.tasks,t,'reviewer');
  assert.equal(next.due,'2028-03-02');
  assert.equal(next.status,'Scheduled');
  s.tasks.push(next);
  assert.equal(nextMaintenance(s.tasks,t,'reviewer'),null);
  assert.equal(D.summary(M.validate(s),'2028-03-03').overdue,1);
  t.repeatDays=1.5;
  assert.throws(()=>M.validate(s),/whole/);
});

test('closure history requires reopening evidence, ordered times and no overlapping closures',()=>{
  const s=M.blank(),c={id:'a',area:'Main',closed:'2026-10-01T12:00',reason:'Repair',checks:'',reopened:''};
  s.closures.push(c);
  M.validate(s);
  c.reopened='2026-10-01T13:00';
  assert.throws(()=>M.validate(s),/checks/);
  c.checks='Recorded inspection';
  s.closures.push({...c,id:'b',area:' main ',reopened:''});
  assert.throws(()=>M.validate(s),/overlap/);
  s.closures[1].closed=c.reopened;
  M.validate(s);
});

test('guard day uses published personal breaks, local boundaries, expiry and permission-gated checks',()=>{
  const d={timezone:'America/Toronto',shifts:[{start:'2026-11-03T14:00'}],
    rotations:[{stands:[{start:'2026-11-03T12:00',end:'2026-11-03T13:00',zoneName:'Tower'}],
      breaks:[{start:'2026-11-03T13:00',end:'2026-11-03T13:30'}]}],
    permissions:{inspections:true},templates:[{nextDue:'2026-11-03'}],
    qualifications:[{name:'Guard',expiry:'2026-11-25'}]};
  const view=D.guardDay(d,new Date('2026-11-03T18:00Z'));
  assert.deepEqual([view.station,view.checks.length,view.expiring.length,view.next.start],['Break',1,1,d.shifts[0].start]);
  d.permissions.inspections=false;
  const before=D.guardDay(d,new Date('2026-11-03T17:59Z'));
  assert.equal(before.station,'Tower');
  assert.equal(before.checks.length,0);
});
