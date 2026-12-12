import assert from 'node:assert/strict';
import test from 'node:test';
import {
  arrayAddressDefinition, arrayAddressPage, arrayAddressThumbnail, mountArrayAddress,
} from '../src/labs/array-address-ui.js';
import {
  arrayAddressDefault, arrayAddressCodingCase, readArrayAddressReplay,
} from '../src/labs/array-address-model.js';

function mount(session) {
  const elements = new Map();
  const handlers = new Map();
  const get = selector => {
    if (!elements.has(selector)) elements.set(selector, {
      firstElementChild: {},
      get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); },
      setAttribute(key, value) { this[key] = value; },
      removeAttribute(key) { delete this[key]; },
      hasAttribute(key) { return selector.startsWith('[' + key + '='); },
    });
    return elements.get(selector);
  };
  const root = {
    dataset: {}, querySelector: get,
    addEventListener(type, listener) { handlers.set(type, listener); },
    removeEventListener(type) { handlers.delete(type); },
    remove() { assert.equal(handlers.size, 0); },
  };
  let saved;
  const dispose = mountArrayAddress({ firstElementChild: root }, { session, onSuspend: value => { saved = value; } });
  return {
    get frame() { return get('[data-aa-frame]').innerHTML; },
    get step() { return Number(root.dataset.aaStep); },
    get replay() { return readArrayAddressReplay(get('[data-aa-replay]').href?.split('/').at(-1)); },
    get coding() { return arrayAddressCodingCase(get('[data-aa-code]').href?.split('/').at(-1)); },
    press(name) {
      const button = get('[data-aa-action="' + name + '"]');
      button.dataset = { aaAction: name };
      handlers.get('click')({ target: { closest: () => button } });
    },
    edit(name, value) {
      const target = get('[data-aa-input="' + name + '"]');
      target.value = value;
      handlers.get('input')({ target });
    },
    finish() { dispose(); return saved; },
  };
}

test('默认寻址突出 a[2] 的四个字节，支持直接编辑、越界与恢复', () => {
  assert.equal(arrayAddressDefinition.subject, 'cs');
  assert.match(arrayAddressThumbnail(), /lab-observe\.webp/);
  assert.match(arrayAddressPage('来源', '关联'), /data-lab="arrayAddress".*simulation-host.*来源.*关联/);
  const lab = mount();
  assert.match(lab.frame, /data-aa-cell="2" aria-pressed="true"/);
  assert.match(lab.frame, /108–<wbr>111/);
  assert.deepEqual(lab.coding.expected, [108]);
  lab.press('previous');
  assert.deepEqual(lab.coding.expected, [104]);
  lab.press('next');
  lab.press('bounds');
  assert.deepEqual(lab.coding.expected, [null]);
  assert.match(lab.frame, /a\[4\] 越界/);
  assert.doesNotMatch(lab.frame, /aria-pressed="true"|data-aa-equation/);
  lab.press('bounds');
  assert.deepEqual(lab.coding.expected, [112]);
  lab.edit('width', 0);
  assert.equal(lab.replay, null);
  assert.equal(lab.coding, null);
  lab.edit('width', 1);
  assert.deepEqual(lab.coding.expected, [103]);
  assert.deepEqual(lab.finish(), lab.replay);
});

test('回放按请求次序处理重复与越界，保留第零步及代码返回位置', () => {
  const session = { parameters: { config: arrayAddressDefault }, step: 0 };
  const lab = mount(session);
  assert.deepEqual(lab.replay, session);
  assert.match(lab.frame, /尚未处理/);
  for (const [i, index] of arrayAddressDefault.indices.entries()) {
    lab.press('next');
    assert.equal(lab.step, i + 1);
    assert.equal(lab.replay.step, i + 1);
    assert.deepEqual(lab.coding.input, arrayAddressDefault);
    assert.deepEqual(lab.coding.expected, [100, 112, null, null, 112]);
    assert.deepEqual(readArrayAddressReplay(lab.coding.replay.href.split('/').at(-1)), lab.replay);
    assert.ok(lab.frame.includes(index < 0 || index >= 4 ? 'a[' + index + '] 越界'
      : 'data-aa-cell="' + index + '" aria-pressed="true"'));
  }
  lab.press('previous');
  lab.edit('index', 1);
  assert.deepEqual(lab.coding.input.indices, [0, 3, 4, 1, 3]);
  lab.press('reset');
  assert.deepEqual(lab.finish(), session);
});

test('百万项数组只画相邻四格，空请求与空数组都不生成虚假结果', () => {
  const input = { base: 1000000, length: 1000000, width: 64, indices: [999999] };
  const lab = mount({ parameters: { config: input }, step: 1 });
  assert.equal(lab.frame.match(/data-aa-cell=/g).length, 4);
  assert.match(lab.frame, /64999936–<wbr>64999999/);
  assert.deepEqual(lab.finish().parameters.config, input);
  const empty = mount({ parameters: { config: { ...input, length: 0, indices: [] } }, step: 0 });
  assert.deepEqual(empty.coding.expected, []);
  assert.doesNotMatch(empty.frame, /data-aa-cell=|data-aa-equation/);
  empty.edit('index', 0);
  assert.deepEqual(empty.coding.expected, [null]);
  assert.equal(empty.finish().step, 1);
});
