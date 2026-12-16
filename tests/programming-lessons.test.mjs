import assert from 'node:assert/strict';
import test from 'node:test';
import { courses, knowledge } from '../src/content/index.js';
import { programmingTasks } from '../src/content/programming-practice.js';
import { sliding } from '../src/labs/inquiry-models.js';
import { programmingFrames } from '../src/tools/programming-frames.js';
import { studyMinutesPlan } from '../src/tools/study-minutes-trace.js';

const lessons = courses.find(course => course.id === 'cs-programming').chapters;
const [variables, control, functions, errors, billing, prefixes] = lessons;
const sample = chapter => programmingTasks[chapter.id].cases[0];
const text = chapter => [...chapter.body, ...chapter.depth.steps].join('\n');
const list = values => '[' + values.join(', ') + ']';

test('终端读到的学习记录继续用于第一行代码、循环筛选与错误定位', () => {
  assert.deepEqual(lessons.map(c => c.id), [
    'programming-variables', 'programming-control', 'programming-functions', 'programming-errors',
    'cs-programming-application', 'cs-programming-transfer',
  ]);
  const terminal = courses.find(c => c.id === 'cs-computer-use').chapters.find(c => c.id === 'cs-computer-use-terminal');
  const { input, expected } = sample(variables);
  assert.ok(text(variables).includes('"' + input + '3"'));
  assert.ok(text(variables).includes('相加得到 ' + expected));
  assert.match(text(variables), /Number\(input\).*int\(input\)/u);
  const { minutes, minMinutes } = sample(control).input;
  for (const chapter of [terminal, variables, control, errors]) {
    assert.ok(text(chapter).includes(list(minutes)), chapter.id);
  }
  assert.deepEqual(sample(errors).input, minutes);
  const filtered = studyMinutesPlan({ task:'filtered', minutes, minimum:minMinutes });
  assert.ok(text(control).includes('最低用时为 ' + minMinutes));
  assert.equal(filtered.result, sample(control).expected);
  assert.match(text(control), />=.*刚好达标/u);
});

test('两次调用对应两份单日记录，课内演算与单日推演台的返回值相符', () => {
  const { input, expected } = sample(functions);
  assert.ok(text(functions).includes(list(input.map(list))));
  assert.match(text(functions), /参数.*返回值/u);
  assert.deepEqual(input.map(minutes => studyMinutesPlan({ minutes }).result), expected);
  assert.ok(text(functions).includes(list(expected)));
});

test('课内区分覆盖赋值与推演台每轮清零，并核对第一次错误出现的位置', () => {
  const { input, expected } = sample(errors);
  const reset = studyMinutesPlan({ variant:'reset', minutes:input });
  const sums = programmingFrames(errors.id, input).slice(1).map(step => step.value);
  const overwritten = input;
  const first = overwritten.findIndex((item, i) => item !== sums[i]);
  assert.equal(first, 1);
  const firstLoss = reset.frames.find(frame => frame.line === 'reset' && frame.before.total !== frame.after.total);
  assert.equal(firstLoss.before.index, first);
  assert.equal(firstLoss.before.total, sums[first - 1]);
  assert.deepEqual(reset.frames.filter(frame => frame.line === 'add').map(frame => frame.after.total), overwritten);
  assert.equal(sums.at(-1), expected);
  assert.match(text(errors), /total = item.*第二轮.*total \+= item/u);
  assert.match(text(errors), /每轮清零/u);
});

test('基础设备接受零小时，阶梯收费仅用于下一节核对逐笔累计', () => {
  const { input, expected } = sample(billing);
  assert.ok(text(billing).includes(input + ' 小时'));
  assert.ok(text(billing).includes('合计 ' + expected + ' 元'));
  assert.match(text(billing), /"0".*数字 5/u);
  assert.match(text(billing), /空白.*"-1".*"abc".*输入错误/u);
  assert.match(billing.depth.transfer, /另一台设备.*大于 0.*前 2 小时共 8 元/u);
  const { title, steps } = prefixes.caseStudy;
  assert.match(title, /前缀和.*阶梯/u);
  const fees = [1, 2, 2.5, 24].map(hours => 8 + 3 * Math.max(0, hours - 2));
  const cumulative = programmingFrames(prefixes.id, fees).at(-1).value;
  assert.ok(steps.some(line => line.includes(list(fees)) && line.includes(list(cumulative))));
  assert.equal(cumulative[2] - cumulative[1], fees[2]);
});

test('循环不变量先验证每一个前缀，图谱中的滑动窗口仅作进阶对照', () => {
  const { input } = sample(prefixes);
  const main = text(prefixes);
  for (const { value } of programmingFrames(prefixes.id, input)) {
    assert.ok(main.includes(list(value)), list(value));
  }
  assert.match(main, /空列表.*返回数字 0.*\[\]/u);
  assert.match(main, /sums\.push\(total\).*sums\.append\(total\)/u);
  const node = knowledge.find(item => item.id === prefixes.concepts[0]);
  assert.equal(prefixes.simulation, 'sliding');
  assert.equal(node.experiment, prefixes.simulation);
  assert.match(node.description, /循环不变量.*选做.*滑动窗口/u);
  const start = sliding({ size:3 }, 0);
  const next = sliding({ size:3 }, 1);
  const firstFour = next.values.slice(0, next.end + 1);
  assert.ok(main.includes(list(firstFour)));
  assert.ok(main.includes('第一组是 ' + start.sum));
  assert.ok(main.includes('变成 ' + next.sum));
  const sums = programmingFrames(prefixes.id, firstFour).at(-1).value;
  assert.equal(sums[next.end] - sums[next.start - 1], next.sum);
});
