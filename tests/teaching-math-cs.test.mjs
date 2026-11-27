import test from 'node:test';
import assert from 'node:assert/strict';
import { teachingMathCsDefinitions as definitions, teachingMathCsModels as models, teachingMathCsVisuals as visuals } from '../src/labs/teaching-math-cs.js';
import { courses } from '../src/content/index.js';

const final = (id, parameters = {}) => models[id](parameters, models[id](parameters, 0).totalSteps);
const near = (actual, expected, epsilon = 1e-10) => assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≠ ${expected}`);

test('两实验定义绑定实际章节，数值与阶段协议可由工作台读取', () => {
  for (const [id, def] of Object.entries(definitions)) {
    assert.ok(courses.find(course => course.id === def.courseId)?.chapters.some(chapter => chapter.id === def.chapterId));
    const result = final(id);
    for (const [key] of def.metrics) assert.ok(Number.isFinite(result[key]), id + '.' + key);
    assert.ok(result.checks.every(check => check.pass));
    assert.ok(result.totalSteps > 0 && result.step === result.totalSteps);
  }
});

test('固定可行域逐顶点计算，尚未核查的值不混入当前最优', () => {
  const initial = models.objectiveSweep({}, 0);
  assert.equal(initial.bestValue, null); assert.equal(initial.bestCount, 0);
  const expected = [0, 4, 5.5, 6.5, 4.5];
  for (let step = 1; step <= 5; step++) {
    const result = models.objectiveSweep({}, step);
    assert.equal(result.evaluated, step);
    assert.equal(result.bestValue, Math.max(...expected.slice(0, step)));
    assert.deepEqual(result.evaluatedVertices.map(point => point.value), expected.slice(0, step));
    assert.equal(result.complete, step === 5);
  }
  const result = final('objectiveSweep');
  assert.deepEqual(result.bestVertices.map(p => [p.x, p.y]), [[2, 3]]);
  assert.equal(result.optimumDimension, 0);
});

test('目标平行边、零系数与负方向分别有边、全域或单点最优', () => {
  const parallel = final('objectiveSweep', { cx: 1, cy: 1 });
  assert.equal(parallel.bestValue, 5); assert.equal(parallel.optimumDimension, 1);
  assert.deepEqual(parallel.bestVertices.map(p => p.id), ['P2', 'P3']);
  assert.deepEqual(parallel.optimalEdges, [{ from: 'P2', to: 'P3' }]);
  const horizontal = final('objectiveSweep', { cx: 1, cy: 0 });
  assert.deepEqual(horizontal.bestVertices.map(p => p.id), ['P1', 'P2']);
  const vertical = final('objectiveSweep', { cx: 0, cy: 2 });
  assert.deepEqual(vertical.bestVertices.map(p => p.id), ['P3', 'P4']);
  const zero = final('objectiveSweep', { cx: 0, cy: 0 });
  assert.equal(zero.optimumDimension, 2); assert.equal(zero.bestCount, 5);
  assert.match(zero.explanation, /整个可行域/);
  const negative = final('objectiveSweep', { cx: -1, cy: -2 });
  assert.equal(negative.bestValue, 0); assert.equal(negative.bestCount, 1);
  assert.equal(negative.bestVertices[0].id, 'P0');
  assert.equal(final('objectiveSweep', { cx: 1, cy: 1 + 1e-8 }).bestCount, 1);
});

test('对所有系数档独立枚举网格，可行点不超过已完成的线性最优', () => {
  for (let cx = -2; cx <= 3; cx += .25) for (let cy = -2; cy <= 3; cy += .25) {
    const result = final('objectiveSweep', { cx, cy });
    for (let x = 0; x <= 4; x += .5) for (let y = 0; y <= 3; y += .5) if (x + y <= 5) {
      assert.ok(cx * x + cy * y <= result.bestValue + 1e-10);
    }
    assert.ok(result.checks.every(check => check.pass));
  }
});

test('DFS正序进入退出时间和交叉边由手算轨迹核对', () => {
  const result = final('dfsTimeline');
  assert.equal(result.clock, 12); assert.equal(result.discovered, 6); assert.equal(result.finished, 6);
  assert.deepEqual(result.nodes.map(node => [node.id, node.discover, node.finish]), [
    ['A', 1, 12], ['B', 2, 9], ['C', 10, 11], ['D', 3, 4], ['E', 5, 8], ['F', 6, 7],
  ]);
  assert.equal(result.classified.find(edge => edge.id === 'CE').classification, 'cross');
  assert.deepEqual(result.classified.filter(edge => edge.classification === 'tree').map(edge => edge.id), ['AB', 'BD', 'BE', 'EF', 'AC']);
  assert.equal(result.hasCycle, false);
  assert.deepEqual(result.stack, []);
});

test('回边必须指向活动祖先，查边事件不增加进入退出时钟', () => {
  const parameters = { backEdge: 1 }, result = final('dfsTimeline', parameters);
  assert.equal(result.classified.find(edge => edge.id === 'DB').classification, 'back');
  assert.equal(result.backEdges, 1); assert.equal(result.hasCycle, true);
  const index = result.events.findIndex(event => event.kind === 'edge' && event.id === 'DB') + 1;
  const atBack = models.dfsTimeline(parameters, index);
  assert.deepEqual(atBack.stack, ['A', 'B', 'D']);
  assert.equal(atBack.clock, models.dfsTimeline(parameters, index - 1).clock);
  assert.equal(atBack.nodes.find(node => node.id === 'B').color, 'gray');
  assert.equal(atBack.nodes.find(node => node.id === 'B').finish, null);
});

test('邻居顺序改变搜索树但不改变可达集合，起点不强行补搜全图', () => {
  const reverse = final('dfsTimeline', { order: 'reverse' });
  assert.deepEqual(reverse.nodes.map(node => [node.id, node.discover, node.finish]), [
    ['A', 1, 12], ['B', 8, 11], ['C', 2, 7], ['D', 9, 10], ['E', 3, 6], ['F', 4, 5],
  ]);
  assert.equal(reverse.classified.find(edge => edge.id === 'BE').classification, 'cross');
  const partial = final('dfsTimeline', { start: 2, backEdge: 1 });
  assert.deepEqual(partial.reachable, ['C', 'E', 'F']);
  assert.equal(partial.clock, 6); assert.equal(partial.hasCycle, false);
  assert.equal(partial.nodes.find(node => node.id === 'A').discover, null);
  assert.match(partial.explanation, /不覆盖未访问/);
  const leaf = final('dfsTimeline', { start: 5 });
  assert.equal(leaf.totalSteps, 2); assert.equal(leaf.clock, 2);
  assert.deepEqual(leaf.classified, []);
});

test('DFS全部起点与顺序的可达性对照独立广度搜索，快照不被后续事件改写', () => {
  for (let start = 0; start < 6; start++) for (const backEdge of [0, 1]) for (const order of ['forward', 'reverse']) {
    const parameters = { start, backEdge, order }, result = final('dfsTimeline', parameters);
    const queue = [result.startId], reachable = new Set(queue);
    for (let i = 0; i < queue.length; i++) for (const edge of result.graphEdges.filter(edge => edge.from === queue[i])) {
      if (!reachable.has(edge.to)) { reachable.add(edge.to); queue.push(edge.to); }
    }
    assert.deepEqual(new Set(result.reachable), reachable);
    assert.equal(result.clock, reachable.size * 2);
    for (let frame = 0; frame <= result.totalSteps; frame++) {
      const current = models.dfsTimeline(parameters, frame);
      assert.ok(current.checks.every(check => check.pass));
      assert.equal(current.events.filter(event => event.kind !== 'edge').length, current.clock);
    }
    const first = models.dfsTimeline(parameters, 1);
    assert.equal(first.discovered, 1); assert.equal(first.finished, 0);
  }
});

test('非法参数与播放边界得到有限结果，不污染默认条件', () => {
  for (const [id, parameters] of [['objectiveSweep', { cx: NaN, cy: Infinity }], ['dfsTimeline', { start: Infinity, backEdge: NaN, order: '<script>' }]]) {
    const last = models[id](parameters, 1e8);
    assert.equal(last.step, last.totalSteps);
    assert.ok(last.checks.every(check => check.pass));
    assert.equal(models[id](parameters, -2).step, 0);
    assert.equal(models[id](parameters, NaN).step, 0);
  }
  near(final('objectiveSweep').bestValue, 6.5);
});

test('SVG引用真实数值，默认目标线经过真实最优点且填色包含全部五顶点', () => {
  const svg = visuals.objectiveSweep({}, final('objectiveSweep'));
  assert.match(svg, /role="img" aria-label="/);
  assert.match(svg, /data-lp-region="true" points="72,344 392,344 392,264 232,104 72,104"/);
  const segment = svg.match(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" data-objective-level="true"/);
  assert.ok(segment);
  const [x1, y1, x2, y2] = segment.slice(1).map(Number);
  for (const [px, py] of [[x1, y1], [x2, y2]]) near((px - 72) / 80 + 1.5 * (344 - py) / 80, 6.5);
  near((104 - y1) * (x2 - x1) - (232 - x1) * (y2 - y1), 0);
  assert.match(svg, /唯一最优顶点 P3=/);
  assert.doesNotMatch(visuals.objectiveSweep({}, final('objectiveSweep', { cx: 0, cy: 0 })), /data-objective-level/);
});

test('两种可视化的全部可达帧与参数边界没有非数坐标或未转义输入', () => {
  const cases = [['objectiveSweep', [{}, { cx: 0, cy: 0 }, { cx: -2, cy: 3 }, { cx: 1, cy: 1 }, { cx: 0, cy: -2 }]],
    ['dfsTimeline', [{}, { backEdge: 1 }, { start: 2, backEdge: 1 }, { start: 5, order: 'reverse' }, { order: '<script>alert(1)</script>' }]]];
  for (const [id, parameters] of cases) for (const p of parameters) {
    const total = models[id](p, 0).totalSteps;
    for (let step = 0; step <= total; step++) {
      const result = models[id](p, step), svg = visuals[id](p, result);
      assert.match(svg, /viewBox="0 0 800 460"/);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|<script|onload=/);
      assert.ok(svg.length > 1000);
      assert.match(svg, /aria-label="[^"]+"/);
    }
  }
  const p = { backEdge: 1 }, result = final('dfsTimeline', p);
  const index = result.events.findIndex(event => event.kind === 'edge' && event.id === 'DB') + 1;
  assert.match(visuals.dfsTimeline(p, models.dfsTimeline(p, index)), /当前：回边 D→B/);
  const fromD = final('dfsTimeline', { start: 3, backEdge: 1 });
  assert.equal(fromD.classified.find(edge => edge.id === 'DB').classification, 'tree');
  assert.equal(fromD.classified.find(edge => edge.id === 'BD').classification, 'back');
  assert.match(visuals.dfsTimeline({}, fromD), /D→B · 树边/);
});
