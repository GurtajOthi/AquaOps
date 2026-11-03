'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),M=require('../frontend/model'),Attention=require('../backend/attention');
test('date-only credential and due-date alerts use facility day rather than the server date and preserve records',()=>{
 const state=M.blank();state.facilityProfile={timezone:'America/Los_Angeles'};state.staff=[{id:'person',name:'Fictional date review',role:'Guard',status:'Active'}];state.qualifications=[{id:'today',staffId:'person',name:'Facility credential',expiry:'2026-11-02',verificationStatus:'Verified'},{id:'outside',staffId:'person',name:'Other credential',expiry:'2026-12-03',verificationStatus:'Recorded'}];state.tasks=[{id:'due',name:'Fictional due work',category:'Maintenance',status:'Scheduled',priority:'High',due:'2026-11-02'}];
 const original=JSON.stringify(state),rows=Attention.derive({state,requests:[],ownTasks:state.tasks,supervisor:true,now:Date.parse('2026-11-03T02:30:00Z')});
 assert.equal(rows.find(r=>r.id.startsWith('cert:today')).severity,'warning');assert.ok(!rows.some(r=>r.id.startsWith('cert:outside')));assert.match(rows.find(r=>r.recordId==='due').title,/Due today/);assert.equal(JSON.stringify(state),original);
 const other=structuredClone(state);other.facilityProfile.timezone='Pacific/Auckland';const later=Attention.derive({state:other,requests:[],ownTasks:other.tasks,supervisor:true,now:Date.parse('2026-11-03T02:30:00Z')});assert.equal(later.find(r=>r.id.startsWith('cert:today')).severity,'critical');assert.ok(later.some(r=>r.id.startsWith('cert:outside')));
});
