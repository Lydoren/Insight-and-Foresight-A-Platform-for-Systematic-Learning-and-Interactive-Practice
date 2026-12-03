import assert from 'node:assert/strict';
import test from 'node:test';
import { backupSizeLimit, readLearningBackup } from '../src/tools/learning-backup.js';

test('预检接受既有版本 1 导出，显示清洗后的备份记录数量', () => {
  const lesson = 'cs-algorithms/binary-search';
  const data = {
    version: 1,
    completed: [lesson, lesson, 'invalid'],
    bookmarks: [lesson],
    notes: { [lesson]: '有关边界的笔记' },
    answers: {},
    plan: ['周末复习'],
  };
  const backup = readLearningBackup('\uFEFF' + JSON.stringify(data));
  assert.deepEqual(backup.counts, { lessons: 1, notes: 1, plans: 1, experiments: 0 });
  assert.deepEqual(backup.state.completed, [lesson]);
  assert.equal(backup.state.notes[lesson], '有关边界的笔记');
  assert.deepEqual(backup.state.settings, { largeText: false, reducedMotion: false });
});

test('预检拒绝其他 JSON、损坏的关键字段、未知版本和超过体积限制的内容', () => {
  const valid = { version: 1, completed: [], bookmarks: [], notes: {}, answers: {} };
  const invalid = ['{}', '{', '[]', JSON.stringify({ ...valid, version: 2 }),
    JSON.stringify({ ...valid, notes: [] }), JSON.stringify({ ...valid, plan: {} }),
    ' '.repeat(backupSizeLimit + 1)];
  for (const text of invalid) {
    const result = readLearningBackup(text);
    assert.equal(typeof result.error, 'string');
    assert.equal(result.state, undefined);
  }
});
