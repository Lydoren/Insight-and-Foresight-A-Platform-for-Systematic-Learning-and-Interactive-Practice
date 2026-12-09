import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, knowledge, questions, edges } from '../src/content/index.js';
import { undergraduateRevision, undergraduateAssessmentCoverage } from '../src/content/undergraduate-depth.js';
import { chapterConsolidations } from '../src/content/course-paths.js';
import { courseDependencies } from '../src/content/course-system.js';

const chapterById = new Map(courses.flatMap(course => course.chapters.map(chapter => [chapter.id, { course, chapter }])));
const question = (chapterId, number) => {
  const found = questions.find(q => q.id === `q-revision-${chapterId}-${number}`);
  assert.ok(found, chapterId + '/' + number);
  return found;
};
const answer = (chapterId, number) => { const q = question(chapterId, number); return q.choices[q.answer]; };
const value = (chapterId, number) => Number(answer(chapterId, number));
const close = (actual, expected, tolerance = 1e-6) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);

test('本科大纲核对深化四科各三章，正文、节点和36题同步且保留原课程标识', () => {
  assert.equal(courses.length, 164);
  assert.equal(chapterById.size, 948);
  assert.equal(knowledge.length, 948);
  assert.equal(Object.keys(undergraduateRevision).length, 12);
  const subjectCounts = {};
  for (const [id, revision] of Object.entries(undergraduateRevision)) {
    const { course, chapter } = chapterById.get(id);
    subjectCounts[course.subject] = (subjectCounts[course.subject] || 0) + 1;
    assert.deepEqual(chapter.body, revision.body, id);
    assert.deepEqual(chapter.keyPoints, revision.keyPoints, id);
    assert.ok(chapter.body.length >= 2 && chapter.body.join('').length >= 200, id);
    assert.equal(chapter.depth.steps.length, 4, id);
    assert.ok(chapter.depth.mistake.length >= 20 && chapter.depth.transfer.length >= 20, id);
    const node = knowledge.find(node => node.id === chapter.concepts[0]);
    assert.equal(node.chapterId, id);
    assert.equal(node.description, revision.body.join('\n'));
    assert.equal(node.formula, revision.depth.formula);
    for (let i = 1; i <= 3; i++) {
      const q = question(id, i);
      assert.equal(q.concept, node.id);
      assert.equal(q.subject, course.subject);
      assert.equal(q.courseId, course.id);
      assert.equal(new Set(q.choices).size, 4);
      assert.ok(q.explanation.length > 10);
    }
  }
  assert.deepEqual(subjectCounts, { math: 3, cs: 3, physics: 3, data: 3 });
  assert.equal(undergraduateAssessmentCoverage.flatMap(row => row.questionIds).length, 36);
  for (const row of undergraduateAssessmentCoverage) {
    assert.equal(row.types.length, 3);
    assert.ok(row.types.every(type => ['计算', '条件判断', '迁移', '步骤推演', '边界判断', '复杂度判断', '概念辨析'].includes(type)));
    assert.deepEqual(row.types, row.questionIds.map(id => questions.find(q => q.id === id).assessmentType));
    assert.ok(row.questionIds.every(id => questions.some(q => q.id === id)));
    assert.equal(row.objectives.length, 3);
  }
});

test('自由变量、带符号累积、路程与整数约束独立验算', () => {
  assert.equal(value('math-linear-transfer', 1), 2 - 1);
  assert.equal(answer('math-linear-transfer', 2), '无解');
  assert.notEqual(11 - 2 * 5, 0);
  const solution = answer('math-linear-transfer', 3).replace(/[()]/g, '').split(',').map(Number);
  assert.deepEqual([solution[0] + solution[1] + solution[2], solution[0] - solution[1], solution[2]], [6, 0, 2]);
  const primitive = t => t * t / 2 - t;
  close(value('math-calculus-transfer', 1), primitive(3) - primitive(0));
  close(value('math-calculus-transfer', 2), Math.abs(primitive(1) - primitive(0)) + Math.abs(primitive(3) - primitive(1)));
  assert.match(answer('math-calculus-transfer', 3), /连续.*左右导数不同/);
  assert.equal(value('math-optimization-2', 1), Math.min(6 - 3, 8 - 2 * 3));
  assert.equal(answer('math-optimization-2', 2), '(2,4)');
  assert.equal(2 + 4, 6); assert.equal(2 * 2 + 4, 8);
  const rounded = Math.round(5 / 3);
  assert.ok(2 * rounded + rounded > 5);
  assert.match(answer('math-optimization-2', 3), /违反约束/);
});

