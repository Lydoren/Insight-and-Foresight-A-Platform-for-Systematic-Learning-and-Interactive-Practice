import assert from 'node:assert/strict';
import test from 'node:test';
import { computerHomeMarkup } from '../src/pages/computer-home.js';
import { introductoryCourses, nextIntroLesson } from '../src/content/introductory-path.js';
import { computerGraphCourses, computerPrimaryPath } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';

test('首屏从无先修的第一课进入，六阶段路线先于演示和进阶实践', () => {
  const html = computerHomeMarkup();
  const start = html.match(/<nav class="cs-home-actions"[^>]*>(.*?)<\/nav>/su)[1];
  const first = computerGraphCourses.find(c => c.id === 'cs-computer-use').chapters[0];
  assert.equal(first.id, 'cs-computer-use-keyboard');
  assert.deepEqual([...start.matchAll(/href="([^"]+)"/gu)].map(m => m[1]), ['#/learn/cs-computer-use/'+first.id, '#/computer']);
  const route = html.match(/<ol>(.*?)<\/ol>/su)[1];
  const path = computerLearningPaths.find(p => p.id === 'first-project');
  assert.deepEqual([...route.matchAll(/href="#\/computer\/([^"]+)"/gu)].map(m => m[1]), computerPrimaryPath);
  assert.deepEqual(path.steps.map(step=>step.id), computerPrimaryPath);
  assert.ok(html.includes(computerGraphCourses.length+' 门课程'));
  assert.ok(html.includes(computerLearningPaths.length+' 条学习路线'));
  const positions = ['开始第一课','从入门到第一个项目','四种可视化学习方式','内容可视化','算法可视化','实验可视化','学习过程可视化','进阶实践','二维与三维'].map(label=>html.indexOf(label));
  assert.ok(positions.every((pos,i)=>pos>=0 && (!i || pos>positions[i-1])));
  assert.doesNotMatch(html,/选择一个实验开始/);
  assert.equal((route.match(/home-milestones\.webp/gu) || []).length,6);
});

test('进度按对应课程的已完成章节统计，忽略重复或无关记录，零基础不预填进度', () => {
  for (const [, course, ids] of introductoryCourses) {
    assert.deepEqual(ids,computerGraphCourses.find(c=>c.id===course).chapters.map(ch=>ch.id));
  }
  const progress = completed => [...computerHomeMarkup({completed}).matchAll(/<progress [^>]*value="(\d+)"/gu)].map(m=>Number(m[1]));
  const keys = introductoryCourses.flatMap(([, id, list])=>list.map(ch=>id+'/'+ch));
  assert.deepEqual(progress(null), [0,0,0]);
  assert.deepEqual(progress([keys[0],keys[0],'other/lesson',keys.at(-1)]), [1,0,1]);
  assert.deepEqual(progress(keys), [6,6,6]);
  assert.match(computerHomeMarkup({completed:keys}), /18\/18/);
});

test('完成后主按钮指向第一节尚未完成的课，保留上次访问入口，全部完成后进入项目路线', () => {
  const keys = introductoryCourses.flatMap(([,id,chapters]) => chapters.map(ch => id+'/'+ch));
  const resume = '#/learn/'+keys[0];
  for (let i=0; i<=keys.length; i++) {
    const completed = keys.slice(0,i);
    const target = i===keys.length ? '#/computer/path/first-project' : '#/learn/'+keys[i];
    const {label,href} = nextIntroLesson(completed);
    assert.equal(href,target);
    assert.doesNotMatch(label,/undefined/u);
    const home = computerHomeMarkup({completed,lessonHref:resume});
    assert.ok(home.includes('class="button cs-primary" href="'+target+'">'+label));
    assert.ok(home.includes('class="cs-resume" href="'+resume+'"'));
  }
  assert.equal(nextIntroLesson([keys[3],keys[0],keys[0],'unknown']).href,'#/learn/'+keys[1]);
  assert.equal(nextIntroLesson(null).href,resume);
});
