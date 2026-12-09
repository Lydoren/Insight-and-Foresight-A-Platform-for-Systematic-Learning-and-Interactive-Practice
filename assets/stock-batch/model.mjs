import {batchDefaultInput,traceBatchSavepoint,validateBatchSavepoint} from '../../src/labs/batch-savepoint.js';

export const batchDefaultScenario={input:batchDefaultInput,expected:null};
const receiptId=/^[A-Za-z][A-Za-z0-9_-]{0,15}$/u;

export function checkedBatchScenario(source=batchDefaultScenario){
  const input=validateBatchSavepoint(source?.input);
  if(!input)throw new Error('库存须为 0 至 1000，编号须以字母开头且最多 16 位，数量须为 1 至 1000。最多添加 8 项。');
  const value=source.expected??null;
  if (value===null) return {input,expected:null};
  const {remaining,ids}=value;
  if(!Number.isInteger(remaining)||remaining<0||remaining>1000||!Array.isArray(ids)||ids.length>8
    ||ids.some(id=>typeof id!=='string'||!receiptId.test(id))||new Set(ids).size!==ids.length){
    throw new Error('预期库存须为 0 至 1000，回执编号用逗号分隔，且不要重复。');
  }
  return {input,expected:{remaining,ids:[...ids]}};
}

export function batchInvariants(initial,result,frames){
  const sum=result.receipts.reduce((total,item)=>total+item.quantity,0);
  return {
    nonNegative:frames.every(frame=>frame.remaining>=0),
    conserved:initial===result.remaining+sum,
    distinct:new Set(result.receipts.map(item=>item.id)).size===result.receipts.length,
    wholeRollback:result.status!=='rolled-back'||(result.remaining===initial&&result.receipts.length===0),
  };
}

export function batchAssertion(result,expected){
  if(!expected)return null;
  const actual={remaining:result.remaining,ids:result.receipts.map(item=>item.id)};
  return {actual,expected,passed:actual.remaining===expected.remaining&&JSON.stringify(actual.ids)===JSON.stringify(expected.ids)};
}

export function previewBatch(source){
  const scenario=checkedBatchScenario(source);
  const trace=traceBatchSavepoint(scenario.input);
  const latestRelease=trace.frames.findLast(frame=>frame.phase==='release-item');
  return {...trace,scenario,invariants:batchInvariants(scenario.input.initial,trace.result,trace.frames),
    assertion:batchAssertion(trace.result,scenario.expected),
    visibility:{oldBegin:scenario.input.initial,oldAfterRelease:latestRelease?scenario.input.initial:null,
      oldAfterFinish:scenario.input.initial,fresh:trace.result.remaining,writerPending:trace.frames.at(-2)?.remaining??scenario.input.initial},
  };
}

export function compareBatchFrames(preview,actual){
  if(preview.length!==actual.length)return {field:'steps',expected:preview.length,actual:actual.length};
  for(let index=0;index<preview.length;index+=1){
    for(const field of ['phase','index','remaining','receipts','outcome','changedRows']){
      if(JSON.stringify(preview[index][field])!==JSON.stringify(actual[index][field]))return {step:index,field,expected:preview[index][field],actual:actual[index][field]};
    }
  }
  return null;
}
