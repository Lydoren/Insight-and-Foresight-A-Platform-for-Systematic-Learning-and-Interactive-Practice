import sqlite3InitModule from '../../assets/sqlite-runtime/sqlite3.mjs';
import { batchSavepointStatements, traceBatchSavepoint } from '../labs/batch-savepoint.js';

function executeStep(sqlite,db,frame) {
  const statement=batchSavepointStatements[frame.phase];
  if (frame.phase==='update') {
    const {quantity}=frame.request;
    db.exec({sql:statement,bind:[quantity,quantity]});
    return db.selectValue('SELECT changes()');
  }
  if (frame.phase==='receipt') {
    const {id,quantity}=frame.request;
    try {
      db.exec({sql:statement,bind:[id,quantity]});
      return db.selectValue('SELECT changes()');
    } catch (error) {
      const code=sqlite.capi.sqlite3_extended_errcode(db.pointer);
      if (frame.outcome!=='duplicate'||code!==sqlite.capi.SQLITE_CONSTRAINT_UNIQUE) throw error;
      return 0;
    }
  }
  db.exec(statement);
  return null;
}

function sameReceipts(actual,expected) {
  return actual.length===expected.length
    && actual.every((receipt,index)=>receipt.id===expected[index].id&&receipt.quantity===expected[index].quantity);
}

export function executeBatchSqlite(sqlite,input) {
  const trace=traceBatchSavepoint(input);
  if (!trace) throw new Error('请检查初始库存、批次策略和领用项。');
  const db=new sqlite.oo1.DB(':memory:');
  try {
    db.exec('CREATE TABLE stock (slot INTEGER PRIMARY KEY CHECK(slot=1), remaining INTEGER NOT NULL CHECK(remaining>=0));'
      +'CREATE TABLE receipts (id TEXT NOT NULL UNIQUE, quantity INTEGER NOT NULL CHECK(quantity>0));');
    db.exec({sql:'INSERT INTO stock (slot, remaining) VALUES (1, ?)',bind:[trace.input.initial]});
    const frames=trace.frames.map(frame=>{
      const changedRows=executeStep(sqlite,db,frame);
      const remaining=db.selectValue('SELECT remaining FROM stock WHERE slot=1');
      const receipts=db.selectArrays('SELECT id, quantity FROM receipts ORDER BY rowid')
        .map(([id,quantity])=>({id,quantity}));
      if (changedRows!==frame.changedRows||remaining!==frame.remaining||!sameReceipts(receipts,frame.receipts)) {
        throw new Error('SQLite 第 '+frame.step+' 步的读数与教学演示不一致。');
      }
      return {...frame,remaining,receipts,changedRows};
    });
    const final=frames.at(-1);
    return {ok:true,input:trace.input,frames,result:{remaining:final.remaining,receipts:final.receipts,status:trace.result.status},
      version:sqlite.capi.sqlite3_libversion()};
  } finally {
    db.close();
  }
}

export function initializeBatchSqlite() {
  globalThis.sqlite3ApiConfig={
    disable:{vfs:{opfs:true,'opfs-vfs':true,'opfs-sahpool':true,'opfs-wl':true}},
  };
  return sqlite3InitModule();
}

if (typeof self!=='undefined'&&typeof self.postMessage==='function'&&typeof document==='undefined') {
  let opening;
  self.onmessage=async({data})=>{
    const {id,input}=data??{};
    try {
      opening??=initializeBatchSqlite();
      const sqlite=await opening;
      self.postMessage({id,result:executeBatchSqlite(sqlite,input)});
    } catch (error) {
      opening=null;
      self.postMessage({id,result:{ok:false,error:String(error?.message||'SQLite 未能运行本批次。').slice(0,300)}});
    }
  };
}
