'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{recent}=require('../frontend/simplicity');
test('homepage preview orders measured events rather than insertion order and never mutates history',()=>{
 const rows=[{id:'new',at:30},{id:'old-import',at:10},{id:'recent',at:20}],original=structuredClone(rows);
 assert.deepEqual(recent(rows,r=>r.at,2).map(r=>r.id),['new','recent']);assert.deepEqual(rows,original);
});
test('undated and invalid events remain unknown and follow dated records',()=>{
 const rows=[{id:'unknown',at:null},{id:'bad',at:NaN},{id:'dated',at:0}];assert.deepEqual(recent(rows,r=>r.at).map(r=>r.id),['dated','unknown','bad']);assert.equal(rows[0].at,null);
});
test('preview limit is bounded while complete source records remain available',()=>{
 const rows=Array.from({length:20},(_,i)=>({id:i,at:i}));assert.deepEqual(recent(rows,r=>r.at).map(r=>r.id),[19,18,17,16,15]);assert.equal(rows.length,20);assert.deepEqual(recent([],r=>r.at),[]);
});
