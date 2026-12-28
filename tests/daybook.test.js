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
