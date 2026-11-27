import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { courseAssignments } from '../src/content/course-assignments.js';
import { courses } from '../src/content/index.js';
import { renderCourseAssignment, courseAssignmentSection } from '../src/components/course-assignment.js';
import { normalizeWorksheets, worksheetRecord, updateWorksheet, checkWorksheet, evaluateWorksheet, workbookProgress, buildWorkbookReport, parseQuantity, parseWorkbookList, WORKBOOK_EVIDENCE_LIMIT } from '../src/tools/assignment-workbook.js';
import { createDefaultState, loadState, saveState, exportJSON } from '../src/core/storage.js';

// Learner submissions, independently reconstructed from the given tasks.
// No expected-value metadata is read to generate these inputs.
const submissions = {
  'heat-record/substitution': { lower: '1', upper: '4', factor: '2', energy: '90 J' },
  'heat-record/tail': { total: '120 J', tail: '30 J', stop: '2760 s', counter: 'diverges' },
  'heat-record/remainder': { linear: '90.75 J', curvature: '.9375', bound: '.01875 J', exact: '90.7317 J', tail: '29.2683 J', interval: 'recheck' },
  'offline-package/collision': { accepted: '5,9,13,2,6', comparisons: '0,1,1,2,0,1', bucket1: '5 9 13', bucket2: '2 6' },
  'offline-package/amortized': { capacities: '1,2,4,4,8', copies: '0,1,2,0,4', total: '12', average: '2.4', peak: '5' },
  'offline-package/subset': { selection: '6,13', reachable: '11 10 9 8 7 6 5 4 3 2 0', direction: 'descending' },
  'length-report/repeat': { mean: '1 cm', s: '.163 mm', meanU: '82 μm', offset: 'unchanged' },
  'length-report/calibrate': { slope: '1.02', offset: '200 um', length: '0.009608 m', residual: '+0.098 mm' },
  'length-report/uncertainty': { repeatU: '.080 mm', combined: '.09 mm', reportedLength: '9.61 mm', combined16: '.057 mm', meaning: 'standard' },
  'service-interval/missingness': { observedMean: '6.667 min', groupEstimate: '450 s', lower: '2.5 min', upper: '.25 h' },
  'service-interval/split': { training: 'r6，r1，r5，r2', validation: 'R8 R4 R7', quarantine: 'R3', median: '4', leakedMedian: '9' },
  'service-interval/calibration-size': { rank90: '9', width90: '144 s', lower90: '5.6 min', upper90: '10.4 min', finite95: 'unbounded', minimum95: '19' },
};
const getStep = key => {
  const [a, s] = key.split('/');
  return courseAssignments.find(x => x.id === a)?.steps.find(x => x.id === s);
};
const evaluate = (key, values = submissions[key], evidence = '') => {
  const [a, s] = key.split('/');
  return evaluateWorksheet(a, s, { values, evidence, checked: true });
};
const fieldResult = (key, id, value) => evaluate(key, { ...submissions[key], [id]: value }).fields.find(f => f.id === id);
function filledRecords() {
  return Object.fromEntries(Object.entries(submissions).map(([key, values]) => [key, { values: { ...values }, evidence: '我先列出条件，再计算并核对反例。', checked: true }]));
}

test('四份作业十二步有真实课程落点和独立填写字段，全部学习者样例可核对', () => {
  assert.equal(courseAssignments.length, 4);
  assert.equal(Object.keys(submissions).length, 12);
  for (const assignment of courseAssignments) {
    assert.equal(assignment.steps.length, 3);
    for (const step of assignment.steps) {
      const key = assignment.id + '/' + step.id;
      assert.ok(courses.find(c => c.id === step.courseId)?.chapters.some(h => h.id === step.chapterId));
      assert.ok(step.workbook.fields.length >= 3);
      assert.equal(new Set(step.workbook.fields.map(f => f.id)).size, step.workbook.fields.length);
      assert.deepEqual(Object.keys(submissions[key]).sort(), step.workbook.fields.map(f => f.id).sort());
      assert.equal(evaluate(key).allPassed, true, key + ': ' + JSON.stringify(evaluate(key).fields));
      assert.equal(evaluate(key).hasEvidence, false, '数值核对不代表已有依据');
    }
  }
});

