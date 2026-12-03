import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { once } from 'node:events';
import {
  createDefaultState, loadState, saveState, downloadText, exportJSON,
} from '../src/core/storage.js';
import { createStaticServer, parsePort } from '../scripts/serve.mjs';

const KEY = 'zhiwei-learning-v1';
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

function useStorage(storage) {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, writable: true, value: storage,
  });
}

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, value); },
  };
}

afterEach(() => {
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
  else delete globalThis.localStorage;
});

test('module imports without window and defaults do not share mutable collections', () => {
  assert.equal(typeof globalThis.window, 'undefined');
  const a = createDefaultState();
  const b = createDefaultState();
  a.completed.push('math/derivative');
  a.analysisRecords.push({ id: 'independent-array' });
  a.settings.largeText = true;
  a.notes['math/derivative'] = 'note';
  a.goalRouteProgress['first-project'] = ['foundations'];
  assert.deepEqual(b, {
    version: 1, completed: [], notes: {}, bookmarks: [], answers: {},
    experiments: [], analysisRecords: [], projects: {}, transfers: {}, comparisons: {}, diagnostics: {}, validations: {}, practicum: {}, specialty: {}, studies: {}, reviews: {}, worksheets: {}, openAssignmentRecords: {}, repairRecords: {}, modelChecks: {}, experimentDesigns: {}, plan: [], lastLesson: null, lessonVisits: [],
    goalPath: null, goalRouteProgress: {}, settings: { largeText: false, reducedMotion: false },
  });
});

test('valid learner data survives a save/load round trip under the fixed key', () => {
  const storage = memoryStorage({ unrelated: 'keep' });
  useStorage(storage);
  const state = createDefaultState();
  state.completed = ['math/derivative'];
  state.notes = { 'math/derivative': '<b>literal note</b>' };
  state.bookmarks = ['math', 'binary-search'];
  state.answers = {
    q1: { choice: 0, correct: true, at: 1793318400000 },
    q2: { choice: 'B', correct: false, at: '2026-10-30T00:00:00.000Z' },
  };
  state.experiments = [{ id: 'slope', params: { x: 2 }, observations: ['a', 'b'] }];
  state.analysisRecords = [{
    id: 'analysis-1', title: '通勤时长与距离', at: '2026-10-30T00:00:00.000Z',
    sourceName: 'commute.csv', rowCount: 12, xColumn: '距离', yColumn: '时长',
    summary: '记录所选列的拟合摘要。', parameters: { method: 'linear', includeIntercept: true, filter: { min: 0, max: 20 } },
  }];
  state.projects = {
    search: {
      step: 1, strategy: 'keep', notes: { 0: 'local work' }, complete: false,
      updated: '2026-10-30T00:00:00.000Z',
    },
  };
  state.plan = [
    { id: 'math', text: '复习导数', done: false, dueDate: '2028-02-29', courseId: 'math', minutes: 30 },
    { id: 'search', text: '完成查找实验', done: true },
  ];
  state.lastLesson = { courseId: 'math', chapterId: 'derivative' };
  state.lessonVisits = [{ key: 'math/derivative', at: '2026-10-30T00:00:00.000Z' }];
  state.goalPath = 'first-project';
  state.goalRouteProgress = { 'first-project': ['foundations', 'programming'] };
  state.settings.largeText = true;
  assert.equal(saveState(state), true);
  assert.deepEqual(loadState(), state);
  assert.equal(storage.data.get('unrelated'), 'keep');
  assert.ok(storage.data.has(KEY));
});

test('broken JSON, empty storage and invalid top-level data load defaults without rewriting', () => {
  for (const content of ['', '{broken', 'null', '[]', 'true', '"text"', '{"version":2}']) {
    let writes = 0;
    useStorage({
      getItem(key) { assert.equal(key, KEY); return content; },
      setItem() { writes += 1; },
    });
    assert.deepEqual(loadState(), createDefaultState(), content);
    assert.equal(writes, 0);
  }
});

