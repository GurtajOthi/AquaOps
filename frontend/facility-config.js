(function(root){
 'use strict';
 const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
 const defaults=()=>({areas:[],roles:[],qualifications:[],maintenanceCategories:[],hours:days.map((_,day)=>({day,closed:true,start:'09:00',end:'17:00'})),enforceAreas:false,enforceHours:false,enforceRoles:false});
 const name=v=>typeof v==='string'&&v.length<=150&&!/[\u0000-\u001f]/.test(v);
 function validate(c,{draft=false}={}){
  const keys=['areas','roles','qualifications','maintenanceCategories','hours','enforceAreas','enforceHours','enforceRoles','reviewedAt','reviewedBy'];
  if(!c||Array.isArray(c)||Object.keys(c).some(k=>!keys.includes(k)))throw Error('Use recognized structured facility settings.');
  for(const key of ['areas','qualifications','maintenanceCategories']){
   const rows=c[key];if(!Array.isArray(rows)||rows.length>50||rows.some(v=>!name(v)||(!draft&&!v.trim()))||new Set(rows.map(v=>v.trim().toLowerCase())).size!==rows.length)throw Error('Use unique '+key+' names (up to 50, 150 characters each).');
  }
  if(!Array.isArray(c.roles)||c.roles.length>50||c.roles.some(r=>!r||Object.keys(r).some(k=>!['name','qualifications'].includes(k))||!name(r.name)||(!draft&&!r.name.trim())||!Array.isArray(r.qualifications)||r.qualifications.length>50||r.qualifications.some(q=>!name(q)||!q.trim())||new Set(r.qualifications.map(q=>q.trim().toLowerCase())).size!==r.qualifications.length)||new Set(c.roles.map(r=>r.name.trim().toLowerCase())).size!==c.roles.length)throw Error('Use unique roles and qualification names.');
  if(!Array.isArray(c.hours)||c.hours.length!==7||c.hours.some((h,i)=>!h||h.day!==i||typeof h.closed!=='boolean'||Object.keys(h).some(k=>!['day','closed','start','end'].includes(k))||![h.start,h.end].every(v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v))||(!h.closed&&h.start===h.end)))throw Error('Enter seven distinct operating days and valid opening/closing times. Equal times are ambiguous; use closed or an explicit overnight interval.');
  if(['enforceAreas','enforceHours','enforceRoles'].some(k=>typeof c[k]!=='boolean'))throw Error('Choose explicit scheduling enforcement settings.');
  if(!draft&&(!c.areas.length||!c.roles.length))throw Error('Add at least one pool area and staff position before verification.');
  if(c.reviewedAt!==undefined&&(typeof c.reviewedAt!=='string'||!Number.isFinite(Date.parse(c.reviewedAt))||!name(c.reviewedBy)||!c.reviewedBy.trim()))throw Error('Invalid facility configuration review history.');
  return c;
 }
 const lower=v=>String(v||'').trim().toLowerCase();
 function required(c,shift){if(!c?.reviewedAt)return [];return [...c.qualifications,...(c.roles.find(r=>lower(r.name)===lower(shift.position))?.qualifications||[])];}
 function issues(c,shift){
  if(!c?.reviewedAt)return [];const result=[];
  if(c.enforceAreas&&!c.areas.some(a=>lower(a)===lower(shift.location)))result.push('Coverage area is not in the reviewed facility configuration');
  if(c.enforceRoles&&!c.roles.some(r=>lower(r.name)===lower(shift.position)))result.push('Position is not in the reviewed facility configuration');
  if(c.enforceHours){
   // Compare civil strings so configured wall-clock opening times survive DST.
   const first=new Date(shift.start.slice(0,10)+'T12:00');first.setDate(first.getDate()-1);const windows=[];
   for(let i=0;i<10;i++){const d=new Date(first);d.setDate(first.getDate()+i);const date=key(d),h=c.hours[(d.getDay()+6)%7];if(date>shift.end.slice(0,10))break;if(h.closed)continue;const next=new Date(d);if(h.end<h.start)next.setDate(next.getDate()+1);windows.push({start:date+'T'+h.start,end:key(next)+'T'+h.end});}
   let until=shift.start;for(const w of windows.sort((a,b)=>a.start.localeCompare(b.start)))if(w.start<=until&&w.end>until)until=w.end;
   if(until<shift.end)result.push('Shift falls outside reviewed facility operating hours');
  }
  return result;
 }
 function key(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
 const api={days,defaults,validate,required,issues};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AquaFacilityConfig=api;
})(typeof globalThis!=='undefined'?globalThis:this);