test('链表边界、树的条件和BFS距离由独立小实例核验', () => {
  const a = { name: 'A', prev: null }, b = { name: 'B' }, c = { name: 'C', next: null };
  a.next = b; b.prev = a; b.next = c; c.prev = b;
  let head = a, tail = c;
  const remove = node => {
    const previous = node.prev, next = node.next;
    if (previous) previous.next = next; else head = next;
    if (next) next.prev = previous; else tail = previous;
    node.prev = node.next = null;
  };
  remove(b);
  assert.equal(a.next, c); assert.equal(c.prev, a);
  assert.equal(answer('cs-sequences-4', 1), 'A.next和C.prev');
  remove(a); remove(c);
  assert.equal(head, null); assert.equal(tail, null);
  assert.equal(answer('cs-sequences-4', 2), '都为空');
  assert.equal(answer('cs-sequences-4', 3), 'O(n)');
  assert.equal(value('cs-trees-1', 1), 7 - 2);
  assert.equal(answer('cs-trees-1', 2), '必不连通');
  assert.equal(value('cs-trees-1', 3), Math.log2(127 + 1) - 1);
  const graph = { A: ['B', 'C'], B: ['D'], C: ['D'], D: ['E'], E: ['B'] };
  const queue = ['A'], distance = new Map([['A', 0]]), parents = new Map();
  let checkedEdges = 0;
  for (let i = 0; i < queue.length; i++) for (const next of graph[queue[i]]) {
    checkedEdges++;
    if (!distance.has(next)) {
      distance.set(next, distance.get(queue[i]) + 1);
      parents.set(next, queue[i]); queue.push(next);
    }
  }
  assert.equal(value('algorithms-graph', 1), distance.get('E'));
  assert.deepEqual(queue, ['A', 'B', 'C', 'D', 'E']);
  assert.equal(checkedEdges, 6); assert.equal(parents.get('D'), 'B');
  assert.match(answer('algorithms-graph', 2), /入队时即标记/);
  assert.equal(value('algorithms-graph', 3), 10);
  assert.ok(3 * 1 < 10, 'one edge need not have minimum weighted cost');
});

test('静摩擦、力矩和碰撞按SI单位及外冲量条件复算', () => {
  const mass = 2, normal = mass * 10, maxFriction = .4 * normal;
  assert.ok(6 < maxFriction);
  assert.equal(value('physics-statics-1', 1), 6);
  assert.equal(value('physics-statics-1', 2), (10 - .3 * normal) / mass);
  assert.match(answer('physics-statics-1', 3), /不同对象/);
  close(value('physics-statics-2', 1), .4 * 10 * Math.sin(Math.PI / 6));
  assert.equal(value('physics-statics-2', 2), 0);
  close(value('physics-statics-2', 3), 5 * .4);
  const initialMomentum = 1 * 4 + 1 * -2;
  assert.equal(value('physics-statics-6', 1), initialMomentum / (1 + 1));
  assert.equal(value('physics-statics-6', 2), (initialMomentum + 2) / (1 + 1));
  const initialEnergy = .5 * 4 ** 2 + .5 * (-2) ** 2;
  const finalEnergy = .5 * (1 + 1) * (initialMomentum / 2) ** 2;
  assert.equal(value('physics-statics-6', 3), initialEnergy - finalEnergy);
});