test('partial corruption is isolated instead of accepting invalid field types', () => {
  useStorage(memoryStorage({
    [KEY]: JSON.stringify({
      version: 1,
      completed: ['math/one', 'math/one', 7, 'math', '', 'math/has space'],
      notes: { 'math/one': 'keep', invalid: 'skip', 'math/two': 3 },
      bookmarks: ['course', 'course', 9, null],
      answers: {
        good: { choice: 'A', correct: false, at: 100 },
        badChoice: { choice: {}, correct: true, at: 100 },
        badCorrect: { choice: 'A', correct: 'yes', at: 100 },
        badTime: { choice: 'A', correct: true, at: 'yesterday' },
      },
      experiments: [null, 'invalid', { id: 'valid', value: 3 }],
      projects: [],
      plan: 'wrong',
      lastLesson: { unexpected: true },
      settings: { largeText: 'true', reducedMotion: true, extra: true },
    }),
  }));
  const state = loadState();
  assert.deepEqual(state.completed, ['math/one']);
  assert.deepEqual(state.notes, { 'math/one': 'keep' });
  assert.deepEqual(state.bookmarks, ['course']);
  assert.deepEqual(state.answers, { good: { choice: 'A', correct: false, at: 100 } });
  assert.deepEqual(state.experiments, [{ id: 'valid', value: 3 }]);
  assert.deepEqual(state.projects, {});
  assert.deepEqual(state.plan, []);
  assert.equal(state.lastLesson, null);
  assert.deepEqual(state.settings, { largeText: false, reducedMotion: true });
});

test('legacy plan strings migrate to objects without rewriting storage during load', () => {
  const source = JSON.stringify({
    version: 1,
    plan: ['math', '复习概率', 'math'],
  });
  const storage = memoryStorage({ [KEY]: source });
  useStorage(storage);
  const state = loadState();
  assert.deepEqual(state.plan, [
    { id: 'math', text: 'math', done: false },
    { id: '复习概率', text: '复习概率', done: false },
  ]);
  assert.equal(storage.data.get(KEY), source);
  assert.equal(saveState(state), true);
  assert.deepEqual(JSON.parse(storage.data.get(KEY)).plan, state.plan);
});

test('corrupt project records cannot supply unsafe page field types', () => {
  const source = JSON.stringify({
    version: 1,
    projects: {
      absent: null, text: 'broken', number: 1, list: [],
      survey: {
        step: -1, strategy: 'unknown', notes: { 0: 'keep', 1: null, 2: 7, 3: {}, 4: '' },
        fill: {}, complete: 'true', updated: '2026-02-30T00:00:00.000Z',
      },
      badNotes: { step: 1.5, notes: 'broken', fill: Infinity, updated: 123 },
      good: {
        step: 2, strategy: 'fill', notes: { 0: 'original note' }, fill: '12.5',
        complete: true, updated: '2026-10-30T08:00:00+08:00', extra: 'discard',
      },
    },
  });
  const storage = memoryStorage({ [KEY]: source });
  useStorage(storage);
  assert.deepEqual(loadState().projects, {
    survey: { step: 0, strategy: 'keep', notes: { 0: 'keep', 4: '' } },
    badNotes: { step: 0, strategy: 'keep', notes: {} },
    good: {
      step: 2, strategy: 'fill', notes: { 0: 'original note' }, fill: '12.5',
      complete: true, updated: '2026-10-30T08:00:00+08:00',
    },
  });
  assert.equal(storage.data.get(KEY), source);
});

test('project normalization retains valid drafts and rejects invalid fill values without mutation', () => {
  useStorage(memoryStorage());
  for (const fill of ['', 0, 168, 3.5, '0', '168', '3.5']) {
    const state = createDefaultState();
    state.projects.survey = { step: 0, strategy: 'fill', notes: {}, fill, complete: false };
    assert.equal(saveState(state), true);
    assert.deepEqual(loadState().projects, state.projects);
  }
  for (const fill of [-1, 169, Infinity, NaN, null, true, [], {}, ' ', 'invalid', '-1', '169']) {
    const state = createDefaultState();
    state.projects.survey = { step: NaN, strategy: null, notes: { 0: 7 }, fill };
    const before = structuredClone(state);
    assert.equal(saveState(state), true);
    assert.deepEqual(loadState().projects, { survey: { step: 0, strategy: 'keep', notes: {} } });
    assert.deepEqual(state, before);
  }
});

test('mixed plans retain valid objects, prefer them over legacy strings and reject malformed items', () => {
  const original = {
    version: 1,
    plan: [
      'math',
      { id: 'search', text: '查找练习', done: false, unrelated: 'discard' },
      { id: 'math', text: '导数复习已完成', done: true },
      'search',
      { id: 'search', text: 'duplicate ignored', done: true },
      null,
      3,
      [],
      ' ',
      { id: 'bad', text: 'bad', done: 'false' },
      { id: '', text: 'bad', done: false },
      { id: 'empty', text: ' ', done: false },
      { id: '__proto__', text: 'bad', done: false },
    ],
  };
  const before = structuredClone(original);
  useStorage(memoryStorage());
  assert.equal(saveState(original), true);
  const state = loadState();
  assert.deepEqual(state.plan, [
    { id: 'math', text: '导数复习已完成', done: true },
    { id: 'search', text: '查找练习', done: false },
  ]);
  assert.deepEqual(original, before);
});

