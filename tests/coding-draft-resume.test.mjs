import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingCataloguePage } from '../src/pages/coding-catalogue.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import { readTraceInput } from '../src/tools/algorithm-workbench.js';
import { readCodingCatalogue } from '../src/tools/coding-catalogue.js';
import { searchCodingHref, stableSortCodingHref, storeSearchCodingCase } from '../src/tools/coding-lab-bridge.js';
import {
  latestCodingDraft, readCodeDraft, readCodingLanguage, readCodingWorkspaceRoute,
  writeCodeDraft, writeCodingLanguage,
} from '../src/tools/coding-workspace.js';

const first = codingExercises.find(exercise => exercise.id === 'study-minutes');
const second = codingExercises.find(exercise => exercise.id === 'utf8-byte-budget');
const pythonDraft = 'def solve(input):\n    return 125\n';
const jsDraft = 'function solve(input) { return 123; }';
const rawKey = (id, language) => 'zhiwei:code:v1:' + id + ':' + language;

function localStore(t, entries) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map(entries);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
    },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  return values;
}

function pageAt(href) {
  const [, , id, ...suffix] = href.split('/');
  const { showTrace, sampleId, language } = readCodingWorkspaceRoute(suffix);
  return codingWorkspacePage(id, showTrace, sampleId, { language });
}

test('草稿按确实修改的题目和语言排序，浏览、切换语言和重复保存不抢占近一次编辑', t => {
  const values = localStore(t);
  assert.equal(latestCodingDraft(), null);
  writeCodeDraft(first.id, 'python', pythonDraft);
  writeCodeDraft(first.id, 'javascript', jsDraft);
  assert.equal(values.get(rawKey(first.id, 'python')), pythonDraft);
  writeCodeDraft(second.id, 'javascript', jsDraft, { sampleId: 'accent' });
  pageAt('#/code/' + first.id + '/language/javascript');
  writeCodingLanguage('python');
  writeCodeDraft(first.id, 'javascript', jsDraft);
  writeCodeDraft(second.id, 'javascript', jsDraft, { sampleId: 'other' });
  assert.deepEqual(latestCodingDraft(), {
    id: second.id, title: second.title, language: 'javascript', languageLabel: 'JavaScript',
    href: '#/code/' + second.id + '/trace/accent/language/javascript',
  });
  writeCodeDraft(second.id, 'javascript', second.starters.javascript);
  assert.equal(latestCodingDraft().href, '#/code/' + first.id + '/language/javascript');
  writeCodeDraft(first.id, 'javascript', '  ');
  assert.equal(latestCodingDraft().href, '#/code/' + first.id + '/language/python');
  writeCodeDraft(first.id, 'python', first.starters.python);
  assert.equal(latestCodingDraft(), null);
});

test('续写入口回到明确语言和原实验输入，浏览器全站语言偏好保持独立', t => {
  localStore(t);
  const trace = stableSortCodingHref(readTraceInput('sort', '8, 2, 8', ''));
  const [, , id, , sampleId] = trace.split('/');
  assert.match(sampleId, /%/u);
  writeCodeDraft(id, 'python', pythonDraft, { sampleId });
  writeCodingLanguage('javascript');
  const link = latestCodingDraft().href;
  assert.equal(link, trace + '/language/python');
  assert.match(pageAt(link), /data-coding-language="python"/u);
  assert.match(pageAt(link), /data-coding-sample="[^" ]+"/u);
  assert.match(pageAt(link), /运行本次排序工单/u);
  assert.match(pageAt(link), /def solve\(input\):\s+return 125/u);
  assert.match(codingCataloguePage(readCodingCatalogue([])), /data-codecat-resume href="[^" ]+\/language\/python"/u);
  assert.equal(readCodingLanguage(), 'javascript');
  assert.match(pageAt('#/code/valid-study-records/language/java'), /data-coding-language="javascript"/u);
  assert.match(pageAt(trace), /运行本次排序工单/u);
});

test('查找实验续写恢复保存草稿的语言、实验读数与回放进度', t => {
  localStore(t);
  const trace = searchCodingHref(readTraceInput('search', '-2, 1, 4, 4, 7', '4'), 2);
  const [, , id, , sampleId] = trace.split('/');
  writeCodeDraft(id, 'python', pythonDraft, { sampleId });
  storeSearchCodingCase({ values:[1], target:1 });
  assert.equal(latestCodingDraft().href, trace + '/language/python');
  const page = pageAt(latestCodingDraft().href);
  assert.match(page, /data-coding-language="python"/u);
  assert.match(page, /回查找实验第 2 步/u);
  assert.ok(page.includes('data-coding-sample="' + sampleId + '"'));
  assert.match(page, /def solve\(input\):\s+return 125/u);
});

test('旧有源码可直接续写，不完整来源和无可分享参数的实验仍可打开草稿', t => {
  const values = localStore(t, [
    [rawKey(first.id, 'javascript'), ' '],
    [rawKey(second.id, 'python'), pythonDraft],
    ['zhiwei:code:v1:last-exercise', 'valid-study-records'],
    ['zhiwei:code:v1:recent-drafts', '{incomplete'],
  ]);
  assert.equal(latestCodingDraft().href, '#/code/' + second.id + '/language/python');
  writeCodingLanguage('java');
  assert.equal(latestCodingDraft().href, '#/code/' + second.id + '/language/python');
  const searchId = 'first-sensor-reading';
  storeSearchCodingCase({ values: [1, 10, 12], target: 10 });
  assert.match(pageAt('#/code/' + searchId + '/trace'), /运行当前查找数据/u);
  writeCodeDraft(searchId, 'javascript', jsDraft, { sampleId: '../search' });
  assert.equal(latestCodingDraft().href, '#/code/' + searchId + '/language/javascript');
  assert.doesNotMatch(pageAt(latestCodingDraft().href), /运行当前查找数据/u);
  assert.equal(readCodeDraft(searchId, 'javascript'), jsDraft);
  values.clear();
  assert.match(codingCataloguePage(readCodingCatalogue([])), /data-codecat-resume href="#\/code\/study-minutes"/u);
});

test('学习总览有稿时直达原语言的题目，首次访问进入编程练习目录', async t => {
  localStore(t);
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'document', descriptor);
    else delete globalThis.document;
  });
  const { myLearning } = await import('../src/pages/account.js');
  assert.match(myLearning(), /href="#\/code"[^>]*>[^<]*<img[^>]+><strong>继续写代码<\/strong>/u);
  writeCodeDraft(first.id, 'java', 'public final class Learner {}');
  assert.match(myLearning(), /href="#\/code\/study-minutes\/language\/java"[^>]*>[^<]*<img[^>]+><strong>续写 [^<]+<\/strong><span>Java<\/span>/u);
});
