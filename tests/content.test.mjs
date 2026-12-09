import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, knowledge, edges, questions, projects, subjects } from '../src/content/index.js';
import { labDefinitions } from '../src/labs/index.js';

const simulationTypes = new Set(Object.keys(labDefinitions));
const subjectIds = new Set(subjects.map((item) => item.id));
const courseById = new Map(courses.map((item) => [item.id, item]));
const chapters = courses.flatMap((course) => course.chapters.map((item) => ({ ...item, courseId: course.id, subject: course.subject })));
const chapterById = new Map(chapters.map((item) => [item.id, item]));
const conceptById = new Map(knowledge.map((item) => [item.id, item]));
const questionById = new Map(questions.map((item) => [item.id, item]));

function uniqueIds(items, name) {
  assert.equal(new Set(items.map((item) => item.id)).size, items.length, `${name}存在重复ID`);
  for (const item of items) assert.ok(typeof item.id === 'string' && item.id.trim(), `${name}存在空ID`);
}

function realConceptIds(ids, context) {
  assert.ok(Array.isArray(ids), `${context}缺少概念列表`);
  assert.equal(new Set(ids).size, ids.length, `${context}重复引用同一概念`);
  for (const id of ids) assert.ok(conceptById.has(id), `${context}引用不存在的概念${id}`);
}

test('学科、课程与章节规模明确，所有实体ID唯一', () => {
  assert.equal(subjects.length, 4);
  assert.equal(courses.length, 164);
  assert.equal(chapters.length, 948);
  assert.equal(knowledge.length, chapters.length);
  assert.ok(questions.length >= 240);
  assert.equal(projects.length, 10);
  for (const subject of subjects) {
    const subjectCourses = courses.filter((item) => item.subject === subject.id);
    assert.equal(subjectCourses.length, ({ math: 36, cs: 59, physics: 33, data: 36 })[subject.id], `${subject.id}课程不足`);
    assert.equal(knowledge.filter((item) => item.subject === subject.id).length, subjectCourses.flatMap(course => course.chapters).length);
    assert.ok(questions.filter((item) => item.subject === subject.id).length >= 40);
  }
  for (const [name, items] of Object.entries({ subjects, courses, chapters, knowledge, questions, projects })) uniqueIds(items, name);
  uniqueIds([...subjects, ...courses, ...chapters, ...knowledge, ...questions, ...projects], '跨类型实体');
});

test('每章有充分正文、分步推演、误区、迁移任务及正确概念引用', () => {
  for (const subject of subjects) {
    for (const field of ['title', 'subtitle', 'description']) assert.ok(subject[field]?.trim());
    assert.ok(subject.stages.length > 0);
  }
  const customCourseLengths = {
    'cs-db-internals': 8, 'cs-parallel': 8, 'cs-trees': 7, 'cs-engineering': 8, 'cs-protocols': 7,
    'cs-graphics': 8, 'cs-concurrent': 7, 'cs-embedded-interfaces': 3, 'cs-hci-evaluation': 3, 'cs-progressive-apps': 3,
    'cs-io-systems': 3, 'cs-amortized-structures': 3,
    'math-qr-calibration': 3, 'math-gradient-methods': 3, 'data-model-monitoring': 3, 'cs-image-verification': 3, 'cs-first-records': 3,
    'cs-structure-verification': 3, 'data-cohort-metrics': 3, 'cs-texture-mapping': 4, 'data-training-reproduction': 3, 'cs-durable-storage': 4, 'cs-packet-delivery': 4, 'cs-db-batch-delivery': 4,
  };
  for (const course of courses) {
    assert.equal(course.chapters.length, customCourseLengths[course.id] ?? 6, course.id);
    assert.ok(subjectIds.has(course.subject));
    assert.ok(['基础', '入门', '进阶'].includes(course.level));
    assert.ok(course.title.trim() && course.summary.trim());
    realConceptIds(course.concepts, course.id);
    for (const item of course.chapters) {
      assert.ok(item.body.length >= 2, item.id);
      assert.ok(item.body.every((paragraph) => typeof paragraph === 'string' && paragraph.trim()));
      const length = [...item.body.join('')].length;
      assert.ok(length >= 80, `${item.id}正文长度${length}`);
      assert.ok(item.title.trim() && item.example.trim());
      assert.ok(item.depth?.scenario.trim(), `${item.id}缺少具体场景`);
      assert.ok(item.depth.steps.length >= 2 && item.depth.steps.every(step => step.trim().length >= 10), `${item.id}缺少完整推演`);
      assert.ok(item.depth.mistake.trim().length >= 10 && item.depth.transfer.trim().length >= 10, `${item.id}缺少误区或迁移`);
      assert.ok(item.keyPoints.length >= 2 && item.keyPoints.every((point) => point.trim()));
      realConceptIds(item.concepts, item.id);
      for (const concept of item.concepts) assert.ok(course.concepts.includes(concept));
      if (item.formula !== undefined) assert.ok(typeof item.formula === 'string' && item.formula.trim());
      if (item.simulation !== undefined) assert.ok(simulationTypes.has(item.simulation));
    }
  }
});

