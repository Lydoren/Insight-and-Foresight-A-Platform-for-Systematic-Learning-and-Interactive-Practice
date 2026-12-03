import assert from 'node:assert/strict';
import test from 'node:test';
import { courses } from '../src/content/index.js';
import { logicGateCodingCase, logicGateCodingHref, logicGateExerciseId, logicGateRows, readLogicGateReplay } from '../src/tools/logic-gate-bridge.js';

const codeRoute = '#/code/logic-gate-trace/trace/';
const replayRoute = '#/experiments/gates/replay/';
const inputs = [[0,0,0],[0,0,1],[0,1,0],[0,1,1],[1,0,0],[1,0,1],[1,1,0],[1,1,1]];

const fixtures = {
  AND: { first:[0,0,0,0,0,0,1,1], output:[0,1,0,1,0,1,1,0] },
  OR:  { first:[0,0,1,1,1,1,1,1], output:[0,1,1,0,1,0,1,0] },
  XOR: { first:[0,0,1,1,1,1,0,0], output:[0,1,1,0,1,0,0,1] },
};

test('每种门型的八行都符合独立真值表，两级输出相互区分', () => {
  for (const [gate,{first,output}] of Object.entries(fixtures)) {
    const rows = logicGateRows(gate);
    assert.deepEqual(rows.map(({a,b,c}) => [a,b,c]),inputs,gate);
    assert.deepEqual(rows.map(row => row.first),first,gate);
    assert.deepEqual(rows.map(row => row.output),output,gate);
    assert.ok(rows.every((row,index)=>row.gate===gate && row.step===index && row.totalSteps===7));
  }
  assert.deepEqual(logicGateRows('NOT'),[]);
});

test('全部门型和当前行经代码页往返，但判题始终接收完整的八行', () => {
  assert.equal(logicGateExerciseId,'logic-gate-trace');
  for (const [gate,{first,output}] of Object.entries(fixtures)) {
    for (const [step] of inputs.entries()) {
      const token = gate.toLowerCase()+'.'+step;
      assert.equal(logicGateCodingHref({gate},step),codeRoute+token);
      assert.deepEqual(readLogicGateReplay(token),{parameters:{gate},step});
      const coding = logicGateCodingCase(token);
      assert.deepEqual(coding.input,{gate,inputs});
      assert.deepEqual(coding.expected,first.map((value,index)=>({first:value,output:output[index]})));
      assert.equal(coding.replay.href,replayRoute+token);
    }
  }
});

test('拒绝无效门型、额外参数和越界行', () => {
  for (const token of [null,'AND.5','and.8','or.-1','xor.01','and/5','and.5.1','not.0','and.5\n']) {
    assert.equal(readLogicGateReplay(token),null);
    assert.equal(logicGateCodingCase(token),null);
  }
  for (const [config,step] of [[null,4],[{gate:'and'},4],[{gate:'AND'},7.1],[{gate:'XOR'},-1],[{gate:'OR'},'2']]) {
    assert.equal(logicGateCodingHref(config,step),null);
  }
});

test('数字逻辑章节用 111 区分两种结果，半加器仍跟在原先修之后', () => {
  const course = courses.find(item => item.id === 'cs-digital');
  const logic = course.chapters.find(chapter => chapter.id === 'digital-logic');
  const adder = course.chapters.find(chapter => chapter.id === 'digital-adder');
  assert.deepEqual(logic.prerequisiteChapters,['logic-sets']);
  assert.deepEqual(adder.prerequisiteChapters,['digital-binary','digital-logic']);
  assert.equal(logic.simulation,'gates');
  assert.match(logic.formula,/\(A AND B\) XOR C/u);
  assert.match(logic.depth.steps.join(' '),/111.*1 XOR 1.*0.*1 OR 1 = 1/u);
  assert.equal(logic.materials[0].href,'#/learn/cs-digital/digital-adder');
  assert.equal(logicGateCodingCase('and.7').expected[7].output,0);
});
