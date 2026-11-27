import test from 'node:test';
import assert from 'node:assert/strict';
import { workedSteps, handleLessonInteraction } from '../src/components/worked-steps.js';
import { courses } from '../src/content/index.js';

// A narrow DOM fixture exercises the existing delegated click handler.
function fixture(key, count = 3) {
  let focused = null;
  const element = (data = {}) => ({
    dataset: data, value: '', textContent: '', hidden: false, disabled: false,
    attributes: {},
    focus() { focused = this; },
    setAttribute(k, v) { this.attributes[k] = v; },
    removeAttribute(k) { delete this.attributes[k]; },
    classList: { toggle() {} },
  });
  const selectors = [
    '[data-worked-stage]', '[data-worked-intro]', '[data-worked-recall]',
    '[data-worked-original]', '[data-worked-full]', '[data-worked-reflection-panel]',
    '[data-worked-prediction]', '[data-worked-reflection]', '.worked-feedback', 'output',
  ];
  const nodes = Object.fromEntries(selectors.map(s => [s, element()]));
  nodes['[data-worked-stage]'].hidden = true;
  nodes['[data-worked-reflection-panel]'].hidden = true;
  const items = Array.from({ length: count }, () => element());
  const sequence = {
    dataset: { workedKey: key, step: '0', workedPredict: 'true' },
    querySelector: s => nodes[s],
    querySelectorAll: s => s === '.worked-step-list > li' ? items : [],
  };
  const makeControl = (kind, value) => {
    const control = element({ [kind]: value });
    control.closest = selector => selector === '[data-worked-key]' ? sequence
      : selector === '[data-worked-action]' && kind === 'workedAction' ? control
        : selector === '[data-worked-move]' && kind === 'workedMove' ? control : null;
    return control;
  };
  const next = makeControl('workedMove', '1'), previous = makeControl('workedMove', '-1');
  nodes['[data-worked-move="1"]'] = next;
  nodes['[data-worked-move="-1"]'] = previous;
  return {
    nodes, items, sequence, next, previous,
    action: name => handleLessonInteraction({ target: makeControl('workedAction', name) }),
    move: direction => handleLessonInteraction({ target: direction === 1 ? next : previous }),
    focused: () => focused,
  };
}

test('预测先于例题推导，课程四科使用自己的判断提示与真实步骤', () => {
  const hints = { math: '成立所需的条件', cs: '执行结果或状态变化', physics: '单位与假设', data: '数据条件' };
  for (const [subject, hint] of Object.entries(hints)) {
    const chapter = courses.find(c => c.subject === subject).chapters.find(ch => ch.depth?.steps.length);
    const html = workedSteps('subject-prediction-' + subject, chapter.depth.steps, { subject, predict: true });
    assert.ok(html.includes(hint));
    assert.match(html, /data-worked-stage hidden/);
    assert.match(html, /data-worked-full hidden/);
    assert.match(html, /data-worked-reflection-panel hidden/);
    assert.match(html, /直接看推导/);
    assert.match(html, /不计入课程完成/);
  }
});

test('空预测保留输入焦点；记录预测后逐步核对，到末步才显示对照', () => {
  const key = 'prediction-flow', dom = fixture(key);
  dom.action('start');
  assert.equal(dom.nodes['[data-worked-stage]'].hidden, true);
  assert.equal(dom.focused(), dom.nodes['[data-worked-prediction]']);
  dom.nodes['[data-worked-prediction]'].value = '根落在 [1, 1.5]，要保留异号区间。';
  dom.action('start');
  assert.equal(dom.nodes['[data-worked-intro]'].hidden, true);
  assert.equal(dom.nodes['[data-worked-stage]'].hidden, false);
  assert.equal(dom.focused(), dom.next);
  assert.equal(dom.nodes['[data-worked-original]'].textContent, dom.nodes['[data-worked-prediction]'].value);
  dom.move(1);
  assert.equal(dom.sequence.dataset.step, 1);
  assert.equal(dom.nodes['[data-worked-reflection-panel]'].hidden, true);
  dom.move(1);
  assert.equal(dom.nodes['[data-worked-reflection-panel]'].hidden, false);
  assert.equal(dom.nodes['[data-worked-full]'].hidden, false);
  assert.equal(dom.next.disabled, true);
  assert.equal(dom.items[2].attributes['aria-current'], 'step');
  dom.action('reflect');
  assert.equal(dom.focused(), dom.nodes['[data-worked-reflection]']);
  dom.nodes['[data-worked-reflection]'].value = '需要重新计算中点，不能只检查上一次结果。';
  dom.action('reflect');
  const html = workedSteps(key, ['列式', '计算', '解释'], { predict: true });
  assert.match(html, /本次对照已记录/);
  assert.match(html, /需要重新计算中点/);
  assert.match(html, /data-step="2"/);
  const other = workedSteps('prediction-another-chapter', ['另一个例题'], { predict: true });
  assert.doesNotMatch(other, /需要重新计算中点/);
  assert.match(other, /data-worked-stage hidden/);
});

test('直接阅读与单步例题均可使用，重做不沿用已核对状态', () => {
  const key = 'prediction-single', dom = fixture(key, 1);
  dom.action('skip');
  assert.equal(dom.nodes['[data-worked-reflection-panel]'].hidden, false);
  assert.equal(dom.nodes['[data-worked-recall]'].hidden, true);
  assert.equal(dom.focused(), dom.nodes['[data-worked-reflection]']);
  dom.nodes['[data-worked-reflection]'].value = '量纲需要一致。';
  dom.action('reflect');
  dom.action('restart');
  assert.equal(dom.nodes['[data-worked-stage]'].hidden, true);
  assert.equal(dom.nodes['[data-worked-reflection-panel]'].hidden, true);
  assert.doesNotMatch(workedSteps(key, ['核对单位'], { predict: true }), /本次对照已记录/);
});

test('再次渲染会转义用户预测，不能把笔记当作 HTML 执行', () => {
  const key = 'prediction-escape', dom = fixture(key);
  dom.nodes['[data-worked-prediction]'].value = '<img src=x onerror=alert(1)>';
  dom.action('start');
  const html = workedSteps(key, ['第一步', '第二步', '第三步'], { predict: true });
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!html.includes('<img src=x'));
});

test('课程仍读取既有完成状态与笔记，预测交互不覆写持久学习记录', async () => {
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const lessonKey = 'math-numerical/numerical-integral';
  let persisted = JSON.stringify({ version: 1, completed: [lessonKey], notes: { [lessonKey]: '先检查分割宽度' } });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => persisted, setItem: (_, value) => { persisted = value; } } });
  try {
    const { lesson } = await import('../src/pages/learning.js');
    const { view } = await import('../src/core/context.js');
    view.noteTab = true;
    const html = lesson('math-numerical', 'numerical-integral');
    assert.match(html, /已完成本节/);
    assert.match(html, /先检查分割宽度/);
    assert.match(html, /aria-current="page"/);
    assert.match(html, /data-worked-predict="true"/);
    const before = persisted, dom = fixture('progress-compatibility');
    dom.nodes['[data-worked-prediction]'].value = '面积约为3';
    dom.action('start'); dom.move(1); dom.move(1);
    dom.nodes['[data-worked-reflection]'].value = '对照精确积分检查高估。';
    dom.action('reflect');
    assert.equal(persisted, before);
    assert.deepEqual(JSON.parse(persisted).completed, [lessonKey]);
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument); else delete globalThis.document;
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage); else delete globalThis.localStorage;
  }
});
