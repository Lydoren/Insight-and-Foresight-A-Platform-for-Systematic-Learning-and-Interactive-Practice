import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Import as ESM without requiring a package.json or any external dependency.
const source = await readFile(new URL('../src/labs/simulations.js', import.meta.url), 'utf8');
const { derivativeSlope, vectorSum, transformPoint, binarySearchSteps, sortSteps, miniSVG, mountSimulation } =
  await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('x² secant slope agrees with the difference quotient, including negative h', () => {
  for (const a of [-3, 0, 1, 2.5]) for (const h of [-2, -0.25, 0.25, 2]) {
    assert.ok(Math.abs(derivativeSlope(a, h) - ((a + h) ** 2 - a ** 2) / h) < 1e-10);
  }
});
test('h=0 is explicitly the continuous limit; small h avoids subtractive cancellation', () => {
  assert.equal(derivativeSlope(1, 0), 2);
  assert.equal(derivativeSlope(-3, 0), -6);
  assert.ok(Math.abs(derivativeSlope(1, 1e-10) - 2) < 1.1e-10);
  assert.throws(() => derivativeSlope(1, NaN), TypeError);
  assert.throws(() => derivativeSlope(Infinity, 1), TypeError);
  assert.throws(() => derivativeSlope('1', 1), TypeError);
});
test('vector addition supports cancellation and does not mutate its arguments', () => {
  const a = Object.freeze([2, -3]); const b = Object.freeze([-2, 3]);
  assert.deepEqual(vectorSum(a, b), [0, 0]);
  assert.deepEqual(vectorSum([1.5, 0], [0.5, -2]), [2, -2]);
  assert.throws(() => vectorSum([1], [1, 2]), TypeError);
  assert.throws(() => vectorSum([1, 2], [Infinity, 2]), TypeError);
});
test('matrix transformation follows row-by-column multiplication', () => {
  assert.deepEqual(transformPoint([[1, 0], [0, 1]], [3, -2]), [3, -2]);
  assert.deepEqual(transformPoint([[0, -1], [1, 0]], [1, 2]), [-2, 1]);
  assert.deepEqual(transformPoint([[1, 2], [0, 1]], [2, 3]), [8, 3]);
  assert.deepEqual(transformPoint([[1, 1], [2, 2]], [1, -1]), [0, 0]);
  assert.deepEqual(transformPoint([[0, 0], [0, 0]], [1, 1]), [0, 0]);
  assert.throws(() => transformPoint([[1, 2]], [1, 1]), TypeError);
  assert.throws(() => transformPoint([[1, 2], [3]], [1, 1]), TypeError);
  assert.throws(() => transformPoint([[1, 2], [3, 4]], [1, NaN]), TypeError);
});

const ordered = Object.freeze([3, 8, 12, 17, 23, 31, 42, 56]);
test('binary search finds every position and records valid shrinking intervals', () => {
  for (const target of ordered) {
    const steps = binarySearchSteps(ordered, target); const last = steps.at(-1);
    assert.equal(steps[0].comparisons, 0); assert.equal(steps[0].mid, null);
    assert.equal(last.done, true); assert.equal(last.found, true);
    assert.equal(ordered[last.index], target);
    let previousWidth = ordered.length + 1;
    for (const step of steps.slice(1)) {
      assert.ok(step.mid >= step.low && step.mid <= step.high);
      assert.ok(step.high - step.low + 1 < previousWidth);
      assert.equal(step.mid, Math.floor((step.low + step.high) / 2));
      previousWidth = step.high - step.low + 1;
    }
    assert.equal(last.comparisons, steps.length - 1);
  }
});
test('binary search reports missing targets without inventing a found index', () => {
  for (const target of [-100, 0, 13, 22, 99]) {
    const last = binarySearchSteps(ordered, target).at(-1);
    assert.equal(last.done, true); assert.equal(last.found, false); assert.equal(last.index, null);
    assert.ok(last.low > last.high);
  }
  assert.equal(binarySearchSteps([], 1)[0].done, true);
  assert.equal(binarySearchSteps([5], 5).at(-1).index, 0);
  const repeated = binarySearchSteps([2, 2, 2], 2).at(-1);
  assert.equal(repeated.found, true); assert.equal(repeated.array[repeated.index], 2);
  assert.throws(() => binarySearchSteps([2, 1], 2), RangeError);
  assert.throws(() => binarySearchSteps([1, 2], NaN), TypeError);
});
test('binary history arrays are independent of each other and the input', () => {
  const input = [1, 2, 3]; const steps = binarySearchSteps(input, 3);
  steps[0].array[0] = 99;
  assert.equal(input[0], 1); assert.equal(steps[1].array[0], 1);
});

