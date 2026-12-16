import assert from 'node:assert/strict';
import test from 'node:test';
import { introductoryCourses } from '../src/content/introductory-path.js';
import { computerPracticeCourses } from '../src/content/computer-practice-courses.js';
import { resolveLessonModel } from '../src/content/lesson-model.js';
import { textBytes } from '../src/labs/computer-observation-models.js';
import { renderIntro } from '../src/pages/lesson-intro.js';
import { renderLesson } from '../src/pages/lesson-view.js';
import { computerLessonNavigation } from '../src/tools/computer-path.js';
import { checkFile, checkImage, keyboardTarget, tracePath } from '../src/tools/intro-practice.js';
import { runTerminalLine, terminalDataPath, terminalInitialState } from '../src/tools/terminal-files.js';

const course = computerPracticeCourses.find(item => item.id === 'cs-computer-use');
const chapter = slug => course.chapters.find(item => item.slug === slug);

test('首页入门三课按顺序衔接，课末和实操完成后的按钮都优先返回指定目标路线', () => {
  const state = { completed:[], bookmarks:[], notes:{} };
  const goalReturn = { hash:'#/computer/path/first-project' };
  assert.deepEqual(introductoryCourses.map(([,id]) => id), ['cs-computer-use','cs-programming','cs-data']);
  for (const [i,[,id,chapters]] of introductoryCourses.entries()) {
    const last = chapters.at(-1);
    const model = resolveLessonModel(id,last);
    const successor = introductoryCourses[i+1];
    if (!successor) {
      assert.equal(model.nextCourse.id, computerLessonNavigation(id,last).nextCourse.id);
      continue;
    }
    const [,nextId,[first]] = successor;
    assert.equal(model.nextCourse.id,nextId);
    assert.equal(model.nextCourse.chapterId,first);
    for (const goal of [null,goalReturn]) {
      const href = goal?.hash ?? '#/learn/'+nextId+'/'+first;
      const html = renderLesson(model,{state,view:{},goalReturn:goal});
      const actions = html.match(/<div class="lesson-actions">([\s\S]*?)<\/div><\/article>/u)?.[1];
      assert.ok(actions.includes('href="'+href+'"'));
      if (id === 'cs-computer-use') {
        const intro = renderIntro(model,state,goal);
        assert.ok(intro.includes('href="'+href+'"'));
      }
    }
  }
});

test('入门课示例可直接用于对应练习，帮助页与首页按各自起点找到同一张图片', () => {
  assert.ok(chapter('keyboard').scenario.includes(keyboardTarget));
  const files = chapter('files');
  const folder = files.steps.join(' ').match(/[a-z]+-[a-z]+/u)?.[0];
  const trap = files.scenario.match(/\w+\.\w+\.\w+/u)?.[0];
  const {hiddenName,ok} = checkFile(folder,trap);
  assert.equal(ok,false);
  assert.ok(checkFile(folder,hiddenName).ok);
  assert.ok(files.formula.includes(hiddenName));

  const paths = chapter('paths');
  const browser = chapter('browser-check');
  const help = tracePath(paths.steps.join(' ').match(/\.\.\/[\w/]+\.png/u)?.[0]);
  assert.ok(help.ok);
  const broken = checkImage(browser.body.join('').match(/<img src="([^"]+)"/u)?.[1]);
  assert.equal(broken.status,404);
  assert.ok(browser.steps.some(step => step.includes(broken.path) && step.includes(String(broken.status))));
  const repaired = checkImage(browser.steps.find(step => step.includes('src'))?.match(/(?:\.\.\/)?[\w/]+\.png/u)?.[0]);
  assert.ok(repaired.ok);
  assert.equal(repaired.path,help.path);
  assert.ok(paths.formula.startsWith('首页用 '+help.path));
  assert.ok(paths.formula.includes('../'+help.path));
  assert.ok(browser.steps.some(step => step.includes(String(repaired.status))));
});

test('课文示例的字符和每步字节数与默认动画一致', () => {
  const text = chapter('editor').body.join('');
  const model = textBytes({},textBytes().totalSteps);
  for (const {character,bytes} of model.groups) {
    assert.ok(text.includes('“'+character+'”占 '+bytes.length+' 字节'));
  }
  assert.ok(text.includes(model.byteCount+' 字节'));
});

test('按课文分别执行 PowerShell 与 Bash 示例，读到同一份可推演的学习记录', () => {
  const guide = chapter('terminal').steps.join(' ');
  for (const [dialect,pattern] of [
    ['powershell',/\b(?:Get|Set)-\w+(?: (?:"[^"]+"|data))?/gu],
    ['bash',/\b(?:pwd|ls|cd|cat)\b(?: (?:"[^"]+"|data(?:\/study\.json)?))?/gu],
  ]) {
    let state = terminalInitialState(dialect);
    let read;
    for (const command of guide.match(pattern)) {
      read = runTerminalLine(state,command);
      assert.ok(read.ok, command);
      state = read.state;
    }
    assert.equal(read.target, terminalDataPath);
    assert.equal(state.progress,3);
    assert.ok(guide.includes(read.lines[0]));
    const total = JSON.parse(read.lines[0]).reduce((sum,n) => sum+n,0);
    assert.ok(guide.includes(total+' 分钟'));
  }
});

test('四个入门练习直接显示在本节导航前，两节原有推演保持独立，核对前只有原来的完成按钮', () => {
  const state = {completed:[], bookmarks:[], notes:{}};
  const expected = { keyboard:'input',files:'folder',paths:'path','browser-check':'src' };
  for (const {slug,simulation} of course.chapters) {
    const model = resolveLessonModel(course.id,course.id+'-'+slug);
    const introHtml = renderIntro(model,state);
    const html = renderLesson(model,{state,view:{},introHtml});
    assert.equal((html.match(/data-action="complete"/gu) || []).length,1);
    if (simulation) {
      assert.equal(introHtml,'');
      assert.ok(html.includes('id="simulation-host"'));
      continue;
    }
    assert.ok(introHtml.includes('data-intro-practice="'+slug+'"'));
    assert.ok(introHtml.includes('id="intro-'+expected[slug]+'"'));
    assert.ok(introHtml.includes('role="status" data-intro-feedback'));
    assert.ok(html.indexOf('data-intro-practice') < html.indexOf('class="lesson-jumps"'));
    assert.ok(!html.includes('src="assets/Pin.png"'));
  }
});
