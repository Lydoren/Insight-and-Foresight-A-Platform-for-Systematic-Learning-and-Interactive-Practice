import test from 'node:test';
import assert from 'node:assert/strict';
import {compareLabConditions,labComparisonVisual,comparisonCSVRows,comparisonTable} from '../src/labs/comparison.js';
import {experimentReadingsCSV} from '../src/labs/advanced.js';
import {learningPathModels} from '../src/labs/learning-path-models.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('牛顿两种方法从相同零初值同步推进，轨迹只含已发生步骤',()=>{
 const c=compareLabConditions('safeguardedNewton',{start:0},{start:0,method:'plain'},1);
 const row=c.rows.find(r=>r.at===1&&r.label==='近似 x');assert.equal(row.current,1);assert.equal(row.reference,0);assert.equal(row.delta,1);assert.equal(c.rows.length,4);
 assert.match(c.reference.last.kind,/导数为零/);assert.match(labComparisonVisual(c),/data-comparison-series="reference"/);
 assert.match(compareLabConditions('safeguardedNewton',{target:8},{target:2},3).note,/不同方程/);
});
test('队列使用相同毫秒横轴比较完整占用及丢弃轨迹',()=>{
 const c=compareLabConditions('embeddedSampling',{servicePeriod:20},{servicePeriod:40},24);
 const rows=c.rows.filter(r=>r.label==='缓存占用');assert.equal(rows.length,25);assert.equal(rows.at(-1).at,240);
 assert.deepEqual([rows.at(-1).current,rows.at(-1).reference,rows.at(-1).delta],[1,6,-5]);
 const dropped=c.rows.find(r=>r.label==='累计丢弃'&&r.at===240);assert.deepEqual([dropped.current,dropped.reference],[0,1]);
 assert.ok(c.rows.filter(r=>r.label==='最近样本重建电压').every(r=>r.unit==='V'));
});
test('能级分布按阶段揭示，差值用百分点且归一化差和为零',()=>{
 const hidden=compareLabConditions('boltzmannLevels',{temperature:2},{temperature:1},2);assert.ok(!hidden.rows.some(r=>r.label==='占据概率'));assert.doesNotMatch(labComparisonVisual(hidden),/占据概率/);
 const c=compareLabConditions('boltzmannLevels',{temperature:2},{temperature:1},3),rows=c.rows.filter(r=>r.label==='占据概率');
 near(rows.reduce((s,r)=>s+r.current,0),100);near(rows.reduce((s,r)=>s+r.delta,0),0);
 const q=Math.exp(-.5);near(rows[0].current,100/(1+q)**2);
 assert.ok(comparisonCSVRows(c).some(r=>r[0]==='同步差值'&&r[3]==='百分点'));
});
test('反传比较学习率，未展示步骤不泄漏新权重和损失',()=>{
 const a={input:2,weight:.1,rate:2},b={input:2,weight:.1,rate:.2};
 const early=compareLabConditions('neuralBackprop',a,b,3);assert.ok(!early.rows.some(r=>r.label==='更新后权重'));
 const c=compareLabConditions('neuralBackprop',a,b,5);near(c.current.nextWeight,3.3);near(c.current.nextLoss,15.68);near(c.reference.nextLoss,.0128);
 const kink=compareLabConditions('neuralBackprop',{weight:0},{weight:.5},4);assert.equal(kink.rows.find(r=>r.label==='中心差分梯度').current,null);assert.doesNotMatch(labComparisonVisual(kink),/NaN|undefined|Infinity/);
});
test('CSV保留冻结读数并独立附加同步轨迹；输入不可被比较改写',()=>{
 const parameters={servicePeriod:20},baseline={parameters:{servicePeriod:40,step:2},metrics:{acquired:2,processed:0,dropped:0}},before=JSON.stringify(baseline);
 const r=learningPathModels.embeddedSampling(parameters,24),csv=experimentReadingsCSV('embeddedSampling',parameters,r,baseline);
 assert.match(csv,/"对照","进度","2","步"/);assert.match(csv,/"同步说明","比较步","24","步"/);
 assert.match(csv,/"同步差值","240 \/ 缓存占用","-5","条"/);assert.equal(JSON.stringify(baseline),before);
 assert.equal(compareLabConditions('unknown',{}, {},1),null);
 for(const id of Object.keys(learningPathModels)){const c=compareLabConditions(id,{}, {},3);assert.ok(c.rows.every(r=>r.delta===null||r.delta===0));assert.match(comparisonTable(c),/scope="col"/);}
});
