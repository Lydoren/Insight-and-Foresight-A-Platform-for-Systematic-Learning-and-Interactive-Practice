const encode=new TextEncoder();
const decode=new TextDecoder('utf-8',{fatal:true});
const magic=Uint8Array.of(0x4a,0x4e,0x4c,0x31);
export const journalHeaderSize=16;
export const journalMaxBytes=1024*1024;
const maxPayload=4096;
const identity=/^[A-Za-z][A-Za-z0-9_-]{0,23}$/u;
const keyPattern=/^[A-Za-z][A-Za-z0-9_-]{0,31}$/u;

export const journalModes={
  complete:'完整写入',header:'页头只写入一半',payload:'帧内容尚未写完',checksum:'完整尾帧校验错误',
  middle:'中段校验错误，后面另有完整帧',repeat:'重放相同编号的重复帧',conflict:'同编号却有不同操作',
};
export const journalStates={clean:'完整',truncated:'尾部截断',corrupt:'完整性错误'};
export const journalSeed={id:'T1',ops:[['SET','reading',12],['SET','practice',18]]};
export const journalDefault={transaction:{id:'T2',ops:[['SET','reading',25],['SET','practice',40]]},mode:'payload',expected:'truncated'};

function crc32(bytes){
  let value=0xffffffff;
  for(const byte of bytes){
    value^=byte;
    for(let bit=0;bit<8;bit+=1)value=(value>>>1)^((value&1)?0xedb88320:0);
  }
  return (value^0xffffffff)>>>0;
}

export function checkedTransaction(input) {
  const {id,ops}=input??{};
  if(typeof id!=='string'||!identity.test(id))throw new Error('事务编号须以字母开头，可用字母、数字、短横线和下划线，最多 24 位。');
  if(!Array.isArray(ops)||ops.length<1||ops.length>16)throw new Error('一次事务需填写 1 至 16 条 SET 或 DEL。');
  const commands=ops.map((row,index)=>{
    if(!Array.isArray(row))throw new Error('第 '+(index+1)+' 条操作必须是数组。');
    const [operation,key,value]=row;
    if(typeof key!=='string'||!keyPattern.test(key))throw new Error('第 '+(index+1)+' 条记录键须以字母开头，最多 32 位。');
    if(operation==='SET'&&row.length===3&&Number.isInteger(value)&&Math.abs(value)<=999999)return ['SET',key,value||0];
    if(operation==='DEL'&&row.length===2)return ['DEL',key];
    throw new Error('第 '+(index+1)+' 条需为 SET 加 ±999999 范围的整数，或 DEL 与记录键。');
  });
  return {id,ops:commands};
}

export function checkedJournalScenario(input=journalDefault){
  const transaction=checkedTransaction(input?.transaction);
  const mode=input?.mode;
  const expected=input?.expected??null;
  if(typeof mode!=='string'||!Object.hasOwn(journalModes,mode))throw new Error('请选择写入场景。');
  if(expected!==null&&(typeof expected!=='string'||!Object.hasOwn(journalStates,expected)))throw new Error('请选择合理的恢复预期。');
  return {transaction,mode,expected};
}

export function encodeJournalFrame(input){
  const payload=encode.encode(JSON.stringify(checkedTransaction(input)));
  const frame=new Uint8Array(journalHeaderSize+payload.length);
  const header=new DataView(frame.buffer);
  frame.set(magic);
  header.setUint32(4,payload.length);
  header.setUint32(8,crc32(payload));
  header.setUint32(12,crc32(frame.subarray(0,12)));
  frame.set(payload,journalHeaderSize);
  return frame;
}

export function journalBytes(...parts){
  const bytes=new Uint8Array(parts.reduce((size,part)=>size+part.length,0));
  let offset=0;
  for(const part of parts){bytes.set(part,offset);offset+=part.length;}
  return bytes;
}

function consistentMagic(bytes,offset,available){
  return magic.subarray(0,Math.min(available,magic.length)).every((byte,index)=>bytes[offset+index]===byte);
}

function readHeader(bytes,offset) {
  const head=new DataView(bytes.buffer,bytes.byteOffset+offset,journalHeaderSize);
  if(!consistentMagic(bytes,offset,journalHeaderSize))return {code:'MAGIC',message:'帧标记错误'};
  if(head.getUint32(12)!==crc32(bytes.subarray(offset,offset+12)))return {code:'HEADER_CRC',message:'帧头完整性校验失败'};
  const length=head.getUint32(4);
  if(!length||length>maxPayload)return {code:'LENGTH',message:'帧内容长度超出范围'};
  return {length,crc:head.getUint32(8)};
}

