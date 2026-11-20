import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, questions, knowledge } from '../src/content/index.js';
import { buildReasoningQuestions } from '../src/content/reasoning-questions.js';
import { questionFigure } from '../src/components/question-figure.js';

const added = questions.filter(q => q.id.startsWith('qr-'));
const question = chapter => { const result = added.find(q => q.chapterId === chapter); assert.ok(result, chapter); return result; };
const answer = chapter => { const q = question(chapter); return q.choices[q.answer]; };
const value = chapter => Number.parseFloat(answer(chapter).replace('−', '-'));
const close = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

test('新增160道独立题，每课4题并关联现有章节，题干和ID全局唯一', () => {
  assert.equal(added.length, 160);
  assert.equal(questions.length, 1869);
  assert.equal(new Set(questions.map(q => q.id)).size, questions.length);
  assert.equal(new Set(added.map(q => q.prompt)).size, 160);
  for (const c of courses.filter(c => !c.chapters[0].concepts[0].startsWith('n-'))) assert.equal(added.filter(q => q.courseId === c.id).length, 4, c.id);
  for (const subject of ['math', 'cs', 'physics', 'data']) assert.equal(added.filter(q => q.subject === subject).length, 40);
  for (const q of added) {
    const course = courses.find(c => c.id === q.courseId);
    const chapter = course.chapters.find(ch => ch.id === q.chapterId);
    assert.equal(q.subject, course.subject);
    assert.ok(chapter.concepts.includes(q.concept));
    assert.ok(knowledge.some(node => node.id === q.concept && node.chapterId === q.chapterId));
    assert.equal(new Set(q.choices).size, 4, q.id);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4);
    assert.ok(q.explanation.length > 20, q.id);
    assert.ok(Array.isArray(q.hints) && q.hints.length === 2 && q.hints.every(hint => typeof hint === 'string' && hint.length > 10), q.id);
    assert.ok(Array.isArray(q.reasoning) && q.reasoning.length > 0, q.id);
  }
});

test('数学计算独立复核单位、定义域、导数、近似和概率', () => {
  assert.equal(value('function-model'), 120 / 8);
  assert.equal(value('relations-equations'), 20 / (9 - 4));
  assert.equal(value('math-basics-application'), 3 * 5 + (4 - 3) * 3);
  assert.equal(value('vector-dot'), 3 * 2 + 4 * 0);
  close(value('trig-phase'), (Math.PI / 2) / (4 * Math.PI));
  assert.equal(answer('matrix-product'), `${2 * 4 + 5}和${4 + 3 * 5}`);
  assert.equal(answer('linear-system'), 'x=3，y=5');
  assert.equal(2 * 3 + 5, 11);
  assert.equal(value('derivative'), 2 * 2 + 2);
  assert.equal(value('calculus-extrema'), 2 ** 2 - 4 * 2);
  assert.equal(value('calculus-integral'), 3 * 2 - 4);
  assert.equal(value('math-calculus-application'), 3);
  close(value('probability-events'), (3 / 5) * (2 / 4));
  assert.equal(value('probability-conditional'), 12 / 20 * 100);
  assert.equal(value('discrete-counting'), 5 * 4);
  assert.equal(answer('discrete-optimization'), 'B和C，价值10');
  assert.equal(3 + 2, 5); assert.equal(6 + 4, 10);
  assert.equal(answer('numerical-error'), '0.001与5%');
  close(Math.abs(.021 - .02) / .02, .05);
  close(value('bisection-method'), (1.5 - 1.4) / 2);
  assert.equal(value('numerical-integral'), (2 - 0) * (0 ** 2 + 2 ** 2) / 2);
  assert.ok(Math.abs(1 - 2 * 1.2) > 1);
  assert.equal(answer('ode-equilibrium'), '30升，附近扰动会恢复');
  assert.equal(3 / .1, 30);
  assert.equal(value('ode-euler'), (1 - .5) ** 2);
});

