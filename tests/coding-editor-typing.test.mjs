import assert from 'node:assert/strict';
import test from 'node:test';
import { bindCodingEditorTyping, codingEnterEdit, codingLineIndentEdit } from '../src/tools/coding-editor-typing.js';

const apply = (value, edit) => value.slice(0, edit.start) + edit.text + value.slice(edit.end);
const newline = (value, language) => codingEnterEdit(value, value.length, value.length, language).text;

test('Enter 保留当前缩进，只在行尾有明确的语法起点时多一级', () => {
  assert.equal(newline('  if (ready) { // wait', 'javascript'), '\n    ');
  assert.equal(newline('  const rows = [', 'javascript'), '\n    ');
  assert.equal(newline('  const text = "{"', 'javascript'), '\n  ');
  assert.equal(newline('  // {', 'javascript'), '\n  ');
  assert.equal(newline('const note = /*\n  if (ready) {', 'javascript'), '\n  ');
  assert.equal(newline('const note = `literal\n  if (ready) {', 'javascript'), '\n  ');
  assert.equal(newline('  if (ready) { /* " */', 'javascript'), '\n    ');
  assert.equal(newline('  console.log("\\\"{")', 'javascript'), '\n  ');
  assert.equal(newline('    if value:  # wait', 'python'), '\n        ');
  assert.equal(newline('async def solve(data):', 'python'), '\n    ');
  assert.equal(newline('\tif active:', 'python'), '\n\t\t');
  assert.equal(newline('    # if value:', 'python'), '\n    ');
  assert.equal(newline('    values = {"key":', 'python'), '\n    ');
  assert.equal(newline('    formatter = lambda x:', 'python'), '\n    ');
  assert.equal(newline('    if {"key":', 'python'), '\n    ');
  assert.equal(newline('    text = """\n    if value:', 'python'), '\n    ');
  assert.equal(newline('public final class Learner {', 'java'), '\n    ');
  assert.equal(newline('    if (target == values[0]) {', 'c'), '\n        ');
  assert.equal(newline('    // if (ready) {', 'cpp'), '\n    ');
});

test('选区缩进使用 UTF-16 位移，在下一行起点结束时保留下一行', () => {
  const input = 'one\n  two\nthree';
  const indent = codingLineIndentEdit(input, 1, input.indexOf('three'), 'javascript');
  assert.equal(apply(input, indent), '  one\n    two\nthree');
  assert.deepEqual([indent.selectionStart, indent.selectionEnd], [3, 14]);
  assert.equal(indent.end, input.indexOf('  two'));

  const emojiBlock = '  😀\n    beta\nlast';
  const outdent = codingLineIndentEdit(emojiBlock, 4, 14, 'python', true);
  assert.equal(apply(emojiBlock, outdent), '😀\nbeta\nlast');
  assert.deepEqual([outdent.selectionStart, outdent.selectionEnd], [2, 8]);
  const innerCaret = codingLineIndentEdit('    run()', 2, 2, 'python', true);
  assert.deepEqual([innerCaret.selectionStart, innerCaret.selectionEnd], [0, 0]);
  assert.equal(codingLineIndentEdit('noIndent()', 2, 2, 'javascript', true), null);
});

test('空行、制表符和高亮文字的编辑保留选区外内容', () => {
  const tabs = '\tfirst\n\tlast';
  const edit = codingLineIndentEdit(tabs, 2, 9, 'javascript', true);
  assert.equal(apply(tabs, edit), 'first\nlast');
  assert.equal(apply(tabs, codingLineIndentEdit(tabs, 2, 9, 'javascript')), '\t\tfirst\n\t\tlast');

  const initial = '\nvalue';
  assert.equal(apply(initial, codingLineIndentEdit(initial, 0, 0, 'python')), '    \nvalue');
  const chosen = '  if (ready) {discard\nremain';
  const position = chosen.indexOf('discard');
  const enter = codingEnterEdit(chosen, position, position + 'discard'.length, 'javascript');
  assert.equal(apply(chosen, enter), '  if (ready) {\n    \nremain');
  assert.equal(enter.selectionStart, position + 5);
});

class InputEventStub extends Event {
  constructor(type, options = {}) {
    super(type, options);
    this.inputType = options.inputType;
  }
}

class SourceStub extends EventTarget {
  ownerDocument = { defaultView: { InputEvent: InputEventStub } };
  selectionDirection = 'none';
  maxLength = -1;

  constructor(value) {
    super();
    this.value = value;
    this.selectionStart = this.selectionEnd = value.length;
  }

  focus() { this.ownerDocument.activeElement = this; }

  setSelectionRange(start, end, direction = 'none') {
    this.selectionStart = start;
    this.selectionEnd = end;
    this.selectionDirection = direction;
  }

  setRangeText(text, start, end) {
    this.value = apply(this.value, { text, start, end });
  }
}

function fire(target, type, properties = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), properties);
  target.dispatchEvent(event);
  return event;
}

test('移动回车和按钮发出一次输入事件，保留 Tab、组合输入、长度上限和只读', () => {
  const source = new SourceStub('if (ready) {');
  const indentButton = new EventTarget();
  const outdentButton = new EventTarget();
  const events = [];
  const controller = new AbortController();
  let language = 'javascript';
  source.addEventListener('input', event => events.push(event.inputType));
  bindCodingEditorTyping(source, { language: () => language, indentButton, outdentButton, signal:controller.signal });

  assert.equal(fire(source, 'keydown', { key:'Tab' }).defaultPrevented, false);
  assert.equal(fire(source, 'keydown', { key:'Enter', ctrlKey:true }).defaultPrevented, false);
  fire(source, 'compositionstart');
  assert.equal(fire(source, 'keydown', { key:'Enter' }).defaultPrevented, false);
  fire(indentButton, 'click');
  assert.equal(source.value, 'if (ready) {');
  fire(source, 'compositionend');
  assert.equal(fire(source, 'keydown', { key:'Enter', keyCode:229 }).defaultPrevented, false);
  assert.equal(fire(source, 'beforeinput', { inputType:'insertLineBreak', isComposing:true }).defaultPrevented, false);
  assert.equal(fire(source, 'beforeinput', { inputType:'insertLineBreak' }).defaultPrevented, true);
  assert.equal(source.value, 'if (ready) {\n  ');
  assert.deepEqual(events, ['insertText']);

  language = 'python';
  fire(indentButton, 'click');
  assert.equal(source.value, 'if (ready) {\n      ');
  fire(outdentButton, 'click');
  assert.equal(source.value, 'if (ready) {\n  ');
  assert.deepEqual(events, ['insertText', 'insertText', 'deleteContentBackward']);
  source.maxLength = source.value.length + 1;
  assert.equal(fire(source, 'keydown', { key:'Enter' }).defaultPrevented, false);
  fire(indentButton, 'click');
  source.readOnly = true;
  fire(outdentButton, 'click');
  assert.equal(events.length, 3);

  controller.abort();
  source.readOnly = false;
  fire(outdentButton, 'click');
  assert.equal(events.length, 3);
});
