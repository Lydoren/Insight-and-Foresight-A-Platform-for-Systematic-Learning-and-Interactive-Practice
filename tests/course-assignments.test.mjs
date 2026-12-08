import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, questions, knowledge, edges } from '../src/content/index.js';
import { courseAssignments, assignmentsForLesson, assignmentStepHref } from '../src/content/course-assignments.js';
import { courseAssignmentSection, renderCourseAssignment } from '../src/components/course-assignment.js';
import { algorithmTraces, readTraceLink } from '../src/tools/algorithm-workbench.js';
import { knapsackCodingCase, knapsackCodingHref } from '../src/tools/coding-lab-bridge.js';

const assignment = id => courseAssignments.find(item => item.id === id);
const step = (id, stepId) => assignment(id).steps.find(item => item.id === stepId);
const close = (actual, expected, tolerance = 1e-8) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
const variance = values => { const center = mean(values); return values.reduce((sum, value) => sum + (value - center) ** 2, 0) / (values.length - 1); };
const median = values => {
  const sorted = values.filter(Number.isFinite).toSorted((a, b) => a - b), middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

test('四科作业各三步跨至少两课，十二入口真实，题库和知识边有完整计数', () => {
  assert.deepEqual(courseAssignments.map(item => item.subject), ['math', 'cs', 'physics', 'data']);
  assert.equal(new Set(courseAssignments.map(item => item.id)).size, 4);
  const keys = [];
  for (const item of courseAssignments) {
    assert.equal(item.steps.length, 3);
    assert.ok(new Set(item.steps.map(unit => unit.courseId)).size >= 2);
    assert.ok(item.deliverable && item.sourceNote);
    assert.equal(new Set(item.steps.map(unit => unit.id)).size, 3);
    for (const [index, unit] of item.steps.entries()) {
      const course = courses.find(course => course.id === unit.courseId);
      assert.equal(course?.subject, item.subject);
      assert.ok(course.chapters.some(chapter => chapter.id === unit.chapterId));
      assert.ok(unit.input.length >= 2 && unit.work.length >= 3 && unit.reference.length >= 3);
      assert.ok(unit.counterexample.length > 20 && unit.carry.length > 20);
      const key = unit.courseId + '/' + unit.chapterId;
      keys.push(key);
      assert.deepEqual(assignmentsForLesson(key), [{ assignment: item, step: unit, index }]);
      assert.equal(assignmentStepHref(unit), '#/learn/' + key);
    }
  }
  assert.equal(new Set(keys).size, 12);
  assert.deepEqual(assignmentsForLesson('missing/chapter'), []);
  assert.equal(courseAssignmentSection('math-basics', 'function-model'), '');
  assert.equal(courses.length, 161); assert.equal(knowledge.length, 936);
  assert.equal(questions.length, 2693); assert.equal(edges.length, 1424);
});

test('有限能量用独立数值积分核对换元结果，尾部停止边界恰好达标', () => {
  const data = step('heat-record', 'substitution').data;
  const power = t => data.initialPower / (1 + t / data.timeScale) ** 2;
  const slices = 12000, width = data.time / slices;
  let midpointSum = 0;
  for (let i = 0; i < slices; i++) midpointSum += power((i + .5) * width) * width;
  close(midpointSum, data.expectedEnergy, 1e-6);
  const tail = step('heat-record', 'tail').data;
  assert.equal(tail.totalEnergy, data.initialPower * data.timeScale);
  const remainder = t => tail.totalEnergy / (1 + t / tail.timeScale);
  close(remainder(tail.recordedTime), tail.expectedTail);
  close(remainder(tail.earliestStop), tail.tailLimit);
  assert.ok(remainder(tail.earliestStop - 1) > tail.tailLimit);
  const divergentCumulative = t => data.initialPower * data.timeScale * Math.log1p(t / data.timeScale);
  assert.ok(divergentCumulative(1e6) > divergentCumulative(1000));
  close(divergentCumulative(2 * 1e6 + 2) - divergentCumulative(1e6), 120 * Math.log(2));
  assert.match(step('heat-record', 'tail').reference.join(''), /趋于0并不足以/);
});

test('局部余项界使用完整连接区间，反向更新确实违反沿用的旧界', () => {
  const d = step('heat-record', 'remainder').data;
  const energy = t => d.scale * t / (t + d.offset);
  const derivative = t => d.scale * d.offset / (t + d.offset) ** 2;
  const curvature = t => 2 * d.scale * d.offset / (t + d.offset) ** 3;
  const approximate = h => energy(d.center) + derivative(d.center) * h;
  close(approximate(d.increment), d.expectedLinear);
  close(curvature(d.center) * d.increment ** 2 / 2, d.bound);
  assert.ok(Math.abs(approximate(d.increment) - energy(d.center + d.increment)) <= d.bound);
  assert.ok(Math.abs(approximate(d.oppositeIncrement) - energy(d.center + d.oppositeIncrement)) > d.bound);
  const correctedBound = curvature(d.center + d.oppositeIncrement) * d.oppositeIncrement ** 2 / 2;
  assert.ok(Math.abs(approximate(d.oppositeIncrement) - energy(d.center + d.oppositeIncrement)) <= correctedBound);
});

test('哈希冲突保留不同键，实际比较次数与接受顺序可复算', () => {
  const d = step('offline-package', 'collision').data;
  const buckets = Array.from({ length: d.bucketCount }, () => []), accepted = [], comparisons = [];
  for (const id of d.arrivals) {
    const bucket = buckets[id % d.bucketCount]; let count = 0, seen = false;
    for (const prior of bucket) { count++; if (prior === id) { seen = true; break; } }
    if (!seen) { bucket.push(id); accepted.push(id); }
    comparisons.push(count);
  }
  assert.deepEqual(accepted, d.accepted);
  assert.deepEqual(comparisons, d.comparisons);
  assert.equal(comparisons.reduce((sum, value) => sum + value, 0), 5);
  assert.deepEqual(buckets, [[], [5, 9, 13], [2, 6], []]);
  assert.deepEqual(buckets.filter(bucket => bucket.length).map(bucket => bucket[0]), [5, 2]);
  assert.deepEqual(step('offline-package', 'amortized').data.accepted, accepted);
});

test('同一附件清单的倍增成本、线性扩容反例与0/1打包互相衔接', () => {
  const d = step('offline-package', 'amortized').data;
  let capacity = d.initialCapacity, length = 0, total = 0;
  const capacities = [], copies = [];
  for (const _id of d.accepted) {
    const copy = length === capacity ? length : 0;
    if (copy) capacity *= 2;
    length++; total += copy + 1; capacities.push(capacity); copies.push(copy);
  }
  assert.deepEqual(capacities, d.expectedCapacities); assert.deepEqual(copies, d.expectedCopies);
  assert.equal(total, d.expectedCost); assert.equal(Math.max(...copies.map(value => value + 1)), 5);
  const slowCopies = d.accepted.reduce((sum, _value, index) => sum + index, 0);
  assert.equal(slowCopies, 10); assert.equal(slowCopies + d.accepted.length, 15);
  const packing = step('offline-package', 'subset').data, sizes = step('offline-package', 'collision').data.sizes;
  assert.deepEqual(packing.ids, d.accepted);
  assert.deepEqual(packing.ids.map(id => sizes[id]), packing.weights);
  const reachable = new Set([0]);
  for (let mask = 0; mask < 2 ** packing.weights.length; mask++) {
    const size = packing.weights.reduce((sum, weight, index) => sum + ((mask >> index) & 1) * weight, 0);
    if (size <= packing.capacity) reachable.add(size);
  }
  assert.deepEqual([...reachable].sort((a, b) => a - b), packing.expectedReachable);
  assert.equal(packing.exampleIds.reduce((sum, id) => sum + sizes[id], 0), packing.capacity);
  const [[, traceHref]] = step('offline-package', 'subset').resources;
  const { input, step: openedStep } = readTraceLink('knapsack', traceHref.split('/').at(-1));
  assert.equal(openedStep, 0);
  assert.equal(input.capacity, packing.capacity);
  assert.deepEqual(input.items.map(item => item.weight), packing.weights);
  assert.ok(input.items.every(item => item.weight === item.value));
  for (const trace of algorithmTraces('knapsack', input)) assert.equal(trace.at(-1).best, Math.max(...reachable));
  const codeCase = knapsackCodingCase(knapsackCodingHref(input).split('/').at(-1));
  assert.deepEqual(codeCase.input, { capacity: packing.capacity, items: packing.weights.map(weight => ({ weight, value: weight })) });
  assert.equal(codeCase.expected, packing.capacity);
  const wrong = [true, false, false, false, false];
  for (let sum = 2; sum <= 4; sum++) wrong[sum] ||= wrong[sum - 2];
  assert.equal(wrong[4], true);
  assert.ok(!new Set([0, 2]).has(4));
});

test('重复测量、反函数、独立参考残差与不确定度按同一数据复算', () => {
  const repeat = step('length-report', 'repeat').data;
  close(mean(repeat.readings), repeat.expectedMean);
  close(variance(repeat.readings) * (repeat.readings.length - 1), repeat.squaredDeviations);
  const shifted = repeat.readings.map(value => value + repeat.commonOffset);
  close(variance(shifted), variance(repeat.readings));
  close(mean(shifted) - mean(repeat.readings), repeat.commonOffset);
  const calibration = step('length-report', 'calibrate').data;
  const slope = (calibration.calibrationReadings[1] - calibration.calibrationReadings[0]) / (calibration.referenceLengths[1] - calibration.referenceLengths[0]);
  const intercept = calibration.calibrationReadings[0] - slope * calibration.referenceLengths[0];
  const inverse = reading => (reading - intercept) / slope;
  close(slope, 1.02); close(intercept, .2);
  close(inverse(calibration.meanReading), 9.607843137254902);
  close(inverse(calibration.checkReading) - calibration.checkReference, .09803921568627416);
  const uncertainty = step('length-report', 'uncertainty').data;
  close(uncertainty.sampleVariance, variance(repeat.readings)); close(uncertainty.slope, slope);
  const combined = n => Math.hypot(Math.sqrt(variance(repeat.readings) / n) / slope, uncertainty.calibrationContribution);
  close(combined(uncertainty.count), .08948626640395665);
  close(combined(uncertainty.extraCount), .05658575764916447);
  assert.ok(combined(uncertainty.extraCount) > combined(uncertainty.count) / 2);
  assert.match(step('length-report', 'uncertainty').reference.join(''), /不能.*95%区间/);
});

test('缺失范围和机制反例相容，分组估计没有替代登记总体', () => {
  const d = step('service-interval', 'missingness').data;
  const all = d.groups.flat(), observed = all.filter(Number.isFinite), missing = all.length - observed.length;
  const sum = observed.reduce((s, value) => s + value, 0);
  assert.deepEqual(d.range.map(bound => (sum + missing * bound) / all.length), d.expectedBounds);
  close(mean(observed), 20 / 3);
  close(mean(d.groups.map(group => mean(group.filter(Number.isFinite)))), d.conditionalEstimate);
  const groupedCompletion = d.groups.flatMap(group => group.map(value => value ?? mean(group.filter(Number.isFinite))));
  const upperCompletion = all.map(value => value ?? d.range[1]);
  close(mean(groupedCompletion), 7.5); close(mean(upperCompletion), 15);
  for (const [i, value] of all.entries()) if (value !== null) {
    assert.equal(groupedCompletion[i], value); assert.equal(upperCompletion[i], value);
  }
});

test('时间与地点双重隔离、训练中位数和缺失标签限制一致', () => {
  const d = step('service-interval', 'split').data;
  const training = d.records.filter(row => row.day <= d.cutoff && !d.heldOut.includes(row.site));
  const validation = d.records.filter(row => row.day > d.cutoff && d.heldOut.includes(row.site));
  const quarantine = d.records.filter(row => row.day <= d.cutoff && d.heldOut.includes(row.site));
  assert.deepEqual(training.map(row => row.id), d.expectedTraining);
  assert.deepEqual(validation.map(row => row.id), d.expectedValidation);
  assert.deepEqual(quarantine.map(row => row.id), d.expectedQuarantine);
  assert.equal(median(training.map(row => row.queue)), d.trainingMedian);
  assert.equal(median(d.records.map(row => row.queue)), d.leakedMedian);
  assert.equal(training.filter(row => row.outcome !== null).length, 3);
  assert.equal(validation.filter(row => row.outcome !== null).length, 0);
  assert.equal(new Set(validation.map(row => row.site)).size, 2);
  const first = step('service-interval', 'missingness').data;
  assert.deepEqual(d.records.slice(0, 4).map(row => row.outcome), first.groups[0]);
  assert.deepEqual(d.records.slice(4).map(row => row.outcome), first.groups[1]);
});

test('有限样本校准秩与95%最低样本量独立验证，漂移反例不被错误保证覆盖', () => {
  const d = step('service-interval', 'calibration-size').data;
  const sorted = d.scores.toSorted((a, b) => a - b), rank = coverage => Math.ceil((sorted.length + 1) * coverage);
  assert.equal(rank(.9), 9); assert.equal(rank(.95), 10);
  const half = sorted[rank(.9) - 1];
  close(d.prediction - half, d.expectedInterval[0]); close(d.prediction + half, d.expectedInterval[1]);
  assert.ok(rank(.95) > sorted.length);
  const minimum = Array.from({ length: 100 }, (_, index) => index + 1).find(n => Math.ceil((n + 1) * .95) <= n);
  assert.equal(minimum, d.minimumFor95);
  assert.ok(d.shiftedError > half);
  assert.match(step('service-interval', 'calibration-size').input.join(''), /可交换.*按时间留出本身不证明可交换/);
  assert.match(step('service-interval', 'calibration-size').reference.join(''), /不是复制10行/);
});

test('组件只在对应章节呈现，参考解默认折叠，所有前后链接留在现有课程路由', () => {
  for (const item of courseAssignments) for (const [index, unit] of item.steps.entries()) {
    const html = courseAssignmentSection(unit.courseId, unit.chapterId);
    assert.match(html, /id="lesson-assignment" tabindex="-1"/);
    assert.match(html, /aria-current="step"/);
    assert.match(html, /<details id="assignment-reference-[^"]+" class="lesson-understanding">/);
    assert.doesNotMatch(html, /<details[^>]*\bopen\b|data-action="complete"/);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    assert.ok(hrefs.length >= 3);
    const allowed = new Set([...item.steps.map(assignmentStepHref), ...(unit.resources ?? []).map(([, href]) => href)]);
    for (const href of hrefs) assert.ok(allowed.has(href));
    for (const [, href] of unit.resources ?? []) assert.ok(hrefs.includes(href));
    if (index > 0) assert.ok(hrefs.includes(assignmentStepHref(item.steps[index - 1])));
    if (index < 2) assert.ok(hrefs.includes(assignmentStepHref(item.steps[index + 1])));
  }
});

test('组件转义输入与参考文本，不让内容字段变为HTML', () => {
  const original = courseAssignments[0], payload = '<img src=x onerror=alert(1)>';
  const item = structuredClone(original), unit = item.steps[0];
  item.title = payload; item.id = '\" onload=\"x'; unit.input[0] = payload; unit.reference[0] = payload;
  const html = renderCourseAssignment({ assignment: item, step: unit, index: 0 });
  assert.doesNotMatch(html, /<img|<script|id="[^"]*" onload=/);
  assert.match(html, /&lt;img/);
});

test('章节页面接线真实渲染作业导航，不改变完成状态或笔记', async () => {
  const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => ({}) } });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null, setItem() {} } });
  try {
    const { lesson } = await import('../src/pages/learning.js');
    const { state } = await import('../src/core/context.js');
    const before = JSON.stringify({ completed: state.completed, notes: state.notes });
    for (const item of courseAssignments) for (const unit of item.steps) {
      const html = lesson(unit.courseId, unit.chapterId);
      assert.match(html, /data-lesson-jump="lesson-assignment"/);
      assert.ok(html.includes('data-assignment="' + item.id + '"'));
      assert.equal(JSON.stringify({ completed: state.completed, notes: state.notes }), before);
    }
    assert.doesNotMatch(lesson('math-basics', 'function-model'), /data-lesson-jump="lesson-assignment"/);
  } finally {
    if (documentDescriptor) Object.defineProperty(globalThis, 'document', documentDescriptor); else delete globalThis.document;
    if (storageDescriptor) Object.defineProperty(globalThis, 'localStorage', storageDescriptor); else delete globalThis.localStorage;
  }
});
