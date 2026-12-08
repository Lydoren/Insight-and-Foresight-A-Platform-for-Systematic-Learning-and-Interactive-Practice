import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applicationCsModels } from '../src/labs/application-cs.js';
import {
  buildHuffmanTree,decodeHuffman,encodeHuffman,huffmanBitPath,huffmanPresets,huffmanReplayHref,huffmanSymbolLabel,
  readHuffmanInput,readHuffmanReplay,traceHuffmanMerges,
} from '../src/tools/huffman-learning.js';

function prep(mode,raw) {
  const data=readHuffmanInput(mode,raw);
  assert.equal(data.error,undefined);
  return {data,plan:buildHuffmanTree(data.rows)};
}

test('频数例题保留原实验的四次合并、五个码字及 124 位有效载荷', () => {
  const {data,plan}=prep('frequency',huffmanPresets[0].raw);
  const frames=traceHuffmanMerges(plan);
  const old=applicationCsModels.huffmanBuild({},48);
  assert.deepEqual(frames.map(({phase})=>phase),['ready','select','merge','select','merge','select','merge','select','merge']);
  assert.deepEqual(frames[1].forest.map(({id,weight})=>[id,weight]),[['A',5],['B',9],['C',12],['D',13],['E',16]]);
  assert.deepEqual(frames[2].forest.map(({id,weight})=>[id,weight]),[['C',12],['D',13],['M1',14],['E',16]]);
  assert.deepEqual(plan.merges.map(({weight})=>weight),[14,25,30,55]);
  assert.deepEqual(plan.codes.map(({symbol,bits})=>[symbol,bits]),[['A','100'],['B','101'],['C','00'],['D','01'],['E','11']]);
  assert.deepEqual(plan.codes,old.codes);
  assert.equal(plan.payloadBits,124);
  assert.equal(plan.fixedBits,165);
  assert.equal(plan.payloadBits,plan.accumulated.at(-1));
  assert.equal(encodeHuffman(plan,data.sample).bits.length,124);
});

test('同频规则由最小叶码点决定，输入和队列书写顺序改变时码表保持相同', () => {
  const {plan}=prep('text','DCBAABCＤ');
  assert.notEqual(plan.codes.length,4);
  const one=prep('text','DCBAABCD').plan;
  const other=prep('frequency','C:2\nB:2\nD:2\nA:2').plan;
  assert.deepEqual(one.codes,other.codes);
  assert.deepEqual(one.codes.map(({bits})=>bits),['00','01','10','11']);
  const repeated=prep('frequency','A:1\nB:1\nC:2\nD:2').plan;
  assert.deepEqual(repeated.snapshots[1].map(({id})=>id),['M1','C','D']);
  assert.deepEqual(repeated.merges[1].children.map(({id})=>id),['M1','C']);
});

test('独立枚举所有合并次序验证贪心总成本，频数权重与码字长度可独立复算', () => {
  function minimalCost(weights) {
    if (weights.length===1) return 0;
    let best=Infinity;
    for (let i=0;i<weights.length;i++) {
      for (let j=i+1;j<weights.length;j++) {
        const sum=weights[i]+weights[j];
        const rest=weights.filter((_,index)=>index!==i && index!==j);
        best=Math.min(best,sum+minimalCost([sum,...rest]));
      }
    }
    return best;
  }
  for (const weights of [[1,2],[2,3,4,7],[5,9,12,13,16],[1,1,1,9,9,9]]) {
    const plan=buildHuffmanTree(weights.map((weight,i)=>({symbol:String.fromCharCode(65+i),weight})));
    assert.equal(plan.payloadBits,minimalCost(weights));
    for (const {bits} of plan.codes) {
      assert.equal(plan.codes.filter(row=>row.bits.startsWith(bits)).length,1);
    }
  }
});

test('Unicode 文本、空格和单一符号可逐位往返，截断只返回已译出的完整前缀', () => {
  const {data,plan}=prep('text','🐭 拾迹🐭\n拾');
  const encoded=encodeHuffman(plan,data.sample);
  const complete=decodeHuffman(plan,encoded.chunks.map(({bits})=>bits).join(' '));
  assert.equal(complete.error,'');
  assert.equal(complete.text,data.sample);
  assert.deepEqual(complete.chunks,encoded.chunks);
  assert.equal(huffmanSymbolLabel(' '),'空格');
  const crossing=plan.codes.find(({bits})=>bits.length>1);
  assert.equal(huffmanBitPath(plan.tree,crossing.bits).at(-1),crossing.symbol);
  const short=decodeHuffman(plan,encoded.bits+crossing.bits.slice(0,-1));
  assert.equal(short.text,data.sample);
  assert.equal(short.tail,crossing.bits.slice(0,-1));
  assert.match(short.error,/内部节点/);
  assert.match(decodeHuffman(plan,'0x11').error,/只接受/);
  assert.ok(encodeHuffman(plan,'Z').error);
  const single=prep('text','🐭🐭🐭').plan;
  assert.equal(single.codes[0].bits,'0');
  assert.equal(single.payloadBits,3);
  assert.equal(single.accumulated.at(-1),0);
  assert.equal(decodeHuffman(single,'00 0').text,'🐭🐭🐭');
  assert.match(decodeHuffman(single,'001').error,/单一符号/);
  assert.equal(decodeHuffman(single,'001').text,'🐭🐭');
});

test('输入和回放边界明确，规范频数表与原有文本可按指定帧复现', () => {
  for (const [mode,raw] of [
    ['text',''], ['text','ABCDEFGHIJK'], ['text','a'.repeat(161)], ['text','\ud800'],
    ['frequency','A:2\nA:3'], ['frequency','A:0'], ['frequency','A:1.5'], ['frequency','A:120,B:41'],
    ['frequency','A:2,,B:4'], ['frequency','AB:2'],
  ]) assert.ok(readHuffmanInput(mode,raw).error);
  for (const [mode,raw] of [['frequency','🐭＝2，A: 4'],['text','🐭\n 拾迹'],['text','\ufeff拾迹'],['text','🐭'.repeat(160)]]) {
    const data=readHuffmanInput(mode,raw);
    const url=huffmanReplayHref(data,3);
    const token=url.split('/').at(-2);
    assert.deepEqual(readHuffmanReplay(token),{mode,raw:data.raw});
  }
  for (const token of ['v9.t.YQ','v1.t.','v1.t._w','v1.t.YQ=','v1.F.YQ','v1.f.WA','v1.t.A']) assert.equal(readHuffmanReplay(token),null);
});