test('物理量接受等价单位和题设舍入，拒绝缺单位、量纲错误与非有限数', () => {
  assert.equal(parseQuantity('1.2e-3 m', 'mm'), 1.2);
  assert.equal(parseQuantity('９０ 焦耳', 'J'), 90);
  assert.equal(parseQuantity('0.09 kJ', 'J'), 90);
  assert.equal(parseQuantity('2.5 min', 'min'), 2.5);
  for (const raw of ['', ' ', '0.09', 'NaN mm', 'Infinity mm', '1e999 mm', '0.09 kg', '1/2 mm', '9.61 mm extra']) {
    assert.equal(parseQuantity(raw, 'mm'), null, raw);
  }
  assert.equal(fieldResult('length-report/uncertainty', 'combined', '0.089 mm').status, 'pass');
  assert.equal(fieldResult('length-report/uncertainty', 'combined', '0.08 mm').status, 'retry');
  assert.equal(fieldResult('length-report/uncertainty', 'reportedLength', '0.961 cm').status, 'pass');
  assert.equal(fieldResult('length-report/uncertainty', 'reportedLength', '9.6 mm').status, 'retry');
  assert.equal(fieldResult('length-report/calibrate', 'residual', '-0.098 mm').status, 'retry');
});

test('数值不通过空白转零或局部解析，缺项与错误格式分别提示', () => {
  for (const raw of ['', ' ']) assert.equal(fieldResult('heat-record/substitution', 'lower', raw).status, 'missing');
  for (const raw of ['1abc', 'NaN', 'Infinity', '1/1', '0x1', '1e999']) {
    assert.equal(fieldResult('heat-record/substitution', 'lower', raw).status, 'invalid');
  }
  assert.equal(fieldResult('heat-record/substitution', 'lower', '0').status, 'retry');
  assert.equal(fieldResult('heat-record/substitution', 'lower', '1e0').status, 'pass');
  assert.equal(fieldResult('service-interval/calibration-size', 'finite95', '__proto__').status, 'invalid');
});

test('数学余项允许更宽但合法的导数界，误差界必须与学生所选M联算', () => {
  const key = 'heat-record/remainder';
  assert.equal(evaluate(key, { ...submissions[key], curvature: '1', bound: '.020 J' }).allPassed, true);
  assert.equal(evaluate(key, { ...submissions[key], curvature: '2', bound: '.040 J' }).allPassed, true);
  assert.equal(evaluate(key, { ...submissions[key], curvature: '.9', bound: '.018 J' }).allPassed, false);
  assert.equal(evaluate(key, { ...submissions[key], curvature: '1', bound: '.01875 J' }).allPassed, false);
  assert.equal(evaluate(key, { ...submissions[key], curvature: '', bound: '.020 J' }).allPassed, false);
});

test('枚举全部附件子集：所有合法11MB组合与顺序都接受，不只认参考示例', () => {
  const ids = ['5', '9', '13', '2', '6'], sizes = [2, 3, 4, 6, 7];
  let accepted = 0;
  for (let mask = 1; mask < 32; mask++) {
    const selected = ids.filter((_, i) => mask & (1 << i));
    const sum = sizes.reduce((total, size, i) => total + ((mask & (1 << i)) ? size : 0), 0);
    for (const list of [selected, selected.toReversed()]) {
      const result = fieldResult('offline-package/subset', 'selection', list.join(' '));
      assert.equal(result.status === 'pass', sum === 11, list.join(','));
    }
    if (sum === 11) accepted++;
  }
  assert.equal(accepted, 2);
  for (const list of ['5,5,6', '13,6,13', '999,13', '11', '-1,13,6']) {
    assert.notEqual(fieldResult('offline-package/subset', 'selection', list).status, 'pass');
  }
});

test('有序过程保留顺序，划分与可达集合按集合比较，重复和跨组记录不蒙混通过', () => {
  assert.deepEqual(parseWorkbookList('[r6，r1；r5 r2]'), ['R6', 'R1', 'R5', 'R2']);
  assert.equal(fieldResult('service-interval/split', 'training', 'R6\nR2\nR1\nR5').status, 'pass');
  for (const list of ['R1 R2 R5 R5', 'R1 R2 R3 R6', 'R1 R2 R5', 'R1 R2 R5 R6 R99']) {
    assert.equal(fieldResult('service-interval/split', 'training', list).status, 'retry');
  }
  assert.equal(fieldResult('offline-package/collision', 'accepted', '6 2 13 9 5').status, 'retry');
  assert.equal(fieldResult('offline-package/amortized', 'capacities', '1 2 4 4 8').status, 'pass');
  assert.equal(fieldResult('offline-package/subset', 'reachable', '0 2 3 4 5 6 7 8 9 10 11 11').status, 'retry');
});