for (const algorithm of ['bubble', 'selection']) {
  test(`${algorithm}: sorting handles empty, repeated, negative and already ordered values`, () => {
    const examples = [[], [1], [1, 2, 3], [3, 2, 1], [2, 2, 2], [-2, 4, 0, -2], [1.5, -0.5, 0.2]];
    // Exhaustively check all arrays of lengths 0..5 over {-1,0,1}.
    for (let length = 0; length <= 5; length += 1) {
      for (let code = 0; code < 3 ** length; code += 1) {
        let n = code; const row = [];
        for (let i = 0; i < length; i += 1) { row.push(n % 3 - 1); n = Math.floor(n / 3); }
        examples.push(row);
      }
    }
    for (const input of examples) {
      const original = [...input]; const steps = sortSteps(input, algorithm); const last = steps.at(-1);
      assert.deepEqual(last.array, [...input].sort((a, b) => a - b));
      assert.deepEqual(input, original); assert.equal(last.done, true);
      assert.equal(last.comparisons, steps.filter((step) => step.action === 'compare').length);
      assert.equal(last.swaps, steps.filter((step) => step.action === 'swap').length);
      for (const step of steps) assert.deepEqual([...step.array].sort((a, b) => a - b), last.array);
    }
  });
}
test('comparison and swap totals match manually verifiable examples', () => {
  const bubble = sortSteps([3, 2, 1], 'bubble').at(-1);
  const selection = sortSteps([3, 2, 1], 'selection').at(-1);
  assert.equal(bubble.comparisons, 3); assert.equal(bubble.swaps, 3);
  assert.equal(selection.comparisons, 3); assert.equal(selection.swaps, 1);
  assert.equal(sortSteps([1, 2, 3], 'bubble').at(-1).comparisons, 2);
  assert.throws(() => sortSteps([1], 'quick'), RangeError);
  assert.throws(() => sortSteps([NaN]), TypeError);
});
test('sorting snapshots cannot modify another step or the input', () => {
  const original = [4, 3, 2, 1]; const steps = sortSteps(original);
  steps[1].array[0] = 99; steps[1].active.push(999); steps[1].sortedIndices.push(999);
  assert.deepEqual(original, [4, 3, 2, 1]);
  assert.equal(steps[2].array.includes(99), false);
  assert.equal(steps[2].active.includes(999), false);
  assert.equal(steps[2].sortedIndices.includes(999), false);
});
test('all six course icons are standalone accessible SVG strings', () => {
  for (const type of ['derivative', 'vector', 'function', 'matrix', 'binary', 'sort']) {
    const svg = miniSVG(type);
    assert.match(svg, /^<svg /); assert.match(svg, /viewBox=/); assert.match(svg, /role="img"/); assert.match(svg, /aria-label=/);
    assert.equal(svg.includes('<script'), false);
    assert.equal(svg.includes('http://') && !svg.includes('xmlns="http://www.w3.org/2000/svg"'), false);
  }
});

