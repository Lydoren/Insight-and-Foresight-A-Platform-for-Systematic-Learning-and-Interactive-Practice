import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { createNativeCodingArchive } from '../src/tools/native-coding-download.js';
import {
  encodeNativeCaseInput, nativeCaseFormat, nativeExerciseIds, nativeFilesFor, nativeLanguageFiles,
} from '../assets/native-coding/native-case.mjs';

const fileFetch = async url => new Response(await readFile(url));

async function entriesOf(archive) {
  const data = Buffer.from(await archive.arrayBuffer());
  const entries = new Map();
  let offset = 0;
  while (data.readUInt32LE(offset) === 0x04034b50) {
    assert.equal(data.readUInt16LE(offset + 8), 0);
    const length = data.readUInt16LE(offset + 26);
    const extra = data.readUInt16LE(offset + 28);
    const size = data.readUInt32LE(offset + 18);
    const name = data.toString('utf8', offset + 30, offset + 30 + length);
    const start = offset + 30 + length + extra;
    entries.set(name, data.subarray(start, start + size));
    offset = start + size;
  }
  assert.equal(data.readUInt32LE(offset), 0x02014b50);
  return entries;
}

test('each native exercise carries its original cases, selected source and exact compiler assets', async () => {
  const source = '// 注释和换行保留\r\n';
  const integerIds = ['study-minutes', 'filtered-study-minutes', 'first-sensor-reading'];
  const withCompilers = codingExercises.filter(task => Object.keys(nativeLanguageFiles)
    .every(language => Object.hasOwn(task.starters, language))).map(task => task.id);
  assert.deepEqual([...nativeExerciseIds].sort(), withCompilers.sort());
  assert.deepEqual(nativeExerciseIds.filter(id => nativeCaseFormat(id) === 'integer'), integerIds);
  assert.deepEqual(nativeExerciseIds.filter(id => nativeCaseFormat(id) === 'json').sort(),
    withCompilers.filter(id => !integerIds.includes(id)));
  for (const id of nativeExerciseIds) {
    const exercise = codingExercises.find(item => item.id === id);
    for (const language of Object.keys(nativeLanguageFiles)) {
      const file = nativeFilesFor(id, language);
      const structured = nativeCaseFormat(id) === 'json';
      const calls = [];
      const fetch = url => {
        calls.push(url.pathname.split('/').at(-1));
        return fileFetch(url);
      };
      const zip = await createNativeCodingArchive({ exercise, language, source }, { fetch });
      const entries = await entriesOf(zip);
      const fixed = ['README.md', 'judge.mjs', 'native-case.mjs'];
      const header = structured && language !== 'java' ? ['shiji-json.h'] : [];
      const adapterAsset = !structured ? nativeLanguageFiles[language].adapter
        : language === 'java' ? 'JsonJudge.java' : 'json-runner.c';
      const adapterEntry = structured && language !== 'java' ? 'json-runner.c' : nativeLanguageFiles[language].adapter;
      assert.deepEqual(calls, [...fixed, adapterAsset, ...header]);
      assert.deepEqual([...entries.keys()], [...fixed, adapterEntry, ...header, file.source, 'exercise.json']);
      assert.deepEqual(entries.get(adapterEntry), await readFile(new URL('../assets/native-coding/' + adapterAsset, import.meta.url)));
      assert.equal(entries.get(file.source).toString(), source);
      assert.deepEqual(JSON.parse(entries.get('exercise.json')), {
        version: 1, exercise: id, title: exercise.title, language, source: file.source, cases: exercise.cases,
      });
    }
  }
});

test('trace input preserves its expected answer and custom input stays ungraded', async () => {
  const sample = { exercise: 'filtered-study-minutes', language: 'cpp', source: 'source' };
  const cases = [{ label: '练习同组', input: { minutes: [0, 25, 36], minMinutes: 25 }, expected: 61 },
    { label: '自定义', input: { minutes: [0, 25, 36], minMinutes: 35 } }];
  for (const extraCase of cases) {
    const zip = await createNativeCodingArchive({ ...sample, extraCase }, { fetch: fileFetch });
    assert.deepEqual(JSON.parse((await entriesOf(zip)).get('exercise.json')).cases.at(-1), { ...extraCase, extra: true });
  }
});

