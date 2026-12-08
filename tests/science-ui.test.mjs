import test from 'node:test';
import assert from 'node:assert/strict';
import { mountScience, scienceMiniSVG } from '../src/labs/science.js';
import { mountSimulation, miniSVG, labDefinitions } from '../src/labs/index.js';

// Small DOM double: verifies bindings/state/cleanup, not visual rendering.
function fixture() {
  const selectors = new Map(); const listeners = new Map();
  const root = {
    className: '', innerHTML: '', removed: false, setAttribute() {},
    addEventListener(name, fn) { listeners.set(name, fn); },
    removeEventListener(name, fn) { if (listeners.get(name) === fn) listeners.delete(name); },
    querySelector(selector) {
      if (!selectors.has(selector)) selectors.set(selector, {
        innerHTML: '', textContent: '', value: '', disabled: false, attributes: {},
        setAttribute(name, value) { this.attributes[name] = value; },
        matches(value) { return selector === value; },
      });
      return selectors.get(selector);
    },
    remove() { this.removed = true; },
  };
  let created = 0;
  const host = { replaceChildren(child) { this.child = child; }, append() {}, querySelector(selector) { return root.querySelector(selector); } };
  return {
    host, root, listeners, document: { createElement() { return created++ === 0 ? root : { append() {}, dataset: {}, remove() {} }; } },
    click(action) { listeners.get('click')?.({ target: { closest: () => ({ dataset: { action } }) } }); },
    input(key, value) { listeners.get('input')?.({ target: { dataset: { parameter: key }, value: String(value), matches: () => false } }); },
    data(value) { const input = root.querySelector('[data-dataset]'); input.value = value; listeners.get('input')?.({ target: input }); },
  };
}

test('all new labs mount accessible SVG, save the current result and clean listeners', async () => {
  const original = globalThis.document;
  try {
    for (const type of ['motion', 'pendulum', 'circuit', 'regression', 'sampling']) {
      const dom = fixture(); globalThis.document = dom.document; const records = [];
      const cleanup = mountScience(dom.host, type, { onSave: (record) => records.push(record) });
      assert.match(dom.root.className, /simulation science/);
      assert.match(dom.root.querySelector('.science-visual').innerHTML, /role="img"/);
      assert.equal(dom.root.querySelector('.science-visual').innerHTML.includes('NaN'), false);
      dom.click('save'); await Promise.resolve();
      assert.equal(records.length, 1); assert.equal(records[0].type, type);
      assert.equal(dom.root.querySelector('.science-save-status').textContent, '实验记录已保存。');
      cleanup(); cleanup(); assert.equal(dom.listeners.size, 0); assert.equal(dom.root.removed, true);
    }
  } finally { globalThis.document = original; }
});

test('motion sliders change actual calculated position/velocity and reset restores parameters', async () => {
  const original = globalThis.document; const dom = fixture(); globalThis.document = dom.document; const records = [];
  try {
    const cleanup = mountScience(dom.host, 'motion', { onSave: (record) => records.push(record) });
    dom.input('initialVelocity', 2); dom.input('acceleration', 1); dom.input('time', 3);
    dom.click('save'); await Promise.resolve();
    assert.equal(records[0].result.position, 10.5); assert.equal(records[0].result.velocity, 5);
    dom.click('reset'); dom.click('save'); await Promise.resolve();
    assert.equal(records[1].parameters.time, 4); assert.equal(records[1].parameters.initialVelocity, 1);
    cleanup();
  } finally { globalThis.document = original; }
});

test('changing circuit wiring computes the actual parallel current', async () => {
  const original = globalThis.document; const dom = fixture(); globalThis.document = dom.document; const records = [];
  try {
    const cleanup = mountScience(dom.host, 'circuit', { onSave: (record) => records.push(record) });
    dom.listeners.get('change')({ target: { value: 'parallel', matches: (selector) => selector === '[data-connection]' } });
    dom.click('save'); await Promise.resolve();
    assert.ok(Math.abs(records[0].result.totalCurrent - 1.8) < 1e-12);
    assert.deepEqual(records[0].result.branchCurrents, [1.2, 0.6]);
    cleanup();
  } finally { globalThis.document = original; }
});