// Minimal DOM doubles test callback/timer ownership only, not browser rendering.
function fakeDOM() {
  const selectors = new Map(); const listeners = new Map();
  const root = {
    innerHTML: '', removed: false, className: '', setAttribute() {},
    addEventListener(event, fn) { listeners.set(event, fn); },
    removeEventListener(event, fn) { if (listeners.get(event) === fn) listeners.delete(event); },
    querySelector(selector) {
      if (!selectors.has(selector)) selectors.set(selector, { innerHTML: '', textContent: '', disabled: false, value: '23', setAttribute() {} });
      return selectors.get(selector);
    },
    remove() { this.removed = true; },
  };
  const host = { replaceChildren(child) { this.child = child; } };
  return { root, host, selectors, listeners, document: { createElement() { return root; } },
    click(action) { listeners.get('click')?.({ target: { closest: () => ({ dataset: { action } }) } }); } };
}
test('mount cleanup cancels playback, removes listeners, and is safe to call twice', () => {
  const dom = fakeDOM(); const oldDocument = globalThis.document; const oldSet = globalThis.setInterval; const oldClear = globalThis.clearInterval;
  const timers = new Map(); let nextTimer = 0;
  globalThis.document = dom.document;
  globalThis.setInterval = (fn) => { timers.set(++nextTimer, fn); return nextTimer; };
  globalThis.clearInterval = (id) => timers.delete(id);
  try {
    const cleanup = mountSimulation(dom.host, 'binary');
    dom.click('play'); assert.equal(timers.size, 1);
    dom.click('play'); assert.equal(timers.size, 0);
    dom.click('play'); assert.equal(timers.size, 1);
    cleanup(); cleanup();
    assert.equal(timers.size, 0); assert.equal(dom.listeners.size, 0); assert.equal(dom.root.removed, true);
  } finally { globalThis.document = oldDocument; globalThis.setInterval = oldSet; globalThis.clearInterval = oldClear; }
});
test('save callback captures current mathematical parameters and calculated result', async () => {
  const dom = fakeDOM(); const oldDocument = globalThis.document; const records = [];
  globalThis.document = dom.document;
  try {
    const cleanup = mountSimulation(dom.host, 'derivative', { onSave: (record) => records.push(record) });
    dom.listeners.get('input')({ target: { dataset: { parameter: 'h' }, value: '0' } });
    dom.click('save'); await Promise.resolve();
    assert.deepEqual(records[0].parameters, { h: 0, a: 1 });
    assert.equal(records[0].result.secantSlope, null); assert.equal(records[0].result.tangentSlope, 2); assert.equal(records[0].result.isLimit, true);
    cleanup();
  } finally { globalThis.document = oldDocument; }
});
test('saving midway through an algorithm does not claim completion', async () => {
  const dom = fakeDOM(); const oldDocument = globalThis.document; const records = [];
  globalThis.document = dom.document;
  try {
    const cleanup = mountSimulation(dom.host, 'sort', { onSave: (record) => records.push(record) });
    dom.click('next'); dom.click('save'); await Promise.resolve();
    assert.equal(records[0].result.step, 1); assert.equal(records[0].result.completed, false);
    assert.equal(records[0].result.comparisons, 1); assert.equal(records[0].parameters.algorithm, 'bubble');
    cleanup();
  } finally { globalThis.document = oldDocument; }
});
test('matrix SVG keeps horizontal and vertical units equal', () => {
  const dom = fakeDOM(); const oldDocument = globalThis.document;
  globalThis.document = dom.document;
  try {
    const cleanup = mountSimulation(dom.host, 'matrix');
    const svg = dom.root.querySelector('.simulation-canvas').innerHTML;
    const points = svg.match(/<polygon points="([^"]+)"/)[1].split(' ').map((p) => p.split(',').map(Number));
    const width = Math.abs(points[1][0] - points[0][0]);
    const height = Math.abs(points[2][1] - points[1][1]);
    assert.ok(Math.abs(width - height) < 0.002);
    assert.equal(svg.includes('NaN'), false);
    cleanup();
  } finally { globalThis.document = oldDocument; }
});
test('failed save shows an error and allows retry, rather than claiming success', async () => {
  const dom = fakeDOM(); const oldDocument = globalThis.document;
  globalThis.document = dom.document;
  try {
    const cleanup = mountSimulation(dom.host, 'vector', { onSave: () => { throw new Error('Storage full'); } });
    dom.click('save'); await Promise.resolve();
    assert.match(dom.root.querySelector('.simulation-save-status').textContent, /未能保存/);
    assert.equal(dom.root.querySelector('[data-action="save"]').disabled, false);
    cleanup();
  } finally { globalThis.document = oldDocument; }
});
test('a false save result reports failure; a successful retry reports saved', async () => {
  const dom = fakeDOM(); const oldDocument = globalThis.document; let succeeds = false;
  globalThis.document = dom.document;
  try {
    const cleanup = mountSimulation(dom.host, 'vector', { onSave: () => succeeds });
    dom.click('save'); await Promise.resolve();
    assert.match(dom.root.querySelector('.simulation-save-status').textContent, /未能保存/);
    assert.equal(dom.root.querySelector('[data-action="save"]').disabled, false);
    succeeds = true;
    dom.click('save'); await Promise.resolve();
    assert.equal(dom.root.querySelector('.simulation-save-status').textContent, '实验记录已保存。');
    assert.equal(dom.root.querySelector('[data-action="save"]').disabled, false);
    cleanup();
  } finally { globalThis.document = oldDocument; }
});
