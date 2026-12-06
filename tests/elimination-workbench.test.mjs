import test from 'node:test';
import assert from 'node:assert/strict';
import {
  eliminationCodingCase, eliminationCodingHref, eliminationExerciseId, eliminationFrames, eliminationPresets,
  eliminationReplayHref, eliminationResult, readEliminationReplay, validEliminationInput,
} from '../src/tools/elimination-workbench.js';

const inputFor = (rows, strategy = 'first', digits = 2) => ({ rows, strategy, digits });
const resultFor = (status, swaps = 0, solution = [], residual = []) => ({ status, solution, residual, swaps });

test('近零主元在相同精度下显示不同的倍数、交换和原方程残差', () => {
  const { rows, digits } = eliminationPresets.find(preset => preset.id === 'small');
  const first = eliminationFrames(inputFor(rows, 'first', digits));
  const largest = eliminationFrames(inputFor(rows, 'largest', digits));
  assert.deepEqual(first.map(frame => frame.kind), ['start','pivot','eliminate','pivot','back','back','result']);
  assert.deepEqual(largest.map(frame => frame.kind), ['start','pivot','swap','eliminate','pivot','back','back','result']);
  assert.deepEqual([first[1].row,first[1].value,first[2].factor],[0,10,100000]);
  assert.deepEqual([largest[1].row,largest[1].value,largest[3].factor],[1,1000,10]);
  assert.deepEqual(largest[2].rows,[rows[1],rows[0]]);
  assert.deepEqual(first[2].rows,[[10,1000,1000],[0,-99000,-98000]]);
  assert.deepEqual(largest[3].rows,[[1000,1000,2000],[0,990,980]]);
  assert.deepEqual(first.at(-1).result,resultFor('unique',0,[1000,990],[0,-10000]));
  assert.deepEqual(largest.at(-1).result,resultFor('unique',1,[1010,990],[100,0]));
});

test('三元部分主元同幅值时优先取首行，每帧保存自己的矩阵与回代状态', () => {
  const rows = [[0,1000,1000,3000],[1000,0,1000,2000],[-1000,2000,0,3000]];
  const input = inputFor(rows,'largest',3);
  const before = structuredClone(input);
  const frames = eliminationFrames(input);
  const pivots = frames.filter(frame => frame.kind === 'pivot');
  assert.deepEqual([pivots[0].row,pivots[0].column,pivots[0].value],[1,0,1000]);
  assert.deepEqual(frames.at(-1).result,resultFor('unique',2,[1000,2000,1000],[0,0,0]));
  assert.deepEqual(frames[0].solved,[null,null,null]);
  assert.deepEqual(frames.filter(frame => frame.kind === 'back').map(frame => frame.solved),[
    [null,null,1000],[null,2000,1000],[1000,2000,1000],
  ]);
  assert.deepEqual(frames.map(frame => frame.step),frames.map((_,index) => index));
  assert.deepEqual(input,before);
  assert.notStrictEqual(frames[0].rows[0],frames[1].rows[0]);
  assert.notStrictEqual(frames[0].solved,frames[1].solved);
});

test('输入和回代按小数网格舍入，正负半格都远离零', () => {
  const rows = [[-1005,-4,1505],[0,1000,-1005]];
  assert.deepEqual(eliminationFrames(inputFor(rows))[0].rows,[[-1010,0,1510],[0,1000,-1010]]);
  assert.deepEqual(eliminationFrames(inputFor(rows,'first',3))[0].rows,rows);
  const half = inputFor([[2000,0,-1010],[0,2000,1010]]);
  assert.deepEqual(eliminationResult(half),resultFor('unique',0,[-510,510],[-10000,10000]));
});

test('先跳过没有主元的列，再按零系数行区分多解和无解', () => {
  const multiple = inputFor([[0,0,0],[0,1000,1000]]);
  const impossible = inputFor([[0,0,1000],[0,1000,1000]]);
  for (const [input,status] of [[multiple,'infinite'],[impossible,'none']]) {
    const frames = eliminationFrames(input);
    assert.deepEqual(frames.map(frame => frame.kind),['start','skip','pivot','swap','result']);
    assert.equal(frames[1].column,0);
    assert.deepEqual(frames.at(-1).result,resultFor(status,1));
  }
  const changedByRounding = [[1000,1000,2000],[1000,1004,2004]];
  assert.equal(eliminationResult(inputFor(changedByRounding)).status,'infinite');
  assert.deepEqual(eliminationResult(inputFor(changedByRounding,'first',3)),
    resultFor('unique',0,[1000,1000],[0,0]));
});