test('plan scheduling fields validate calendar dates, boundaries and exact value types', () => {
  useStorage(memoryStorage());
  for (const dueDate of ['2000-02-29', '2028-02-29', '2026-04-30', '0001-01-01', '9999-12-31']) {
    for (const minutes of [5, 600]) {
      const state = createDefaultState();
      state.plan = [{ id: 'scheduled', text: '完成练习', done: false, dueDate, courseId: 'functions', minutes }];
      assert.equal(saveState(state), true);
      assert.deepEqual(loadState().plan, state.plan);
    }
  }
  const invalidDates = ['1900-02-29', '2026-02-29', '2026-02-30', '2026-04-31', '2026-13-01', '2026-00-01',
    '2026-01-00', '2026-1-01', '0000-01-01', '2026-01-01T00:00:00Z', '', null, 20260101, {}, true];
  for (const dueDate of invalidDates) {
    const state = createDefaultState();
    state.plan = [{ id: 'keep', text: '旧计划仍保留', done: true, dueDate, courseId: 3, minutes: '30', extra: 'discard' }];
    const before = structuredClone(state);
    assert.equal(saveState(state), true);
    assert.deepEqual(loadState().plan, [{ id: 'keep', text: '旧计划仍保留', done: true }]);
    assert.deepEqual(state, before);
  }
  for (const minutes of [0, 4, 601, 30.5, -1, NaN, Infinity, null, true, '15']) {
    const state = createDefaultState();
    state.plan = [{ id: 'keep', text: '练习', done: false, minutes, courseId: '', dueDate: '2026-10-31' }];
    assert.equal(saveState(state), true);
    assert.deepEqual(loadState().plan, [{ id: 'keep', text: '练习', done: false, dueDate: '2026-10-31' }]);
  }
});

function analysisRecord(overrides = {}) {
  return {
    id: 'analysis-safe', title: '回归分析', at: '2026-10-30T08:00:00+08:00',
    sourceName: 'sample.csv', rowCount: 10, xColumn: 0, yColumn: 1,
    summary: '这里只保留解释性摘要。', parameters: { method: 'linear', bins: 8 }, ...overrides,
  };
}

test('old state gains empty analysis records and valid records keep their intended schema', () => {
  useStorage(memoryStorage({ [KEY]: JSON.stringify({ version: 1, plan: ['legacy'] }) }));
  assert.deepEqual(loadState().analysisRecords, []);
  const state = createDefaultState();
  state.analysisRecords = [analysisRecord(), analysisRecord({ id: 'named-columns', at: 1793318400000, xColumn: '距离', yColumn: '时间', rowCount: 0 })];
  assert.equal(saveState(state), true);
  assert.deepEqual(loadState().analysisRecords, state.analysisRecords);
});

test('invalid analysis record fields are isolated and duplicate ids do not create duplicate records', () => {
  useStorage(memoryStorage());
  const invalidFields = [
    { id: '' }, { id: '__proto__' }, { title: 42 }, { title: ' ' }, { sourceName: {} }, { summary: [] },
    { at: '2026-02-30T00:00:00Z' }, { at: -1 }, { at: Infinity }, { at: 1e100 }, { at: 'yesterday' },
    { rowCount: -1 }, { rowCount: 1.5 }, { rowCount: '10' }, { rowCount: Number.MAX_SAFE_INTEGER + 1 },
    { xColumn: {} }, { xColumn: -1 }, { xColumn: '' }, { yColumn: [] }, { yColumn: 0.5 },
    { parameters: null }, { parameters: [] }, { parameters: 'raw text' },
  ];
  for (const invalid of invalidFields) {
    const state = createDefaultState();
    state.analysisRecords = [null, 'broken', analysisRecord({ id: 'damaged', ...invalid }), analysisRecord()];
    assert.equal(saveState(state), true);
    assert.deepEqual(loadState().analysisRecords, [analysisRecord()], JSON.stringify(invalid));
  }
  const state = createDefaultState();
  state.analysisRecords = [analysisRecord(), analysisRecord({ title: 'duplicate ignored' })];
  assert.equal(saveState(state), true); assert.deepEqual(loadState().analysisRecords, [analysisRecord()]);
});

