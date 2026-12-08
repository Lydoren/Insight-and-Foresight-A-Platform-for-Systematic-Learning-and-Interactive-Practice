import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addTypingResult, firstTypingMismatch, measureTyping, nextTypingDrill, typingKeyGuidance, typingKeyRows,
  normalizeStudioState, projectAcceptanceText, projectSteps, typingDrills,
} from '../src/tools/computer-studio.js';

test('六组练习的所有字符都能定位，Shift 按既有键位选择另一只手', () => {
  for (const { target } of typingDrills) {
    for (const char of target) {
      const guide = typingKeyGuidance(char);
      assert.ok(guide, char);
      assert.ok(typingKeyRows.flat().includes(guide.key), char);
    }
  }
  assert.deepEqual(typingKeyGuidance('F'),{key:'f',label:'F',finger:'左手食指',modifier:'ShiftRight'});
  assert.deepEqual(typingKeyGuidance('J'),{key:'j',label:'J',finger:'右手食指',modifier:'ShiftLeft'});
  assert.equal(typingKeyGuidance('{').key,'[');
  assert.equal(typingKeyGuidance('"').key,"'");
  assert.equal(typingKeyGuidance('\n').key,'Enter');
  assert.equal(typingKeyGuidance(' ').key,'Space');
  assert.equal(typingKeyGuidance('中'),null);
});

test('打字准确率逐字符比较，保留空白、大小写和标点', () => {
  assert.deepEqual(measureTyping('a;\n终', 'A;\n终', 6000),
    { correct: 3, entered: 4, total: 4, accuracy: 75, pace: 30, complete: true });
  assert.equal(measureTyping('✦😀', '✦😀', 2000).correct, 2);
  assert.equal(measureTyping('a b', 'ab', 2000).complete, false);
  assert.equal(measureTyping('xyz', '', 2000).accuracy, null);
  assert.equal(measureTyping('xyz', 'xyz', 0).pace, null);
  assert.equal(measureTyping('xyz', 'xyz', 3600001).pace, null);
});

test('首个错字使用可准确选中的 UTF-16 范围，正确前缀仍可继续输入', () => {
  assert.equal(firstTypingMismatch('ab\n', 'ab'), null);
  assert.equal(firstTypingMismatch('ok', 'ok'), null);
  assert.deepEqual(firstTypingMismatch('a(b)', 'a（b)'), {index:1,start:1,end:2,actual:'（',expected:'('});
  assert.deepEqual(firstTypingMismatch('😀x', '😀😀'), {index:1,start:2,end:4,actual:'😀',expected:'x'});
  assert.deepEqual(firstTypingMismatch('c\nd', 'c d'), {index:1,start:1,end:2,actual:' ',expected:'\n'});
});

test('建议练习按基础到代码推进，低分不覆盖较好的历史记录', () => {
  const blank = normalizeStudioState(null);
  const first = typingDrills[0], last = typingDrills.at(-1);
  const unfinished = measureTyping(first.target, first.target.slice(0, -1), 4000);
  assert.equal(addTypingResult(blank, first.id, unfinished), blank);
  let state = addTypingResult(blank, first.id, measureTyping(first.target, first.target, 60000));
  assert.equal(nextTypingDrill(state), typingDrills[1].id);
  state = addTypingResult(state, first.id, measureTyping(first.target, 'x'.repeat(first.target.length), 2000));
  assert.deepEqual(state.typing[first.id], { attempts: 2, best: 100, pace: first.target.length });
  for (const drill of typingDrills.slice(1)) {
    state = addTypingResult(state, drill.id, measureTyping(drill.target, drill.target, 30000));
  }
  assert.equal(nextTypingDrill(state), last.id);
});

test('保存数据限制在已知练习与自查步骤，验收报告保留个人记录', () => {
  const raw = {
    typing: { bogus: { attempts: 1, best: 99 }, 'home-keys': { attempts: 3, best: 96, pace: 42 },
      punctuation: { attempts: 3, best: 900, pace: 0 } },
    project: { requirement: true, interaction: 'yes', unknown: true },
    notes: '自己添加了搜索',
  };
  const state = normalizeStudioState(raw);
  assert.deepEqual(state, { typing: { 'home-keys': { attempts: 3, best: 96, pace: 42 } },
    project: { requirement: true }, notes: '自己添加了搜索' });
  const report = projectAcceptanceText(state);
  assert.match(report, /已自查 1 \/ 5/);
  assert.match(report, /\[x\] 写下需求/);
  assert.match(report, /\[ \] 接通交互/);
  assert.match(report, /自己添加了搜索/);
  assert.equal(projectSteps.length, 5);
  assert.equal(normalizeStudioState({ notes: 'a'.repeat(1000) }).notes.length, 500);
});
