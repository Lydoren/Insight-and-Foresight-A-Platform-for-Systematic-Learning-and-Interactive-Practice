import assert from 'node:assert/strict';
import test from 'node:test';
import { nextSchedulingDispatch, parseSchedulingWorkload, schedulingFrameAtTime, schedulingScenarios, simulateScheduling } from '../src/tools/cpu-scheduling.js';
import { scheduler } from '../src/labs/extension-models.js';

const scenario = id => schedulingScenarios.find(item => item.id === id).tasks;
const intervals = result => result.timeline.map(({task, start, end}) => [task, start, end]);
const metrics = result => result.summary.map(({response, turnaround, waiting}) => [response, turnaround, waiting]);

function scheduleText(text, options) {
  const { tasks, error } = parseSchedulingWorkload(text);
  assert.equal(error, null);
  return simulateScheduling(tasks, options);
}

test('解析多行任务、全角字符、空白及每个输入边界', () => {
  assert.deepEqual(parseSchedulingWorkload(' Ａ　０　２ ／ ５／２\r\n\r\nB12\t１８\t１２ '), {
    tasks: [{ id: 'A', arrival: 0, bursts: [2, 5, 2] }, { id: 'B12', arrival: 18, bursts: [12] }],
    error: null,
  });
  assert.equal(parseSchedulingWorkload('A 0 1/2/3/4/5/6/7\nB 0 1\nC 1 1\nD 1 1').error, null);
  for (const text of ['', 'A 0 1\nA 1 2', 'A 0 1\nB 0 1\nC 0 1\nD 0 1\nE 0 1',
    '9A 0 1', 'ABCDEFG 0 1', 'A 19 1', 'A -1 2', 'A 1.5 2', 'A 0 0', 'A 0 13',
    'A 0 2/5', 'A 0 1/2/3/4/5/6/7/8/9', 'A 0 2//5/2']) {
    const { tasks, error } = parseSchedulingWorkload(text);
    assert.deepEqual(tasks, []);
    assert.equal(typeof error, 'string');
  }
});

test('课内三任务案例的两种策略和指标符合手算', () => {
  const rr = simulateScheduling(scenario('classroom'), { mode: 'round-robin', quantum: 2 });
  assert.deepEqual(intervals(rr), [
    ['A', 0, 2], ['B', 2, 4], ['C', 4, 5], ['A', 5, 6],
  ]);
  assert.deepEqual(metrics(rr), [[0, 6, 3], [2, 4, 2], [4, 5, 4]]);
  assert.deepEqual(rr.frames[0], {
    time: 0, running: 'A', ready: ['B','C'], blocked: [], finished: [],
    events: [{ kind:'arrive', task:'A' }, { kind:'arrive', task:'B' }, { kind:'arrive', task:'C' }, { kind:'run', task:'A' }],
  });
  assert.deepEqual(rr.frames[1].events, [{ kind:'expire', task:'A' }, { kind:'run', task:'B' }]);
  assert.equal(rr.duration, 6);
  assert.equal(rr.switches, 3);

  const fcfs = simulateScheduling(scenario('classroom'), { mode: 'fcfs' });
  assert.deepEqual(intervals(fcfs), [['A', 0, 3], ['B', 3, 5], ['C', 5, 6]]);
  assert.deepEqual(metrics(fcfs), [[0, 3, 0], [3, 5, 3], [5, 6, 5]]);
  assert.equal(fcfs.duration, 6);
  assert.equal(fcfs.switches, 2);
});

test('同一时刻对照新任务到达和时间片耗尽，区分队列与当前运行', () => {
  const tasks = scenario('boundary');
  const fcfs = simulateScheduling(tasks,{mode:'fcfs'});
  const rr = simulateScheduling(tasks,{mode:'round-robin',quantum:2});
  const atTwo = [schedulingFrameAtTime(fcfs,2), schedulingFrameAtTime(rr,2)];
  assert.deepEqual(atTwo.map(({ running, ready }) => [running, ready]), [['A',['B','C']],['B',['C','A']]]);
  assert.deepEqual(atTwo[1].events.map(({kind,task}) => [kind,task]), [['arrive','B'],['arrive','C'],['expire','A'],['run','B']]);
  assert.equal(schedulingFrameAtTime(fcfs,4),atTwo[0]);
  assert.equal(schedulingFrameAtTime(rr,999),rr.frames.at(-1));
});

test('找下一次派发时跳过单独到达或设备唤醒，记录末尾没有下一次派发', () => {
  const fcfs = simulateScheduling(scenario('boundary'),{mode:'fcfs'});
  assert.deepEqual(nextSchedulingDispatch(fcfs,0),{step:2,frame:fcfs.frames[2],task:'B'});
  const io = simulateScheduling(scenario('io'),{mode:'fcfs'});
  assert.equal(nextSchedulingDispatch(io,1).frame.time,10);
  assert.equal(nextSchedulingDispatch(io,io.frames.length-1),null);
});

