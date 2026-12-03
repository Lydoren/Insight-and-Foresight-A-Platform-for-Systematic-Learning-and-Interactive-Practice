import assert from 'node:assert/strict';
import test from 'node:test';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import {
  compilerCodingCase, compilerCodingHref, compilerExerciseId, storeCompilerCodingCase,
} from '../src/tools/coding-lab-bridge.js';
import {
  compilerProjectHref, compilerProjectLimits, compilerReplayHref, decodeCompilerProjectState, encodeCompilerProjectState,
} from '../src/tools/compiler-project-state.js';

const source = ' x - (3 * 4) ';
const bindings = '  x = 20,\n  spare = 4  ';

test('项目链接限定输入长度，精确往返表达式文本、绑定和折叠选择', () => {
  const snapshot = { source:'2 + @\n式 🙂', bindings:'x=3, ???', folded:true };
  const token = encodeCompilerProjectState(snapshot);
  assert.match(token, /^v1-[A-Za-z0-9_-]+$/u);
  assert.deepEqual(decodeCompilerProjectState(token), snapshot);
  assert.equal(compilerProjectHref(snapshot), '#/computer-studio/project/compiler/' + token);
  assert.equal(compilerReplayHref(snapshot, 0), '#/experiments/compilerTrace/replay/' + token + '/0');
  assert.equal(compilerProjectHref(), '#/computer-studio/project/compiler');
  assert.equal(compilerReplayHref(), '#/experiments/compilerTrace');
  assert.equal(compilerCodingHref(snapshot), null);

  const longest = {
    source:'\ud800'.repeat(compilerProjectLimits.source),
    bindings:'\u0000'.repeat(compilerProjectLimits.bindings),
    folded:false,
  };
  assert.deepEqual(decodeCompilerProjectState(encodeCompilerProjectState(longest)),longest);
  assert.equal(encodeCompilerProjectState({ ...snapshot, source:'🙂'.repeat(61) }), null);
  assert.equal(encodeCompilerProjectState({ ...snapshot, bindings:' '.repeat(151) }), null);
  assert.equal(encodeCompilerProjectState({ ...snapshot, folded:'true' }), null);
  const withExtraField = 'v1-' + Buffer.from(JSON.stringify([source, bindings, false, 'extra'])).toString('base64url');
  for (const bad of [undefined, token + '=', token + '\n', '../trace', 'v1-a', 'v1-' + '_'.repeat(2400), withExtraField]) {
    assert.equal(decodeCompilerProjectState(bad), null);
  }
});

test('从同一个输入生成原版和折叠版指令，返回推演各自终帧', () => {
  const presumed = [
    [{op:'LOAD',arg:'x'},{op:'PUSH',arg:3},{op:'PUSH',arg:4},{op:'MUL'},{op:'SUB'}],
    [{op:'LOAD',arg:'x'},{op:'PUSH',arg:12},{op:'SUB'}],
  ];
  for (const folded of [false, true]) {
    const state = { source, bindings, folded };
    const token = encodeCompilerProjectState(state);
    assert.equal(compilerCodingHref(state), '#/code/expression-stack-machine/trace/' + token);
    const example = compilerCodingCase(token);
    const instructions = presumed[Number(folded)];
    assert.deepEqual(example.input, { instructions, bindings:{x:20,spare:4} });
    assert.deepEqual(example.expected, { value:8 });
    assert.equal(example.replay.href, '#/experiments/compilerTrace/replay/' + token + '/' + instructions.length);
    const markup = codingWorkspacePage(compilerExerciseId, true, token);
    assert.match(markup, /data-code-run="lab">运行本次编译指令/u);
    assert.ok(markup.includes('href="' + example.replay.href + '"'));
  }
});

test('普通诊断保留项目和推演链接，无法完成的执行不能生成同组测试', () => {
  for (const [source,bindings] of [['2+@3',''],['2+*3',''],['4/0',''],['2+x',''],['2+3','x=2,x=3'],['x*x','x=1e300']]) {
    const state = { source, bindings, folded:false };
    const token = encodeCompilerProjectState(state);
    assert.ok(token);
    assert.equal(compilerCodingHref(state), null, source);
    assert.equal(compilerCodingCase(token), null, source);
    assert.ok(compilerReplayHref(state).includes('/replay/' + token));
    assert.doesNotMatch(codingWorkspacePage(compilerExerciseId, true, token), /data-code-run="lab"/u);
  }
});

test('旧的无快照入口仍读会话数据，损坏新链接不会偷用旧数据', () => {
  assert.equal(compilerCodingCase(), null);
  const old = { input:{instructions:[{op:'PUSH',arg:999}],bindings:{}}, expected:{value:999} };
  storeCompilerCodingCase(old);
  assert.deepEqual(compilerCodingCase(), old);
  assert.match(codingWorkspacePage(compilerExerciseId, true), /data-code-run="lab">运行本次编译指令/u);
  assert.equal(compilerCodingCase('invalid-token'), null);
  assert.doesNotMatch(codingWorkspacePage(compilerExerciseId, true, 'invalid-token'), /data-code-run="lab"/u);
  assert.deepEqual(compilerCodingCase(encodeCompilerProjectState({ source:'1' })).expected, { value:1 });
});
