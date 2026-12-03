import assert from 'node:assert/strict';
import test from 'node:test';
import { courses, knowledge, questions } from '../src/content/index.js';
import { computerGraphEdges, computerKnowledgeIds, computerModuleById } from '../src/content/computer-roadmap.js';
import { labLessons, labsForChapter } from '../src/labs/course-labs.js';
import { ruleScenarios } from '../src/labs/rule-inference.js';

const id = 'cs-knowledge-reasoning';
const course = courses.find(item => item.id === id);
const chapter = slug => course.chapters.find(item => item.id === id + '-' + slug);
const nodeFor = lesson => knowledge.find(item => item.chapterId === lesson.id);

test('课程从自然语言到观测站验收，先修准确连到程序、逻辑和概率', () => {
  assert.ok(computerModuleById.get('ai').courseIds.includes(id));
  assert.equal(course.chapters.length, 6);
  assert.deepEqual(course.prerequisiteCourseIds, ['cs-program-design']);
  const first = nodeFor(course.chapters[0]);
  assert.deepEqual(first.prerequisites, ['n-cs-program-design-contracts','n-math-proof-implications','k-logic-sets']);
  assert.ok(nodeFor(chapter('forward-chaining')).prerequisites.includes('k-programming-control'));
  assert.ok(nodeFor(chapter('representation-choice')).prerequisites.includes('k-probability-conditional'));
  for (const [index, lesson] of course.chapters.entries()) {
    const node = nodeFor(lesson);
    assert.ok(computerKnowledgeIds.has(node.id));
    const checks = questions.filter(item => item.courseId === id && item.chapterId === lesson.id);
    assert.equal(checks.length, 2);
    assert.ok(checks.every(item => item.concept === node.id));
    if (index > 0) {
      const previous = nodeFor(course.chapters[index - 1]).id;
      assert.ok(computerGraphEdges.some(edge => edge.from === previous && edge.to === node.id && edge.type === '前置'));
    }
  }
});

test('课内推演、实验反向入口、已知事实和答案都对应同一轨迹', () => {
  const lesson = chapter('forward-chaining');
  assert.equal(lesson.simulation, 'ruleInference');
  assert.equal(nodeFor(lesson).experiment, 'ruleInference');
  assert.ok(labsForChapter(lesson.id).includes('ruleInference'));
  assert.ok(labLessons('ruleInference').some(link => link.course.id === id && link.chapter.id === lesson.id));
  const opening = ruleScenarios[0];
  const concepts = opening.frames.map(frame => frame.firing?.ruleId ?? null);
  assert.deepEqual(concepts, [null, 'R1', 'R2']);
  const question = questions.find(item => item.id === 'q-core-' + lesson.id + '-1');
  assert.equal(question.choices[question.answer], '允许观测');
  assert.ok(opening.frames[1].known.includes('observation-allowed'));
  assert.ok(!opening.frames[1].known.includes('data-collectable'));
});
