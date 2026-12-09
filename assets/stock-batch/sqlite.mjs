import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {batchSavepointStatements as sql} from '../../src/labs/batch-savepoint.js';
import {batchAssertion,batchInvariants,compareBatchFrames,previewBatch} from './model.mjs';

function queryState(database){
  return {
    remaining:database.prepare('SELECT remaining FROM stock WHERE slot = 1').get().remaining,
    receipts:database.prepare('SELECT id, quantity FROM receipts ORDER BY rowid').all().map(({id,quantity})=>({id,quantity})),
  };
}

export async function runNativeBatch(source){
  const preview=previewBatch(source);
  const {initial,policy,requests}=preview.input;
  const directory=await mkdtemp(join(tmpdir(),'shiji-stock-batch-'));
  const filename=join(directory,'stock.sqlite');
  let writer,reader;
  try{
    writer=new DatabaseSync(filename);
    const mode=writer.prepare('PRAGMA journal_mode = WAL').get().journal_mode;
    const version=writer.prepare('SELECT sqlite_version() AS version').get().version;
    if(mode!=='wal')throw new Error('本机文件未启用 WAL。');
    writer.exec('CREATE TABLE stock (slot INTEGER PRIMARY KEY CHECK (slot = 1), remaining INTEGER NOT NULL CHECK (remaining >= 0)) STRICT;'
      +'CREATE TABLE receipts (id TEXT COLLATE BINARY PRIMARY KEY NOT NULL, quantity INTEGER NOT NULL CHECK (quantity > 0)) STRICT;');
    writer.prepare('INSERT INTO stock VALUES (1, ?)').run(initial);

    reader=new DatabaseSync(filename,{readOnly:true});
    reader.exec('BEGIN');
    const oldBegin=queryState(reader);
    writer.exec('BEGIN IMMEDIATE');
    const deduct=writer.prepare(sql.update),receipt=writer.prepare(sql.receipt);
    const frames=[];
    const releases=[];
    const emit=(phase,index,outcome,changedRows=null)=>{
      frames.push({step:frames.length,phase,index,request:index===null?null:requests[index],...queryState(writer),outcome,changedRows});
    };
    emit('begin',null,'ready');
    let status='committed';
    for(const [index,item] of requests.entries()){
      writer.exec(sql.savepoint);
      emit('savepoint',index,'opened');
      let failed=false;
      const changed=Number(deduct.run(item.quantity,item.quantity).changes);
      if(!changed){failed=true;emit('update',index,'insufficient',0);}
      else{
        emit('update',index,'deducted',1);
        try{
          receipt.run(item.id,item.quantity);
          emit('receipt',index,'recorded',1);
        }catch(error){
          if(error.code!=='ERR_SQLITE_ERROR'||![1555,2067].includes(error.errcode))throw error;
          failed=true;
          emit('receipt',index,'duplicate',0);
        }
      }
      if(failed){
        writer.exec(sql['rollback-item']);
        emit('rollback-item',index,'item-restored');
      }
      writer.exec(sql['release-item']);
      emit('release-item',index,'item-released');
      releases.push({index,outerOpen:writer.isTransaction,reader:queryState(reader),writer:queryState(writer)});
      if(failed&&policy==='all-or-nothing'){status='rolled-back';break;}
    }
    const writerPending=queryState(writer);
    writer.exec(status==='committed'?sql.commit:sql['rollback-batch']);
    emit(status==='committed'?'commit':'rollback-batch',null,status);
    const oldAfterFinish=queryState(reader);
    reader.exec('ROLLBACK');
    const fresh=queryState(reader);
    const result={...queryState(writer),status};
    const invariants=batchInvariants(initial,result,frames);
    const disagreement=compareBatchFrames(preview.frames,frames);
    const wal={mode,oldBegin,oldAfterRelease:releases.at(-1)?.reader??null,oldAfterFinish,fresh,writerPending,
      releaseKeptOuter:releases.every(step=>step.outerOpen),releases};
    const match=!disagreement&&JSON.stringify(preview.result)===JSON.stringify(result);
    return {input:preview.input,frames,result,wal,sqliteVersion:version,invariants,match,disagreement,
      assertion:batchAssertion(result,preview.scenario.expected)};
  }finally{
    if(reader?.isTransaction)reader.exec('ROLLBACK');
    if(writer?.isTransaction)writer.exec('ROLLBACK');
    reader?.close();
    writer?.close();
    await rm(directory,{recursive:true,force:true});
  }
}
