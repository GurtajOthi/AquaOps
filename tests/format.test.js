'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),F=require('../frontend/format');
test('central clock formatter handles noon midnight preferences and compact blocks',()=>{F.setPreference('12');for(const [raw,display]of [['00:00','12:00 AM'],['08:00','8:00 AM'],['12:00','12:00 PM'],['14:00','2:00 PM'],['16:00','4:00 PM'],['23:59','11:59 PM']])assert.equal(F.time(raw),display);assert.equal(F.time('14:05',{compact:true}),'2:05p');F.setPreference('24');assert.equal(F.time('00:00'),'00:00');assert.equal(F.time('14:00'),'14:00');F.setPreference('auto');assert.equal(F.preference,'12');assert.equal(F.time('24:30'),'24:30');});
test('civil dates and local clock endpoints keep date boundaries and DST ambiguity',()=>{F.setPreference('12');assert.equal(F.date('2026-10-18'),'Oct 18, 2026');assert.equal(F.date('2024-02-29'),'Feb 29, 2024');assert.equal(F.date('2026-02-29'),'2026-02-29');assert.equal(F.dateTime('2026-03-08T02:30'),'Mar 8, 2026 · 2:30 AM');assert.equal(F.dateTime('2026-11-01T01:30'),'Nov 1, 2026 · 1:30 AM');assert.equal(F.dateTime('2026-12-31T23:59'),'Dec 31, 2026 · 11:59 PM');assert.equal(F.dateTime('2027-01-01T00:00'),'Jan 1, 2027 · 12:00 AM');});
test('offset instants localize while date-only and ambiguous civil values remain invariant across zones',()=>{for(const [TZ,instant]of [['America/Toronto','Oct 17, 2026 · 8:30 PM'],['Pacific/Auckland','Oct 18, 2026 · 1:30 PM']]){const script=`const F=require('./frontend/format');console.log(JSON.stringify([F.date('2026-10-18'),F.date('2026-10-18T00:30:00Z'),F.dateTime('2026-10-18T00:30:00Z'),F.dateTime('2026-03-08T02:30')]));`;const result=JSON.parse(execFileSync(process.execPath,['-e',script],{cwd:require('node:path').join(__dirname,'..'),env:{...process.env,TZ},encoding:'utf8'}));assert.deepEqual(result,['Oct 18, 2026',instant.split(' · ')[0],instant,'Mar 8, 2026 · 2:30 AM']);}});
test('free-text adapter formats dates but preserves identifiers filenames URLs and invalid dates',()=>{assert.equal(F.text('Due 2026-10-18. Shift 2026-10-18T14:00 – 2026-10-18T16:00'),'Due Oct 18, 2026. Shift Oct 18, 2026 · 2:00 PM – Oct 18, 2026 · 4:00 PM');assert.equal(F.text('https://example.test/2026-10-18'),'https://example.test/2026-10-18');assert.equal(F.text('row-2026-10-18 full-2026-10-18T08-30.sqlite 2026-02-30'),'row-2026-10-18 full-2026-10-18T08-30.sqlite 2026-02-30');});
test('configured facility zone overrides browser zone only for instants and preserves historical civil endpoints',()=>{
 for(const TZ of ['Pacific/Auckland','America/Los_Angeles']){
  const script=`const F=require('./frontend/format');F.setTimeZone('America/Toronto');console.log(JSON.stringify([F.dateTime('2026-10-18T00:30:00Z'),F.weekday('2026-10-18T00:30:00Z'),F.date('2026-10-18'),F.dateTime('2026-03-08T02:30'),F.dateTime('2026-11-01T01:30'),F.time('2026-10-18T00:30:00Z',{format:'24'})]));`;
  const result=JSON.parse(execFileSync(process.execPath,['-e',script],{env:{...process.env,TZ},encoding:'utf8'}));
  assert.deepEqual(result,['Oct 17, 2026 · 8:30 PM','Sat','Oct 18, 2026','Mar 8, 2026 · 2:30 AM','Nov 1, 2026 · 1:30 AM','20:30']);
 }
});
test('instant labels distinguish repeated-hour offsets and actual DST transitions without changing civil schedules',()=>{
 F.setTimeZone('America/Toronto');try{
  assert.match(F.instant('2026-11-01T05:30:00Z'),/1:30 AM EDT$/);assert.match(F.instant('2026-11-01T06:30:00Z'),/1:30 AM EST$/);
  assert.match(F.instant('2026-03-08T06:30:00Z'),/1:30 AM EST$/);assert.match(F.instant('2026-03-08T07:30:00Z'),/3:30 AM EDT$/);
  assert.equal(F.dateTime('2026-12-31T23:00'),'Dec 31, 2026 · 11:00 PM');assert.equal(F.dateTime('2027-01-01T02:00'),'Jan 1, 2027 · 2:00 AM');
 }finally{F.setTimeZone(null);}
});
test('invalid timezone updates fail without replacing the previous validated zone',()=>{
 F.setTimeZone('America/Toronto');try{assert.throws(()=>F.setTimeZone('Invalid/Zone'),RangeError);assert.equal(F.timeZone,'America/Toronto');assert.match(F.scheduleContext(),/Recorded schedule clocks are unchanged/);assert.equal(F.date('2026-10-18'),'Oct 18, 2026');}finally{F.setTimeZone(null);}
});
test('facility date keys preserve civil dates and distinguish instant date boundaries without guessing missing dates',()=>{
 const now='2026-11-03T02:30:00Z';assert.equal(F.day(now,{zone:'America/Los_Angeles'}),'2026-11-02');assert.equal(F.day(now,{zone:'Pacific/Auckland'}),'2026-11-03');
 for(const value of ['2026-11-01','2026-11-01T01:30','2026-03-08T02:30'])assert.equal(F.day(value,{zone:'Pacific/Auckland'}),value.slice(0,10));
 for(const value of [null,undefined,'','2026-02-31','2026-11-01T24:30','not a date'])assert.equal(F.day(value,{zone:'America/Toronto'}),null);
 assert.equal(F.day('2026-11-01T05:30:00Z',{zone:'America/Toronto'}),F.day('2026-11-01T06:30:00Z',{zone:'America/Toronto'}));
});
