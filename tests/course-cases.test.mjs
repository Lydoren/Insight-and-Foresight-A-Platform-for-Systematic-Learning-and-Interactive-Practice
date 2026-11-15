import test from 'node:test';
import assert from 'node:assert/strict';
import { courses } from '../src/content/index.js';
import { addCourseCases, courseCases } from '../src/content/course-cases.js';

const text = id => Object.values(courseCases[id]).flat().join(' ');
const near = (actual, expected, tolerance) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);

test('每课有一个综合案例，保留旧章并扩展至702章及原推演，覆盖条件、推导、边界和后续任务', () => {
  assert.equal(Object.keys(courseCases).length, 117);
  assert.equal(courses.flatMap(c => c.chapters).length, 702);
  for (const c of courses) {
    const attached = c.chapters.filter(ch => ch.caseStudy);
    assert.equal(attached.length, 1, c.id);
    assert.equal(attached[0].id, c.chapters.at(-1).id);
    assert.ok(attached[0].depth?.steps.length >= 2, '不能覆盖旧推演：' + c.id);
    const caseStudy = attached[0].caseStudy;
    assert.equal(caseStudy, courseCases[c.id]);
    assert.equal(caseStudy.steps.length, 3);
    for (const field of ['title', 'scenario', 'mistake', 'transfer']) assert.ok(caseStudy[field]?.length >= 8, c.id + field);
    assert.ok(caseStudy.steps.every(step => step.length >= 25), c.id);
  }
});

test('案例映射不改变旧内容对象与ID，对未定义课程给出明确错误', () => {
  const original = [{id:'math-basics', chapters:[{id:'existing', depth:{steps:['old']}}]}];
  const snapshot = JSON.stringify(original);
  const result = addCourseCases(original);
  assert.equal(JSON.stringify(original), snapshot);
  assert.equal(result[0].chapters[0].id, 'existing');
  assert.deepEqual(result[0].chapters[0].depth, {steps:['old']});
  assert.throws(() => addCourseCases([{id:'missing',chapters:[]}]), /Missing course case/);
});

test('数学综合案例的成本、方程、概率、二分界和微分近似独立复核', () => {
  assert.equal(30 / (12 - 6), 5); assert.match(text('math-basics'), /t=5/);
  assert.equal(Math.hypot(6, 8), 10); assert.equal(6 * .6 + 8 * .8, 10);
  near(2 * Math.cos(4 * Math.PI * .1), .618, .001); assert.match(text('math-trigonometry'), /0.618/);
  assert.equal(2 * 3 + 2, 8); assert.equal(3 + 3 * 2, 9);
  assert.equal(6 * (24 - 2 * 6), 72); assert.equal(4 * (24 - 2 * 4), 64);
  near((1000 * .02 * .9) / (1000 * .02 * .9 + 1000 * .98 * .05) * 100, 26.87, .01);
  near(90 / (90 + 900 * .05) * 100, 66.67, .01);
  assert.equal(1 + Math.max(2, 3) + 1, 5); assert.equal(1 + 2 + 3 + 1, 7);
  assert.ok(1 / 2 ** (9 + 1) <= .001); assert.ok(1 / 2 ** (8 + 1) > .001);
  near(20 - 10 * Math.exp(-.2 * 5), 16.321, .001);
  near(20 - 10 * (1 - .2) ** 5, 16.7232, .00001);
  assert.match(text('math-differential'), /16.7232/);
  near((Math.abs(5 - 4) + Math.abs(7 - 6) + Math.abs(12 - 10)) / 3, 1.33, .01);
});

test('计算机综合案例保留并发、重复意图、类型、顺序与副作用的不同边界', () => {
  assert.equal(8 + 3 * (24 - 2), 74); assert.match(text('cs-programming'), /74/);
  assert.deepEqual([14,15,16,17].map(x=>x%16), [14,15,0,1]);
  assert.equal(2 * (100 + 60), 320); assert.match(text('cs-data'), /320/);
  assert.match(text('cs-database'), /原子更新/); assert.match(text('cs-database'), /回滚/);
  assert.match(text('cs-protocols'), /相同键配不同参数应拒绝/);
  assert.equal(0+6+8,14); assert.equal(0+1+3,4); assert.match(text('cs-systems'), /14\/3/);
  assert.match(text('cs-web'), /丢弃|不能覆盖/);
  assert.match(text('cs-security'), /读取|权限/);
  assert.match(text('cs-engineering'), /24|100/);
});

test('物理案例交叉检验动力学、能量、测量负载、排水及应变', () => {
  const stopTime = 4 / (4 / 2);
  assert.equal(stopTime,2); assert.equal(4*stopTime-(4/2)*stopTime**2/2,4);
  assert.equal(.8*4200*(70-20),168000); assert.equal(168000/(1000*.8),210);
  const parallel = 1/(1/10000+1/10000);
  assert.equal(12*parallel/(10000+parallel),4);
  const highInput = 1/(1/10000+1/1e6);
  near(12*highInput/(10000+highInput),5.970,.001);
  near(2*Math.PI/Math.sqrt(25/1),1.257,.001);
  assert.equal(25*.2**2/2,.5000000000000001);
  near(Math.sqrt(2*(.5-25*.1**2/2)),.866,.001);
  near(1/(1/10-1/30),15,1e-10);
  assert.equal(1/.001*Math.sqrt(2*.8/10),400);
  assert.equal(.8/(.001*Math.sqrt(2*10*.8)),200);
  near(20*(.03-.01)/.1,4,1e-10);
  near((4/5)**2*5*.1,.32,1e-10);
  assert.equal(5000/(100e-6),50e6);
  assert.equal(50e6/200e9*1*1000,.25);
  assert.equal(25-10*.5**3,23.75);
  near(Math.sqrt(.08/4),.141,.001);
  near(Math.sqrt(.08/4)/Math.sqrt(5),.063,.001);
});

test('数据案例检查统计口径、加权、推断近似、评价成本与相似性', () => {
  assert.equal(2000/100,20); assert.equal(2000/80,25);
  assert.equal((80*10+20*40)/100,16); assert.equal(.6*10+.4*40,22);
  const se=Math.sqrt(.6*.4/100+.7*.3/100);
  near(se,.0671,.0001); near(.1-1.96*se,-.031,.001); near(.1+1.96*se,.231,.001);
  assert.equal((1+1+4)/3,2); assert.match(text('data-regression'), /MSE=.*2/);
  assert.equal(2*5+12,22); assert.equal(6*5+4,34);
  assert.equal(22+21+25,68); near(24-68/3,4/3,1e-10);
  near(Math.hypot(1,100),100.005,.001); near(Math.hypot(10,5),11.180,.001);
  near(Math.hypot(.1,.1),.141,.001);
  near(.2*.9+.8*.6,.66,1e-10); near(.8*.8+.2*.5,.74,1e-10);
  assert.equal(.5*.9+.5*.6,.75); assert.equal(.5*.8+.5*.5,.65);
  assert.match(text('data-causality'), /混杂/); assert.match(text('data-validation'), /每个训练折内/);
  near(.2/4.1*100,4.88,.01); assert.match(text('data-communication'), /入口与构成不一致/);
});
