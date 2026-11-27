import test from 'node:test';
import assert from 'node:assert/strict';
import {
  repairQuestions, repairRecordFor, repairQueue, trackRepairWrong, repairResources, pickRepairVariant,
  beginRepairCheck, repairStatus, normalizeRepairRecords,
} from '../src/tools/repair.js';

const question=repairQuestions.get('q-calculus-derivative');
const wrong=question.choices.findIndex((_,i)=>i!==question.answer);
const first=Date.UTC(2026,10,27,10);
const earlier={choice:wrong,correct:false,at:new Date(first).toISOString()};

test('旧版的单条答错记录可打开修复，最新练习覆盖时仍保留已归档的原错',()=>{
  const fresh=repairRecordFor(question,{answers:{[question.id]:earlier}});
  assert.equal(fresh.sourceChoice,wrong);
  assert.equal(fresh.sourceAt,first);
  const record=trackRepairWrong(undefined,question,wrong,first);
  const state={answers:{[question.id]:{choice:question.answer,correct:true,at:first+1}},repairRecords:{[question.id]:record}};
  assert.equal(repairQueue(state)[0].record.sourceChoice,wrong);
  assert.equal(state.answers[question.id].correct,true);
  const demo=beginRepairCheck(question,repairRecordFor(question,{answers:{}}),{});
  assert.deepEqual(repairQueue({answers:{},repairRecords:{[question.id]:demo}}),[]);
});

test('同题、同干标点差异和其他概念不被当作同概念换题',()=>{
  const unseen=pickRepairVariant(question,{});
  assert.equal(unseen.concept,question.concept);
  assert.notEqual(unseen.id,question.id);
  const alternative=pickRepairVariant(question,{[unseen.id]:{correct:true}});
  assert.ok(alternative);
  assert.notEqual(alternative.id,unseen.id);
  const other=[...repairQuestions.values()].find(q=>q.concept!==question.concept);
  const normalized=normalizeRepairRecords({[question.id]:{first:question.answer,variantId:other.id,second:other.answer},unknown:{}});
  assert.deepEqual(Object.keys(normalized),[question.id]);
  assert.equal(normalized[question.id].variantId,null);
  assert.equal(normalized[question.id].second,null);
});

test('知识图谱只跟显式先修，较远但实际答错的概念优先，重复父节点去重',()=>{
  const handle=[...repairQuestions.values()].find(q=>q.concept!==question.concept);
  const child={id:question.concept,prerequisites:['immediate','another']};
  const direct={id:'immediate',prerequisites:[handle.concept]};
  const bridge={id:'another',prerequisites:[handle.concept,'not-a-node']};
  const failed={id:handle.concept,prerequisites:[]};
  const graph=new Map([child,direct,bridge,failed].map(n=>[n.id,n]));
  const baseline=repairResources(question,{},graph);
  assert.deepEqual(baseline.prerequisites.map(x=>x.node.id),['immediate','another']);
  const priority=repairResources(question,{[handle.id]:{correct:false}},graph);
  assert.equal(priority.prerequisites[0].node.id,handle.concept);
  assert.equal(priority.prerequisites[0].distance,2);
  assert.equal(priority.prerequisites[0].misses,1);
  assert.deepEqual(priority.prerequisites.slice(1).map(x=>x.node.id),['immediate']);
});

test('两题都答对才标已核对，重来能换题，新一笔错题重新进入，旧记录不覆盖新轮',()=>{
  const record = trackRepairWrong(null,question,wrong,first);
  const active=beginRepairCheck(question,record,{});
  const variant=repairQuestions.get(active.variantId);
  const done={...active,first:question.answer,second:variant.answer};
  assert.equal(repairStatus(question,active),'pending');
  assert.equal(repairStatus(question,{...done,second:null}),'pending');
  assert.equal(repairStatus(question,{...done,first:wrong}),'retry');
  assert.equal(repairStatus(question,done),'checked');
  assert.equal(trackRepairWrong(done,question,wrong,first).second,variant.answer);
  assert.equal(trackRepairWrong(done,question,wrong,first+5).step,0);
  assert.equal(trackRepairWrong(done,question,wrong,first+5).first,null);
  const next=beginRepairCheck(question,done,{}, {restart:true});
  assert.notEqual(next.variantId,done.variantId);
  assert.equal(next.round,1);
  assert.equal(next.first,null);
});
