import assert from 'node:assert/strict';
import test from 'node:test';
import { memoryForecast, parseMemoryTrace, simulateVirtualMemory, virtualMemoryScenarios } from '../src/tools/virtual-memory.js';

function replay(text, options) {
  const { accesses, error } = parseMemoryTrace(text);
  assert.equal(error, null);
  return simulateVirtualMemory(accesses, options);
}

test('解析紧凑与带空格的读写指令、全角逗号及地址和长度边界', () => {
  assert.deepEqual(parseMemoryTrace('Ｒ ０， w19\n R 128, Ｗ２５５'), {
    accesses: [
      { op: 'R', address: 0 }, { op: 'W', address: 19 },
      { op: 'R', address: 128 }, { op: 'W', address: 255 },
    ],
    error: null,
  });
  assert.deepEqual(parseMemoryTrace('  '), { accesses: [], error: null });
  assert.equal(parseMemoryTrace('R0 '.repeat(24)).accesses.length, 24);
  for (const text of ['R1 R256', 'R-1', 'Q1', 'R1 W', 'R,2', 'R2R3', 'R1.5', 'R0 '.repeat(25)]) {
    const result = parseMemoryTrace(text);
    assert.deepEqual(result.accesses, []);
    assert.equal(typeof result.error, 'string');
  }
});

test('默认轨迹区分 TLB 未命中仍驻留、按需装入、权限和未映射', () => {
  const [initial, ...steps] = replay(virtualMemoryScenarios[0].trace);
  assert.deepEqual(initial.frames, [null, null, null]);
  assert.deepEqual(initial.pages.map(({ page, writable, frame }) => [page, writable, frame]), [
    [0, true, null], [1, false, null], [2, true, null], [3, true, null], [4, true, null],
  ]);
  assert.equal(initial.access, null);
  assert.deepEqual(initial.tlb, []);
  assert.deepEqual(initial.stats, { tlbHits: 0, tlbMisses: 0, faults: 0, denied: 0 });
  assert.deepEqual(steps.map(s => [s.step, s.page, s.offset, s.tlbResult, s.outcome, s.physicalAddress, s.evicted]), [
    [1, 0, 2, 'miss', 'fault', 2, null],
    [2, 0, 4, 'hit', 'resident', 4, null],
    [3, 1, 2, 'miss', 'fault', 18, null],
    [4, 1, 3, 'hit', 'protected', null, null],
    [5, 2, 2, 'miss', 'fault', 34, null],
    [6, 0, 6, 'miss', 'resident', 6, null],
    [7, 3, 2, 'miss', 'fault', 18, 1],
    [8, 5, 2, 'miss', 'unmapped', null, null],
    [9, 0, 3, 'hit', 'resident', 3, null],
  ]);
  assert.deepEqual(steps.at(-1).stats, { tlbHits: 3, tlbMisses: 6, faults: 4, denied: 2 });
});

test('拒绝访问保持页框状态，仅在合法地址范围内统计 TLB 查询', () => {
  const [initial, protectedWrite, unmapped, beyond, upperBound, loaded] = replay('W19 R127 R128 W255 R64');
  assert.equal(protectedWrite.tlbResult, 'miss');
  assert.equal(protectedWrite.outcome, 'protected');
  assert.equal(unmapped.outcome, 'unmapped');
  assert.equal(unmapped.page, 7);
  assert.equal(unmapped.offset, 15);
  assert.equal(beyond.outcome, 'range');
  assert.equal(upperBound.outcome, 'range');
  for (const denied of [protectedWrite, unmapped, beyond, upperBound]) {
    assert.equal(denied.physicalAddress, null);
    assert.equal(denied.frame, null);
    assert.equal(denied.evicted, null);
    assert.deepEqual(denied.tlb, []);
    assert.deepEqual(denied.pages, initial.pages);
    assert.deepEqual(denied.frames, initial.frames);
  }
  assert.deepEqual([beyond.page, beyond.offset, beyond.tlbResult], [null, null, null]);
  assert.deepEqual(upperBound.stats, { tlbHits: 0, tlbMisses: 2, faults: 0, denied: 4 });
  assert.equal(loaded.outcome, 'fault');
  assert.equal(loaded.physicalAddress, 0);
});