test('analysis persistence keeps configuration and summaries, excluding raw cells, arrays and unsafe keys', () => {
  const storage = memoryStorage(); useStorage(storage);
  const parameters = JSON.parse('{"method":"linear","includeIntercept":true,"filter":{"min":0,"max":20,"raw_data":"private CSV"},"rows":[["private"]],"rawData":"private text","numericValues":[1,2],"customArray":["private"],"constructor":{"bad":true},"__proto__":{"polluted":true}}');
  parameters.cycle = parameters; parameters.callback = () => 'skip'; parameters.invalid = Infinity;
  const state = createDefaultState();
  state.analysisRecords = [analysisRecord({ parameters, rawData: 'private source', rows: [['private']], extra: 'discard' })];
  assert.equal(saveState(state), true);
  assert.deepEqual(loadState().analysisRecords, [analysisRecord({ parameters: {
    method: 'linear', includeIntercept: true, filter: { min: 0, max: 20 },
  } })]);
  assert.equal(storage.data.get(KEY).includes('private'), false);
  assert.equal({}.polluted, undefined);
  assert.equal(parameters.cycle, parameters);
});

test('malicious object keys cannot pollute prototypes', () => {
  useStorage(memoryStorage({
    [KEY]: '{"version":1,"projects":{"__proto__":{"polluted":true},"safe":{"constructor":{"polluted":true},"complete":true,"notes":{"__proto__":"bad","constructor":"bad","0":"safe"}}},"answers":{"__proto__":{"choice":"A","correct":true,"at":1}}}',
  }));
  const state = loadState();
  assert.equal({}.polluted, undefined);
  assert.deepEqual(state.projects, { safe: { step: 0, strategy: 'keep', notes: { 0: 'safe' }, complete: true } });
  assert.deepEqual(state.answers, {});
});

test('unavailable storage and blocked getters do not prevent reading or crash saving', () => {
  useStorage(undefined);
  assert.deepEqual(loadState(), createDefaultState());
  assert.equal(saveState(createDefaultState()), false);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('Storage blocked'); },
  });
  assert.deepEqual(loadState(), createDefaultState());
  assert.equal(saveState(createDefaultState()), false);
});

test('quota/read failures return safe results and failed saves do not alter learner state', () => {
  useStorage({
    getItem() { throw new Error('Read denied'); },
    setItem() { throw new Error('Quota exceeded'); },
  });
  const state = createDefaultState();
  state.notes['math/one'] = 'Still in memory';
  const before = structuredClone(state);
  assert.deepEqual(loadState(), createDefaultState());
  assert.equal(saveState(state), false);
  assert.deepEqual(state, before);
});

test('save rejects unsupported state versions without overwriting existing data', () => {
  const storage = memoryStorage({ [KEY]: 'existing' });
  useStorage(storage);
  assert.equal(saveState(null), false);
  assert.equal(saveState([]), false);
  assert.equal(saveState({ version: 2 }), false);
  assert.equal(storage.data.get(KEY), 'existing');
});

test('non-JSON nested values are filtered and a string lesson key is preserved', () => {
  useStorage(memoryStorage());
  const state = createDefaultState();
  const project = { complete: true, unsupported: () => true, invalid: Infinity };
  project.self = project;
  state.projects = { one: project };
  state.lastLesson = 'math/one';
  assert.equal(saveState(state), true);
  assert.deepEqual(loadState().projects, { one: { step: 0, strategy: 'keep', notes: {}, complete: true } });
  assert.equal(loadState().lastLesson, 'math/one');
});

test('downloads gracefully report an unavailable browser', () => {
  assert.equal(downloadText('notes.txt', 'hello'), false);
  assert.equal(exportJSON(createDefaultState()), false);
});

