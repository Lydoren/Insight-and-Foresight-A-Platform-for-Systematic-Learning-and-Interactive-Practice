export const batchSavepointExerciseId='verify-batch-savepoint';
export const batchSavepointStatements=Object.freeze({
  begin:'BEGIN',
  savepoint:'SAVEPOINT request_item',
  update:'UPDATE stock SET remaining = remaining - ? WHERE slot = 1 AND remaining >= ?',
  receipt:'INSERT INTO receipts (id, quantity) VALUES (?, ?)',
  'rollback-item':'ROLLBACK TO request_item',
  'release-item':'RELEASE request_item',
  commit:'COMMIT',
  'rollback-batch':'ROLLBACK',
});

export const batchDefaultInput=Object.freeze({
  initial:5,policy:'continue',requests:Object.freeze([
    {id:'A',quantity:3},{id:'A',quantity:1},{id:'C',quantity:1},
  ].map(Object.freeze)),
});
const batchRoute='#/experiments/batchSavepoint';
const idPattern=/^[A-Za-z][A-Za-z0-9_-]{0,15}$/u;
const maxItems=8;
const isQuantity=(number,min)=>Number.isInteger(number)&&number>=min&&number<=1000;
const copyReceipts=receipts=>receipts.map(item=>({...item}));

export function validateBatchSavepoint(input) {
  const {initial,policy,requests}=input??{};
  if(!isQuantity(initial,0) || !['continue','all-or-nothing'].includes(policy)
    || !Array.isArray(requests)||requests.length>maxItems
    || !requests.every(item=>item&&typeof item.id==='string'&&idPattern.test(item.id)&&isQuantity(item.quantity,1))) return null;
  return {initial,policy,requests:requests.map(({id,quantity})=>({id,quantity}))};
}

export function traceBatchSavepoint(input) {
  const valid=validateBatchSavepoint(input);
  if(!valid) return null;
  const {initial,policy,requests}=valid;
  let remaining=initial,receipts=[], committedRemaining=initial,committedReceipts=[];
  const frames=[];
  function emit(phase,index,outcome,changedRows=null) {
    frames.push({step:frames.length,phase,index,request:index===null?null:requests[index],
      remaining,receipts:copyReceipts(receipts),committedRemaining,committedReceipts:copyReceipts(committedReceipts),outcome,changedRows});
  }
  emit('begin',null,'ready');
  let status='committed';
  for(const [index,request] of requests.entries()) {
    const {id,quantity}=request;
    const before=remaining,priorReceipts=receipts.length;
    emit('savepoint',index,'opened');
    let failed=remaining<quantity;
    if(failed) emit('update',index,'insufficient',0);
    else {
      remaining-=quantity;
      emit('update',index,'deducted',1);
      failed=receipts.some(receipt=>receipt.id===id);
      if(failed) emit('receipt',index,'duplicate',0);
      else {
        receipts.push(request);
        emit('receipt',index,'recorded',1);
      }
    }
    if(failed) {
      remaining=before;
      receipts.length=priorReceipts;
      emit('rollback-item',index,'item-restored');
    }
    emit('release-item',index,'item-released');
    if(failed&&policy==='all-or-nothing') {status='rolled-back';break;}
  }
  if(status==='rolled-back') {
    remaining=initial;
    receipts=[];
    emit('rollback-batch',null,'rolled-back');
  } else {
    committedRemaining=remaining;
    committedReceipts=receipts;
    emit('commit',null,'committed');
  }
  return {input:valid,frames,result:{remaining,receipts:copyReceipts(receipts),status}};
}

function tokenFor(input,step) {
  const trace=traceBatchSavepoint(input);
  if (!trace||!Number.isInteger(step)||step<0||step>=trace.frames.length) return '';
  const {initial,policy,requests}=trace.input;
  const pack=JSON.stringify([initial,policy==='continue'?'c':'a',requests.map(({id,quantity})=>[id,quantity])]);
  return 'v1.'+btoa(pack).replaceAll('+','-').replaceAll('/','_').replace(/=+$/u,'')+'.'+step;
}

export function readBatchSavepointReplay(token) {
  if(typeof token!=='string'||token.length>700||!/^v1\.[a-zA-Z0-9_-]+\.(0|[1-9]\d?)$/u.test(token)) return null;
  try {
    const [,packed,index]=token.split('.');
    const raw=JSON.parse(atob(packed.replaceAll('-','+').replaceAll('_','/')));
    if(!Array.isArray(raw)||raw.length!==3||!Array.isArray(raw[2])||!raw[2].every(row=>Array.isArray(row)&&row.length===2)) return null;
    const [initial,policy,rows]=raw;
    const input=validateBatchSavepoint({initial,policy:policy==='c'?'continue':policy==='a'?'all-or-nothing':null,
      requests:rows.map(([id,quantity])=>({id,quantity}))});
    const step=Number(index);
    return input&&tokenFor(input,step)===token?{parameters:{input},step}:null;
  } catch {
    return null;
  }
}

export function batchSavepointReplayHref(input,step) {
  const token=tokenFor(input,step);
  return token?batchRoute+'/replay/'+token:'';
}

export function batchSavepointCodingHref(input,step) {
  const token=tokenFor(input,step);
  return '#/code/'+batchSavepointExerciseId+(token?'/trace/'+token:'');
}

export function batchSavepointCodingCase(token) {
  const replay=readBatchSavepointReplay(token);
  if(!replay) return null;
  const {input}=replay.parameters;
  return {label:'本轮真实请求批次',input,expected:traceBatchSavepoint(input).result,
    replay:{href:batchSavepointReplayHref(input,replay.step),label:'回到原批次与步骤'},
    note:'扣减在回执插入之前；失败项的扣减在保存点回滚后恢复。'};
}
