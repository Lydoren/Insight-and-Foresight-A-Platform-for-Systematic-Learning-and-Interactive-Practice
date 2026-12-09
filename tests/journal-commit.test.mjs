import assert from 'node:assert/strict';
import { test } from 'node:test';
import { journalValidPrefix as exercise } from '../src/content/coding-journal-valid-prefix.js';
import {
  formatJournalEditor,journalCommitCodingHref,journalCommitEvidence,journalCommitReplayHref,journalInitialState,
  journalPreset,journalValidPrefix,parseJournalEditor,readJournalCommitReplay,traceJournalCommit,traceJournalRecovery,
} from '../src/labs/journal-commit.js';
import { labCaseFor } from '../src/tools/coding-workspace-trace.js';

test('四个场景在同一份协议资料上给出不同而可独立复算的恢复状态', () => {
  const expected={
    complete:{state:{seat:3},committed:['T1'],duplicates:[],completeFrames:4,reason:'end'},
    buffer:{state:journalInitialState,committed:[],duplicates:[],completeFrames:3,reason:'uncommitted'},
    tail:{state:{seat:3},committed:['T1'],duplicates:[],completeFrames:5,reason:'partial'},
    duplicate:{state:{seat:5},committed:['T1','T2'],duplicates:['T1'],completeFrames:11,reason:'end'},
  };
  for(const [name,output] of Object.entries(expected)) {
    const {transactions,step,cut}=journalPreset(name);
    const evidence=journalCommitEvidence(transactions,step,cut);
    assert.equal(evidence.input.log.length,cut);
    assert.deepEqual(evidence.recovery.result,output);
    if(name==='tail') {
      assert.equal(evidence.recovery.tail,'["SET","');
      assert.equal(evidence.recovery.validBytes,cut-8);
      assert.equal(evidence.recovery.pendingId,'T2');
    }
  }
});

test('COMMIT 写齐但未同步没有业务结果；最后一 LF 持久化才完整提交', () => {
  const {transactions}=journalPreset('complete');
  const frames=traceJournalCommit(transactions);
  assert.deepEqual(frames.map(({phase})=>phase),['start','begin','operation','operation','payload-sync','commit-buffer','commit-sync']);
  assert.equal(frames[3].durable,0);
  assert.equal(frames[4].durable,58);
  assert.equal(frames[5].durable,58);
  assert.match(frames[5].buffer,/\["COMMIT","T1"\]\n$/u);
  assert.equal(frames[6].cutMin,58);
  assert.equal(frames[6].cutMax,74);
  const missingLf=journalCommitEvidence(transactions,6,73);
  assert.deepEqual(JSON.parse(missingLf.recovery.tail),['COMMIT','T1']);
  assert.equal(missingLf.recovery.result.reason,'partial');
  assert.deepEqual(missingLf.recovery.result.state,journalInitialState);
  assert.deepEqual(journalCommitEvidence(transactions,6,74).recovery.result.state,{seat:3});
  assert.equal(journalCommitEvidence(transactions,6,57),null);
});

test('每一个字节断点都保持事务原子性，扫描遇到坏帧停止且不会跨越末尾', () => {
  const {transactions}=journalPreset('tail');
  const frames=traceJournalCommit(transactions);
  for(const frame of frames) {
    for(let cut=frame.cutMin;cut<=frame.cutMax;cut++) {
      const {recovery}=journalCommitEvidence(transactions,frame.step,cut);
      const expected=cut<74?journalInitialState:cut<frames.at(-1).durable?{seat:3}:{seat:5};
      assert.deepEqual(recovery.result.state,expected,frame.step+':'+cut);
      assert.ok(recovery.validBytes<=cut);
      assert.equal(recovery.events.length,recovery.result.completeFrames);
    }
  }
  const weird=traceJournalRecovery({initial:{},log:'["BEGIN","T1"]\n[["SET"],"T1","name",3]\n["COMMIT","T1"]\n'});
  assert.equal(weird.result.reason,'invalid');
  assert.equal(weird.result.completeFrames,1);
  assert.deepEqual(weird.result.state,{});
});

test('编辑内容、精确日志题样本、导出记录与回放保持一致；课程约定逐组复核', () => {
  const input='T1: seat=3, -queue\nT2: toString=4\nT1: -queue, seat=3';
  const {transactions}=parseJournalEditor(input);
  assert.equal(formatJournalEditor(transactions),input);
  const frame=traceJournalCommit(transactions).at(-1);
  const record=journalCommitEvidence(transactions,frame.step,frame.durable);
  const coding=journalCommitCodingHref(transactions,frame.step,frame.durable);
  const token=coding.split('/').at(-1);
  const sample=labCaseFor('journal-valid-prefix',token);
  assert.deepEqual(sample.input,record.input);
  assert.deepEqual(sample.expected,record.recovery.result);
  assert.equal(sample.expected.reason,'invalid');
  assert.equal(sample.expected.completeFrames,10);
  assert.equal(sample.expected.state.toString,4);
  assert.equal(sample.replay.href,record.replay);
  assert.equal(journalCommitReplayHref(transactions,frame.step,frame.durable),record.replay);
  assert.deepEqual(readJournalCommitReplay(token),{parameters:{transactions,cut:frame.durable},step:frame.step});
  assert.equal(readJournalCommitReplay(token.slice(0,-1)+'x'),null);
  assert.equal(readJournalCommitReplay(token.replace(/\.\d+$/u,'.0')),null);
  for (const source of ['','A; a=5','A: a=2.5','A: 2a=3','A: a=3,','A: a=9007199254740992']) assert.ok(parseJournalEditor(source).error);
  for(const row of exercise.cases) assert.deepEqual(journalValidPrefix(row.input),row.expected,row.label);
});
