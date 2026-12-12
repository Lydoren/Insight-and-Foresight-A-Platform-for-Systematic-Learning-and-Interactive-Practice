import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { computerGraphCourses, computerLabIds } from '../src/content/computer-roadmap.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { labLessons } from '../src/labs/course-labs.js';
import { terminalBasicSuggestion } from '../src/labs/terminal-files-ui.js';
import {
  addTypingResult, measureTyping, nextTypingDrill, normalizeStudioState, typingDrillGroups,
  typingDrills, typingKeyGuidance, typingReviewDrill,
} from '../src/tools/computer-studio.js';
import { runTerminalLine, terminalDataHref, terminalDataPath, terminalEntries, terminalInitialState } from '../src/tools/terminal-files.js';
import { decodeStudyMinutesConfig, studyMinutesPlan } from '../src/tools/study-minutes-trace.js';

const byId = new Map(typingDrills.map(drill => [drill.id, drill]));

test('四组练习从字母、数字和换行过渡到真实的课程、实验与编程入口', () => {
  assert.deepEqual(typingDrillGroups.map(group => group.id), ['keys', 'text', 'commands', 'program']);
  assert.deepEqual(typingDrillGroups.flatMap(group => group.drills), typingDrills);
  assert.equal(byId.size, typingDrills.length);
  assert.equal(typingDrills.length, 16);
  for (const group of typingDrillGroups) {
    assert.equal(group.drills.length, 4);
    assert.ok(group.title);
    for (const { id, target, instruction, example, context, next, group: owner } of group.drills) {
      assert.equal(owner, group.id);
      assert.ok(target && instruction && example && context && next.label, id);
      assert.equal(target.trim(), target);
      for (const char of target) assert.ok(typingKeyGuidance(char), id + ' ' + char);
      const [hash, route, resource, chapter, concept] = next.href.split('/');
      assert.equal(hash, '#');
      if (route === 'learn') {
        const course = computerGraphCourses.find(item => item.id === resource);
        assert.ok(course?.chapters.some(item => item.id === chapter), next.href);
      } else if (route === 'experiments') {
        assert.ok(computerLabIds.has(resource), next.href);
        assert.equal(chapter, 'from');
        assert.ok(labLessons(resource).some(row => row.chapter.concepts.includes(concept)), next.href);
      } else {
        assert.equal(route, 'code');
        assert.ok(codingExercises.some(item => item.id === resource), next.href);
      }
    }
  }
  const earlyKeys = typingDrillGroups[0].drills.map(drill => drill.target).join('');
  for (const key of 'abcdefghijklmnopqrstuvwxyz0123456789 \n') assert.ok(earlyKeys.includes(key), key);
  assert.match(byId.get('shift-case').target, /[a-z][A-Z]/);
  assert.match(byId.get('indented-block').target, /\n  return/);
  assert.equal(typingDrills.at(-1).next.href, '#/code/study-minutes');
});

test('两种终端逐行读出的数据，与 JSON 输入、推演和练习的首个用例一致', () => {
  const input = JSON.parse(byId.get('minutes-json').target);
  const exercise = codingExercises.find(item => item.id === 'study-minutes');
  assert.deepEqual(input, exercise.cases[0].input);
  for (const dialect of ['powershell', 'bash']) {
    let state = terminalInitialState(dialect);
    let output;
    for (const id of ['terminal-location', 'terminal-command']) {
      for (const line of byId.get(id).target.split('\n')) {
        output = runTerminalLine(state, line);
        assert.ok(output.ok, line);
        state = output.state;
      }
    }
    assert.equal(state.progress, 3);
    assert.equal(output.target, terminalDataPath);
    assert.deepEqual(JSON.parse(output.lines[0]), input.minutes);
  }
  assert.equal(studyMinutesPlan(input).result, exercise.cases[0].expected);
});