test('structured trace and custom snapshots keep Unicode, nested results and JSON nulls', async () => {
  const input = { commands: [['join', '图表🧪'], ['serve'], ['serve'], ['join', '带引号 " 与换行\n']] };
  const expected = { waiting: ['带引号 " 与换行\n'], served: ['图表🧪', null] };
  const sample = { exercise: 'service-queue', language: 'java', source: 'source' };
  for (const snapshot of [
    { label: '实验同组', input, expected },
    { label: '自定义', input },
  ]) {
    const zip = await createNativeCodingArchive({ ...sample, extraCase: snapshot }, { fetch: fileFetch });
    const entry = JSON.parse((await entriesOf(zip)).get('exercise.json')).cases.at(-1);
    assert.deepEqual(entry, { ...snapshot, extra: true });
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(sample.exercise, entry.input)), input);
  }
});

test('bounded buffer download keeps the exact scheduled prefix and pending lock', async () => {
  const exercise = 'bounded-buffer-wakeup';
  const entry = {
    label: '广播之后还未释放锁',
    input: { capacity: 1, initial: [], mode: 'while', schedule: [0,0,1,1,2,2] },
    expected: { buffer: [1], consumed: [], faults: [], owner: 2, phases: [3,3,5,0] },
  };
  const zip = await createNativeCodingArchive({ exercise, language: 'cpp', source: '', extraCase: entry }, { fetch: fileFetch });
  const manifest = JSON.parse((await entriesOf(zip)).get('exercise.json'));
  assert.deepEqual(manifest.cases.at(-1), { ...entry, extra: true });
  assert.deepEqual(JSON.parse(encodeNativeCaseInput(exercise, manifest.cases.at(-1).input)), entry.input);
});

test('invalid input fails before fetching and a missing package component is reported', async () => {
  const valid = { exercise: 'first-sensor-reading', language: 'c', source: '' };
  const rejectFetch = () => assert.fail('An invalid request must not fetch');
  for (const data of [
    { exercise: '__proto__' },
    { language: ['c'] },
    { extraCase: { label: '逆序', input: { readings: [2, 1], target: 1 } } },
    { extraCase: { label: '超范围', input: { readings: [0], target: Number.MAX_SAFE_INTEGER + 1 } } },
    { extraCase: { label: '答案无效', input: { readings: [], target: 1 }, expected: '0' } },
  ]) {
    await assert.rejects(createNativeCodingArchive({ ...valid, ...data }, { fetch: rejectFetch }));
  }
  await assert.rejects(createNativeCodingArchive(valid, {
    fetch: url => url.pathname.endsWith('judge.mjs') ? new Response('', { status: 404 }) : fileFetch(url),
  }), /无法读取本机练习包文件 judge\.mjs/u);
  const structured = { exercise: 'service-queue', language: 'cpp', source: '' };
  await assert.rejects(createNativeCodingArchive({
    ...structured, extraCase: { label: '答案无效', input: { commands: [] }, expected: { nested: [NaN] } },
  }, { fetch: rejectFetch }));
  await assert.rejects(createNativeCodingArchive(structured, {
    fetch: url => url.pathname.endsWith('shiji-json.h') ? new Response('', { status: 404 }) : fileFetch(url),
  }), /无法读取本机练习包文件 shiji-json\.h/u);
});

test('stdin keeps exact integers, inclusive threshold and empty list', () => {
  assert.equal(encodeNativeCaseInput('study-minutes', { minutes: [] }), '0 0\n\n');
  assert.equal(encodeNativeCaseInput('filtered-study-minutes', { minutes: [0, 1440], minMinutes: 1440 }), '2 1440\n0 1440\n');
  assert.equal(encodeNativeCaseInput('first-sensor-reading', {
    readings: [-9007199254740991, -2147483649, 9007199254740991], target: -2147483649,
  }), '3 -2147483649\n-9007199254740991 -2147483649 9007199254740991\n');
  assert.equal(encodeNativeCaseInput('study-minutes', { minutes: [1441] }), null);
});

test('cancelling closes archive preparation before a download can start', async () => {
  const sample = { exercise: 'study-minutes', language: 'c', source: '' };
  const controller = new AbortController();
  await assert.rejects(createNativeCodingArchive(sample, {
    signal: controller.signal,
    fetch: (url, options) => {
      assert.equal(options.signal, controller.signal);
      controller.abort();
      return fileFetch(url);
    },
  }), { name: 'AbortError' });
});
