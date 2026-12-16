import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { programmingTasks } from '../src/content/programming-practice.js';
import { introductoryCourses, nextIntroLesson } from '../src/content/introductory-path.js';

const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
Object.defineProperty(globalThis, 'document', {configurable:true, value:{querySelector:()=>null}});
const { lesson } = await import('../src/pages/learning.js');
if (original) Object.defineProperty(globalThis, 'document', original);
else delete globalThis.document;

const [, course, chapters] = introductoryCourses[1];
const exercise = html => html.match(/<section class="pp-panel"[\s\S]*?<\/section>/u)?.[0] || '';
const through = introductoryCourses.flatMap(([,id,ids]) => ids.map(ch => id+'/'+ch));

test('编程基础六节课各有动作、双语言编辑器和四组输入，先练本节再看进阶资源', () => {
  const poses = new Set();
  assert.deepEqual(Object.keys(programmingTasks),chapters);
  for (const chapter of chapters) {
    const html = lesson(course,chapter);
    const practice = exercise(html);
    const pose = html.match(/assets\/shiji-stickers\/lesson-[a-z]+\.webp/u)?.[0];
    assert.ok(pose && existsSync(new URL('../'+pose,import.meta.url)),chapter);
    poses.add(pose);
    assert.ok(practice.includes('data-programming="'+chapter+'"'));
    assert.ok(practice.includes(programmingTasks[chapter].title));
    assert.ok(html.indexOf(practice)<html.indexOf('class="lesson-jumps"'));
    assert.deepEqual([...practice.matchAll(/data-pp-lang="(\w+)"/gu)].map(m=>m[1]),['javascript','python']);
    assert.equal((practice.match(/data-pp-case=/gu)||[]).length,4);
    assert.match(practice,/data-solved="false"/u);
    assert.match(practice,/data-pp-start[\s\S]*<textarea id="pp-source"[\s\S]*data-pp-run[\s\S]*data-pp-check/u);
    assert.match(practice,/data-pp-actual[\s\S]*data-pp-target[\s\S]*data-pp-feedback[\s\S]*data-pp-edit/u);
    assert.doesNotMatch(practice,/data-action="complete"/u);
    assert.match(practice,/<div class="pp-success" hidden>/u);
  }
  assert.equal(poses.size,6);
  assert.match(lesson(course,chapters.at(-1)),/选做 · 滑动窗口/u);
});

test('课内下一步与首页顺序相同，最后一节尊重原定目标路线', () => {
  for (const chapter of chapters) {
    const done = through.slice(0,through.indexOf(course+'/'+chapter)+1);
    const {href} = nextIntroLesson(done);
    assert.ok(exercise(lesson(course,chapter)).includes('href="'+href+'"'), href);
  }
  const goalReturn = {hash:'#/computer/path/first-project',title:'第一个项目'};
  assert.ok(exercise(lesson(course,chapters.at(-1),{goalReturn})).includes('href="'+goalReturn.hash+'"'));
  assert.doesNotMatch(lesson('cs-computer-use','cs-computer-use-keyboard'),/data-programming=/u);
  assert.doesNotMatch(lesson('cs-data','data-structures'),/data-programming=/u);
});
