import assert from 'node:assert/strict';
import {mkdtemp,open,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {encodeJournalFrame,journalDefault,journalSeed,journalTrial} from './model.mjs';
import {appendJournal,openJournalWriter,readJournal,runJournalFileScenario} from './store.mjs';

async function temporary(action){
  const root=await mkdtemp(join(tmpdir(),'shiji-journal-test-'));
  try{return await action(root);}
  finally{await rm(root,{recursive:true,force:true});}
}
const transaction=journalDefault.transaction;
const visible=report=>report.visible.map(({key,value})=>[key,value]);

test('真实追加确认、关闭重开、去重、编号冲突和并发顺序',()=>temporary(async root=>{
  const file=join(root,'real.bin');
  const writer=await openJournalWriter(file);
  try{
    await assert.rejects(openJournalWriter(file),/一个写者/u);
    const [first,second]=await Promise.all([writer.append(journalSeed),writer.append(transaction)]);
    assert.equal(first.acknowledged,true);
    assert.equal(second.acknowledged,true);
    assert.equal(second.validBytes,156);
  }finally{await writer.close();}
  assert.deepEqual(visible(await readJournal(file)),[['practice',40],['reading',25]]);
  const latest=await appendJournal(file,{id:'T3',ops:[['DEL','practice'],['SET','reading',55]]});
  assert.equal(latest.acknowledged,true);
  const replay=await appendJournal(file,transaction);
  assert.equal(replay.replayed,true);
  assert.equal(replay.validBytes,latest.validBytes);
  await assert.rejects(appendJournal(file,{...transaction,ops:[['SET','reading',99]]}),/已用于不同操作/u);
  assert.deepEqual(visible(await readJournal(file)),[['reading',55]]);
}));

test('真实日志在代表性字节边界截断，重开只能看到前缀，修剪后追加完整事务',()=>temporary(async root=>{
  const frame=encodeJournalFrame(transaction);
  for(const count of [1,4,8,15,16,17,frame.length-1]){
    const file=join(root,'cut-'+count+'.bin');
    const seed=await appendJournal(file,journalSeed);
    const raw=await open(file,'r+');
    try{await raw.writeFile(Buffer.concat([encodeJournalFrame(journalSeed),frame.subarray(0,count)]));await raw.sync();}
    finally{await raw.close();}
    const stopped=await readJournal(file);
    assert.equal(stopped.status,'truncated');
    assert.equal(stopped.validBytes,seed.validBytes);
    assert.deepEqual(visible(stopped),[['practice',18],['reading',12]]);
    const resumed=await appendJournal(file,transaction);
    assert.equal(resumed.trimmedBytes,count);
    assert.equal(resumed.acknowledged,true);
    assert.deepEqual(visible(await readJournal(file)),[['practice',40],['reading',25]]);
  }
}));

test('真实损坏证据不改写、不跳过后续，故障注入只能用新文件',()=>temporary(async root=>{
  const file=join(root,'corrupt.bin');
  const scenario={...journalDefault,mode:'middle',expected:'corrupt'};
  const report=await runJournalFileScenario(file,scenario);
  assert.equal(report.passed,true);
  assert.equal(report.recovered.fault.code,'PAYLOAD_CRC');
  assert.equal(report.recovered.validBytes,78);
  assert.deepEqual(visible(report.recovered),[['practice',18],['reading',12]]);
  const original=await readFile(file);
  await assert.rejects(appendJournal(file,transaction),/拒绝追加/u);
  await assert.rejects(runJournalFileScenario(file,scenario),/新日志/u);
  assert.deepEqual(await readFile(file),original);
}));

test('作者场景在真实临时文件与独立浏览器模型使用同一可见状态',()=>temporary(async root=>{
  const scenario=JSON.parse(await readFile(new URL('../../scenario.json',import.meta.url),'utf8'));
  const actual=await runJournalFileScenario(join(root,'authored.bin'),scenario);
  assert.deepEqual(actual,journalTrial(scenario));
  if(actual.scenario.expected) assert.equal(actual.passed,true,'实际恢复状态与作者设置的预期不符');
}));
