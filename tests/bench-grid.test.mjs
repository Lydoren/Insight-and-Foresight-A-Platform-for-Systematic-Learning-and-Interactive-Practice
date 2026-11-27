import test from 'node:test';
import assert from 'node:assert/strict';
import { boundaryGrid, gridDefinition, gridVisual } from '../src/labs/bench-grid.js';

const close = (actual, expected, tolerance = 1e-10) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);

const finished = parameters => boundaryGrid(parameters, boundaryGrid(parameters).totalSteps);

test('支持的网格上每一步确实揭示一个回代节点，前进后退始终一致', () => {
  for (const [segments] of gridDefinition.select[2]) {
    const count = Number(segments);
    const parameters = { segments, right: .6 };
    const start = boundaryGrid(parameters);
    const result = finished(parameters);
    assert.equal(start.nodes[0].value, 0);
    assert.equal(start.nodes.at(-1).value, .6);
    for (let step = 0; step < start.totalSteps; step++) {
      const partial = boundaryGrid(parameters, step);
      const known = partial.nodes.slice(1, -1).flatMap((node, i) =>
        node.value === null ? [] : [i + 1]);
      assert.equal(known.length, Math.max(0, step - 2));
      for (const i of known) close(partial.nodes[i].value, result.nodes[i].value);
      if (step >= 3) assert.equal(partial.currentNode, count - (step - 2));
      assert.equal(partial.residual, null);
      assert.equal(partial.error, null);
    }
    assert.deepEqual(boundaryGrid(parameters, start.totalSteps + 40), result);
    assert.deepEqual(boundaryGrid(parameters, -40), start);
    assert.deepEqual(boundaryGrid(parameters, Infinity), start);
  }
});

test('以精确离散方程的闭式解独立核对残差和收敛率，右端平移不会改变网格误差', () => {
  const result = finished({ segments: '4', right: 0 });
  result.nodes.map(node => node.value).forEach((value, i) =>
    close(value, [0, .234375, .421875, .421875, 0][i]));
  let previousError;
  for (const segments of ['4', '8', '16', '32']) {
    const base = finished({ segments, right: 0 });
    const relative = finished({ segments, right: .7 });
    const expectedMaxError = 1 / (4 * Number(segments) ** 2);
    close(base.error, expectedMaxError);
    close(relative.error, expectedMaxError);
    for (let i = 0; i < base.nodes.length; i++) {
      const x = base.nodes[i].x;
      const exactReasoning = x - x ** 4 - x * (1 - x) / Number(segments) ** 2;
      close(base.nodes[i].value, exactReasoning);
      close(relative.nodes[i].value - base.nodes[i].value, x * .7);
    }
    // Explicit numerical substitution, independent of the elimination routine.
    const physicalResidual = Math.max(...relative.nodes.slice(1, -1).map(({ x, value }, i) => {
      const leftSlope = (value - relative.nodes[i].value) / relative.h;
      const rightSlope = (relative.nodes[i + 2].value - value) / relative.h;
      return Math.abs(12 * x * x + (rightSlope - leftSlope) / relative.h);
    }));
    close(relative.residual, physicalResidual);
    close(physicalResidual, 0);
    if (previousError !== undefined) close(previousError / relative.error, 4);
    previousError = relative.error;
    assert.ok(relative.error > 100_000 * relative.residual);
    assert.ok(relative.checks.every(check => check.pass === true));
  }
});

test('图层沿用独立试条插图，解析曲线、未求解占位及节点随步骤变化', () => {
  const parameters = { segments: '4', right: .2 };
  const start = gridVisual(parameters, boundaryGrid(parameters, 0));
  const solving = gridVisual(parameters, boundaryGrid(parameters, 3));
  const final = gridVisual(parameters, finished(parameters));
  assert.match(start, /bench-boundaryGrid\.jpg/);
  assert.match(start, /解析解/);
  assert.match(start, /aria-label="边值问题与网格收敛/);
  assert.match(start, /标出边界/);
  assert.match(solving, /回代求值/);
  assert.match(final, /最大节点误差为 0\.015625/);
  assert.match(final, /核对误差/);
  const marks = svg => [...svg.matchAll(/fill="#ba7829"/g)].length - 1; // One item is the legend.
  assert.equal(marks(start), 2);
  assert.equal(marks(solving), 3);
  assert.equal(marks(final), 5);
});
