import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {encodeJournalFrame,journalBytes,journalDefault,journalHeaderSize,journalSeed,journalTrial,recoverJournal} from '../assets/durable-journal/model.mjs';
import {createJournalArchive} from '../src/tools/journal-project-download.js';

test('任何不完整的下一帧都无法造成半个事务可见',()=>{
  const seed=encodeJournalFrame(journalSeed),candidate=encodeJournalFrame(journalDefault.transaction);
  assert.equal(seed.length,78);
  for(let bytes=1;bytes<candidate.length;bytes+=1){
    const state=recoverJournal(journalBytes(seed,candidate.subarray(0,bytes)));
    assert.equal(state.status,'truncated','cut '+bytes);
    assert.equal(state.validBytes,78);
    assert.equal(state.transactions.length,1);
    assert.deepEqual(state.visible.map(row=>row.value),[18,12]);
  }
  const final=recoverJournal(journalBytes(seed,candidate));
  assert.equal(final.validBytes,156);
  assert.deepEqual(final.visible.map(row=>row.value),[40,25]);
});

test('校验保护长度，完整错误与中间缺口留证并停止',()=>{
  const seed=encodeJournalFrame(journalSeed),candidate=encodeJournalFrame(journalDefault.transaction);
  const altered=candidate.slice();
  altered[7]^=0x40;
  assert.equal(recoverJournal(journalBytes(seed,altered)).fault.code,'HEADER_CRC');
  const after=recoverJournal(journalBytes(seed,Uint8Array.of(0x61)));
  assert.equal(after.status,'corrupt');
  const large=encodeJournalFrame({id:'LONG',ops:Array.from({length:16},(_,index)=>['SET','key'+index,520])});
  const recovered=recoverJournal(journalBytes(seed,large.subarray(0,journalHeaderSize+2),candidate));
  assert.equal(recovered.fault.code,'GAP');
  const mid=journalTrial({...journalDefault,mode:'middle',expected:'corrupt'});
  assert.equal(mid.passed,true);
  assert.equal(mid.recovered.fault.offset,78);
  assert.ok(mid.recovered.frames.at(-1).to<mid.recovered.totalBytes);
});

test('相同事务不覆盖后续更新，相异操作停止',()=>{
  const t2=encodeJournalFrame(journalDefault.transaction);
  const t3=encodeJournalFrame({id:'T3',ops:[['DEL','reading'],['SET','practice',61]]});
  const log=journalBytes(t2,t3,t2);
  const result=recoverJournal(log);
  assert.equal(result.frames.at(-1).state,'duplicate');
  assert.deepEqual(result.visible,[{key:'practice',value:61,id:'T3'}]);
  const conflict=journalTrial({...journalDefault,mode:'conflict',expected:'clean'});
  assert.equal(conflict.passed,false);
  assert.equal(conflict.recovered.fault.code,'ID_CONFLICT');
  assert.equal(conflict.recovered.validBytes,156);
});

test('ZIP 保存用户事务、预期与本机命令',async()=>{
  const packed=await createJournalArchive(journalDefault,{fetch:async url=>new Response(await readFile(url))});
  const bytes=Buffer.from(await packed.arrayBuffer());
  const entries=new Map();
  let offset=0;
  while(bytes.readUInt32LE(offset)===0x04034b50){
    const names=bytes.readUInt16LE(offset+26);
    const from=offset+30+names+bytes.readUInt16LE(offset+28);
    const to=from+bytes.readUInt32LE(offset+18);
    entries.set(bytes.toString('utf8',offset+30,offset+30+names),bytes.toString('utf8',from,to));
    offset=to;
  }
  const read=path=>entries.get('shiji-durable-journal/'+path);
  assert.equal(entries.size,13);
  assert.deepEqual(JSON.parse(read('scenario.json')),journalDefault);
  assert.deepEqual(JSON.parse(read('transaction.json')),journalDefault.transaction);
  assert.match(read('assets/durable-journal/store.mjs'),/await handle\.sync\(\)/u);
  assert.match(JSON.parse(read('package.json')).scripts.append,/journal\.mjs append/u);
});