test('设备完成后先唤醒入队，既有 CPU 调度片可继续运行', () => {
  const fcfs = simulateScheduling(scenario('io'), { mode: 'fcfs' });
  assert.deepEqual(intervals(fcfs), [['A', 0, 2], ['B', 2, 10], ['A', 10, 12]]);
  assert.deepEqual(metrics(fcfs), [[0, 12, 3], [2, 10, 2]]);
  assert.deepEqual(fcfs.frames.find(frame => frame.time === 2).blocked, [{ id: 'A', until: 7 }]);
  assert.deepEqual(fcfs.frames.find(frame => frame.time === 7), {
    time: 7, running: 'B', ready: ['A'], blocked: [], finished: [],
    events: [{ kind: 'wake', task: 'A' }],
  });

  const rr = simulateScheduling(scenario('io'), { mode: 'rr', quantum: 2 });
  assert.deepEqual(intervals(rr), [
    ['A', 0, 2], ['B', 2, 4], ['B', 4, 6], ['B', 6, 8], ['A', 8, 10], ['B', 10, 12],
  ]);
  assert.deepEqual(metrics(rr), [[0, 10, 1], [2, 12, 4]]);
  assert.deepEqual(rr.summary.map(({ blocked }) => blocked), [5, 0]);
  assert.equal(rr.switches, 3);
});

test('同刻先接纳到达和唤醒，再将量子耗尽的任务排到队尾', () => {
  const result = scheduleText('A 0 1/2/1\nB 0 4\nC 3 1', { mode: 'RR', quantum: 2 });
  assert.deepEqual(result.frames.find(frame => frame.time === 3), {
    time: 3, running: 'C', ready: ['A','B'], blocked: [], finished: [],
    events: [
      { kind:'arrive', task:'C' }, { kind:'wake', task:'A' },
      { kind:'expire', task:'B' }, { kind:'run', task:'C' },
    ],
  });
  assert.deepEqual(intervals(result), [
    ['A', 0, 1], ['B', 1, 3], ['C', 3, 4], ['A', 4, 5], ['B', 5, 7],
  ]);
});

test('空闲区间、并行设备等待和延迟到达产生真实事件时刻', () => {
  const later = scheduleText('A 4 2');
  assert.deepEqual(later.frames[0], {
    time: 0, running: null, ready: [], blocked: [], finished: [], events: [{ kind:'idle', task:null }],
  });
  assert.deepEqual(intervals(later), [[null, 0, 4], ['A', 4, 6]]);
  assert.deepEqual(metrics(later), [[0, 2, 0]]);
  assert.equal(later.switches, 0);

  const result = scheduleText('A 0 1/3/1\nB 0 1/2/1\nC 4 2', { mode: 'fcfs' });
  assert.deepEqual(result.frames.find(frame => frame.time === 2).blocked, [
    { id:'A', until:4 }, { id:'B', until:4 },
  ]);
  assert.deepEqual(result.frames.find(frame => frame.time === 4).events, [
    { kind:'arrive', task:'C' }, { kind:'wake', task:'A' }, { kind:'wake', task:'B' }, { kind:'run', task:'C' },
  ]);
  assert.deepEqual(intervals(result), [
    ['A', 0, 1], ['B', 1, 2], [null, 2, 4], ['C', 4, 6], ['A', 6, 7], ['B', 7, 8],
  ]);
  assert.equal(result.switches, 3);

  const midSlice = scheduleText('A 0 4\nB 1 1', { quantum: 2 });
  assert.equal(midSlice.frames[1].time, 1);
  assert.equal(midSlice.frames[1].running, 'A');
  assert.deepEqual(intervals(midSlice), [['A', 0, 2], ['B', 2, 3], ['A', 3, 5]]);
});

test('经典案例保留旧甘特图区间、完成时间、等待及切换次数', () => {
  for (const mode of ['round-robin','fcfs']) {
    for (let quantum = 1; quantum <= 6; quantum++) {
      const old = scheduler({ mode, quantum });
      const result = simulateScheduling(scenario('legacy'), { mode, quantum });
      assert.deepEqual(result.timeline, old.timeline.map(({ process, start, end }) => ({
        task: 'P' + (process + 1), start, end,
      })));
      assert.deepEqual(result.summary.map(({ completed }) => completed), old.completion);
      assert.deepEqual(result.summary.map(({ waiting }) => waiting), old.waiting);
      assert.equal(result.duration, old.duration);
      assert.equal(result.switches, old.switches);
    }
  }
});

test('逐帧重放结果独立，任务周转可按 CPU、阻塞及就绪等待复算', () => {
  const tasks = [{ id:'A', arrival:0, bursts:[1, 4, 1] }, { id:'B', arrival:1, bursts:[3] }];
  const result = simulateScheduling(tasks, { quantum:1 });
  const expected = structuredClone(result);
  for (const task of result.summary) {
    const services = result.timeline.filter(segment => segment.task === task.id);
    assert.equal(task.cpu, services.reduce((sum, segment) => sum + segment.end - segment.start, 0));
    assert.equal(task.firstRun, services[0].start);
    assert.equal(task.completed, services.at(-1).end);
    assert.equal(task.turnaround, task.cpu + task.blocked + task.waiting);
    assert.ok(task.waiting >= 0);
  }
  const frame = result.frames.find(row => row.blocked.length);
  frame.blocked[0].until = 100;
  frame.ready.push('unknown');
  frame.finished.push('unknown');
  frame.events[0].kind = 'unknown';
  assert.deepEqual(result.frames.filter(row => row !== frame), expected.frames.filter(row => row.time !== frame.time));
  assert.deepEqual(simulateScheduling(tasks, { quantum:1 }), expected);
  assert.deepEqual(tasks[0].bursts, [1, 4, 1]);
});
