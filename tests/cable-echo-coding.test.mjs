import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import {
  computerGraphCourses, computerGraphEdges, computerKnowledgeIds, computerLabIds, computerModuleById,
} from '../src/content/computer-roadmap.js';
import { labLessons } from '../src/labs/course-labs.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import {
  cableEchoObservation, cableEchoPlan, cableEchoPresets, cableEchoResult, decodeCableEchoConfig, encodeCableEchoConfig,
} from '../src/tools/cable-echo.js';
import { cableEchoCodingCase, cableEchoCodingHref, cableEchoExerciseId } from '../src/tools/coding-lab-bridge.js';
import { findCodingCatalogueEntries } from '../src/tools/coding-catalogue.js';

const courseId = 'physics-transmission-lines';
const caseId = courseId + '-sensor-cable-check';
const conceptId = 'n-' + caseId;
const labOrigin = '#/experiments/cableEcho/from/' + conceptId;
const exercise = codingExercises.find(item => item.id === cableEchoExerciseId);

test('验收编程题覆盖严格 5% 边界、负回波、无回波和距离舍入', () => {
  assert.equal(exercise.level, 'systems');
  assert.equal(exercise.links.lesson, '#/learn/' + courseId + '/' + caseId);
  assert.equal(exercise.links.graph, '#/map/node/' + conceptId);
  assert.equal(exercise.links.lab, labOrigin);
  assert.match(exercise.starters.javascript, /^function solve\(input\)/u);
  assert.match(exercise.starters.python, /^def solve\(input\):/u);
  for (const { input, expected, label } of exercise.cases) assert.deepEqual(cableEchoResult(input), expected, label);
});

test('模型的回波、远端读数和速度范围从实验进代码，原参数返回对应采样帧', () => {
  const scenarios = [...cableEchoPresets.map(preset => preset.config), {
    ...cableEchoPresets[0].config, lengthMm:15001, speedMmPerNs:193, loadOhms:49, thresholdMv:1000,
  }];
  for (const config of scenarios) {
    const token = encodeCableEchoConfig(config);
    assert.equal(cableEchoCodingHref(config), '#/code/cable-echo-check/trace/' + token);
    const record = cableEchoCodingCase(token);
    const plan = cableEchoPlan(config);
    assert.deepEqual(record.input, cableEchoObservation(config));
    assert.deepEqual([record.expected.echoPass, record.expected.farPass], [plan.acceptance.echo, plan.acceptance.far]);
    assert.equal(record.expected.distanceMm, plan.distance?.estimateMm ?? null);
    const segments = record.replay.href.split('/');
    assert.deepEqual(segments.slice(0, 4), ['#','experiments','cableEcho','replay']);
    assert.deepEqual(decodeCableEchoConfig(segments[4]), config);
    assert.equal(Number(segments[5]) * plan.timing.sampleIntervalNs, (plan.observed.echo ?? plan.observed.far).atNs);
    const markup = codingWorkspacePage(cableEchoExerciseId, true, token);
    assert.match(markup, /data-code-run="lab">运行本次电缆读数/u);
    assert.ok(markup.includes('href="' + record.replay.href + '"'));
  }
  assert.equal(cableEchoCodingCase('invalid'), null);
  assert.doesNotMatch(codingWorkspacePage(cableEchoExerciseId, true, 'invalid'), /data-code-run="lab"/u);
});

test('网络和嵌入式只经硬件选读覆盖六节传输线章节，维持台架工具与旧实验', () => {
  const networks = computerModuleById.get('networks');
  const embedded = computerModuleById.get('embedded');
  const pulseId = courseId + '-pulse-timing';
  const matchingId = courseId + '-matching-and-power';
  assert.ok(networks.support.some(link => link.chapterId === pulseId && link.labId === 'cableEcho'));
  assert.ok(embedded.support.some(link => link.chapterId === matchingId && link.labId === 'quarterWaveMatch'));
  assert.ok(embedded.support.some(link => link.chapterId === caseId && link.labId === 'cableEcho'));
  assert.ok(![...networks.courseIds, ...embedded.courseIds].includes(courseId));
  assert.ok(!computerKnowledgeIds.has('p-motion-velocity'));
  const course = computerGraphCourses.find(item => item.id === courseId);
  assert.equal(course.chapters.length, 6);
  assert.equal(course.chapters.at(-1).id, caseId);
  assert.ok(computerGraphEdges.some(edge => edge.from === conceptId
    && edge.to === 'n-cs-embedded-signals-and-gpio' && edge.type === '应用'));
  assert.ok(computerLabIds.has('lineReflection'));
  assert.ok(computerLabIds.has('quarterWaveMatch'));
  assert.equal(course.chapters.find(chapter => chapter.id === matchingId).simulation, 'quarterWaveMatch');
  assert.deepEqual(labLessons('cableEcho').map(({ chapter }) => chapter.id), [caseId, pulseId, matchingId]);
  const actions = chapterActionLinks(course, course.chapters.at(-1), { scope: 'computer' });
  assert.equal(actions.labs[0].href, labOrigin);
  assert.equal(actions.code[0].href, '#/code/cable-echo-check');
  const entry = findCodingCatalogueEntries({ topic:'systems', stage:'systems', query:'回波' })
    .find(item => item.id === cableEchoExerciseId);
  assert.equal(entry.href, '#/code/cable-echo-check');
  assert.equal(entry.lab.href, labOrigin);

  const goal = computerLearningPaths.find(path => path.id === 'hardware').steps.find(step => step.id === 'embedded');
  assert.ok(goal.resources.some(([, href]) => href === labOrigin));
  assert.ok(goal.resources.some(([, href]) => href === '#/code/cable-echo-check'));
  assert.equal(goal.action[1], '#/computer-studio/project/sensor');
});