test('export creates a JSON download without saving, resetting, or mutating the state', async () => {
  const descriptors = new Map(['document', 'URL', 'setTimeout'].map((key) => [
    key, Object.getOwnPropertyDescriptor(globalThis, key),
  ]));
  let blob;
  let clicked = false;
  let removed = false;
  let revoked = false;
  const anchor = {
    click() { clicked = true; },
    remove() { removed = true; },
  };
  let saves = 0;
  useStorage({ setItem() { saves += 1; } });
  try {
    Object.defineProperty(globalThis, 'document', {
      configurable: true, value: {
        body: { appendChild(node) { assert.equal(node, anchor); } },
        createElement(tag) { assert.equal(tag, 'a'); return anchor; },
      },
    });
    Object.defineProperty(globalThis, 'URL', {
      configurable: true, value: {
        createObjectURL(value) { blob = value; return 'blob:test'; },
        revokeObjectURL(value) { assert.equal(value, 'blob:test'); revoked = true; },
      },
    });
    Object.defineProperty(globalThis, 'setTimeout', {
      configurable: true, value(callback) { callback(); return { unref() {} }; },
    });
    const state = createDefaultState();
    state.notes['math/one'] = '学习记录';
    state.goalPath = 'first-project';
    state.goalRouteProgress = { 'first-project': ['foundations'] };
    state.plan = [{ id: 'math', text: '导数复习', done: false, dueDate: '2026-10-31', courseId: 'math', minutes: 25 }];
    state.analysisRecords = [analysisRecord({ rawData: 'must not be exported', parameters: { method: 'linear', rawRows: [['must not be exported']] } })];
    const before = structuredClone(state);
    assert.equal(exportJSON(state), true);
    assert.equal(clicked, true);
    assert.equal(removed, true);
    assert.equal(revoked, true);
    assert.match(anchor.download, /^zhiwei-learning-\d{4}-\d{2}-\d{2}\.json$/u);
    assert.equal(blob.type, 'application/json');
    const exported = JSON.parse(await blob.text());
    assert.deepEqual(exported, { ...state, analysisRecords: [analysisRecord({ parameters: { method: 'linear' } })] });
    assert.equal(JSON.stringify(exported).includes('must not be exported'), false);
    assert.deepEqual(state, before);
    assert.equal(saves, 0);
  } finally {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('PORT parsing uses the requested default and rejects ambiguous or invalid values', () => {
  const previous = process.env.PORT;
  delete process.env.PORT;
  try {
    assert.equal(parsePort(), 4178);
    assert.equal(parsePort('4179'), 4179);
    assert.equal(parsePort('0'), 0);
    for (const value of ['', '-1', '65536', '1.5', '4178junk', 'Infinity', ' 4178']) {
      assert.throws(() => parsePort(value), /PORT/u, value);
    }
  } finally {
    if (previous === undefined) delete process.env.PORT;
    else process.env.PORT = previous;
  }
});

let server;
let port;
before(async () => {
  server = createStaticServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  port = server.address().port;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

function get(pathname, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: pathname, method }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('preview serves an actual project file with safe MIME and HEAD semantics', async () => {
  const response = await get('/src/core/storage.js?cache=1');
  assert.equal(response.status, 200);
  assert.match(response.headers['content-type'], /^text\/javascript/u);
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.match(response.body, /export function loadState/u);
  const head = await get('/src/core/storage.js', 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.body, '');
  assert.equal(head.headers['content-length'], response.headers['content-length']);
  assert.equal(server.address().address, '127.0.0.1');
});

test('preview returns real 404s and rejects methods instead of a catch-all app page', async () => {
  assert.equal((await get('/definitely-missing-file.html')).status, 404);
  assert.equal((await get('/.env')).status, 404);
  const response = await get('/src/core/storage.js', 'POST');
  assert.equal(response.status, 405);
  assert.equal(response.headers.allow, 'GET, HEAD');
});

test('preview rejects raw/encoded traversal, Windows separators, nulls and bad escapes', async () => {
  for (const pathname of ['/../package.json', '/%2e%2e/package.json', '/src/../../package.json',
    '/%2e%2e%5cpackage.json', '/C:%5cWindows', '/src/core/storage.js:secret']) {
    assert.equal((await get(pathname)).status, 403, pathname);
  }
  for (const pathname of ['/%00index.html', '/%ZZ', '/src/%0a/storage.js']) {
    assert.equal((await get(pathname)).status, 400, pathname);
  }
});


test('specialty records preserve legacy progress and reject unknown lessons, questions and choices', () => {
  useStorage(memoryStorage({
    [KEY]: JSON.stringify({
      version: 1,
      completed: ['math-calculus/derivative'],
      specialty: {
        'cs/linear-scan': { completed: true, answers: { 'scan-result': 1, 'scan-work': 4, invented: 2 } },
        'cs/prefix-sum': { completed: 'true', answers: { 'prefix-interval': 0 } },
        'cs/not-a-lesson': { completed: true, answers: {} },
      },
    }),
  }));
  const state = loadState();
  assert.deepEqual(state.completed, ['math-calculus/derivative']);
  assert.deepEqual(state.specialty, {
    'cs/linear-scan': { completed: true, answers: { 'scan-result': 1 } },
    'cs/prefix-sum': { completed: false, answers: { 'prefix-interval': 0 } },
  });
  assert.equal(saveState(state), true);
  assert.deepEqual(loadState(), state);
});
