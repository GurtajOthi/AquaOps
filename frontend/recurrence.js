(function(root){
 'use strict';
 const C=typeof module!=='undefined'&&module.exports?require('./calendar'):root.AquaCalendarModel;
 const MAX_DAYS=180,MAX_ROWS=500;
 const text=(value,label,max=200)=>{if(typeof value!=='string'||!value.trim()||value.length>max)throw Error('Enter '+label+'.');return value.trim();};
 const date=value=>{if(!C.validDate(value))throw Error('Choose a valid schedule date.');return value;};
 const dayDistance=(a,b)=>(Date.parse(date(b)+'T12:00Z')-Date.parse(date(a)+'T12:00Z'))/86400000;
 function period(start,end){if(typeof start!=='string'||typeof end!=='string'||![start,end].every(v=>/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)&&C.validDate(v.slice(0,10)))||start>=end)throw Error('Choose valid local shift start and end times.');const minutes=dayDistance(start.slice(0,10),end.slice(0,10))*1440+C.minute(end)-C.minute(start);if(minutes<=0||minutes>1440)throw Error('Each generated shift must be at most 24 local clock hours.');return {days:dayDistance(start.slice(0,10),end.slice(0,10)),startTime:start.slice(11),endTime:end.slice(11)};}
 function row(input,key){
  if(!input||typeof input!=='object')throw Error('Invalid schedule row.');period(input.start,input.end);
  const disposition=input.disposition||'Assign';if(!['Assign','Unfilled','Skip','Cancel','Requirement'].includes(disposition))throw Error('Choose assign, unfilled, skip or cancel.');
  const staffId=input.staffId||'';if(typeof staffId!=='string'||staffId.length>100||staffId&&!/^[a-zA-Z0-9._-]+$/.test(staffId))throw Error('Choose an employee.');
  const requirements=input.requirements||'';if(typeof requirements!=='string'||requirements.length>2000)throw Error('Use shorter qualification requirements.');
  const minimum=input.minimum===undefined?1:input.minimum;if(!Number.isInteger(minimum)||minimum<1||minimum>50)throw Error('Unfilled positions must be a whole number from 1 to 50.');
  const identity=text(key||input.key,'row identity',100);if(!/^[a-zA-Z0-9._-]+$/.test(identity)||input.originalId&&(!/^[a-zA-Z0-9._-]{1,100}$/.test(input.originalId)||!['shifts','coverage'].includes(input.originalKind))||input.seriesId&&!/^[a-zA-Z0-9._-]{1,100}$/.test(input.seriesId))throw Error('Invalid schedule occurrence identity.');
  return {key:identity,start:input.start,end:input.end,location:text(input.location,'pool area'),position:text(input.position||'Lifeguard','position',150),requirements,staffId,disposition,minimum,...(input.originalId?{originalId:input.originalId,originalKind:input.originalKind}:{}),...(input.seriesId?{seriesId:input.seriesId}:{})};
 }
 function bounds(from,to){date(from);date(to);if(to<from||dayDistance(from,to)>=MAX_DAYS)throw Error('Choose a range of at most '+MAX_DAYS+' calendar days.');}
 function recur(spec){
  const base=row({...spec,disposition:spec.staffId?'Assign':'Unfilled'},'seed'),time=period(base.start,base.end),from=base.start.slice(0,10),rule=spec.rule||{frequency:'None'},frequency=rule.frequency||'None';
  if(!['None','Daily','Weekly','Biweekly','Custom'].includes(frequency))throw Error('Choose a supported recurrence.');
  if(frequency==='None')return {rows:[base],rule:{frequency:'None'}};
  const interval=Number(rule.interval??1);if(!Number.isInteger(interval)||interval<1||interval>12)throw Error('Repeat interval must be a whole number from 1 to 12.');
  const count=rule.count===''||rule.count===undefined?null:Number(rule.count);if(count!==null&&(!Number.isInteger(count)||count<1||count>100))throw Error('Use at most 100 occurrences.');
  if(frequency!=='None'&&!rule.until&&count===null)throw Error('Set an end date or occurrence count.');
  const until=rule.until?date(rule.until):C.addDays(from,MAX_DAYS-1);bounds(from,until);
  const weekday=new Date(from+'T12:00').getDay(),days=frequency==='Custom'?rule.weekdays:[weekday];if(!Array.isArray(days)||!days.length||new Set(days).size!==days.length||days.some(d=>!Number.isInteger(d)||d<0||d>6))throw Error('Choose recurring weekdays.');
  const anchor=C.range(from).first,rows=[];for(let current=from;current<=until;current=C.addDays(current,1)){
   const offset=dayDistance(from,current),week=Math.floor(dayDistance(anchor,current)/7),dow=new Date(current+'T12:00').getDay();
   const matches=frequency==='None'?offset===0:frequency==='Daily'?offset%interval===0:days.includes(dow)&&week%(frequency==='Biweekly'?2:frequency==='Custom'?interval:1)===0;
   if(matches)rows.push({...base,key:'occurrence-'+current,start:current+'T'+time.startTime,end:C.addDays(current,time.days)+'T'+time.endTime});
   if(frequency==='None'||count&&rows.length>=count)break;
   if(rows.length>100)throw Error('Use at most 100 occurrences; shorten the range.');
  }
  if(count&&!rule.until&&rows.length<count)throw Error('The requested count exceeds the 180-day scheduling horizon.');return {rows,rule:{frequency,interval,weekdays:days,until:rule.until||'',count}};
 }
 function copyWeek(state,spec){const source=C.range(date(spec.sourceWeek)).first,target=C.range(date(spec.destinationWeek)).first;if(source===target)throw Error('Choose a different destination week.');const delta=dayDistance(source,target),end=C.addDays(source,7),rows=state.shifts.filter(s=>s.start>=source+'T00:00'&&s.start<end+'T00:00').map(s=>row({...s,start:C.addDays(s.start.slice(0,10),delta)+'T'+s.start.slice(11),end:C.addDays(s.end.slice(0,10),delta)+'T'+s.end.slice(11),disposition:'Assign'},'copy-'+s.id));if(!rows.length)throw Error('No published shifts start in the selected source week.');if(rows.length>MAX_ROWS)throw Error('The source week exceeds 500 shifts. Copy a smaller schedule.');return {rows,rule:{sourceWeek:source,destinationWeek:target}};}
 function template(input){if(!input||!Array.isArray(input.slots)||!input.slots.length||input.slots.length>50)throw Error('Use 1–50 template positions.');const ids=new Set();return {name:text(input.name,'template name',150),slots:input.slots.map((slot,index)=>{const id=slot.id||'slot-'+index;if(ids.has(id))throw Error('Duplicate template position identity.');ids.add(id);const days=slot.weekdays;if(!Array.isArray(days)||!days.length||new Set(days).size!==days.length||days.some(d=>!Number.isInteger(d)||d<0||d>6))throw Error('Choose template weekdays.');if(![slot.startTime,slot.endTime].every(t=>typeof t==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)))throw Error('Choose template shift times.');const r=row({...slot,start:'2030-01-01T'+slot.startTime,end:(slot.endTime<=slot.startTime?'2030-01-02':'2030-01-01')+'T'+slot.endTime,disposition:'Unfilled'},id);return {id:r.key,position:r.position,location:r.location,requirements:r.requirements,weekdays:days,startTime:slot.startTime,endTime:slot.endTime,minimum:r.minimum};})};}
 function applyTemplate(saved,spec){bounds(spec.from,spec.to);const rows=[];for(let current=spec.from;current<=spec.to;current=C.addDays(current,1))for(const slot of saved.slots)if(slot.weekdays.includes(new Date(current+'T12:00').getDay())){const staffId=spec.assignments&&Object.hasOwn(spec.assignments,slot.id)?spec.assignments[slot.id]:'';if(staffId&&slot.minimum>1)throw Error('Split multi-position slots before assigning one employee.');rows.push(row({...slot,staffId,start:current+'T'+slot.startTime,end:(slot.endTime<=slot.startTime?C.addDays(current,1):current)+'T'+slot.endTime,disposition:staffId?'Assign':'Unfilled'},slot.id+'-'+current));if(rows.length>MAX_ROWS)throw Error('Template application exceeds 500 rows. Shorten the range.');}if(!rows.length)throw Error('No template positions fall within the chosen range.');return {rows,rule:{templateId:saved.id,from:spec.from,to:spec.to}};}
 const api={MAX_DAYS,MAX_ROWS,row,period,dayDistance,bounds,recur,copyWeek,template,applyTemplate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AquaRecurrenceModel=api;
})(typeof globalThis!=='undefined'?globalThis:this);
