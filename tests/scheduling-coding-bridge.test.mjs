import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { schedulingScenarios, simulateScheduling } from '../src/tools/cpu-scheduling.js';
import {
  readSchedulingReplay, schedulingCodingCase, schedulingCodingHref, schedulingExerciseId, schedulingLogCase, schedulingWorkloadText,
} from '../src/tools/scheduling-coding-bridge.js';

const codeRoute = '#/code/scheduler-log-metrics/trace/';
const replayRoute = '#/experiments/scheduler/replay/';

test('课堂轮转用同一份完整日志验收，往返回到精确事件', () => {
  assert.equal(schedulingExerciseId,'scheduler-log-metrics');
  const exercise = codingExercises.find(item => item.id === schedulingExerciseId);
  const { tasks } = schedulingScenarios.find(item => item.id === 'classroom');
  const parameters = {scenario:'classroom',workload:schedulingWorkloadText(tasks),mode:'round-robin',quantum:2};
  const token = 'rr.2.3.classroom';
  assert.equal(schedulingCodingHref(parameters,3),codeRoute + token);
  const coding = schedulingCodingCase(token);
  assert.deepEqual(coding.input,exercise.cases[0].input);
  assert.deepEqual(coding.expected,exercise.cases[0].expected);
  assert.equal(coding.replay.href,replayRoute + token);
  assert.deepEqual(readSchedulingReplay(token),{parameters,step:3});
});

test('自定义任务保留大小写、到达次序和 I/O，不把空闲片段计入 CPU 用时', () => {
  const workload = ' Ｄ　０５　２\r\na2 00 1 / 2 / 2 ';
  const token = 'rr.1.3.custom.D-5-2_a2-0-1-2-2';
  assert.equal(schedulingCodingHref({workload,mode:'round-robin',quantum:1},3),codeRoute + token);
  assert.deepEqual(readSchedulingReplay(token),{
    parameters:{scenario:'custom',workload:'D 5 2\na2 0 1/2/2',mode:'round-robin',quantum:1},step:3,
  });
  const coding = schedulingCodingCase(token);
  assert.deepEqual(coding.input,{
    jobs:[{id:'D',arrival:5},{id:'a2',arrival:0}],
    runs:[{id:'a2',start:0,end:1},{id:'a2',start:3,end:4},{id:'a2',start:4,end:5},
      {id:'D',start:5,end:6},{id:'D',start:6,end:7}],
  });
  assert.deepEqual(coding.expected,[
    {id:'D',response:0,turnaround:2,cpu:2},{id:'a2',response:0,turnaround:5,cpu:3},
  ]);
  assert.equal(coding.replay.href,replayRoute + token);
});

test('先来先服务保留选择的时间片，完整日志与当前事件独立', () => {
  const start = schedulingCodingCase('fcfs.6.0.io');
  const later = schedulingCodingCase('fcfs.6.3.io');
  assert.deepEqual(start.input,{
    jobs:[{id:'A',arrival:0},{id:'B',arrival:0}],
    runs:[{id:'A',start:0,end:2},{id:'B',start:2,end:10},{id:'A',start:10,end:12}],
  });
  assert.deepEqual(start.expected,[{id:'A',response:0,turnaround:12,cpu:4},{id:'B',response:2,turnaround:10,cpu:8}]);
  assert.deepEqual(start.input,later.input);
  assert.deepEqual(start.expected,later.expected);
  assert.equal(later.replay.href,replayRoute + 'fcfs.6.3.io');
  assert.deepEqual(readSchedulingReplay('fcfs.6.3.io'),{
    parameters:{scenario:'io',workload:'A 0 2/5/2\nB 0 8',mode:'fcfs',quantum:6},step:3,
  });
});

test('每个预设和策略都与下载的结构相同，并在边界帧精确回放', () => {
  for (const {id,tasks} of schedulingScenarios) {
    for (const mode of ['fcfs','round-robin']) {
      for (const quantum of [1,2,3,4,5,6]) {
        const report = simulateScheduling(tasks,{mode,quantum});
        const exported = schedulingLogCase(tasks,report);
        const workload = schedulingWorkloadText(tasks);
        const parameters = {scenario:id,workload,mode,quantum};
        for (const step of [0,report.frames.length-1]) {
          const token = schedulingCodingHref(parameters,step).slice(codeRoute.length);
          assert.deepEqual(readSchedulingReplay(token),{parameters,step});
          assert.deepEqual(schedulingCodingCase(token).input,exported.input);
          assert.deepEqual(schedulingCodingCase(token).expected,exported.expected);
        }
      }
    }
  }
});

test('最大任务队列可编解码，拒绝非法事件、任务和非规范 token', () => {
  const bursts = [12,12,12,12,12,12,12];
  const tasks = ['Task01','Task02','Task03','Task04'].map(id => ({id,arrival:18,bursts}));
  const workload = schedulingWorkloadText(tasks);
  const report = simulateScheduling(tasks,{mode:'round-robin',quantum:1});
  const step = report.frames.length-1;
  const params = {scenario:'custom',workload,mode:'round-robin',quantum:1};
  const token = schedulingCodingHref(params,step).slice(codeRoute.length);
  assert.deepEqual(readSchedulingReplay(token),{parameters:params,step});
  assert.equal(schedulingCodingCase(token).input.runs.length,192);

  for (const invalid of ['rr.7.0.io','on.2.0.io','rr.2.00.io','rr.2.99.classroom','rr.2.0.classroom\n',
    'rr.2.0.custom.A-01-3','rr.2.0.custom.A-0-1-1','rr.2.0.custom.A-0-13', 'rr.2.0.custom.A-0-2_A-1-2',
    'rr.2.0.custom.A-0-3_B-0-2_C-0-1','rr.2.0.custom.A-0-2__B-0-3','rr.2.0.missing']) {
    assert.equal(readSchedulingReplay(invalid),null,invalid);
    assert.equal(schedulingCodingCase(invalid),null,invalid);
  }
  assert.equal(schedulingCodingHref(params,step+1),null);
});