test('重试反馈没有揭晓期望数值、数组或答案选项，自由依据不被自动打分', () => {
  const checks = [
    ['heat-record/substitution', 'energy', '45 J', '90'],
    ['heat-record/tail', 'stop', '6 min', '46'],
    ['length-report/calibrate', 'length', '10 mm', '9.607'],
    ['offline-package/subset', 'selection', '5 9', '13'],
    ['service-interval/calibration-size', 'minimum95', '9', '19'],
  ];
  for (const [key, id, value, solution] of checks) {
    const result = fieldResult(key, id, value);
    assert.equal(result.status, 'retry');
    assert.equal(result.message.includes(solution), false);
  }
  const correct = evaluate('heat-record/substitution', submissions['heat-record/substitution'], '故意写一段没有推导的文字');
  assert.equal(correct.allPassed, true);
  assert.equal(correct.hasEvidence, true);
  assert.equal(Object.hasOwn(correct, 'evidenceCorrect'), false);
});

test('草稿跨三章保留，修改答案撤销旧核对，修改依据不伪造或撤销数值判断', () => {
  let worksheets = {};
  for (const key of ['heat-record/substitution', 'heat-record/tail', 'heat-record/remainder']) {
    const [assignmentId, stepId] = key.split('/');
    for (const [id, value] of Object.entries(submissions[key])) worksheets = updateWorksheet(worksheets, assignmentId, stepId, id, value, '2026-11-24T08:00:00Z');
    worksheets = updateWorksheet(worksheets, assignmentId, stepId, 'evidence', '依据：' + stepId);
    worksheets = checkWorksheet(worksheets, assignmentId, stepId);
  }
  assert.ok(workbookProgress('heat-record', worksheets).every(s => s.status === '可计算项已核对' && s.evidence && !s.missing));
  const before = JSON.stringify(worksheets['heat-record/tail']);
  worksheets = updateWorksheet(worksheets, 'heat-record', 'substitution', 'energy', '80 J');
  assert.equal(worksheets['heat-record/substitution'].checked, false);
  assert.equal(JSON.stringify(worksheets['heat-record/tail']), before);
  assert.equal(worksheets['heat-record/substitution'].evidence, '依据：substitution');
  worksheets = updateWorksheet(worksheets, 'heat-record', 'tail', 'evidence', '补充条件');
  assert.equal(worksheets['heat-record/tail'].checked, true);
  assert.equal(updateWorksheet(worksheets, 'unknown', 'step', 'energy', '90'), worksheets);
  assert.equal(updateWorksheet(worksheets, 'heat-record', 'tail', '__proto__', 'x'), worksheets);
});

test('合并报告含三步自己的答案和依据，缺项与未核对明确，不夹带参考解或自动判依据', () => {
  let worksheets = filledRecords();
  worksheets['heat-record/tail'].evidence = '';
  delete worksheets['heat-record/tail'].values.stop;
  worksheets['heat-record/remainder'].checked = false;
  const before = JSON.stringify(worksheets);
  const text = buildWorkbookReport('heat-record', worksheets, '2026-11-24T08:00:00Z');
  assert.equal((text.match(/第[123]步：/g) || []).length, 3);
  assert.match(text, /90 J（符合给定条件）/);
  assert.match(text, /达到遗漏阈值的最早时间：【未填写】/);
  assert.match(text, /自由书写的计算、推理与条件依据/);
  assert.match(text, /90\.75 J（尚未核对）/);
  assert.match(text, /我先列出条件，再计算并核对反例。/);
  assert.doesNotMatch(text, /省略dt中的2会让原函数导数/);
  assert.match(text, /自由依据未自动判分/);
  assert.equal(JSON.stringify(worksheets), before);
  assert.equal(buildWorkbookReport('unknown', worksheets), null);
});