test('regression applies edited CSV; invalid or unapplied drafts cannot create false records', async () => {
  const original = globalThis.document; const dom = fixture(); globalThis.document = dom.document; const records = [];
  try {
    const cleanup = mountScience(dom.host, 'regression', { onSave: (record) => records.push(record) });
    dom.data('x,y\n0,1\n1,3\n2,5'); dom.click('save'); await Promise.resolve();
    assert.equal(records.length, 0);
    dom.click('apply'); dom.click('save'); await Promise.resolve();
    assert.equal(records[0].result.slope, 2); assert.equal(records[0].result.intercept, 1); assert.equal(records[0].result.rSquared, 1);
    assert.equal('points' in records[0].parameters, false); assert.equal('fittedValues' in records[0].result, false);
    const priorVisual = dom.root.querySelector('.science-visual').innerHTML;
    dom.data('x,y\n1,2\n1,3'); dom.click('apply'); dom.click('save'); await Promise.resolve();
    assert.equal(records.length, 1); assert.match(dom.root.querySelector('.science-error').textContent, /x/);
    assert.equal(dom.root.querySelector('.science-visual').innerHTML, priorVisual);
    dom.click('reset'); assert.equal(dom.root.querySelector('[data-action="save"]').disabled, false);
    cleanup();
  } finally { globalThis.document = original; }
});

test('sampling keeps singleton sample deviation undefined and rejects invalid text', async () => {
  const original = globalThis.document; const dom = fixture(); globalThis.document = dom.document; const records = [];
  try {
    const cleanup = mountScience(dom.host, 'sampling', { onSave: (record) => records.push(record) });
    dom.data('5'); dom.click('apply'); dom.click('save'); await Promise.resolve();
    assert.equal(records[0].result.mean, 5); assert.equal(records[0].result.sampleStdDev, null);
    dom.data('2, oops, 4'); dom.click('apply'); dom.click('save'); await Promise.resolve();
    assert.equal(records.length, 1); assert.match(dom.root.querySelector('.science-error').textContent, /有限数值/);
    cleanup();
  } finally { globalThis.document = original; }
});

test('playback owns one timer and cleanup removes it even after a pause/resume', () => {
  const originalDocument = globalThis.document; const originalSet = globalThis.setInterval; const originalClear = globalThis.clearInterval;
  const timers = new Map(); let next = 0; const dom = fixture(); globalThis.document = dom.document;
  globalThis.setInterval = (fn) => { timers.set(++next, fn); return next; };
  globalThis.clearInterval = (id) => timers.delete(id);
  try {
    const cleanup = mountScience(dom.host, 'pendulum');
    dom.click('play'); assert.equal(timers.size, 1); [...timers.values()][0]();
    assert.equal(dom.root.querySelector('[data-parameter="time"]').value, 0.1);
    dom.click('play'); assert.equal(timers.size, 0); dom.click('play'); assert.equal(timers.size, 1);
    cleanup(); assert.equal(timers.size, 0); assert.equal(dom.listeners.size, 0);
  } finally { globalThis.document = originalDocument; globalThis.setInterval = originalSet; globalThis.clearInterval = originalClear; }
});

test('a false save result reports failure and permits retry', async () => {
  const original = globalThis.document; const dom = fixture(); globalThis.document = dom.document; let success = false;
  try {
    const cleanup = mountScience(dom.host, 'motion', { onSave: () => success });
    dom.click('save'); await Promise.resolve();
    assert.match(dom.root.querySelector('.science-save-status').textContent, /未能保存/);
    assert.equal(dom.root.querySelector('[data-action="save"]').disabled, false);
    success = true; dom.click('save'); await Promise.resolve();
    assert.equal(dom.root.querySelector('.science-save-status').textContent, '实验记录已保存。'); cleanup();
  } finally { globalThis.document = original; }
});

