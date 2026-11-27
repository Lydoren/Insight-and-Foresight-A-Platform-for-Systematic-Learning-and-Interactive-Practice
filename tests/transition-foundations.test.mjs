import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, knowledge, edges, questions } from '../src/content/index.js';
import { transitionFoundationCourses } from '../src/content/transition-foundations.js';
import { courseDependencies, coursePosition } from '../src/content/course-system.js';

const byCourse = new Map(courses.map(course => [course.id, course]));
const byQuestion = new Map(questions.map(question => [question.id, question]));
const answer = (course, slug, n = 1) => {
  const id = `q-core-${course}-${slug}-${n}`;
  const question = byQuestion.get(id);
  assert.ok(question, id);
  return question.choices[question.answer];
};

test('four bridge courses appear in live routes with authored teaching steps and 48 exercises', () => {
  assert.equal(transitionFoundationCourses.length, 4);
  const ids = new Set(transitionFoundationCourses.map(course => course.id));
  assert.equal(new Set(transitionFoundationCourses.map(course => course.subject)).size, 4);
  assert.equal(questions.filter(question => ids.has(question.courseId)).length, 48);
  for (const source of transitionFoundationCourses) {
    const course = byCourse.get(source.id);
    assert.ok(coursePosition(course.id));
    assert.deepEqual(course.prerequisiteCourseIds, courseDependencies[course.id]);
    assert.equal(course.chapters.length, 6);
    for (const chapter of course.chapters) {
      assert.equal(chapter.body.length, 2);
      assert.ok(chapter.body.join('').length >= 150, chapter.id);
      assert.ok(chapter.depth.steps.length >= 3, chapter.id);
      assert.ok(chapter.depth.mistake.length >= 15);
      assert.ok(chapter.depth.transfer.length >= 15);
      const bound = questions.filter(question => question.chapterId === chapter.id);
      assert.equal(bound.length, 2, chapter.id);
      for (const question of bound) {
        assert.equal(new Set(question.choices).size, 4);
        assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4);
        assert.doesNotMatch(question.prompt, /上述|本章例题|沿用示例/);
        assert.equal(question.concept, chapter.concepts[0]);
      }
      assert.equal(knowledge.filter(node => node.chapterId === chapter.id).length, 1);
    }
    assert.ok(edges.some(edge => ids.has(knowledge.find(node => node.id === edge.from)?.courseId)
      && knowledge.find(node => node.id === edge.from)?.courseId === course.id
      && knowledge.find(node => node.id === edge.to)?.courseId !== course.id
      && edge.type === '应用' && edge.explanation.length > 25), course.id);
  }
});

test('local approximation answers follow independently expanded polynomials and error bounds', () => {
  const id = 'math-local-approximation';
  assert.equal(Number(answer(id, 'tangent-model')), 3 ** 2 + 2 * 3 * .1);
  assert.ok(Math.abs(Number(answer(id, 'quadratic-correction')) - (6 * 2) * .1 ** 2 / 2) < 1e-12);
  assert.ok(Math.abs(Number(answer(id, 'remainder-bound')) - 2 * .1 ** 2 / 2) < 1e-12);
  assert.equal(Number(answer(id, 'joint-increments')), 5 * .1 + 10 * .2);
  assert.equal(Number(answer(id, 'uncertainty-propagation')), 4 * .01 + .04);
  assert.equal(Number(answer(id, 'approximation-audit')), Math.sqrt(4) + .2 / (2 * Math.sqrt(4)));
  const exact = 2.1 ** 3, secondOrder = 8 + 12 * .1 + 6 * .1 ** 2;
  assert.ok(Math.abs(Number(answer(id, 'quadratic-correction', 2)) - (exact - secondOrder)) < 1e-12);
  assert.ok(Math.abs(Number(answer(id, 'joint-increments', 2).replace('−', '-')) - .2 * -.1) < 1e-12);
});

test('floating-point lessons reproduce their stated arithmetic and preserve nonzero small outputs', () => {
  const id = 'cs-floating-point';
  assert.equal(Number(answer(id, 'finite-representation')), 1 / 2 + 1 / 8);
  assert.equal(answer(id, 'rounding-scale'), '2⁵³−1');
  assert.equal(Number.MAX_SAFE_INTEGER, 2 ** 53 - 1);
  assert.equal(2 ** 53 + 1, 2 ** 53);
  assert.equal(Number(answer(id, 'cancellation')), 3 / (Math.sqrt(4) + 1));
  assert.equal(Number(answer(id, 'summation-order')), (1e16 + 1) - 1e16);
  assert.equal(Number(answer(id, 'summation-order', 2)), (1e16 - 1e16) + 1);
  assert.equal(Number(answer(id, 'comparison-tolerance')), Math.max(.01, .001 * 1000.5));
  assert.equal(Number(answer(id, 'numeric-audit')), 1e-6 * 2);
  assert.notEqual(Number(answer(id, 'numeric-audit')), 0);
});

test('similarity lessons distinguish Reynolds scaling from Froude scaling', () => {
  const id = 'physics-similarity';
  assert.equal(Number(answer(id, 'dimensionless-groups')), 1000 * .2 * .01 / .001);
  assert.equal(Number(answer(id, 'reynolds-scaling')), 1 / (1 / 5));
  assert.equal(answer(id, 'reynolds-scaling', 2), '1/25');
  assert.equal((1 / 5) / 5, 1 / 25);
  assert.equal(answer(id, 'competing-similarity'), '1/2');
  assert.equal(Math.sqrt(1 / 4), 1 / 2);
  assert.notEqual(Math.sqrt(1 / 4), 1 / (1 / 4));
  assert.equal(Number(answer(id, 'model-design-audit')), 1000 * .2 * .1 / .001);
  assert.equal(Number(answer(id, 'model-design-audit', 2)), 20000 * .001 / (1000 * .02));
});

test('measurement error answers separate repeated-noise variance, bias, attenuation and label errors', () => {
  const id = 'data-measurement-error';
  assert.equal(Number(answer(id, 'target-and-proxy')), 12.4 - .4);
  assert.equal(Number(answer(id, 'bias-and-averaging')), 2 / Math.sqrt(4));
  assert.equal(Number(answer(id, 'bias-and-averaging', 2)), 3);
  assert.equal(Number(answer(id, 'replicate-differences')), 8 / 2);
  assert.equal(answer(id, 'replicate-differences', 2), '8/3');
  assert.equal([-2, 0, 0, 2].reduce((sum, d) => sum + d * d, 0) / 3, 8 / 3);
  assert.equal(Number(answer(id, 'reliability-and-slope')), 9 / (9 + 3));
  assert.equal(Number(answer(id, 'reliability-and-slope', 2)), 2 * 9 / (9 + 3));
  assert.ok(Math.abs(Number(answer(id, 'misclassified-labels')) - (.9 * .2 + .05 * .8)) < 1e-12);
  assert.ok(Math.abs(Number(answer(id, 'misclassified-labels', 2)) - ((.22 + .95 - 1) / (.9 + .95 - 1))) < 1e-12);
  assert.equal(Number(answer(id, 'measurement-audit')), 1.2 / .6);
});
