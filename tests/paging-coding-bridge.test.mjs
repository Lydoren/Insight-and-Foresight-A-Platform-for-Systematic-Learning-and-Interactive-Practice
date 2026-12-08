import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { pagingCodingCase, pagingCodingHref, pagingExerciseId, pagingReplayHref, readPagingReplay } from '../src/tools/paging-coding-bridge.js';
import { parseMemoryTrace, simulateVirtualMemory, virtualMemoryScenarios } from '../src/tools/virtual-memory.js';

const codeRoute = '#/code/page-fault-counter/trace/';
const replayRoute = '#/experiments/virtualMemoryTrace/replay/';

test('置换预设与两道已发布例题使用同一数据，LRU 保留在返回配置中', () => {
  assert.equal(pagingExerciseId, 'page-fault-counter');
  const exercise = codingExercises.find(item => item.id === pagingExerciseId);
  const { trace } = virtualMemoryScenarios.find(item => item.id === 'replacement');

  for (const [index, frameCount] of [3, 4].entries()) {
    const token = frameCount + '.lru.7.replacement';
    assert.equal(pagingCodingHref({ trace, frameCount, policy: 'LRU' }, 7), codeRoute + token);
    const coding = pagingCodingCase(token);
    assert.deepEqual(coding.input, exercise.cases[index].input);
    assert.deepEqual(coding.expected, exercise.cases[index].expected);
    assert.equal(coding.replay.href, replayRoute + token);
    assert.match(coding.note, /FIFO.*LRU 策略/);
    assert.deepEqual(readPagingReplay(token), {parameters:{scenario:'replacement',trace,frameCount,policy:'LRU'},step:7});
    const { accesses } = parseMemoryTrace(trace);
    assert.notEqual(coding.expected.faults,simulateVirtualMemory(accesses,{frameCount,policy:'LRU'}).at(-1).stats.faults);
  }
});

test('保留读写访问次序和可访问页，排除写保护、未映射和地址越界', () => {
  const trace = ' r02，Ｗ １８  r 17 R255 R80 W064 w33 R3 ';
  const canonical = 'R2 W18 R17 R255 R80 W64 W33 R3';
  const token = '2.fifo.4.custom.r2_w18_r17_r255_r80_w64_w33_r3';
  assert.equal(pagingCodingHref({ trace, frameCount: 2, policy: 'FIFO' }, 4),codeRoute + token);
  assert.deepEqual(readPagingReplay(token),{parameters:{scenario:'custom',trace:canonical,frameCount:2,policy:'FIFO'},step:4});
  const coding = pagingCodingCase(token);
  assert.deepEqual(coding.input,{capacity:2,pages:[0,1,4,2,0]});
  assert.deepEqual(coding.expected,{faults:5,evicted:[0,1,4]});
  assert.equal(coding.replay.href,replayRoute + token);
  const none = pagingCodingCase('4.lru.3.custom.w18_r80_r128');
  assert.deepEqual(none.input,{capacity:4,pages:[]});
  assert.deepEqual(none.expected,{faults:0,evicted:[]});
});

test('全部预设和帧号可往返，同一配置的任意帧核对完整记录', () => {
  for (const {id,trace} of virtualMemoryScenarios) {
    for (const frameCount of [2,3,4]) {
      for (const policy of ['FIFO','LRU']) {
        const accesses = parseMemoryTrace(trace).accesses;
        const parameters = {scenario:id,trace,frameCount,policy};
        const first = pagingCodingCase(pagingCodingHref(parameters,0).slice(codeRoute.length));
        for (let step=0;step<=accesses.length;step++) {
          const token = pagingCodingHref(parameters,step).slice(codeRoute.length);
          assert.deepEqual(readPagingReplay(token),{parameters,step});
          const coding = pagingCodingCase(token);
          assert.equal(coding.replay.href,replayRoute + token);
          assert.deepEqual(coding.input,first.input);
          assert.deepEqual(coding.expected,first.expected);
        }
      }
    }
  }
});

test('回放允许 24 项并拒绝非规范编码与超范围步骤', () => {
  const trace = Array(24).fill('R255').join(' ');
  const limit = pagingCodingHref({trace,frameCount:4,policy:'LRU'},24).slice(codeRoute.length);
  assert.deepEqual(readPagingReplay(limit),{parameters:{scenario:'custom',trace,frameCount:4,policy:'LRU'},step:24});
  for (const token of [
    '2.fifo.1.custom.r02','2.fifo.02.custom.r2_r4','2.fifo.3.custom.r2_r4',
    '2.fifo.1.custom.r256','2.fifo.1.custom.r2__r4','2.fifo.1.custom.r2\n',
    '2.FIFO.1.replacement','3.lru.1.unknown','5.lru.1.replacement','3.fifo.1.custom.r2_r4_r18_w19_r34_r6_r50_r82_r3',
  ]) {
    assert.equal(readPagingReplay(token),null,token);
    assert.equal(pagingCodingCase(token),null,token);
  }
  assert.equal(pagingCodingHref({trace,frameCount:4,policy:'LRU'},25),null);
  assert.equal(pagingCodingHref({trace:trace+' R0',frameCount:4,policy:'LRU'},24),null);
  assert.equal(pagingCodingHref({trace:'',frameCount:3,policy:'LRU'},0),null);
});

test('同一链接记录两组 TLB 条数，代码仍核对同一条 FIFO 缺页记录', () => {
  const {trace} = virtualMemoryScenarios.find(item => item.id === 'locality');
  const baseline = {trace, frameCount:3, policy:'LRU'};
  const parameters = { ...baseline, scenario:'locality', tlbCapacity:1, compareTlbCapacity:4 };
  const token = '3.lru.6.tlb1c4.locality';
  assert.equal(pagingReplayHref(parameters, 6), replayRoute + token);
  assert.equal(pagingCodingHref(parameters, 6), codeRoute + token);
  assert.deepEqual(readPagingReplay(token), {parameters, step:6});
  assert.deepEqual(pagingCodingCase(token).expected, pagingCodingCase('3.lru.6.locality').expected);
  assert.equal(pagingCodingCase(token).replay.href, replayRoute + token);
  assert.equal(pagingReplayHref({...baseline, tlbCapacity:2, compareTlbCapacity:3}, 6), replayRoute + '3.lru.6.locality');
  for (const malformed of ['3.lru.6.tlb2c2.locality', '3.lru.6.tlb5c2.locality', '3.lru.6.tlb2c3.locality']) {
    assert.equal(readPagingReplay(malformed), null);
  }
});

test('系统路线的实验系列保留缺页课，硬件路线保留原主操作与嵌入式项目', () => {
  const paths = new Map(computerLearningPaths.map(path => [path.id,path]));
  const systemStep = paths.get('systems').steps.find(step => step.id === 'systems');
  const hardware = paths.get('hardware');
  const hardwareStep = hardware.steps.find(step => step.id === 'hardware');
  const series = '#/computer-visual/series/systems';
  assert.equal(systemStep.action[1],series);
  assert.ok(systemStep.resources.some(([,href]) => href === '#/learn/cs-memory/cs-memory-3'));
  assert.ok(systemStep.resources.some(([,href]) => href === '#/code/page-fault-counter'));
  assert.equal(hardwareStep.action[1],'#/learn/cs-machine-numbers/cs-machine-numbers-interpret-bits');
  assert.ok(hardwareStep.resources.some(([,href]) => href === series));
  assert.equal(hardware.steps.find(step => step.id === 'embedded').action[1],'#/computer-studio/project/sensor');
});
