import test from 'node:test';
import assert from 'node:assert/strict';
import { isDateOnly, localDate, weekDates, selectPlans, planStatistics, setPlanDone, removePlan, validatePlanDraft } from '../src/tools/planning.js';

const plans = [
  { id: 'later', text: 'Friday', done: false, dueDate: '2026-10-30', courseId: 'math', minutes: 30 },
  { id: 'earlier', text: 'Monday', done: true, dueDate: '2026-10-26', courseId: 'cs', minutes: 45 },
  { id: 'undated', text: 'No date', done: false },
  { id: 'past', text: 'Last week', done: false, dueDate: '2026-10-25', minutes: 20 },
];
test('calendar dates reject rollovers and distinguish century leap years', () => {
  for (const value of ['2024-02-29', '2000-02-29', '2026-10-30']) assert.equal(isDateOnly(value), true);
  for (const value of ['2026-02-29', '1900-02-29', '2026-04-31', '2026-2-1', '', null, '0000-01-01']) assert.equal(isDateOnly(value), false);
  assert.equal(localDate(new Date(2026, 9, 30, 23, 59)), '2026-10-30');
});
test('weeks start on Monday, include Sunday and cross year boundaries as calendar dates', () => {
  assert.deepEqual(weekDates('2026-01-01'), ['2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04']);
  assert.deepEqual(weekDates('2026-01-04'), weekDates('2026-01-01'));
  assert.throws(() => weekDates('2026-02-30'), TypeError);
});
test('plan filters and ordering do not mutate or misidentify source records', () => {
  const before = structuredClone(plans);
  assert.deepEqual(selectPlans(plans, { today: '2026-10-30' }).map(p => p.id), ['past', 'earlier', 'later', 'undated']);
  assert.deepEqual(selectPlans(plans, { when: 'week', today: '2026-10-30' }).map(p => p.id), ['earlier', 'later']);
  assert.deepEqual(selectPlans(plans, { when: 'undated', today: '2026-10-30' }).map(p => p.id), ['undated']);
  assert.deepEqual(selectPlans(plans, { when: 'overdue', today: '2026-10-30' }).map(p => p.id), ['past']);
  assert.deepEqual(selectPlans(plans, { when: '2026-10-30', status: 'open', today: '2026-10-30' }).map(p => p.id), ['later']);
  assert.deepEqual(selectPlans(plans, { sort: 'added', today: '2026-10-30' }), plans);
  assert.deepEqual(plans, before);
});
test('completion and removal use stable IDs after filtering or sorting', () => {
  const shown = selectPlans(plans, { when: 'week', today: '2026-10-30' });
  const target = shown[0].id;
  const updated = setPlanDone(plans, target, false);
  assert.equal(updated.find(p => p.id === 'earlier').done, false);
  assert.equal(plans.find(p => p.id === 'earlier').done, true);
  assert.deepEqual(removePlan(plans, target).map(p => p.id), ['later', 'undated', 'past']);
  assert.deepEqual(removePlan(plans, 'missing'), plans);
});
test('weekly statistics count actual records and pending duration only', () => {
  assert.deepEqual(planStatistics(plans, '2026-10-30'), {
    total: 4, done: 1, weekTotal: 2, weekDone: 1, weekOpen: 1, weekMinutes: 30, overdue: 1,
  });
  assert.deepEqual(planStatistics([], '2026-10-30'), {
    total: 0, done: 0, weekTotal: 0, weekDone: 0, weekOpen: 0, weekMinutes: 0, overdue: 0,
  });
});
test('optional plan fields can be omitted and valid fields use the storage schema', () => {
  assert.deepEqual(validatePlanDraft({ text: '  Read a chapter  ' }).value, { text: 'Read a chapter', done: false });
  assert.deepEqual(validatePlanDraft({ text: 'Practice', date: '2026-10-30', course: 'math', minutes: '35' }, ['math']).value,
    { text: 'Practice', done: false, dueDate: '2026-10-30', courseId: 'math', minutes: 35 });
  for (const input of [{ text: '' }, { text: 'x'.repeat(121) }, { text: 'A', date: '2026-02-30' }, { text: 'A', course: 'unknown' },
    ...['4', '601', '5.5', '-10', '1e2', 'oops'].map(minutes => ({ text: 'A', minutes }))]) {
    assert.equal(validatePlanDraft(input, ['math']).ok, false);
  }
});
