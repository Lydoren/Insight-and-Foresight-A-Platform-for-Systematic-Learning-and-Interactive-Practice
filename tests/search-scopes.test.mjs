import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildScopedSearch, normalizeSearchScope } from '../src/tools/search-scopes.js';

const fixture = (type, id, title, href = '#/' + type + '/' + id) => ({ type,id,title,href,text:'时间表和数组' });

test('learner actions preserve typed scope aliases and collect existing result kinds', () => {
  assert.equal(normalizeSearchScope('labs'), 'experiments');
  assert.equal(normalizeSearchScope('knowledge'), 'study');
  assert.equal(normalizeSearchScope('coding'), 'practice');
  assert.equal(normalizeSearchScope('unknown'), 'all');
  const rows = [
    fixture('studies', 'one', '专题学习'),
    fixture('traces', 'two', '过程对照'),
    fixture('coding', 'three', '编程任务'),
    fixture('practicum', 'four', '实战项目'),
    fixture('notes', 'five', '学习笔记'),
  ];
  const results = buildScopedSearch(rows, '数组');
  assert.equal(results.total, 5);
  assert.deepEqual(Object.keys(results.counts), ['study','experiments','practice','projects','notes','all']);
  assert.deepEqual(buildScopedSearch(rows, '数组', 'traces').items, [rows[1]]);
});

test('same destination appears once per group without masking a separately matching note', () => {
  const href = '#/learn/cs-arrays/array-start';
  const lesson = fixture('chapters', 'lesson', '数组', href);
  const index = [
    fixture('courses', 'parent', '数组基础', href),
    lesson,
    fixture('notes', 'personal', '数组笔记', href),
  ];
  const result = buildScopedSearch(index, '数组');
  assert.equal(result.total, 2);
  assert.deepEqual(result.items, [lesson,index[2]]);
});

test('more than 80 matches remain navigable by page and coding exercises lead equally ranked practice', () => {
  const index = Array.from({ length:83 }, (_, index) => fixture('questions', index, '数组练习 ' + index));
  const coding = fixture('coding', 'report', '数组汇总');
  const summary = buildScopedSearch([...index, coding], '数组');
  assert.equal(summary.items.length, 3);
  assert.equal(summary.items[0], coding);
  assert.equal(buildScopedSearch([...index,coding], '数组', 'all', 28).items.at(-1).id, 82);
  const last = buildScopedSearch([...index,coding], '数组', 'practice', 99);
  assert.equal(last.page, 11);
  assert.equal(last.total, 84);
  assert.equal(last.items.length, 4);
  assert.equal(last.items.at(-1).id, 82);
});
