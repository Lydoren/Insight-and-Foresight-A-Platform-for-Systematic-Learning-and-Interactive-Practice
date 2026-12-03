import assert from 'node:assert/strict';
import test from 'node:test';
import { courses, knowledge, questions } from '../src/content/index.js';
import { computerGraphEdges, computerKnowledgeIds, computerModuleById } from '../src/content/computer-roadmap.js';
import { labLessons, labsForChapter } from '../src/labs/course-labs.js';
import { switchFrames } from '../src/labs/switch-learning.js';

const courseId = 'cs-local-networks';
const labId = 'switchLearning';
const course = courses.find(item => item.id === courseId);
const node = slug => knowledge.find(item => item.chapterId === courseId + '-' + slug);
const check = (slug, number) => questions.find(item => item.id === 'q-core-' + courseId + '-' + slug + '-' + number);

test('局域网课程有六章，精确先修和下一跳应用在计算机图谱内', () => {
  assert.ok(computerModuleById.get('networks').courseIds.includes(course.id));
  assert.deepEqual(course.prerequisiteCourseIds, ['cs-protocols']);
  assert.equal(course.chapters.length, 6);
  assert.deepEqual(node('link-scope').prerequisites, ['a-network-layers', 'a-network-packets']);
  assert.deepEqual(node('frame-boundaries').prerequisites, [node('link-scope').id, 'a-digital-binary']);
  for (const [index, chapter] of course.chapters.entries()) {
    const conceptId = chapter.concepts[0];
    assert.ok(computerKnowledgeIds.has(conceptId));
    const checks = questions.filter(item => item.courseId === courseId && item.chapterId === chapter.id);
    assert.equal(checks.length, 2);
    assert.ok(checks.every(item => item.concept === conceptId));
    if (index > 0) {
      const previous = course.chapters[index - 1].concepts[0];
      assert.ok(computerGraphEdges.some(edge => edge.from === previous && edge.to === conceptId && edge.type === '前置'));
    }
  }
  assert.ok(computerGraphEdges.some(edge => edge.from === node('local-delivery-case').id
    && edge.to === 'n-cs-address-routing-forwarding-hop' && edge.type === '应用'));
});

test('课内步骤、独立实验和转发表练习使用相同的序列与出口', () => {
  const entry = node('switch-learning');
  assert.equal(entry.experiment, labId);
  assert.ok(labsForChapter(entry.chapterId).includes(labId));
  assert.ok(labLessons(labId).some(link => link.course.id === courseId && link.chapter.id === entry.chapterId));
  assert.deepEqual(switchFrames.map(frame => frame.egress), [[], [2,3,4], [1], [2], [1,2,4]]);
  assert.deepEqual(switchFrames[2].table, [{ address: 'A', port: 1 }, { address: 'B', port: 2 }]);
  assert.match(check('switch-learning', 1).choices[check('switch-learning', 1).answer], /A→1.*端口 2、3、4/u);
  assert.match(check('switch-learning', 2).choices[check('switch-learning', 2).answer], /1、2、4/u);
});

test('帧填充、偶校验和发送时延例题可独立复算', () => {
  const padding = check('frame-boundaries', 1);
  assert.equal(Number(padding.choices[padding.answer]), 64 - 2 * 6 - 2 - 4 - 43);
  const parity = check('frame-check', 1);
  assert.equal(Number(parity.choices[parity.answer]), [...'1110'].filter(bit => bit === '1').length % 2);
  const timing = check('medium-access', 1);
  assert.equal(Number.parseInt(timing.choices[timing.answer], 10), 8000 / 100_000_000 * 1e6);
});
