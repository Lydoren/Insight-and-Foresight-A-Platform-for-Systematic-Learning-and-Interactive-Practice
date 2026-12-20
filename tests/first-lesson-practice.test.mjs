import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { firstLessonArt, introductoryCourses, introTopic, nextIntroLesson } from '../src/content/introductory-path.js';
import { resolveLessonModel } from '../src/content/lesson-model.js';
import { renderDataPractice } from '../src/pages/lesson-data-practice.js';
import { renderIntro } from '../src/pages/lesson-intro.js';
import { renderProgramming } from '../src/pages/lesson-programming.js';
import { renderLesson } from '../src/pages/lesson-view.js';
import { saveText, verifyText } from '../src/tools/intro-text.js';

test('保存的字节决定刷新结果，改文字或改编码后必须重新保存', () => {
  const text = '你好';
  const utf = saveText(text,'utf-8');
  const wide = saveText(text,'utf-16le');
  assert.deepEqual(utf.groups.map(g=>g.bytes), [[0xe4,0xbd,0xa0],[0xe5,0xa5,0xbd]]);
  assert.deepEqual(wide.groups.map(g=>g.bytes), [[0x60,0x4f],[0x7d,0x59]]);
  assert.equal(utf.preview,text);
  assert.notEqual(wide.preview,text);
  assert.ok(verifyText(utf,text,'utf-8').ok);
  for (const file of [undefined,wide]) assert.ok(!verifyText(file,text,'utf-8').ok);
  assert.ok(!verifyText(wide,text,'utf-16le').ok);
  assert.ok(!verifyText(utf,text,'utf-16le').ok);
  for (const body of ['',' 你好','你好！','你🐭']) {
    assert.ok(!verifyText(utf,body,'utf-8').ok);
    assert.ok(!verifyText(saveText(body,'utf-8'),body,'utf-8').ok);
  }
  assert.deepEqual(saveText('🐭','utf-16le').groups[0].bytes,[0x3d,0xd8,0x2d,0xdc]);
  assert.equal(saveText('🐭','utf-8').count,4);
});

test('首页推荐的十八节都有本章动手区及对应的首屏插图，下一步与完成记录一致', () => {
  const index = readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.deepEqual(JSON.parse(index.match(/const firstLessonArt = (.*);/u)[1]),firstLessonArt);
  const state = {completed:[],bookmarks:[],notes:{}};
  const renderers = [renderIntro,renderProgramming,renderDataPractice];
  for (const [i,[,course,ids]] of introductoryCourses.entries()) {
    assert.deepEqual(Object.keys(firstLessonArt[course]).sort(),[...ids].sort());
    if (i===2) assert.equal(new Set(Object.values(firstLessonArt[course])).size,ids.length);
    for (const id of ids) {
      const model = resolveLessonModel(course,id);
      assert.equal(nextIntroLesson(state.completed).href,'#/learn/'+model.key);
      assert.ok(introTopic(id));
      const pose = firstLessonArt[course][id];
      assert.ok(existsSync(new URL('../assets/shiji-stickers/'+pose+'.webp',import.meta.url)),pose);
      const panel = renderers[i](model,state);
      const html = renderLesson(model,{state,view:{},introHtml:panel});
      assert.ok(panel && html.includes(panel) && html.includes(pose+'.webp'),id);
      if (['cs-computer-use-editor','cs-computer-use-terminal'].includes(id)) {
        const actions = html.match(/<div class="lesson-quick-actions">(.*?)<\/div>/su)[1];
        assert.doesNotMatch(actions,/进阶编程/u);
        assert.match(html,/id="simulation-host"/u);
      }
      if (i===2) {
        assert.ok(panel.includes('data-data-practice="'+id+'"'));
        assert.match(panel,/data-completed="false" data-solved="false"/u);
        assert.match(panel,/class="dp-success" hidden/u);
        assert.doesNotMatch(panel,/data-action="complete"/u);
      }
      state.completed.push(model.key);
      assert.ok(panel.includes('href="'+nextIntroLesson(state.completed).href+'"'),id);
    }
  }
  assert.equal(state.completed.length,18);
});

test('数据课末节的核对和讲义都通往第一个项目，指定路线优先', () => {
  const state = {completed:[],bookmarks:[],notes:{}};
  const model = resolveLessonModel('cs-data','cs-data-transfer');
  for (const goalReturn of [null,{hash:'#/computer/path/data-analysis'}]) {
    const target = goalReturn?.hash ?? '#/computer/path/first-project';
    const panel = renderDataPractice(model,state,goalReturn);
    const html = renderLesson(model,{state,view:{},goalReturn});
    const actions = html.match(/<div class="lesson-actions">(.*?)<\/div><\/article>/su)[1];
    for (const section of [panel,actions]) assert.ok(section.includes('href="'+target+'"'));
    if (!goalReturn) assert.ok(actions.includes('选修 · '));
  }
});