test('直接运行旧打字目标能读到文件，仍须按提示返回起始目录并依次完成基础三步', () => {
  const drill = byId.get('terminal-command');
  assert.equal(drill.target, 'cd "lesson files"\ncat data/study.json');
  assert.match(drill.instruction, /起始目录运行 ls/);
  for (const dialect of ['powershell', 'bash']) {
    let state = terminalInitialState(dialect);
    for (const line of drill.target.split('\n')) {
      const result = runTerminalLine(state, line);
      assert.ok(result.ok);
      assert.equal(result.state.progress, 0);
      if (result.operation === 'read') assert.equal(result.target, terminalDataPath);
      state = result.state;
    }
    const [back, hint] = terminalBasicSuggestion(state);
    assert.match(hint, /第一步尚未完成.*返回起始目录/);
    assert.ok(hint.includes(back));
    const returned = runTerminalLine(state, back);
    assert.deepEqual(returned.state, terminalInitialState(dialect));
    state = returned.state;
    for (let progress = 1; progress <= 3; progress++) {
      const [command, guidance] = terminalBasicSuggestion(state);
      assert.ok(guidance.includes(command));
      const response = runTerminalLine(state, command);
      assert.ok(response.ok);
      assert.equal(response.state.progress, progress);
      if (progress === 3) {
        assert.equal(response.target, terminalDataPath);
        const config = decodeStudyMinutesConfig(terminalDataHref.split('/').at(-2));
        assert.deepEqual(JSON.parse(response.lines[0]), config.minutes);
        assert.equal(studyMinutesPlan(config).result, 40);
      }
      state = response.state;
    }
  }
});

test('恢复基础训练后，每个可达目录都能用提示命令补全缺失步骤，每条命令至多推进一步', () => {
  const folders = terminalEntries.filter(entry => entry.type === 'directory');
  for (const dialect of ['powershell', 'bash']) {
    for (const { path } of folders) {
      for (const progress of [0, 1, 2]) {
        let state = { dialect, cwd: path, progress };
        for (let i = 0; i < 4 && state.progress < 3; i++) {
          const [command] = terminalBasicSuggestion(state);
          const result = runTerminalLine(state, command);
          assert.ok(result.ok, command);
          assert.ok([state.progress, state.progress + 1].includes(result.state.progress));
          state = result.state;
        }
        assert.equal(state.progress, 3, path + ' / ' + dialect);
      }
    }
  }
});

test('教材中的 JavaScript 可单独运行，最后的 solve 通过学习用时题全部用例', () => {
  for (const [id, expected] of [['javascript', 2], ['indented-block', 40], ['running-total', 40], ['study-minutes', 40]]) {
    const drill = byId.get(id);
    const output = [];
    const source = id === 'study-minutes' ? drill.example : drill.target;
    runInNewContext(source, { console: { log: value => output.push(value) } }, { timeout: 1000 });
    assert.deepEqual(output, [expected]);
  }
  const exercise = codingExercises.find(item => item.id === 'study-minutes');
  for (const { input, expected, label } of exercise.cases) {
    const result = runInNewContext(byId.get('study-minutes').target + '\nsolve(input)', { input }, { timeout: 1000 });
    assert.equal(result, expected, label);
    assert.equal(result, studyMinutesPlan(input).result, label);
  }
});

test('原六练的进度继续生效，新增练习可补学，临时复练不写入原成绩', () => {
  const oldIds = ['home-keys', 'english-line', 'file-names', 'punctuation', 'terminal-command', 'javascript'];
  const typing = Object.fromEntries(oldIds.map(id => [id, { attempts: 2, best: 98, pace: 67 }]));
  const state = normalizeStudioState({ typing });
  assert.deepEqual(state.typing, typing);
  assert.equal(nextTypingDrill(state), 'reach-up');
  const review = typingReviewDrill('home-keys', { f: 3, j: 4 });
  assert.equal(addTypingResult(state, review.id, measureTyping(review.target, review.target, 3000)), state);
  assert.deepEqual(normalizeStudioState({ typing: { [review.id]: typing.javascript } }).typing, {});
});

test('复练只选原目标中的高频期望键，同频按目标顺序，空格和换行有可见的上下文', () => {
  const counts = new Map([['j', 3], ['a', 3], ['f', 6], [' ', 1], ['私密内容', 90], ['Z', 8]]);
  const review = typingReviewDrill('home-keys', counts);
  assert.deepEqual(review.keys, [{ symbol: 'f', count: 6 }, { symbol: 'a', count: 3 }, { symbol: 'j', count: 3 }]);
  assert.equal(counts.size, 6);
  assert.doesNotMatch(JSON.stringify(review), /私密内容/);
  for (const drill of typingDrills) {
    for (const symbol of new Set(drill.target)) {
      const result = typingReviewDrill(drill.id, { [symbol]: 1 });
      assert.ok(result.target.split(symbol).length >= 3, drill.id);
      assert.equal(result.target.trim(), result.target);
      assert.ok(result.target.length < 40);
    }
  }
  for (const raw of ['随意文字', [], null, { a: -1, f: 0, j: '5', k: 0.5, d: Infinity }, Object.create({ a: 1 })]) {
    assert.equal(typingReviewDrill('home-keys', raw), null);
  }
  assert.equal(typingReviewDrill('unknown', { a: 3 }), null);
});
