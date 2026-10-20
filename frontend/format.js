(function(root){
 'use strict';
 // Civil date/time values deliberately keep their recorded clock components.
 // Offset-bearing instants use the facility workstation/browser local zone.
 let preference='12';
 const dateLocal=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'}),dateCivil=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}),weekdayLocal=new Intl.DateTimeFormat('en-US',{weekday:'short'}),weekdayCivil=new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'UTC'});
 const validDay=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
 function date(value){if(value==null||value==='')return '';if(value instanceof Date||typeof value==='number'){const d=new Date(value);return Number.isFinite(+d)?dateLocal.format(d):String(value);}if(typeof value==='string'&&/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value)){const instant=new Date(value);return Number.isFinite(+instant)?dateLocal.format(instant):value;}const day=String(value).slice(0,10);if(!validDay(day))return String(value);return dateCivil.format(new Date(day+'T12:00:00Z'));}
 function clock(value,{compact=false,format=preference}={}){const match=String(value).match(/^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/);if(!match||+match[1]>23||+match[2]>59)return String(value);const hour=+match[1],minute=match[2];if(format==='24')return match[1]+':'+minute;return (hour%12||12)+':'+minute+(compact?(hour<12?'a':'p'):(hour<12?' AM':' PM'));}
 function time(value,options){if(value==null||value==='')return '';if(typeof value==='string'){if(/^\d{2}:\d{2}(?::\d{2})?$/.test(value))return clock(value,options);if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value))return clock(value.slice(11),options);}const d=new Date(value);if(!Number.isFinite(+d))return String(value);return clock(String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),options);}
 function dateTime(value,options){if(value==null||value==='')return '';if(typeof value==='string'&&validDay(value))return date(value);if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value))return validDay(value.slice(0,10))?date(value)+' · '+time(value,options):value;const d=new Date(value);return Number.isFinite(+d)?date(d)+' · '+time(d,options):String(value);}
 const iso=/https?:\/\/[^\s<>]+|(?<![\w-])\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?(?![\w-])/g;
 function text(value){return String(value??'').replace(iso,match=>!/^https?:\/\//.test(match)&&validDay(match.slice(0,10))?(match.includes('T')?dateTime(match):date(match)):match);}
 function weekday(value){const day=typeof value==='string'?value.slice(0,10):null;return (validDay(day||'')?weekdayCivil:weekdayLocal).format(validDay(day||'')?new Date(day+'T12:00:00Z'):new Date(value));}
 const api={date,time,dateTime,clock,text,weekday,validDay,get preference(){return preference;},setPreference(value){preference=value==='24'?'24':'12';return preference;}};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AquaFormat=api;
})(typeof globalThis!=='undefined'?globalThis:this);