test('旧数据默认空工作簿，异常结构/原型键/未知步骤清理，依据有界', () => {
  assert.deepEqual(normalizeWorksheets(undefined), {});
  for (const value of [null, [], 1, 'text']) assert.deepEqual(normalizeWorksheets(value), {});
  const poisoned = JSON.parse('{"__proto__":{"polluted":true},"unknown/step":{},"heat-record/substitution":{"values":{"energy":"90 J","__proto__":"x","not-a-field":"x"},"evidence":"ok","checked":true}}');
  const clean = normalizeWorksheets(poisoned);
  assert.deepEqual(Object.keys(clean), ['heat-record/substitution']);
  assert.deepEqual(clean['heat-record/substitution'].values, { energy: '90 J' });
  assert.equal({}.polluted, undefined);
  const long = normalizeWorksheets({ 'heat-record/substitution': { values: { energy: 'x'.repeat(2000) }, evidence: '中'.repeat(10000), updatedAt: 'invalid', checked: 'true' } });
  assert.equal(long['heat-record/substitution'].values.energy.length, 512);
  assert.equal(long['heat-record/substitution'].evidence.length, WORKBOOK_EVIDENCE_LIMIT);
  assert.equal(long['heat-record/substitution'].checked, false);
  assert.equal(Object.hasOwn(long['heat-record/substitution'], 'updatedAt'), false);
});

test('集中save/load实际往返全部草稿；保存异常保留内存，可继续生成报告', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let saved = null;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => saved, setItem: (_, text) => { saved = text; } } });
  try {
    saved = JSON.stringify({ version: 1, notes: { 'math-calculus/calculus-integral': '旧笔记' } });
    const legacy = loadState();
    assert.deepEqual(legacy.worksheets, {});
    assert.equal(legacy.notes['math-calculus/calculus-integral'], '旧笔记');
    const state = createDefaultState();
    state.worksheets = filledRecords();
    assert.equal(saveState(state), true);
    assert.deepEqual(loadState().worksheets, state.worksheets);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => saved, setItem() { throw new Error('quota exceeded'); } } });
    const before = JSON.stringify(state.worksheets);
    assert.equal(saveState(state), false);
    assert.equal(JSON.stringify(state.worksheets), before);
    assert.match(buildWorkbookReport('offline-package', state.worksheets), /6,13（符合给定条件）/);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor); else delete globalThis.localStorage;
  }
});

test('集中JSON导出包含同一份工作簿，没有另建保存渠道', async () => {
  const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL;
  let blob;
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { body: { appendChild() {} }, createElement() { return { click() {}, remove() {} }; } } });
  URL.createObjectURL = value => { blob = value; return 'blob:test'; };
  URL.revokeObjectURL = () => {};
  try {
    const state = createDefaultState(); state.worksheets = filledRecords();
    assert.equal(exportJSON(state), true);
    const data = JSON.parse(await blob.text());
    assert.deepEqual(data.worksheets, state.worksheets);
  } finally {
    URL.createObjectURL = create; URL.revokeObjectURL = revoke;
    if (documentDescriptor) Object.defineProperty(globalThis, 'document', documentDescriptor); else delete globalThis.document;
  }
});

test('十二个表单具名标签、提交按钮与反馈区域，参考解折叠，用户文本转义', () => {
  const worksheets = filledRecords();
  worksheets['heat-record/substitution'].values.energy = '"><img src=x onerror=alert(1)>';
  worksheets['heat-record/substitution'].evidence = '</textarea><script>alert(1)</script>';
  for (const assignment of courseAssignments) for (const step of assignment.steps) {
    const html = courseAssignmentSection(step.courseId, step.chapterId, worksheets);
    assert.match(html, /<form[^>]*data-workbook-form/);
    assert.match(html, /type="submit"/);
    assert.match(html, /role="status" aria-live="polite" tabindex="-1"/);
    assert.match(html, /data-action="assignment-export"/);
    assert.doesNotMatch(html, /<details[^>]*\bopen\b|data-action="complete"|<img|<script/);
    for (const field of step.workbook.fields) {
      const id = 'workbook-' + assignment.id + '-' + step.id + '-' + field.id;
      assert.ok(html.includes('for="' + id + '"'));
      assert.ok(html.includes('id="' + id + '"'));
      assert.ok(html.includes('aria-describedby="' + id + '-help ' + id + '-result"'));
    }
  }
  const malicious = structuredClone(courseAssignments[0]);
  malicious.id = '" onload="x';
  assert.doesNotMatch(renderCourseAssignment({ assignment: malicious, step: malicious.steps[0], index: 0 }), /id="[^"]*" onload=/);
});

