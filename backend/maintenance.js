'use strict';
const {randomUUID}=require('node:crypto');

// Called inside the original save transaction. Start with a clean task so no
// evidence, private assignment, review, or corrective-action link is copied.
function nextMaintenance(tasks,task,actor){
  if(!task?.repeatDays || task.status!=='Completed' || task.category!=='Maintenance' ||
     tasks.some(t=>t.previousMaintenance===task.id))return null;
  const due=new Date(task.due+'T00:00:00Z');
  due.setUTCDate(due.getUTCDate()+task.repeatDays);
  const at=new Date().toISOString();
  return {id:randomUUID(),previousMaintenance:task.id,name:task.name,status:'Scheduled',
    due:due.toISOString().slice(0,10),repeatDays:task.repeatDays,priority:task.priority,
    category:'Maintenance',maintenanceCategory:task.maintenanceCategory||'',owner:task.owner,
    equipmentId:task.equipmentId||'',createdBy:actor,updatedBy:actor,createdAt:at,updatedAt:at};
}
module.exports={nextMaintenance};