test('数据库执行原理从读取快照递进到写偏斜和日志恢复', () => {
  const course = courseById.get('cs-db-internals');
  const snapshots = 'cs-db-internals-read-snapshots';
  const skew = 'cs-db-internals-write-skew';
  assert.deepEqual(course.chapters.slice(4, 7).map(chapter => chapter.id), [
    snapshots, skew, 'cs-db-internals-wal-and-recovery',
  ]);
  assert.ok(conceptById.get('n-' + snapshots).prerequisites.includes('k-database-transaction'));
  assert.deepEqual(conceptById.get('n-' + skew).prerequisites, ['n-' + snapshots]);
  for (const id of [snapshots, skew]) {
    assert.equal(chapterById.get(id).simulation, 'transactionReplay');
    assert.equal(questions.filter(question => question.chapterId === id).length, 2);
  }
});

test('知识节点均指向真实课程章节，所有先修引用有效', () => {
  for (const node of knowledge) {
    const course = courseById.get(node.courseId);
    const item = chapterById.get(node.chapterId);
    assert.ok(course && item, node.id);
    assert.equal(item.courseId, course.id);
    assert.equal(node.subject, course.subject);
    assert.ok(item.concepts.includes(node.id));
    assert.equal(knowledge.filter((candidate) => candidate.chapterId === item.id).length, 1, `${item.id}应有一个主知识节点`);
    assert.ok(node.label.trim() && node.description.trim());
    realConceptIds(node.prerequisites, `${node.id}先修`);
    assert.ok(!node.prerequisites.includes(node.id));
    if (node.experiment !== undefined) {
      assert.ok(simulationTypes.has(node.experiment));
      assert.equal(node.experiment, item.simulation);
    }
  }
});

test('知识边引用有效，跨学科关系有说明且先修图没有循环', () => {
  const seenEdges = new Set();
  for (const edge of edges) {
    assert.ok(conceptById.has(edge.from) && conceptById.has(edge.to));
    assert.notEqual(edge.from, edge.to);
    assert.ok(['前置', '关联', '应用'].includes(edge.type));
    const key = `${edge.from}|${edge.to}|${edge.type}`;
    assert.ok(!seenEdges.has(key), `重复边${key}`);
    seenEdges.add(key);
    if (conceptById.get(edge.from).subject !== conceptById.get(edge.to).subject) {
      assert.ok(edge.explanation?.trim().length >= 15, `跨学科边缺少解释${key}`);
    }
    if (edge.type === '前置') assert.ok(conceptById.get(edge.to).prerequisites.includes(edge.from));
  }
  for (const node of knowledge) {
    for (const prerequisite of node.prerequisites) assert.ok(seenEdges.has(`${prerequisite}|${node.id}|前置`));
  }
  const done = new Set();
  function visit(id, trail = new Set()) {
    assert.ok(!trail.has(id), `先修循环经过${id}`);
    if (done.has(id)) return;
    const next = new Set(trail).add(id);
    for (const prerequisite of conceptById.get(id).prerequisites) visit(prerequisite, next);
    done.add(id);
  }
  for (const node of knowledge) visit(node.id);
});