test('计算机数值与逻辑边界独立复核', () => {
  assert.equal(value('programming-control'), [].reduce((sum, x) => sum + x, 0));
  assert.equal(value('digital-binary'), Number.parseInt('1101', 2));
  assert.equal(answer('digital-logic'), `${1 ^ 1}与${1 | 1}`);
  assert.equal(value('digital-overflow'), (250 + 10) % 256);
  assert.equal(value('data-grouping'), (2 * 60 + 8 * 80) / (2 + 8));
  assert.equal(value('systems-memory'), 4 * 1024);
  close(value('cs-systems-transfer'), .8 * 1 + .2 * 11);
  assert.equal(value('network-packets'), 1e6 / 1e6);
  assert.match(answer('network-reliability'), /不能/);
  assert.match(answer('cs-web-transfer'), /当前请求标识/);
  assert.match(answer('security-identity'), /读取权限/);
  assert.equal(answer('testing-boundaries'), '0、1、5、6');
});

test('物理计算独立复核量纲、符号、守恒与模型边界', () => {
  assert.equal(value('motion-acceleration'), (8 - 2) / 3);
  assert.equal(answer('motion-forces'), `向右${(12 - 4) / 4}米/秒²`);
  assert.equal(value('motion-work'), 2 ** 2);
  assert.equal(value('physics-motion-transfer'), 6 * .5 / 2);
  assert.equal(value('thermal-capacity'), .5 * 4200 * 10);
  assert.equal(value('thermal-efficiency'), 700 / 1000 * 100);
  assert.equal(value('circuit-current'), 10 / 5);
  assert.equal(value('circuit-connections'), 1 / (1 / 6 + 1 / 6));
  assert.equal(value('physics-circuits-transfer'), 10000 * 100e-6);
  assert.equal(value('waves-period'), 1 / 5);
  assert.equal(value('waves-pendulum'), Math.sqrt(4));
  assert.equal(value('waves-propagation'), 20 * .5);
  assert.equal(value('physics-waves-transfer'), 0);
  assert.equal(value('optics-reflection'), 90 - 30);
  close(value('optics-lens'), 1 / (1 / 10 - 1 / 30));
  assert.equal(value('fluids-pressure'), 1000 * 10 * (1.5 - .5));
  assert.equal(value('fluids-buoyancy'), 2 / 1000);
  assert.equal(answer('fluids-continuity'), `原来的${1 / .25}倍`);
  assert.equal(value('fields-electric'), .002 * 500);
  assert.equal(value('fields-potential'), 2 * (1 - 5));
  close(value('fields-induction'), .02 / .1);
  assert.equal(value('materials-stress'), 2000 / (200e-6) / 1e6);
  assert.equal(value('materials-strain'), .001 / 2);
  assert.equal(value('materials-safety'), 300 / 100);
  assert.equal(value('control-sampling'), 1 / .02);
  close(value('physics-control-application'), 10 * .6 ** 2);
  assert.equal(value('engineering-uncertainty'), (9.8 + 10 + 10.2) / 3);
  assert.equal(value('physics-engineering-transfer'), 3 ** 3);
});

test('数据分析计算独立复核分母、权重、代价和因果边界', () => {
  assert.equal(value('observation-unit'), 30);
  assert.equal(value('collection-random'), 40 / 200 * 100);
  assert.equal(value('collection-stratified'), .7 * 10 + .3 * 20);
  assert.equal(value('regression-fit'), 17 - (3 * 4 + 2));
  assert.equal(value('confusion-matrix'), 18 / (18 + 12) * 100);
  assert.equal(value('class-imbalance'), 0 / 10);
  assert.equal(answer('data-classification-application'), `A，总代价${2 * 10 + 10}`);
  assert.ok(2 * 10 + 10 < 4 * 10 + 2);
  assert.equal(value('clustering-distance'), Math.hypot(4 - 1, 6 - 2));
  assert.equal(value('clustering-kmeans'), (2 + 4 + 9) / 3);
  assert.equal(value('causal-adjustment'), .75 * 2 + .25 * 6);
  assert.equal(value('validation-baseline'), (8 - 6) / 8 * 100);
  assert.match(answer('causal-confounding'), /混杂/);
  assert.match(answer('validation-folds'), /按学生分组/);
  assert.match(answer('uncertainty-expression'), /包含负差和0/);
});

test('缺失章节明确失败，新题不得误套旧题数字图', () => {
  assert.throws(() => buildReasoningQuestions([]), /unknown chapter/);
  for (const id of ['trig-angle', 'confusion-matrix', 'motion-forces', 'binary-search'])
    assert.equal(questionFigure(question(id)), '', '未定义新题专用图时不能显示旧题图：' + id);
});