test('同一访问序列可复现 FIFO 扩容异常与 LRU 缺页差异', () => {
  const { trace } = virtualMemoryScenarios.find(scenario => scenario.id === 'replacement');
  const faults = (frameCount, policy) => replay(trace, { frameCount, policy }).at(-1).stats.faults;
  assert.deepEqual([faults(3, 'FIFO'), faults(4, 'fifo')], [9, 10]);
  assert.deepEqual([faults(3, 'LRU'), faults(4, 'lru')], [10, 8]);
});

test('页换出使 TLB 条目失效，循环访问驻留页可持续未命中', () => {
  const snapshots = replay('R1 R17 R1 R33 R1', { frameCount: 2, policy: 'fifo' });
  assert.deepEqual(snapshots[3].tlb, [{ page: 0, frame: 0 }, { page: 1, frame: 1 }]);
  assert.equal(snapshots[4].evicted, 0);
  assert.deepEqual(snapshots[4].tlb, [{ page: 2, frame: 0 }, { page: 1, frame: 1 }]);
  assert.equal(snapshots[5].tlbResult, 'miss');
  assert.equal(snapshots[5].outcome, 'fault');

  const { trace } = virtualMemoryScenarios.find(scenario => scenario.id === 'locality');
  const last = replay(trace).at(-1);
  assert.equal(last.outcome, 'resident');
  assert.deepEqual(last.stats, { tlbHits: 0, tlbMisses: 9, faults: 3, denied: 0 });
});

test('只调 TLB 条数会改变命中，页框、缺页和物理地址保持一致', () => {
  const { trace } = virtualMemoryScenarios.find(scenario => scenario.id === 'locality');
  const baseline = replay(trace, { tlbCapacity: 2 });
  assert.deepEqual(baseline.at(-1).stats, { tlbHits: 0, tlbMisses: 9, faults: 3, denied: 0 });
  for (const tlbCapacity of [1, 3, 4]) {
    const comparison = replay(trace, { tlbCapacity });
    assert.ok(comparison.every(frame => frame.tlb.length <= tlbCapacity));
    assert.deepEqual(comparison.map(({ frames, physicalAddress, outcome }) => [frames, physicalAddress, outcome]),
      baseline.map(({ frames, physicalAddress, outcome }) => [frames, physicalAddress, outcome]));
    assert.deepEqual(comparison.at(-1).stats, { tlbHits: tlbCapacity === 1 ? 0 : 6, tlbMisses: tlbCapacity === 1 ? 9 : 3, faults: 3, denied: 0 });
  }
  assert.throws(() => replay(trace, { tlbCapacity: 0 }), /TLB 条数/);
});

test('双项预测区分命中但拒绝、未命中但驻留与不查快表', () => {
  const frames = replay(virtualMemoryScenarios[0].trace + ' R128');
  assert.equal(memoryForecast(frames[0]), null);
  assert.deepEqual(memoryForecast(frames[1]), { tlb: 'miss', outcome: 'fault' });
  assert.deepEqual(memoryForecast(frames[4]), { tlb: 'hit', outcome: 'denied' });
  assert.deepEqual(memoryForecast(frames[6]), { tlb: 'miss', outcome: 'resident' });
  assert.deepEqual(memoryForecast(frames[10]), { tlb: 'skipped', outcome: 'denied' });
});

test('从早期快照回看结果稳定，各帧和各次重放无共享可变状态', () => {
  const { accesses } = parseMemoryTrace('R2 R18 R34 R6 R50');
  const frames = simulateVirtualMemory(accesses);
  const expected = structuredClone(frames);
  assert.deepEqual(simulateVirtualMemory(accesses), expected);
  frames[1].access.address = 99;
  frames[1].frames[0] = 99;
  frames[1].pages[0].frame = 99;
  frames[1].tlb[0].page = 99;
  frames[1].stats.faults = 99;
  assert.equal(accesses[0].address, 2);
  assert.deepEqual(frames[0], expected[0]);
  assert.deepEqual(frames.slice(2), expected.slice(2));
  assert.deepEqual(simulateVirtualMemory(accesses), expected);
});