function readPayload(bytes,offset,head){
  const from=offset+journalHeaderSize;
  const payload=bytes.subarray(from,from+head.length);
  if(crc32(payload)!==head.crc)return {code:'PAYLOAD_CRC',message:'帧内容完整性校验失败'};
  try{return {transaction:checkedTransaction(JSON.parse(decode.decode(payload)))};}
  catch{return {code:'PAYLOAD_SHAPE',message:'完整帧中的事务结构有误'};}
}

function hasLaterCompleteFrame(bytes,offset){
  for(let position=offset+1;position+journalHeaderSize<=bytes.length;position+=1){
    if(!consistentMagic(bytes,position,journalHeaderSize))continue;
    const head=readHeader(bytes,position);
    if(!head.code&&position+journalHeaderSize+head.length<=bytes.length&&!readPayload(bytes,position,head).code)return true;
  }
  return false;
}

export function recoverJournal(bytes) {
  if(!(bytes instanceof Uint8Array)||bytes.length>journalMaxBytes)throw new Error('日志须为不超过 1 MiB 的字节序列。');
  const records=new Map(), seen=new Map(), frames=[];
  let offset=0, fault=null;
  const failed=(status,code,message,wanted,id=null)=>{
    fault={status,code,message,offset,remaining:bytes.length-offset,wanted};
    frames.push({id,state:status,from:offset,to:Math.min(bytes.length,offset+wanted)});
  };
  while(offset<bytes.length){
    const available=bytes.length-offset;
    if(available<journalHeaderSize){
      if(consistentMagic(bytes,offset,available))failed('truncated','SHORT_HEADER','尾部帧头未写完',journalHeaderSize);
      else failed('corrupt','MAGIC','尾部字节与帧标记不匹配',journalHeaderSize);
      break;
    }
    const head=readHeader(bytes,offset);
    if(head.code){failed('corrupt',head.code,head.message,journalHeaderSize);break;}
    const size=journalHeaderSize+head.length;
    if(available<size){
      if(hasLaterCompleteFrame(bytes,offset))failed('corrupt','GAP','不完整帧之后仍发现可校验帧，停止重放',size);
      else failed('truncated','SHORT_PAYLOAD','尾部帧内容未写完',size);
      break;
    }
    const body=readPayload(bytes,offset,head);
    if(body.code){failed('corrupt',body.code,body.message,size);break;}
    const tx=body.transaction;
    const fingerprint=JSON.stringify(tx.ops);
    const duplicate=seen.has(tx.id);
    if(duplicate&&seen.get(tx.id)!==fingerprint){
      failed('corrupt','ID_CONFLICT','相同事务编号对应了不同操作',size,tx.id);break;
    }
    if(!duplicate){
      for(const [op,key,value] of tx.ops){
        if(op==='SET')records.set(key,{key,value,id:tx.id});
        else records.delete(key);
      }
      seen.set(tx.id,fingerprint);
    }
    frames.push({id:tx.id,state:duplicate?'duplicate':'committed',from:offset,to:offset+size});
    offset+=size;
  }
  const visible=[...records.values()].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  const transactions=[...seen].map(([id,fingerprint])=>({id,fingerprint}));
  return {status:fault?.status??'clean',validBytes:offset,totalBytes:bytes.length,fault,frames,visible,transactions};
}

function altered(operations){
  const next=operations.map(row=>[...row]);
  const first=next[0];
  if(first[0]==='DEL')next[0]=['SET',first[1],0];
  else first[2]=first[2]===999999?999998:first[2]+1;
  return next;
}

export function journalScenarioAppend(input){
  const scenario=checkedJournalScenario(input);
  const intact=encodeJournalFrame(scenario.transaction);
  const corrupt=()=>{
    const frame=intact.slice();
    frame[journalHeaderSize+1]^=0x01;
    return frame;
  };
  switch(scenario.mode){
    case 'header':return intact.subarray(0,8);
    case 'payload':return intact.subarray(0,intact.length-3);
    case 'checksum':return corrupt();
    case 'middle':return journalBytes(corrupt(),encodeJournalFrame({id:'LATER',ops:[['SET','skipped',1]]}));
    case 'repeat':return journalBytes(intact,intact);
    case 'conflict':return journalBytes(intact,encodeJournalFrame({...scenario.transaction,ops:altered(scenario.transaction.ops)}));
    default:return intact;
  }
}

export function journalTrial(input){
  const scenario=checkedJournalScenario(input);
  const recovered=recoverJournal(journalBytes(encodeJournalFrame(journalSeed),journalScenarioAppend(scenario)));
  return {scenario,recovered,passed:scenario.expected===null?null:scenario.expected===recovered.status};
}
