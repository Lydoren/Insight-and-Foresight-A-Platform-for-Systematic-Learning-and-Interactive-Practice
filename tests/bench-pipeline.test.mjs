import test from 'node:test';
import assert from 'node:assert/strict';
import { pipelineCycle, pipelineVisual } from '../src/labs/bench-pipeline.js';

const terminal = (program,forward=1) => pipelineCycle({program,forward},100);
const occupied = (p, step, key) => pipelineCycle(p,step).slots[key]?.id || null;

test('教学程序的转发与读后即用逐拍对照', () => {
  const p = {program:'dependency',forward:1};
  const trace = Array.from({length:9},(_,i)=>i+1);
  const cycles = id => ['IF','ID','EX','MEM','WB'].map(key=>trace.filter(step=>occupied(p,step,key)===id));
  assert.deepEqual(cycles('A'),[[1],[2],[3],[4],[5]]);
  assert.deepEqual(cycles('B'),[[2],[3],[4],[5],[6]]);
  assert.deepEqual(cycles('C'),[[3],[4,5],[6],[7],[8]]);
  assert.deepEqual(cycles('D'),[[5],[6],[7],[8],[9]]);
  assert.equal(pipelineCycle(p,4).stopped,'data');
  assert.equal(occupied(p,5,'EX'),null);
  assert.equal(terminal('dependency',0).stalls,4);
  assert.equal(terminal('dependency',0).totalSteps,12);
});

test('冲刷在 EX 只移除更年轻的指令，错误路径不退休', () => {
  const p={program:'taken',forward:1};
  const redirect=pipelineCycle(p,5);
  assert.equal(redirect.stopped,'redirect');
  assert.deepEqual(redirect.clear,['S','U']);
  assert.equal(occupied(p,5,'EX'),'B');
  assert.equal(occupied(p,6,'IF'),'T');
  assert.equal(occupied(p,6,'ID'),null);
  const trace=Array.from({length:11},(_,i)=>occupied(p,i+1,'WB')).filter(Boolean);
  assert.deepEqual(trace,['L','B','T','V']);
  assert.equal(terminal('notTaken').totalSteps,9);
  assert.equal(terminal('taken').totalSteps,11);
});

test('独立指令仅受取指端口冲突，分离端口没有额外停顿', () => {
  const p={program:'singlePort',forward:0};
  assert.equal(pipelineCycle(p,4).stopped,'port');
  assert.equal(occupied(p,4,'MEM'),'A');
  assert.equal(occupied(p,4,'IF'),null);
  assert.equal(occupied(p,5,'IF'),'D');
  assert.equal(terminal('singlePort').totalSteps,9);
  assert.equal(terminal('dualPort').totalSteps,8);
  assert.equal(terminal('dualPort').stalls,0);
});

test('所有阶段尊重前后界，图形的读数由当前周期驱动', () => {
  for (const program of ['dependency','taken','notTaken','singlePort','dualPort']) {
    for (const forward of [0,1]) {
      const parameters={program,forward}, end=terminal(program,forward);
      assert.equal(end.retired,4);
      for(let step=0;step<=end.step;step++){
        const frame=pipelineCycle(parameters,step), svg=pipelineVisual(parameters,frame);
        const ids=Object.values(frame.slots).filter(Boolean).map(row=>row.id);
        assert.equal(new Set(ids).size,ids.length);
        assert.doesNotMatch(svg,/undefined|NaN/);
        assert.match(svg,new RegExp('流水线第 '+step+' 拍'));
      }
    }
  }
});
