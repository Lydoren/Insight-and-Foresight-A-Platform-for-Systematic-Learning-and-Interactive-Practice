import test from 'node:test';
import assert from 'node:assert/strict';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerGraphEdges, computerGraphNodes, computerModuleById } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { courses } from '../src/content/index.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';

const course = courses.find(item => item.id === 'cs-machine-numbers');
const exercise = codingExercises.find(item => item.id === 'quantize-sensor-reading');

test('数字电路的位权、进位、浮点与嵌入式采样以真实教材节点和入口相连', () => {
  const [first, flags, , , fixedPoint, record] = course.chapters;
  const byId = new Map(computerGraphNodes.map(node => [node.id, node]));
  assert.deepEqual(byId.get(first.concepts[0]).prerequisites, ['a-digital-binary', 'a-digital-overflow']);
  for (let i = 1; i < course.chapters.length; i++) {
    assert.ok(byId.get(course.chapters[i].concepts[0]).prerequisites.includes(course.chapters[i - 1].concepts[0]));
  }
  for (const [chapter, lab] of [[flags, 'gates'], [fixedPoint, 'floatRounding'], [record, 'embeddedSampling']]) {
    assert.ok(labLessons(lab).some(entry => entry.chapter.id === chapter.id));
    assert.ok(chapterActionLinks(course, chapter, { scope:'computer' }).labs.some(item => item.id === lab));
  }
  assert.ok(computerModuleById.get('hardware').courseIds.includes(course.id));
  assert.ok(computerGraphEdges.some(edge => edge.type === '应用' && edge.from === record.concepts[0] &&
    edge.to === 'n-cs-embedded-adc-and-sampling'));
  const step = computerLearningPaths.find(item => item.id === 'hardware').steps.find(item => item.id === 'hardware');
  assert.ok(step.action[1].endsWith('/' + first.id));
  assert.ok(step.resources.some(([,href]) => href === '#/code/' + exercise.id));
  assert.deepEqual(chapterActionLinks(course, record).code.map(item => item.id), [exercise.id]);
});

test('定点编码用例与相邻候选的独立距离比较一致，区分同码异状态', () => {
  for (const entry of exercise.cases) {
    const { width, fractionalBits, numerator, denominator } = entry.input;
    const target = BigInt(numerator) * 2n ** BigInt(fractionalBits);
    const divisor = BigInt(denominator);
    const magnitude = Math.abs(Number(target)) / denominator;
    const approximate = BigInt(Math.sign(numerator) * Math.floor(magnitude));
    const near = [approximate - 1n, approximate, approximate + 1n];
    const distance = candidate => {
      const delta = target - candidate * divisor;
      return delta < 0n ? -delta : delta;
    };
    near.sort((a, b) => Number(distance(a) - distance(b)) || Number((a & 1n) - (b & 1n)));
    const rounded = Number(near[0]);
    const bound = 2 ** (width - 1);
    const signed = Math.max(-bound, Math.min(bound - 1, rounded));
    const raw = signed < 0 ? signed + 2 * bound : signed;
    assert.deepEqual(entry.expected, { raw, signed, saturated: signed !== rounded }, entry.label);
  }
  const lowCode = exercise.cases.filter(entry => entry.expected.raw === 128);
  assert.deepEqual(new Set(lowCode.map(entry => entry.expected.saturated)), new Set([false, true]));
});

