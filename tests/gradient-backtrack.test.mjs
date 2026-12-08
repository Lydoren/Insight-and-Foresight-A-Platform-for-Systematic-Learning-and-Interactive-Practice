import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gradientBacktrackStep as exercise } from '../src/content/coding-gradient-backtrack.js';
import {
  gradientBacktrackCodingHref,gradientBacktrackConfig,gradientBacktrackEvidence,gradientBacktrackReplayHref,
  gradientBacktrackStep,gradientLoss,gradientPresets,readGradientBacktrackReplay,traceArmijo,traceGradientBacktrack,
} from '../src/labs/gradient-backtrack.js';
import { gradientPointAt } from '../src/labs/gradient-backtrack-views.js';
import { labCaseFor } from '../src/tools/coding-workspace-trace.js';

const first=gradientPresets[0];
const sample={point:[0,1],kappa:8,initialStep:1,armijo:.25,shrink:.5};

test('同一个起点精确拒绝 1、0.5、0.25，接受 0.125；三个拒绝帧保持原起点', () => {
  const frames=traceGradientBacktrack(first);
  const trialFrames=frames.slice(1,5);
  assert.deepEqual(trialFrames.map(({trial})=>trial),[
    {step:1,next:[0,-7],loss:196,threshold:-12,accepted:false},
    {step:.5,next:[0,-3],loss:36,threshold:-4,accepted:false},
    {step:.25,next:[0,-1],loss:4,threshold:0,accepted:false},
    {step:.125,next:[0,0],loss:0,threshold:2,accepted:true},
  ]);
  assert.ok(trialFrames.slice(0,3).every(({adaptivePath})=>adaptivePath.length===1));
  assert.deepEqual(frames[4].adaptivePath,[[0,1],[0,0]]);
  assert.deepEqual(gradientBacktrackStep(sample),{step:.125,next:[0,0],loss:0,rejected:[1,.5,.25]});
  assert.equal(trialFrames[0].fixed.loss,196);
  assert.equal(frames[5].trial,null);
  assert.ok(frames[5].fixed.loss>frames[4].fixed.loss);
});

test('固定步长的等值振荡、发散与谷地收敛各有真实轨迹，回溯提交只发生在接受后', () => {
  const [,oscillate,valley]=gradientPresets;
  const fixedOscillation=traceGradientBacktrack(oscillate).at(-1).fixedPath;
  assert.deepEqual(fixedOscillation.slice(0,5),[[0,1],[0,-1],[0,1],[0,-1],[0,1]]);
  assert.ok(fixedOscillation.every(point=>gradientLoss(point,oscillate.kappa)===4));
  const changes=traceGradientBacktrack(valley).filter(({trial})=>trial?.accepted);
  assert.ok(changes.length>2);
  for(const frame of changes) {
    assert.ok(frame.trial.loss<frame.run.loss);
    assert.ok(frame.fixed.loss<frame.fixed.beforeLoss);
    assert.equal(frame.adaptivePath.at(-1)[1],0);
  }
});

test('相等阈值接受，驻点无需试探，24 次尝试全拒时保留当前点与所有记录', () => {
  assert.deepEqual(gradientBacktrackStep({...sample,kappa:1,armijo:.5}),{step:1,next:[0,0],loss:0,rejected:[]});
  assert.deepEqual(gradientBacktrackStep({...sample,point:[0,0]}),{step:0,next:[0,0],loss:0,rejected:[]});
  assert.equal(traceGradientBacktrack(gradientBacktrackConfig([0,0],8,1)).length,1);
  const impossible={...sample,kappa:64,armijo:.95,shrink:.9,initialStep:16};
  const firstTrials=traceArmijo(impossible).trials;
  assert.equal(firstTrials.length,24);
  assert.ok(firstTrials.every(trial=>!trial.accepted));
  const failed=gradientBacktrackStep(impossible);
  assert.deepEqual({step:failed.step,next:failed.next,loss:failed.loss},{step:null,next:[0,1],loss:32});
  assert.equal(failed.rejected.length,24);
});

test('实际编程题的预期输出与实验共享数学口径，精确桥接保留某一轮起点及帧', () => {
  for(const entry of exercise.cases) assert.deepEqual(gradientBacktrackStep(entry.input),entry.expected,entry.label);
  const config=gradientBacktrackConfig([1.5,1],8,.125);
  const observation=traceGradientBacktrack(config).find(frame=>frame.round===3&&frame.trial?.accepted);
  const href=gradientBacktrackReplayHref(config,observation.step);
  assert.deepEqual(readGradientBacktrackReplay(href.split('/').at(-2)),config);
  assert.notDeepEqual(observation.input.point,config.point);
  const codeHref=gradientBacktrackCodingHref(config,observation.step);
  const sample=labCaseFor('gradient-backtrack-step',codeHref.split('/').at(-1));
  assert.deepEqual(sample.input,observation.input);
  assert.deepEqual(sample.expected,gradientBacktrackStep(observation.input));
  assert.equal(sample.replay.href,href);
  assert.equal(gradientBacktrackEvidence(config,observation.step).replay,href);
  assert.equal(gradientBacktrackEvidence(config,10000),null);
  for (const invalid of ['v2.8.16.8.12','v1.08.16.8.12','v1.8.0.8.12','v1.8.16.8.99','v1.13.16.8.12']) {
    assert.equal(readGradientBacktrackReplay(invalid),null);
  }
  assert.deepEqual(gradientPointAt([270,152]),[0,0]);
  assert.deepEqual(gradientPointAt([270,90]),[0,1]);
  assert.equal(gradientPointAt([0,0]),null);
});
