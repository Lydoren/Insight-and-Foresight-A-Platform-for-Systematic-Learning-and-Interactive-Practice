import assert from 'node:assert/strict';
import test from 'node:test';
import { getStandaloneExperimentContent } from '../src/content/standalone-experiment-content.js';
import { prepareStandaloneExperiment } from '../src/pages/standalone-experiment.js';
import { lessonSimulationFile } from '../src/pages/lesson-entry.js';
import { lessonSimulationStyles } from '../src/pages/lesson-core-simulation.js';
import { withLessonSimulation } from '../src/pages/lesson-simulation-runtime.js';
import { experimentSessions } from '../src/core/experiment-sessions.js';
import { studyMinutesCodingCase, studyMinutesCodingHref } from '../src/tools/coding-foundation-bridge.js';
import { researchExperimentHref, readResearchExperimentReturn } from '../src/tools/computer-visual-route.js';
import { decodeStudyMinutesConfig, encodeStudyMinutesConfig, studyMinutesPlan } from '../src/tools/study-minutes-trace.js';
import { terminalDataHref, terminalDataText } from '../src/tools/terminal-files.js';

const path = '#/experiments/studyMinutes';
const segments = href => href.split('/').slice(1);
const prepare = href => prepareStandaloneExperiment(segments(href));

test('两项入门实验共用课内轻量模块，恢复同章步进与语言且不覆盖调试课', () => {
  for (const type of ['terminalFiles', 'studyMinutes', 'switchLearning', 'sqlWorkbench']) {
    assert.equal(lessonSimulationFile(type), 'lesson-core-simulation.js');
  }
  assert.equal(lessonSimulationFile('depthBuffer'), 'lesson-simulation.js');
  assert.ok(lessonSimulationStyles('studyMinutes').includes('src/styles/study-minutes-trace.css'));
  assert.ok(lessonSimulationStyles('terminalFiles').includes('src/styles/terminal-files.css'));
  const options = chapter => withLessonSimulation((host, type, config) => config, {}, 'studyMinutes', chapter);
  const key = 'studyMinutes/programming-control';
  const snapshot = { parameters: studyMinutesPlan().config, step: 4, language: 'python', minimum: 25 };
  try {
    options('programming-control').onSuspend(snapshot);
    assert.deepEqual(experimentSessions.get(key), snapshot);
    assert.deepEqual(options('programming-control').session, snapshot);
    assert.equal(options('programming-errors').session, undefined);
  } finally {
    experimentSessions.delete(key);
  }
});

test('轻入口与完整应用使用同一份程序推演页，保留各章、打字训练和目录回程', async () => {
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  try {
    const { labs } = await import('../src/pages/experiments.js');
    const { view } = await import('../src/core/context.js');
    const previous = view.lab;
    try {
      view.lab = 'studyMinutes';
      const { origins } = getStandaloneExperimentContent(view.lab);
      assert.ok(Object.hasOwn(origins, 'k-programming-control'));
      assert.ok(Object.hasOwn(origins, 'k-programming-errors'));
      assert.equal(prepare(path).html, labs());
      for (const [id, origin] of Object.entries(origins)) {
        const href = path + '/from/' + id;
        const { html, title, mount } = prepare(href);
        assert.equal(title, '第一段程序推演台');
        assert.equal(typeof mount, 'function');
        assert.equal(html, labs(id));
        assert.ok(html.includes('class="exp-return-lesson text-link" href="#/learn/' + origin.courseId + '/' + origin.chapterId + '"'));
        assert.match(html, /data-return-typing href="#\/computer-studio\/typing"/u);
        assert.match(html, /data-sm-code href="#\/code\/study-minutes"/u);
        const fromCatalogue = researchExperimentHref(href, { topic: 'research', query: '记录', codeOnly: true });
        const researchReturnHref = readResearchExperimentReturn(segments(fromCatalogue).slice(2));
        assert.ok(researchReturnHref);
        assert.equal(prepare(fromCatalogue).html, labs(id, { researchReturnHref }));
      }
    } finally {
      view.lab = previous;
    }
  } finally {
    if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument);
    else delete globalThis.document;
  }
});

test('终端文件、逐步回放和两道配套编程题共用同一组输入', () => {
  assert.ok(prepare('#/experiments/terminalFiles/from/n-cs-computer-use-terminal'));
  const minutes = JSON.parse(terminalDataText);
  const token = terminalDataHref.split('/').at(-2);
  assert.deepEqual(decodeStudyMinutesConfig(token).minutes, minutes);
  assert.equal(terminalDataHref, path + '/replay/' + token + '/0');
  const original = prepare(terminalDataHref);
  for (const task of ['total', 'filtered']) {
    for (const variant of ['correct', 'reset']) {
      for (const values of [minutes, [], Array(60).fill(1440)]) {
        const plan = studyMinutesPlan({ minutes: values, task, minimum: 25, variant });
        const config = plan.config;
        const replay = path + '/replay/' + encodeStudyMinutesConfig(config);
        for (const step of [0, 1, plan.frames.length - 1]) {
          assert.equal(prepare(replay + '/' + step).html, original.html);
        }
        const [, , id, , inputToken] = studyMinutesCodingHref(config).split('/');
        const code = studyMinutesCodingCase(id, inputToken);
        assert.deepEqual(code.input.minutes, values);
        assert.equal(code.expected, studyMinutesPlan({ ...config, variant: 'correct' }).result);
        assert.equal(code.replay.href, replay);
        assert.equal(prepare(code.replay.href).html, original.html);
      }
    }
  }
});

test('损坏的回放地址和无关课程不会被轻入口当成有效学习记录', () => {
  const replay = path + '/replay/' + encodeStudyMinutesConfig({});
  for (const href of [
    path + '/from/k-binary-search', path + '/from/k-programming-control/extra',
    path + '/replay/not-a-token', path + '/replay', path + '/catalogue-back/bad',
    ...['-1', '01', '2.5', '1000', '1/2', 'NaN'].map(frame => replay + '/' + frame),
  ]) assert.equal(prepare(href), null, href);
});