test('新增知识先修表达实际数学或跨学科基础，目录相邻不产生依赖', () => {
  const prerequisitesOf = id => new Set(conceptById.get(id).prerequisites);
  const integral = prerequisitesOf('x-numerical-integral');
  assert.ok(integral.has('k-calculus-integral'), '梯形累积依赖积分与分段求和的含义');
  assert.ok(integral.has('x-numerical-error'), '近似结果比较需要误差与参考值概念');
  const ancestry = id => {
    const all = new Set();
    const visit = current => { for (const from of conceptById.get(current).prerequisites) if (!all.has(from)) { all.add(from); visit(from); } };
    visit(id); return all;
  };
  assert.ok(!ancestry('x-numerical-integral').has('x-bisection-method'), '梯形积分不需要先学二分求根');
  assert.ok(!prerequisitesOf('x-optics-imaging').has('x-optics-lens'), '像素尺度换算不以薄透镜公式为必需前提');
  assert.ok(!prerequisitesOf('x-fluids-continuity').has('x-fluids-buoyancy'), '流量守恒不依赖前一节的浮力问题');
  assert.ok(!prerequisitesOf('x-security-identity').has('x-security-input'), '资源权限不由输入显示章节的先后顺序推导');
  assert.deepEqual(prerequisitesOf('n-cs-sequences-1'),new Set(['k-programming-variables','k-algorithms-cost']));
  assert.ok(edges.some(edge=>edge.from==='n-cs-sequences-1'&&edge.to==='k-binary-search'&&edge.type==='应用'));
  for (const [id, from] of [
    ['x-fixed-iteration', 'k-derivative'],
    ['x-physics-motion-application', 'k-vector-direction'],
    ['x-optics-lens', 'k-relations-equations'],
    ['x-clustering-distance', 'k-geometry-distance'],
    ['x-causal-graph', 'k-discrete-graphs'],
    ['x-causal-adjustment', 'k-data-grouping'],
  ]) {
    assert.ok(prerequisitesOf(id).has(from), `${id}需要明确基础${from}`);
    assert.ok(edges.some(edge => edge.from === from && edge.to === id && edge.type === '前置' && edge.explanation?.length >= 15));
  }
  assert.ok(edges.some(edge => edge.from === 'x-bisection-method' && edge.to === 'k-binary-search' && edge.type === '关联'), '两种二分方法是类比关联，不是互相先修或直接应用');
  assert.ok(edges.some(edge => edge.from === 'k-function-model' && edge.to === 'x-optics-lens' && edge.type === '应用'), '应用边应从函数知识指向光学用途');
  assert.ok(!edges.some(edge => edge.from === 'x-optics-lens' && edge.to === 'k-function-model' && edge.type === '应用'));
});

test('题目四个选项、整数答案及全部学习跳转均有效', () => {
  for (const item of questions) {
    assert.ok(subjectIds.has(item.subject));
    assert.equal(item.choices.length, 4);
    assert.equal(new Set(item.choices).size, 4, `${item.id}选项重复`);
    assert.ok(item.choices.every((choice) => typeof choice === 'string' && choice.trim()));
    assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < 4, item.id);
    assert.ok(item.title.trim() && item.prompt.trim() && item.explanation.trim());
    assert.ok(Array.isArray(item.hints) && item.hints.length > 0 && item.hints.every((hint) => hint.trim()));
    const node = conceptById.get(item.concept);
    const chapterItem = chapterById.get(item.chapterId);
    assert.ok(node && chapterItem && courseById.has(item.courseId));
    assert.equal(item.subject, node.subject);
    assert.equal(item.courseId, chapterItem.courseId);
    assert.equal(item.courseId, node.courseId);
    assert.equal(item.chapterId, node.chapterId);
  }
  for (const course of courses) for (const chapter of course.chapters) {
    assert.ok(questions.some(item => item.courseId === course.id && item.chapterId === chapter.id), `${course.id}/${chapter.id}缺少练习`);
  }
});

test('可计算练习的正确选项与独立验算一致', () => {
  const selected = (id) => {
    const item = questionById.get(id);
    assert.ok(item, id);
    return item.choices[item.answer];
  };
  assert.equal(selected('q-math-units'), `${750 / 1000} 升`);
  assert.equal(Number(selected('q-math-function')), (3 * 5 + 2) - (3 * 2 + 2));
  assert.equal(Number(selected('q-geometry-distance')), Math.hypot(3, 4));
  assert.equal(selected('q-geometry-vector').replaceAll('−', '-'), `(${2 - 3}, ${-1 + 4})`);
  assert.equal(Number(selected('q-linear-product')), 2 * 4 + 3 * 1);
  assert.equal(selected('q-linear-system'), 'x=4，y=3');
  assert.equal(4 + 3, 7);
  assert.equal(4 - 3, 1);
  assert.equal(Number(selected('q-calculus-derivative')), 2 * 3);
  assert.equal(selected('q-probability-condition'), '6/10');
  assert.equal(Number(selected('q-statistics-median')), [2, 3, 4, 5, 36][2]);
  assert.equal(Number(selected('q-discrete-count')), (4 * 3) / 2);
  const items = [[3, 5], [2, 3], [2, 3]];
  const feasibleValues = Array.from({ length: 8 }, (_, mask) => items.reduce((sum, item, i) => mask & (1 << i) ? [sum[0] + item[0], sum[1] + item[1]] : sum, [0, 0])).filter(([weight]) => weight <= 4).map(([, value]) => value);
  assert.equal(Number(selected('q-discrete-optimum')), Math.max(...feasibleValues));
  assert.equal(Number(selected('q-model-residual')), 15 - 12);
  assert.equal(Number(selected('q-data-weighted')), (2 * 10 + 8 * 20) / 10);
});