test('训练集填补、类别列依赖和交叉熵独立复算', () => {
  const median = rows => {
    const sorted = rows.filter(Number.isFinite).toSorted((a, b) => a - b), mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };
  const train = [4, 8, 20, 40], validation = [100, null];
  assert.equal(value('data-features-missing', 1), median(train));
  assert.equal(median(train.concat(validation)), 20, 'validation leakage changes the fitted statistic');
  const transformed = validation.map(value => value === null ? median(train) : value);
  assert.deepEqual(transformed, [100, 14]);
  assert.match(answer('data-features-missing', 2), /预先|约定|默认|缺失/);
  assert.match(answer('data-features-missing', 3), /各|每/);
  assert.equal(value('data-features-categories', 1), 10 + 3);
  for (const category of ['A', 'B', 'C']) assert.equal(['A', 'B', 'C'].reduce((sum, c) => sum + Number(c === category), 0), 1);
  assert.match(answer('data-features-categories', 2), /截距.*和|指示.*截距/);
  assert.match(answer('data-features-categories', 3), /缺少.*证据/);
  const loss = (y, p) => -Math.log(y ? p : 1 - p);
  close(value('data-logistic-loss', 1), (loss(1, .8) + loss(0, .2)) / 2);
  assert.equal(loss(1, 0), Infinity);
  assert.match(answer('data-logistic-loss', 2), /正无穷/);
  assert.ok(loss(1, .9) < loss(1, .6));
  assert.match(answer('data-logistic-loss', 3), /分类不变，损失降低/);
});

test('新增先修具有实际内容，摩擦边界章独立呈现', () => {
  const pairs = [
    ['k-calculus-integral', 'a-math-calculus-transfer'],
    ['k-algorithms-graph', 'n-cs-trees-1'],
    ['p-motion-forces', 'n-physics-statics-1'],
    ['a-math-linear-transfer', 'n-data-features-categories'],
    ['n-data-statistical-models-maximum-likelihood', 'n-data-logistic-loss'],
  ];
  for (const [from, to] of pairs) {
    assert.ok(knowledge.find(node => node.id === to)?.prerequisites.includes(from), from + ' → ' + to);
    assert.ok(edges.some(edge => edge.from === from && edge.to === to && edge.type === '前置'));
  }
  assert.equal(chapterConsolidations['physics-statics/physics-statics-1'], undefined);
});

test('先修按当前教学内容设置，目录顺序和拓展比较不抬高入门门槛', () => {
  assert.ok(courseDependencies['math-fourier'].includes('math-calculus'));
  assert.ok(!courseDependencies['math-fourier'].includes('math-complex-analysis'));
  assert.ok(!courseDependencies['math-real-analysis'].includes('math-multivariable'));
  assert.ok(courseDependencies['physics-continuum'].includes('physics-transport'));
  assert.ok(!courseDependencies['physics-continuum'].includes('physics-statistical'));
  assert.ok(!courseDependencies['cs-graphics'].includes('cs-hci'));
  const byId = new Map(knowledge.map(node => [node.id, node]));
  for (const [fromCourse, toCourse] of [
    ['math-complex-analysis', 'math-fourier'], ['math-multivariable', 'math-real-analysis'],
    ['physics-statistical', 'physics-continuum'], ['cs-hci', 'cs-graphics'],
  ]) {
    assert.ok(!edges.some(edge => edge.type === '前置' && byId.get(edge.from).courseId === fromCourse && byId.get(edge.to).courseId === toCourse), fromCourse + ' → ' + toCourse);
  }
  for (const [fromCourse, toCourse] of [
    ['math-real-analysis', 'math-fourier'], ['physics-statistical', 'physics-continuum'], ['cs-hci', 'cs-graphics'],
  ]) assert.ok(edges.some(edge => edge.type === '应用' && byId.get(edge.from).courseId === fromCourse && byId.get(edge.to).courseId === toCourse && edge.explanation.length > 30));
});
