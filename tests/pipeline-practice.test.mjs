import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pipelinePracticeCodingCase, pipelinePracticeCodingHref, pipelinePracticeFrames,
  pipelinePracticePresets, pipelinePracticeReplayHref, pipelinePracticeResult, readPipelinePracticeReplay,
} from '../src/tools/pipeline-practice.js';
import { pipelineCycle } from '../src/labs/bench-pipeline.js';

test('原有五个程序与两种转发设置仍得到相同的周期、停顿和作废数', () => {
  const known = [[9,1,0,12,4,0],[11,1,2,12,2,2],[9,1,0,10,2,0],[9,1,0,9,1,0],[8,0,0,8,0,0]];
  for (const [index,{ id,input }] of pipelinePracticePresets.entries()) {
    for (const [offset,forward] of [[0,true],[3,false]]) {
      const result = pipelinePracticeResult({...input,forward});
      const previous = pipelineCycle({program:id,forward:Number(forward)},100);
      const expected = known[index].slice(offset,offset+3);
      assert.deepEqual([result.cycles,result.stalls,result.flushed],expected,id);
      assert.deepEqual([previous.totalSteps,previous.stalls,previous.flushed],expected,id);
      assert.equal(result.retired,4,id);
    }
  }
});

test('读后即用留下 EX 空泡，分支只作废年轻指令', () => {
  const ready = pipelinePracticeFrames(pipelinePracticePresets[0].input);
  assert.equal(ready[4].waitingRegister,4);
  assert.deepEqual(ready[4].slots,{IF:null,ID:2,EX:1,MEM:0,WB:null});
  assert.equal(ready[5].slots.EX,null);
  const jumping = pipelinePracticeFrames(pipelinePracticePresets[1].input);
  assert.deepEqual(jumping[5].clear,[2,3]);
  assert.equal(jumping[6].slots.IF,4);
  assert.deepEqual(jumping.at(-1).completed,[0,1,4,5]);
  const shared = pipelinePracticeFrames(pipelinePracticePresets[3].input);
  assert.equal(shared[4].slots.IF,null);
  assert.equal(shared[4].stopped,'port');
  assert.equal(shared[5].slots.IF,3);
});

test('同拍发生数据与端口冲突时只计数据停顿，读取选择最近的同名生产者', () => {
  const input = {forward:true,singlePort:true,program:[
    {kind:'store',reads:[2],write:null,target:null},
    {kind:'load',reads:[1],write:0,target:null},
    {kind:'alu',reads:[0],write:3,target:null},
    {kind:'alu',reads:[4],write:4,target:null},
  ]};
  const frames = pipelinePracticeFrames(input);
  assert.equal(frames[4].stopped,'data');
  assert.equal(frames[4].portStalls,0);
  const renamed = { ...input,program:[
    {kind:'alu',reads:[2],write:0,target:null}, input.program[1], input.program[2],
  ] };
  assert.equal(pipelinePracticeFrames(renamed)[4].waitingRegister,0);
});

test('实验与代码共用原始程序，回放令牌拒绝非法字段与拍次', () => {
  const input = pipelinePracticePresets[0].input;
  const href = pipelinePracticeReplayHref(input,4);
  assert.equal(href,'#/experiments/pipelineCycle/replay/v1.1.0231g11g4g0465g0897g.4');
  const token = pipelinePracticeCodingHref(input,4).split('/').at(-1);
  assert.equal(pipelinePracticeCodingCase(token).replay.href,href);
  assert.deepEqual(readPipelinePracticeReplay(token),{parameters:{input},step:4});
  assert.equal(pipelinePracticeResult({...input,forward:1}),null);
  for (const invalid of ['v1.1.0231g.05','v1.9.0231g.0','v1.1.0g31g.0','v1.1.0231g.12','v1.1.32312.0','v1.1.0231g.0\n']) {
    assert.equal(readPipelinePracticeReplay(invalid),null);
  }
});
