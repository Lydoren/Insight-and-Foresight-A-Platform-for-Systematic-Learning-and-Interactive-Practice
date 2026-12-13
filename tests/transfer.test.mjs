import test from 'node:test';
import assert from 'node:assert/strict';
import { transferTasks } from '../src/content/transfer.js';
import { courses, knowledge } from '../src/content/index.js';
import { labDefinitions } from '../src/labs/index.js';
import { transferFigure } from '../src/components/transfer-figures.js';
import { transferArt } from '../src/components/transfer-art.js';
import { numericAnswer, evaluateTransfer, transferStatus, exportTransferText } from '../src/tools/transfer.js';
import { createDefaultState, loadState, saveState } from '../src/core/storage.js';

test('forty paired tasks have valid course, chapter, concept and experiment destinations', () => {
  assert.equal(transferTasks.length, 40);
  assert.equal(new Set(transferTasks.map(t => t.id)).size, 40);
  for (const subject of ['math', 'cs', 'physics', 'data']) assert.equal(transferTasks.filter(t => t.subject === subject).length, {math:10,cs:13,physics:9,data:8}[subject]);
  for (const task of transferTasks) {
    const course = courses.find(c => c.id === task.courseId);
    assert.ok(course?.chapters.some(ch => ch.id === task.chapterId), task.id);
    assert.ok(knowledge.some(n => n.id === task.concept && n.courseId === task.courseId && n.chapterId === task.chapterId), task.id);
    assert.ok(labDefinitions[task.lab], task.id);
    assert.equal(task.scenes.length, 2);
    assert.ok(task.choices[task.choice]);
  }
});

test('scenario answers agree with independently calculated quantities', () => {
  const expected = {
    'linear-context': [20 + 2 * 8, 20 + 2 * 8],
    'vector-context': [Math.hypot(3, 4), 3 * 1 + 4 * 0],
    'conditional-context': [100 * (10 * .9) / (10 * .9 + 990 * .1), 100 * 90 / (90 + 90)],
    'validation-context': [0, 1], 'queue-context': [4, 3 + 1 + 2],
    'interval-context': [[2, 5, 8, 11, 14, 17, 20, 23][Math.floor((0 + 7) / 2)], (1 + 1.5) / 2],
    'energy-context': [4200 / (1 * 4200), 4200 / (10 * 10)],
    'force-context': [(6 - 2) / 2, (24 - 2 * 10) / 2],
    'lens-context': [1 / (1 / 10 - 1 / 30), 1 / (1 / 20 - 1 / 60)],
    'weighted-context': [(20 * 70 + 30 * 90) / 50, (2 * 3 + 12) / 3],
    'precision-context': [100 * 8 / (8 + 2), 100 * 8 / (8 + 2)],
    'stratified-context': [.5 * 90 + .5 * 50, .5 * 80 + .5 * 60],
    'scale-context': [800*900/1200,7.5*200/100], 'budget-context': [.8*2+.2*3,4*10+1*20],
    'route-context': [Math.min(3+4,2+7),Math.min(8+3,4+5)], 'pagination-context': [Math.ceil(53/20),53%8],
    'cache-context': [3,5], 'retry-context': [new Set(['R1','R1','R2']).size,10-new Set(['M1','M2','M1']).size],
    'power-context': [500*120,500*10*.6], 'buoyancy-context': [1000*10*.003,1000*.02-5],
    'thermal-path-context': [20/4,20/(4+6)], 'sampling-context': [100*600/1000,50*200/1000],
    'forecast-context': [(Math.abs(18-20)+Math.abs(35-30)+Math.abs(37-40))/3,(10+10)/2],
    'lift-context': [100*(25/100-20/100),100*(100-80)/100],
  };
  for (const task of transferTasks.filter(t => expected[t.id])) task.scenes.forEach((scene, i) => assert.ok(Math.abs(scene.answer - expected[task.id][i]) < 1e-10, task.id));
});

test('numeric entry rejects empty, partial, nonfinite and nonnumeric inputs', () => {
  for (const invalid of ['', ' ', '2abc', 'Infinity', 'NaN', '1,000', null, {}, '1/2', '1e999']) assert.equal(numericAnswer(invalid), null);
  assert.equal(numericAnswer(' -1.25e2 '), -125);
  assert.equal(numericAnswer('.5'), .5);
  assert.equal(numericAnswer('0'), 0);
});

test('cache scenarios agree with an independent access-order simulation',()=>{
  const task=transferTasks.find(t=>t.id==='cache-context');
  for(const scene of task.scenes){let order=[],misses=0;for(const key of scene.details.keys){const index=order.indexOf(key);if(index<0){misses++;if(order.length===scene.details.capacity)order.shift();}else order.splice(index,1);order.push(key);}assert.equal(scene.answer,misses);}
});

test('completion requires checking both results, the relationship and recording an open explanation', () => {
  const task = transferTasks[0];
  const record = { values: ['36', '36'], choice: 0, explanation: '单位不同；都含初始值20和每单位变化2。', checked: true };
  assert.equal(evaluateTransfer(task, record).complete, true);
  assert.equal(transferStatus(task, record), 'done');
  assert.equal(transferStatus(task), 'new');
  for (const changes of [{ checked: false }, { values: ['36', '37'] }, { choice: 1 }, { explanation: '  ' }]) {
    assert.equal(evaluateTransfer(task, { ...record, ...changes }).complete, false);
    assert.equal(transferStatus(task, { ...record, ...changes }), 'progress');
  }
  // The open explanation is recorded, not automatically scored for semantic correctness.
  assert.equal(evaluateTransfer(task, { ...record, explanation: '待与老师讨论' }).explained, true);
});

