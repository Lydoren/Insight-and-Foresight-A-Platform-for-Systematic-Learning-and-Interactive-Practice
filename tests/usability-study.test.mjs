import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyUsabilityStudy, exampleUsabilityStudy, parseUsabilityStudy, summarizeUsabilityPairs, validateUsabilityPair } from '../src/tools/usability-study.js';

test('可用性差值只纳入两次都独立完成的匿名对，按实际顺序分组，另外保留提示与失败', () => {
  const study = exampleUsabilityStudy();
  const view = summarizeUsabilityPairs(study.rows);
  assert.equal(view.pairs, 4);
  assert.equal(view.count, 3);
  assert.equal(view.median, -5);
  assert.deepEqual(view.deltas.map(item => item.difference), [-9,-5,0]);
  assert.deepEqual(view.groups, {AB:{total:2,count:2,median:-4.5},BA:{total:2,count:1,median:-5}});
  assert.deepEqual(view.a, {independent:3,assisted:0,incomplete:1});
  assert.deepEqual(view.b, {independent:3,assisted:1,incomplete:0});
  assert.equal(summarizeUsabilityPairs([]).median, null);
});

test('时间精度、编号及缺失值与导入共享约束', () => {
  const study = exampleUsabilityStudy();
  const pair = { ...study.rows[0], id:'  q-9 ', a:{ outcome:'independent', seconds:10.12345 } };
  assert.deepEqual(validateUsabilityPair(pair), { ...pair, id:'Q-9', a:{outcome:'independent', seconds:10.1} });
  assert.equal(validateUsabilityPair({ ...pair, order:'AA' }), null);
  assert.equal(validateUsabilityPair({ ...pair, a:{outcome:'independent',seconds:null} }), null);
  assert.equal(validateUsabilityPair({ ...pair, b:{outcome:'incomplete',seconds:Infinity} }), null);
  assert.deepEqual(parseUsabilityStudy(JSON.stringify(study)), study);
  assert.deepEqual(parseUsabilityStudy('\uFEFF'+JSON.stringify(emptyUsabilityStudy())), emptyUsabilityStudy());
  assert.equal(parseUsabilityStudy(JSON.stringify({...study, rows:[study.rows[0], {...study.rows[0], id:'p01'}]})), null);
  assert.equal(parseUsabilityStudy(JSON.stringify({...study, task:'对'.repeat(200)})), null);
  assert.equal(parseUsabilityStudy('{'.repeat(40_000)), null);
});

test('按配对差的中位数做描述，向上抄写的失配读数独立保留', () => {
  const { rows } = exampleUsabilityStudy();
  const changed = rows.slice(0,2).map((row, index) => index ? {
    ...row, b:{...row.b,seconds:32},
  } : row);
  const view = summarizeUsabilityPairs(changed);
  assert.equal(view.median, 0.5);
  assert.equal(view.groups.AB.median, -9);
  assert.equal(view.groups.BA.median, 10);
});

test('复测输入按真实配对导出为编程题支持的微秒格式，仅包含耗时', async () => {
  const { pairedUsabilityCodeInput } = await import('../src/tools/usability-study.js');
  const { rows } = exampleUsabilityStudy();
  assert.deepEqual(pairedUsabilityCodeInput(rows), {
    baseline: [27000000, 22000000, 19000000],
    candidate: [18000000, 17000000, 19000000], unit: 'us',
  });
  assert.equal(pairedUsabilityCodeInput([rows.at(-1)]), null);
  assert.equal(pairedUsabilityCodeInput(Array(31).fill(rows[0])), null);
});