test('越界时停止当前运算并保留已完成的交换，残差按原单位独立计算', () => {
  const atLimit = inputFor([[1,-24000,0],[1250,-24000,0]],'first',3);
  assert.deepEqual(eliminationResult(atLimit),resultFor('unique',0,[0,0],[0,0]));
  const overflowing = inputFor([[0,20000,1000,1],[1,-24000,0,0],[1250,24000,0,0]],'first',3);
  const frames = eliminationFrames(overflowing);
  assert.deepEqual(frames.map(frame => frame.kind),['start','pivot','swap','result']);
  assert.deepEqual(frames.at(-1).rows,frames[2].rows);
  assert.deepEqual(frames.at(-1).result,resultFor('overflow',1));
  const back = eliminationFrames(inputFor([[1,-1,24000],[0,1,24000]],'first',3));
  assert.deepEqual(back.at(-2).solved,[null,24000000]);
  assert.deepEqual(back.at(-1).result,resultFor('overflow'));
  const residual = inputFor([[5,-14,0,24000],[0,5,-14,24000],[0,0,5,24000]]);
  assert.deepEqual(eliminationResult(residual),resultFor('unique',0,
    [7200000,4800000,2400000],[-55200000,-33600000,-12000000]));
});

test('原始千分单位、舍入策略和每个合法步骤在实验与编程间往返', () => {
  const samples = [
    inputFor([[10,1000,1000],[1000,1000,2000]],'first',2),
    inputFor([[-24000,50,0,100],[0,1941,17,-4],[0,0,24000,24000]],'largest',3),
  ];
  for (const input of samples) {
    for (const { step } of eliminationFrames(input)) {
      const href = eliminationReplayHref(input,step);
      const token = href.split('/').at(-1);
      assert.equal(href,'#/experiments/gaussianElimination/replay/'+token);
      assert.equal(eliminationCodingHref(input,step),'#/code/'+eliminationExerciseId+'/trace/'+token);
      assert.deepEqual(readEliminationReplay(token),{parameters:{input},step});
      const exercise = eliminationCodingCase(token);
      assert.deepEqual(exercise.input,input);
      assert.deepEqual(exercise.expected,eliminationResult(input));
      assert.equal(exercise.replay.href,href);
    }
  }
});

test('模型与回放拒绝非法矩阵、步骤与非规范令牌', () => {
  const input = inputFor([[10,1000,1000],[1000,1000,2000]]);
  for (const invalid of [
    null, {}, { ...input, strategy:'nearest' }, { ...input, digits:'2' },
    { ...input, rows:[] }, { ...input, rows:[[0,1,2],[0,1]] },
    { ...input, rows:[[0,1,2],[0,1.5,2]] }, { ...input, rows:[[0,1,2],[0,-24001,2]] },
    { ...input, rows:[[0,1,2],Array(3)] },
  ]) {
    assert.equal(validEliminationInput(invalid),false);
    assert.deepEqual(eliminationFrames(invalid),[]);
    assert.equal(eliminationResult(invalid),null);
    assert.equal(eliminationCodingHref(invalid,0),null);
  }
  const beyond = eliminationFrames(input).length;
  for (const step of [-1,0.25,'0',beyond]) assert.equal(eliminationReplayHref(input,step),null);
  const token = eliminationReplayHref(input,0).split('/').at(-1);
  const [version,method,digits,size,packed] = token.split('.');
  const withCells = (cells,n=size) => [version,method,digits,n,cells,0].join('.');
  for (const invalid of [
    token+'\n',token.replace('v1.','v2.'),
    token.replace('.f.','.x.'),token.replace(/\.0$/u,'.00'),token.replace(/\.0$/u,'.'+beyond),
    withCells('zzzz'+packed.slice(4)),withCells(packed,3),withCells(packed.toUpperCase()),
  ]) {
    assert.equal(readEliminationReplay(invalid),null,invalid);
    assert.equal(eliminationCodingCase(invalid),null,invalid);
  }
});
