import {open,readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {
  checkedJournalScenario,checkedTransaction,encodeJournalFrame,journalMaxBytes,journalScenarioAppend,journalSeed,recoverJournal,
} from './model.mjs';

const active=new Set();

async function readHandle(handle){
  const size=(await handle.stat()).size;
  if(size>journalMaxBytes)throw new Error('日志超过 1 MiB，停止写入。');
  const data=new Uint8Array(size);
  let position=0;
  while(position<size){
    const {bytesRead}=await handle.read(data,position,size-position,position);
    if(!bytesRead)throw new Error('文件长度在读取期间发生变化。');
    position+=bytesRead;
  }
  return data;
}

async function writeBytes(handle,bytes,offset){
  let written=0;
  while(written<bytes.length){
    const {bytesWritten}=await handle.write(bytes,written,bytes.length-written,offset+written);
    if(!bytesWritten)throw new Error('没有写入任何字节。');
    written+=bytesWritten;
  }
}

async function journalHandle(path){
  try{return await open(path,'r+');}
  catch(error){if(error.code!=='ENOENT')throw error;}
  return open(path,'wx+');
}

export async function readJournal(path){
  if((await stat(path)).size>journalMaxBytes)throw new Error('日志超过 1 MiB，无法读取。');
  return recoverJournal(await readFile(path));
}

export async function openJournalWriter(filename){
  const path=resolve(filename);
  if(active.has(path))throw new Error('同一个进程内只允许一个写者打开此日志。');
  active.add(path);
  let handle;
  try{handle=await journalHandle(path);}
  catch(error){active.delete(path);throw error;}
  let line=Promise.resolve();
  let closeRequest=null;
  return {
    append(input){
      if(closeRequest)return Promise.reject(new Error('记录簿已关闭。'));
      const pending=line.then(async()=>{
        const tx=checkedTransaction(input);
        const evidence=recoverJournal(await readHandle(handle));
        if(evidence.status==='corrupt')throw new Error('拒绝追加：字节 '+evidence.validBytes+'，'+evidence.fault.message+'。');
        const existing=evidence.transactions.find(item=>item.id===tx.id);
        if(existing&&existing.fingerprint!==JSON.stringify(tx.ops))throw new Error('拒绝追加：该事务编号已用于不同操作。');
        const frame=existing?null:encodeJournalFrame(tx);
        if(frame&&evidence.validBytes+frame.length>journalMaxBytes)throw new Error('追加会超过 1 MiB。');
        if(evidence.status==='truncated')await handle.truncate(evidence.validBytes);
        if(frame)await writeBytes(handle,frame,evidence.validBytes);
        await handle.sync();
        return {id:tx.id,acknowledged:true,replayed:Boolean(existing),
          trimmedBytes:evidence.totalBytes-evidence.validBytes,validBytes:evidence.validBytes+(frame?.length??0)};
      });
      line=pending.catch(()=>{});
      return pending;
    },
    close(){
      if(!closeRequest){
        closeRequest=line.then(()=>handle.close()).finally(()=>active.delete(path));
      }
      return closeRequest;
    },
  };
}

export async function appendJournal(path,transaction){
  const writer=await openJournalWriter(path);
  try{return await writer.append(transaction);}
  finally{await writer.close();}
}

export async function runJournalFileScenario(path,input){
  const scenario=checkedJournalScenario(input);
  let fresh;
  try{fresh=await open(path,'wx');}
  catch(error){if(error.code==='EEXIST')throw new Error('故障练习必须使用尚不存在的新日志。');throw error;}
  await fresh.close();
  const seed=await appendJournal(path,journalSeed);
  if(scenario.mode==='complete'&&scenario.transaction.id!==journalSeed.id){
    await appendJournal(path,scenario.transaction);
  }else{
    // The fixture models bytes remaining after an interrupted write; it cannot acknowledge an injected frame.
    const raw=await open(path,'r+');
    try{await writeBytes(raw,journalScenarioAppend(scenario),seed.validBytes);await raw.sync();}
    finally{await raw.close();}
  }
  const recovered=await readJournal(path);
  return {scenario,recovered,passed:scenario.expected===null?null:scenario.expected===recovered.status};
}