test('物理计算题与小摆角单摆近似的答案经过独立验算', () => {
  const selected = (id) => {
    const item = questionById.get(id);
    assert.ok(item, id);
    return item.choices[item.answer];
  };
  assert.equal(selected('p-q-displacement'), `${6 - 2}米`);
  assert.equal(selected('p-q-force'), `${6 / 2}米/秒²`);
  assert.equal(selected('p-q-frequency'), `${1 / 0.5}赫兹`);
  // 同一重力加速度下，小摆角近似 T = 2π√(L/g)，周期比只取决于摆长比的平方根。
  const period = (length, gravity) => 2 * Math.PI * Math.sqrt(length / gravity);
  const periodRatio = period(4, 9.81) / period(1, 9.81);
  assert.equal(selected('p-q-pendulum'), `${periodRatio}倍`);
  assert.match(questionById.get('p-q-pendulum').prompt, /相同重力加速度、小摆角/);
  assert.equal(selected('p-q-ohm'), `${12 / 6}安培`);
  assert.equal(selected('p-q-series'), `${4 + 6}欧`);
  assert.equal(selected('p-q-heat'), `${2 * 500 * 3}焦耳`);
  assert.equal(selected('p-q-efficiency'), `${(40 / 100) * 100}%`);
  assert.equal(Number(selected('p-q-feedback')), 22 - 20);
  assert.equal(selected('p-q-units'), `${5 / 100}米`);
});

test('数据科学的观察单位、误差与分类指标按定义独立验算', () => {
  const selected = (id) => {
    const item = questionById.get(id);
    assert.ok(item, id);
    return item.choices[item.answer];
  };
  const visits = ['甲', '甲', '甲', '乙'];
  const personCounts = new Map([['四人', 4], ['三人', 3], ['两人', 2]]);
  assert.equal(personCounts.get(selected('d-q-unit')), new Set(visits).size);
  const multiples = new Map([['四倍', 4], ['两倍', 2], ['四分之一', 1 / 4], ['二分之一', 1 / 2]]);
  assert.equal(multiples.get(selected('d-q-sampling')), Math.sqrt(25) / Math.sqrt(100));
  assert.equal(Number(selected('d-q-predict')), 2 * 3 + 1);
  const actual = [2, 4];
  const predicted = [3, 2];
  const mae = actual.reduce((sum, value, index) => sum + Math.abs(value - predicted[index]), 0) / actual.length;
  assert.equal(Number(selected('d-q-mae')), mae);
  const truePositive = 8;
  const falsePositive = 2;
  assert.equal(selected('d-q-precision'), `${truePositive}/${truePositive + falsePositive}，即 ${(truePositive / (truePositive + falsePositive)) * 100}%`);
  const total = 1000;
  const positive = 10;
  const predictedPositive = 0;
  assert.equal(selected('d-q-imbalance'), `${((total - positive) / total) * 100}% 和 ${(predictedPositive / positive) * 100}%`);
  assert.equal(Number(selected('d-q-last')), [10, 12, 15].at(-1));
});

test('必需实验章节及十个项目可用且引用正确', () => {
  const requiredExperiments = [
    ['math-calculus', 'derivative', 'derivative'],
    ['cs-algorithms', 'binary-search', 'binary'],
    ['physics-motion', 'motion-velocity', 'motion'],
    ['physics-waves', 'waves-pendulum', 'pendulum'],
    ['physics-circuits', 'circuit-ohm', 'circuit'],
    ['data-regression', 'regression-fit', 'regression'],
    ['data-inference', 'sampling-variation', 'sampling'],
  ];
  for (const [courseId, chapterId, simulation] of requiredExperiments) {
    const item = chapterById.get(chapterId);
    assert.ok(item, chapterId);
    assert.equal(item.courseId, courseId);
    assert.equal(item.simulation, simulation);
    assert.ok(knowledge.some((node) => node.chapterId === chapterId && node.experiment === simulation));
  }
  assert.equal(projects[0].id, 'survey');
  for (const id of ['survey', 'image-tool', 'schedule', 'dashboard', 'model', 'learning-web']) {
    assert.ok(projects.some((item) => item.id === id), `缺少原有项目${id}`);
  }
  for (const project of projects) {
    assert.ok(subjectIds.has(project.subject) || project.subject === 'both');
    for (const field of ['title', 'summary', 'duration']) assert.ok(project[field]?.trim());
    realConceptIds(project.concepts, project.id);
    assert.ok(project.tags.length > 0 && project.tags.every((tag) => tag.trim()));
    assert.ok(project.steps.length >= 4 && project.steps.every((step) => step.trim()));
    const conceptSubjects = new Set(project.concepts.map((id) => conceptById.get(id).subject));
    if (project.subject !== 'both') assert.ok(conceptSubjects.has(project.subject), `${project.id}缺少所属系列的知识引用`);
    else assert.ok(conceptSubjects.size >= 2, `${project.id}应包含跨系列知识`);
  }
});
