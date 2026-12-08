import test from 'node:test';
import assert from 'node:assert/strict';
import { astarCases, astarHeuristicAudit } from '../src/labs/astar-reopening.js';
import { algorithmTraces, readTraceInput, readTraceLink, traceLink } from '../src/tools/algorithm-workbench.js';

const read = (network = 'campus', estimate = '4') => readTraceInput('astar', network, estimate);
const compare = (network, estimate) => algorithmTraces('astar', read(network, estimate));
const costs = traces => traces.map(frames => frames.at(-1).result.cost);

test('可采纳但不一致的余程估计触发同一条边上的丢弃和重开', () => {
  const input = read();
  const audit = astarHeuristicAudit(input);
  assert.deepEqual(audit.remaining, { S: 5, A: 3, B: 4, G: 0 });
  assert.deepEqual(audit.overestimates, []);
  assert.deepEqual(audit.violations, [{ from: 'B', to: 'A', cost: 1 }]);

  const [closed, reopening] = compare();
  const link = { from: 'B', to: 'A', cost: 1, base: 1, candidate: 2, old: 3 };
  const lockedFrame = closed.find(frame => frame.edgeCheck?.decision === 'locked');
  const reopenedFrame = reopening.find(frame => frame.edgeCheck?.decision === 'reopen');
  assert.deepEqual(lockedFrame.edgeCheck, { ...link, decision: 'locked' });
  assert.deepEqual(reopenedFrame.edgeCheck, { ...link, decision: 'reopen' });
  assert.deepEqual(reopenedFrame.frontier[0], { node: 'A', g: 2, h: 0, f: 2 });
  assert.ok(!reopenedFrame.closed.includes('A'));
  assert.deepEqual(closed.at(-1).result, { path: ['S', 'A', 'G'], cost: 6 });
  assert.deepEqual(reopening.at(-1).result, { path: ['S', 'B', 'A', 'G'], cost: 5 });
  assert.deepEqual(reopening.at(-1).history, ['S', 'A', 'B', 'A', 'G']);
  assert.deepEqual(reopening[0].distances, { S: 0, A: null, B: null, G: null });
});

test('遍历控件可选取值，审核估计并核对每条返回路线的真实费用', () => {
  for (const network of Object.keys(astarCases)) {
    for (let value = 0; value <= 6; value++) {
      const estimate = String(value);
      const input = read(network, estimate);
      const audit = astarHeuristicAudit(input);
      assert.equal(audit.violations.length, value > 1 ? 1 : 0);
      assert.equal(audit.overestimates.length, network === 'campus' && value > 4 ? 1 : 0);
      const traces = compare(network, estimate);
      for (const frames of traces) {
        const { path, cost } = frames.at(-1).result;
        assert.equal(cost, path.length ? path.slice(1).reduce((sum, to, index) => {
          return sum + astarCases[network].edges.find(edge => edge.from === path[index] && edge.to === to).cost;
        }, 0) : null);
        for (const frame of frames) {
          assert.ok(frame.frontier.every(({ g, h, f }) => f === g + h));
          assert.ok(frame.frontier.every(({ node }) => !frame.closed.includes(node)));
          assert.ok(frame.frontier.every((entry, index) => index === 0 || frame.frontier[index - 1].f <= entry.f));
        }
      }
      if (network === 'blocked') assert.deepEqual(costs(traces), [null, null]);
      else if (value <= 2) assert.deepEqual(costs(traces), [5, 5]);
      else if (value <= 5) assert.deepEqual(costs(traces), [6, 5]);
      else assert.deepEqual(costs(traces), [6, 6]);
    }
  }
});

test('A* 关键帧链接还原地图和余程估计并拒绝无效范围', () => {
  const input = read('blocked', '2');
  assert.deepEqual(readTraceLink('astar', traceLink('astar', input, 5).split('/').at(-1)), { input, step: 5 });
  assert.throws(() => read('toString', '1'), /地图/);
  assert.throws(() => read('campus', '7'), /0 至 6/);
  assert.equal(readTraceLink('astar', encodeURIComponent(JSON.stringify(['campus', '8', 2]))), null);
});
