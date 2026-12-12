import test from 'node:test';
import assert from 'node:assert/strict';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspaceRoutePage } from '../src/pages/coding-workspace-entry.js';
import { typingDrills } from '../src/tools/computer-studio.js';
import { hasTypedProgram, markTypedProgram, sumFunction } from '../src/tools/typed-program.js';
import { readCodeDraft, writeCodeDraft, writeCodingLanguage } from '../src/tools/coding-workspace.js';

const drill = typingDrills.find(item => item.id === 'study-minutes');
const exercise = codingExercises.find(item => item.id === drill.id);
const page = (suffix = ['typing'], id = drill.id) =>
  codingWorkspaceRoutePage(id, suffix, ['#', 'code', id, ...suffix].join('/'));
const source = html => html.match(/<textarea [^>]*data-code-source[^>]*>\n([\s\S]*?)<\/textarea>/u)?.[1];

function store(t, name, blocked = false) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, name);
  const map = new Map();
  const storage = {
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
  };
  Object.defineProperty(globalThis, name, {
    configurable: true,
    get() {
      if (blocked) throw new Error('Storage unavailable');
      return storage;
    },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, name, previous);
    else delete globalThis[name];
  });
  return map;
}

test('只有精确敲完最后一练才带入程序，会话中只写一个标志，异常内容不能进入编辑器', t => {
  const session = store(t, 'sessionStorage');
  assert.equal(drill.target, sumFunction);
  for (const value of [null, '', [sumFunction], sumFunction.trimEnd()+' ', sumFunction.replaceAll('\n', '\r\n'),
    sumFunction.replace('+=', '-='), sumFunction+'\nconsole.log(1)', sumFunction.slice(0, -1)]) {
    assert.equal(markTypedProgram(value), false);
  }
  assert.equal(hasTypedProgram(), false);
  assert.equal(session.size, 0);
  assert.match(page(), /data-coding-typing="missing"/u);
  assert.match(page(), /请先完成「统计学习用时」打字练习/u);
  assert.equal(source(page()), exercise.starters.javascript);
  assert.equal(markTypedProgram(drill.target), true);
  assert.equal(hasTypedProgram(), true);
  assert.deepEqual([...session.values()], ['1']);
  assert.equal(source(page()), sumFunction);
  session.set([...session.keys()][0], 'function solve() { throw new Error("unexpected"); }');
  assert.equal(hasTypedProgram(), false);
  assert.equal(source(page()), exercise.starters.javascript);
  session.clear();
  assert.equal(hasTypedProgram(), false);
});

test('临时副本固定使用 JavaScript，不污染草稿、原语言及其他题目和实验路由', t => {
  const local = store(t, 'localStorage');
  store(t, 'sessionStorage');
  const js = 'function solve(input) { return 999; }';
  const python = 'def solve(input):\n    return 998';
  writeCodeDraft(drill.id, 'javascript', js);
  writeCodeDraft(drill.id, 'python', python);
  writeCodingLanguage('python');
  const before = [...local];
  const ordinary = page([]);
  assert.equal(source(ordinary), python);
  assert.equal(source(page()), exercise.starters.javascript);
  markTypedProgram(sumFunction);
  const html = page();
  assert.match(html, /data-coding-typing="ready"/u);
  assert.match(html, /data-coding-language="javascript"/u);
  assert.match(html, /data-code-typing-back/u);
  assert.match(html, /data-code-typing-exit/u);
  assert.match(html, /data-code-phase="idle"/u);
  assert.match(html, /data-code-run="all"/u);
  assert.doesNotMatch(html, /data-code-language="python"|data-code-download-native|data-coding-trace/u);
  assert.equal(source(html), sumFunction);
  assert.equal(page([]), ordinary);
  assert.equal(source(page(['language', 'javascript'])), js);
  assert.equal(readCodeDraft(drill.id, 'python'), python);
  assert.deepEqual([...local], before);
  for (const other of [page(['typing'], 'utf8-byte-budget'), page(['typing', 'language', 'javascript']),
    page(['trace', 'typing']), page(['typing', 'extra'])]) {
    assert.doesNotMatch(other, /data-coding-typing|data-code-typing-exit/u);
    assert.notEqual(source(other), sumFunction);
  }
});

test('会话存储禁用时，打字和编程的不同入口仍可在同一文档交接', async t => {
  store(t, 'sessionStorage', true);
  const key = Symbol.for('zhiwei:typing:study-minutes:v1');
  t.after(() => { delete globalThis[key]; });
  const typingEntry = await import('../src/tools/typed-program.js?typing-entry');
  assert.equal(typingEntry.markTypedProgram(sumFunction.slice(1)), false);
  assert.equal(hasTypedProgram(), false);
  assert.equal(typingEntry.markTypedProgram(sumFunction), true);
  assert.equal(hasTypedProgram(), true);
  assert.equal(source(page()), sumFunction);
});