test('rounded percentages are accepted without weakening discrete validation answers', () => {
  const task = transferTasks.find(t => t.id === 'conditional-context');
  assert.equal(evaluateTransfer(task, { values: ['8.33', '50'] }).scenes[0].correct, true);
  assert.equal(evaluateTransfer(task, { values: ['8.5', '50'] }).scenes[0].correct, false);
  const validation = transferTasks.find(t => t.id === 'validation-context');
  assert.equal(evaluateTransfer(validation, { values: ['0.001', '1'] }).scenes[0].correct, false);
});

test('export preserves work and only includes reference explanation after checking', () => {
  const task = transferTasks[0];
  assert.ok(!exportTransferText(task).includes(task.reason));
  const text = exportTransferText(task, { values: ['36', '36'], choice: 0, explanation: '我的推导', checked: true });
  assert.ok(text.includes('我的推导') && text.includes(task.reason));
  assert.ok(text.includes('开放解释由学习者自行或与教师共同复核'));
  const validation = transferTasks.find(t => t.id === 'validation-context');
  assert.ok(exportTransferText(validation, { values: [0, 1] }).includes('我的结果：0'));
});

test('array midpoint artwork respects integer indexing and tank level matches its initial volume', () => {
  const interval = transferTasks.find(t => t.id === 'interval-context');
  const drawing = transferFigure(interval, interval.scenes[0]);
  const markerX = Number(drawing.match(/<circle cx="([\d.]+)" cy="130" r="7"/)[1]);
  assert.ok(Math.abs((markerX - 40) / (380 - 40) * 7 - 3) < 1e-9);
  const linear = transferTasks[0];
  const tank = transferFigure(linear, linear.scenes[1]);
  const waterY = Number(tank.match(/<ellipse cx="105" cy="(\d+)" rx="51"/)[1]);
  assert.equal((200 - waterY) / 2, 20);
});

test('scene artwork provides meaningful accessible descriptions and unique SVG IDs', () => {
  const ids = [];
  for (const task of transferTasks) for (const [i, scene] of task.scenes.entries()) {
    const markup = transferFigure(task, scene, i);
    assert.ok(!/undefined|NaN/.test(markup), task.id);
    assert.ok(markup.includes('<svg') || markup.includes('<table') || markup.includes('<code'), task.id);
    if (markup.includes('<svg')) assert.ok(markup.includes('aria-label='));
    ids.push(...Array.from(markup.matchAll(/\sid="([^"]+)"/g), m => m[1]));
  }
  assert.equal(new Set(ids).size, ids.length);
});

test('the 16 result tasks use distinct atlas regions and the other 24 draw their own teaching material', () => {
  const regions = new Set();
  let illustrated = 0;
  for (const task of transferTasks) {
    const usesAtlas = task.scenes.some(scene => scene.figure === 'result');
    if (usesAtlas) illustrated++;
    else assert.equal(transferArt(task), '', task.id);

    const boxes = new Set();
    for (const [index, scene] of task.scenes.entries()) {
      const markup = transferFigure(task, scene, index);
      if (scene.figure !== 'result') {
        assert.doesNotMatch(markup, /<image\b|<img\b/, task.id);
        assert.match(markup, /<text|<table|<code/, task.id);
        continue;
      }
      assert.match(markup, /class="tr-result-sheet"/, task.id);
      assert.match(markup, /<clipPath/, task.id);
      assert.match(markup, /aria-hidden="true"/, task.id);
      assert.match(markup, /<image href="assets\/transfer-nov-board\.webp"/, task.id);
      const box = markup.match(/viewBox="(\d+) (\d+) 384 256"/);
      assert.ok(box, task.id);
      const [, x, y] = box.map(Number);
      assert.ok(x % 384 === 0 && x < 1536 && y % 256 === 0 && y < 1024, task.id);
      boxes.add(box[0]);
      regions.add(box[0]);
    }
    assert.equal(boxes.size, usesAtlas ? 1 : 0, task.id);
  }
  assert.equal(illustrated, 16);
  assert.equal(regions.size, 16);
});

test('legacy records gain transfer storage, drafts round-trip and malformed fields are isolated', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let raw = JSON.stringify({ version: 1, completed: ['math/derivative'], notes: { 'math/derivative': '保留' } });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => raw, setItem: (_, v) => { raw = v; } } });
  try {
    const state = loadState();
    assert.deepEqual(state.transfers, {});
    state.transfers['linear-context'] = { values: ['36', ''], choice: null, explanation: '尚在计算', checked: false, updatedAt: '2026-10-31T00:00:00.000Z' };
    assert.equal(saveState(state), true);
    assert.deepEqual(loadState(), state);
    raw = JSON.stringify({ ...state, transfers: { 'linear-context': { values: [false, '2'], choice: 100, explanation: {}, checked: 'yes', updatedAt: 'invalid' }, 'bad id': {}, invalid: null } });
    assert.deepEqual(loadState().transfers, { 'linear-context': { values: ['', '2'], choice: null, explanation: '', checked: false } });
    assert.deepEqual(loadState().notes, { 'math/derivative': '保留' });
    const one = createDefaultState(), two = createDefaultState();
    one.transfers.a = {};
    assert.deepEqual(two.transfers, {});
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});