test('unified lab entry dispatches registered experiments across subjects', () => {
  assert.equal(Object.keys(labDefinitions).length, 180);
  assert.equal(labDefinitions.gaussianElimination.subject, 'math');
  assert.match(miniSVG('gaussianElimination'), /elimination-shiji-mobile\.webp/u);
  assert.equal(labDefinitions.dependencyOrder.subject, 'cs');
  assert.match(miniSVG('dependencyOrder'), /series-dependencies\.webp/u);
  assert.equal(labDefinitions.terminalFiles.subject, 'cs');
  assert.match(miniSVG('terminalFiles'), /terminal-files-shiji-mobile\.webp/u);
  assert.equal(labDefinitions.reportSave.subject, 'cs');
  assert.match(miniSVG('reportSave'), /report-save-shiji-mobile.webp/u);
  assert.equal(labDefinitions.affine2D.subject, 'cs');
  assert.match(miniSVG('affine2D'), /点 P \(-1, 3\)，方向 v \(-4, 2\)/u);
  assert.equal(labDefinitions.cableEcho.subject, 'physics');
  assert.match(miniSVG('cableEcho'), /cable-echo-shiji-mobile\.webp/);
  assert.equal(labDefinitions.depthBuffer.subject, 'cs');
  assert.match(miniSVG('depthBuffer'), /两张交叠的三角面/u);
  assert.equal(labDefinitions.replicaRead.subject, 'cs');
  assert.match(miniSVG('replicaRead'), /同一提交对应进度不同的两份副本/u);
  assert.equal(labDefinitions.dnsCache.subject, 'cs');
  assert.match(miniSVG('dnsCache'), /权威记录与两份独立缓存/u);
  assert.equal(labDefinitions.gitMerge.subject, 'cs');
  assert.match(miniSVG('gitMerge'), /共同祖先 A/u);
  assert.equal(labDefinitions.derivative.subject, 'math'); assert.equal(labDefinitions.sort.subject, 'cs');
  assert.equal(labDefinitions.motion.subject, 'physics'); assert.equal(labDefinitions.regression.subject, 'data');
  assert.equal(labDefinitions.ruleInference.subject, 'cs');
  assert.match(miniSVG('ruleInference'), /aria-label="两个事实汇入同一条推理规则"/);
  assert.equal(labDefinitions.switchLearning.subject, 'cs');
  assert.match(miniSVG('switchLearning'), /aria-label="一台交换机连接四个端口"/);
  assert.equal(labDefinitions.virtualMemoryTrace.subject, 'cs');
  assert.match(miniSVG('virtualMemoryTrace'), /virtual-memory-observatory\.webp/);
  assert.equal(labDefinitions.compilerTrace.subject, 'cs');
  assert.match(miniSVG('compilerTrace'), /compiler-observatory\.webp/);
  assert.equal(labDefinitions.transactionReplay.subject, 'cs');
  assert.match(miniSVG('transactionReplay'), /transaction-observatory\.webp/);
  assert.equal(labDefinitions.sqlWorkbench.subject, 'cs');
  assert.match(miniSVG('sqlWorkbench'), /sql-observatory\.webp/);
  const original = globalThis.document;
  try {
    for (const type of ['derivative', 'motion']) {
      const dom = fixture(); globalThis.document = dom.document; const cleanup = mountSimulation(dom.host, type);
      assert.equal(typeof cleanup, 'function'); assert.ok(dom.listeners.size > 0); cleanup();
      assert.match(miniSVG(type), /<svg/);
    }
    for (const type of ['motion', 'pendulum', 'circuit', 'regression', 'sampling']) assert.match(scienceMiniSVG(type), /aria-label=/);
  } finally { globalThis.document = original; }
});

test('unknown and inherited-property experiment names are rejected before mounting', () => {
  const dom = fixture();
  assert.throws(() => mountScience(dom.host, 'constructor'), RangeError);
  assert.throws(() => mountScience(dom.host, 'missing'), RangeError);
  assert.equal(dom.host.child, undefined);
});
