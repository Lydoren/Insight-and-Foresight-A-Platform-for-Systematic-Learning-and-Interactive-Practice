import { isIdentifier, isRecord } from './learning-progress.js';
import { isISOString } from './lesson-visits.js';

export function normalizeTransfers(value) {
  const records={};if(!isRecord(value))return records;
  for(const [id,item] of Object.entries(value).slice(0,500)){
    if(!isIdentifier(id)||id.length>120||!/^[a-z0-9][a-z0-9-]*$/.test(id)||!isRecord(item))continue;
    const values=Array.from({length:2},(_,i)=>typeof item.values?.[i]==='string'?item.values[i].slice(0,32):'');
    const entry={values,choice:Number.isInteger(item.choice)&&item.choice>=0&&item.choice<3?item.choice:null,
      explanation:typeof item.explanation==='string'?item.explanation.slice(0,5000):'',checked:item.checked===true};
    if(isISOString(item.updatedAt))entry.updatedAt=item.updatedAt;
    records[id]=entry;
  }
  return records;
}
