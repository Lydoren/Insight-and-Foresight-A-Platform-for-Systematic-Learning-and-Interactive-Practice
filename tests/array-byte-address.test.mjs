import assert from 'node:assert/strict';
import test from 'node:test';
import { copyNativeCase, encodeNativeCaseInput } from '../assets/native-coding/native-case.mjs';
import { codingExercises } from '../src/content/coding-exercises.js';
import { courses } from '../src/content/index.js';
import {
  arrayAddressCodingHref, arrayAddressDefault, arrayAddressExerciseId, arrayAddressPlan,
  arrayAddressReplayHref, readArrayAddressReplay,
} from '../src/labs/array-address-model.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { traceToken } from '../src/tools/coding-draft-resume.js';
import { codingCaseReplay, labCaseFor } from '../src/tools/coding-workspace-trace.js';
import { knowledgeActions } from '../src/tools/knowledge-actions.js';

const id = 'array-byte-address';
const task = codingExercises.find(item => item.id === id);
const sample = { base: 100, width: 4, length: 4, indices: [0, 3, 4, -1, 3] };

test('数组寻址的课程、图谱、实验和代码练习互相直达', () => {
  assert.equal(arrayAddressExerciseId, id);
  assert.deepEqual(task.links, {
    lesson: '#/learn/cs-sequences/cs-sequences-1', graph: '#/map/node/n-cs-sequences-1',
    lab: '#/experiments/arrayAddress/from/n-cs-sequences-1',
  });
  const course = courses.find(item => item.id === 'cs-sequences');
  const chapter = course.chapters.find(item => item.id === 'cs-sequences-1');
  const actions = chapterActionLinks(course, chapter, { scope: 'computer' });
  const node = knowledgeActions({ id: 'n-cs-sequences-1' });
  assert.deepEqual(actions.code, [{ id, label: task.title, href: '#/code/' + id }]);
  assert.deepEqual(node.code, actions.code);
  assert.deepEqual(node.chapterCode, []);
  assert.deepEqual(node.labCode, []);
  assert.ok(actions.labs.some(lab => lab.href === task.links.lab));
  assert.ok(node.labs.some(lab => lab.href === task.links.lab));
  assert.deepEqual(Object.keys(task.starters), ['javascript', 'python', 'java', 'c', 'cpp']);
});

test('首地址与末字节分开记录，越界请求不会计算或泄露相邻地址', () => {
  assert.deepEqual(arrayAddressDefault, sample);
  assert.deepEqual(task.cases[0].input, sample);
  const { requests, result } = arrayAddressPlan(sample);
  assert.deepEqual(result, [100, 112, null, null, 112]);
  assert.deepEqual(requests[1], { index: 3, valid: true, offset: 12, address: 112, end: 115 });
  assert.deepEqual(requests[1], requests[4]);
  for (const pos of [2, 3]) {
    assert.deepEqual(requests[pos], { index: sample.indices[pos], valid: false, offset: null, address: null, end: null });
  }
  for (const { input, expected, label } of task.cases) {
    const trace = arrayAddressPlan(input);
    assert.deepEqual(trace.result, expected, label);
    assert.equal(trace.requests.length, input.indices.length);
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, input)), input);
  }
  const input = { base: 1000000, width: 64, length: 1000000, indices: [999999] };
  assert.equal(arrayAddressPlan(input).requests[0].end, 64999999);
});

test('实验进度不截短题目。代码、草稿、单题回放和五语言练习包共享同组请求', () => {
  for (const { input, expected } of task.cases) {
    for (const step of new Set([0, Math.floor(input.indices.length / 2), input.indices.length])) {
      const href = arrayAddressCodingHref(input, step);
      const token = href.split('/').at(-1);
      assert.equal(traceToken(token), token);
      assert.equal(href, '#/code/' + id + '/trace/' + token);
      assert.deepEqual(readArrayAddressReplay(token), { parameters: { config: input }, step });
      const linked = labCaseFor(id, token);
      assert.equal(linked.lab, true);
      assert.deepEqual(linked.input, input);
      assert.deepEqual(linked.expected, expected);
      assert.deepEqual(copyNativeCase(id, linked), { label: linked.label, input, expected });
      assert.equal(linked.replay.href, '#/experiments/arrayAddress/replay/' + token);
      assert.equal(linked.replay.href, arrayAddressReplayHref(input, step));
      assert.equal(codingCaseReplay(id, input).href, arrayAddressReplayHref(input, 0));
    }
  }
  const token = arrayAddressCodingHref(sample, 2).split('/').at(-1);
  const html = codingWorkspacePage(id, true, token);
  assert.ok(html.includes('data-coding-sample="' + token + '"'));
  assert.ok(html.includes('href="' + arrayAddressReplayHref(sample, 2) + '"'));
  assert.match(html, /data-code-run="lab"/u);
  assert.doesNotMatch(codingWorkspacePage(id, true, token + '.'), /data-coding-trace|data-code-run="lab"/u);
});

test('非整数、非法数组和损坏的回放链接不会被当作真实用例', () => {
  for (const patch of [
    { base: -1 }, { base: 1000001 }, { base: '1' }, { width: 0 }, { width: 65 }, { width: 1.5 },
    { length: -1 }, { length: 1000001 }, { length: NaN }, { indices: null }, { indices: [1, '2'] },
    { indices: Array(2) }, { indices: Array(129).fill(0) }, { indices: [-1000001] }, { indices: [1000001] },
  ]) {
    const input = { ...sample, ...patch };
    assert.equal(arrayAddressPlan(input), null);
    assert.equal(arrayAddressCodingHref(input), null);
    assert.equal(arrayAddressReplayHref(input), null);
    assert.equal(encodeNativeCaseInput(id, input), null);
  }
  for (const step of [-1, 2.5, '1', 6]) assert.equal(arrayAddressCodingHref(sample, step), null);
  for (const token of [
    null, '', 'v2.0.100.4.4', 'v1.1.100.4.4', 'v1.0.01.4.4', 'v1.0.100.0.4', 'v1.0.100.4.4.-0',
    'v1.0.100.4.4.1.', 'v1.0.100.4.4.0/1', 'v1.0.100.4.4' + '.1'.repeat(129), 'v1.' + '0'.repeat(2000),
  ]) {
    assert.equal(readArrayAddressReplay(token), null);
    assert.equal(labCaseFor(id, token), null);
  }
});