test('实际事件处理器核对当前表单、即时保存、失败后导出与下载失败预览回退', () => {
  const source = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const handlerSource = source.slice(source.indexOf('let workbookSaveStatus'), source.indexOf('let cleanup ='));
  assert.ok(handlerSource.includes('function handleWorkbookSubmit'));
  const state = createDefaultState();
  const controls = Object.entries(submissions['heat-record/substitution']).map(([name, value]) => ({
    dataset: { workbookField: name }, value, removeAttribute() {}, closest: () => form,
  }));
  controls.push({ dataset: { workbookField: 'evidence' }, value: '我检查了换元微分和端点。', closest: () => form });
  const feedback = { id: 'test-feedback', textContent: '', focused: false, scrolled: false,
    focus() { this.focused = true; }, scrollIntoView() { this.scrolled = true; } };
  const status = { textContent: '', dataset: {} }, preview = { open: false }, report = { textContent: '' };
  const progress = Array.from({ length: 3 }, () => ({ textContent: '' }));
  const form = {
    dataset: { assignmentId: 'heat-record', stepId: 'substitution' }, closest: () => form,
    querySelector(selector) { return ({ '.workbook-feedback': feedback, '.workbook-report-content': report, '.workbook-report': preview })[selector]; },
    querySelectorAll(selector) { return ({ '[data-workbook-field]': controls, '.workbook-progress li': progress, '.workbook-field-result': [], '[aria-invalid]': [] })[selector] || []; },
  };
  let saveOK = true, downloadOK = true, writes = 0, rendered = 0;
  const exports = [], notifications = [];
  const sandbox = {
    state, worksheetRecord, updateWorksheet, checkWorksheet, workbookProgress, buildWorkbookReport,
    main: { querySelectorAll: () => [status] },
    saveState(value) { writes++; assert.equal(value, state); return saveOK; },
    downloadText(name, text, mime) { exports.push({ name, text, mime }); return downloadOK; },
    notify: message => notifications.push(message),
    render: () => { rendered++; }, document: { getElementById: () => feedback },
  };
  vm.runInNewContext(handlerSource, sandbox);
  assert.equal(sandbox.handleWorkbookInput({ target: controls[0] }), true);
  assert.equal(writes, 1);
  assert.equal(state.worksheets['heat-record/substitution'].values.energy, '90 J');
  assert.equal(state.worksheets['heat-record/substitution'].evidence, controls.at(-1).value);
  assert.equal(status.dataset.status, 'saved');
  assert.match(report.textContent, /90 J（尚未核对）/);
  let prevented = false;
  sandbox.handleWorkbookSubmit({ target: form, preventDefault() { prevented = true; } });
  assert.equal(prevented, true); assert.equal(rendered, 1);
  assert.equal(state.worksheets['heat-record/substitution'].checked, true);
  assert.equal(feedback.focused, true); assert.equal(feedback.scrolled, true);
  saveOK = false;
  controls.find(el => el.dataset.workbookField === 'energy').value = '80 J';
  sandbox.handleWorkbookInput({ target: controls[0] });
  assert.equal(state.worksheets['heat-record/substitution'].values.energy, '80 J');
  assert.equal(state.worksheets['heat-record/substitution'].checked, false);
  assert.equal(status.dataset.status, 'failed');
  assert.match(status.textContent, /刷新或关闭可能丢失/);
  sandbox.showWorkbookSaveStatus(); // Failure remains visible after a route render.
  assert.equal(status.dataset.status, 'failed');
  sandbox.handleWorkbookAction('assignment-export', { closest: () => form });
  assert.match(exports[0].text, /80 J（尚未核对）/);
  assert.match(exports[0].text, /我检查了换元微分和端点。/);
  assert.equal((exports[0].text.match(/第[123]步：/g) || []).length, 3);
  assert.equal(status.dataset.status, 'failed');
  downloadOK = false;
  sandbox.handleWorkbookAction('assignment-export', { closest: () => form });
  assert.equal(preview.open, true);
  assert.match(notifications.at(-1), /下载未启动/);
  assert.equal(sandbox.handleWorkbookAction('unrelated', { closest: () => form }), false);
});
