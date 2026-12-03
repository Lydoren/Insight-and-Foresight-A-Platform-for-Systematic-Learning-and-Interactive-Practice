import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, questions } from '../src/content/index.js';
import { questionFigure } from '../src/components/question-figure.js';

function answer(chapter, suffix=1) {
  const question = questions.find(q => q.id === `qx-${chapter}-${suffix}`);
  assert.ok(question, chapter);
  return question.choices[question.answer];
}
const number = (chapter, suffix=1) => Number.parseFloat(answer(chapter,suffix).replace('−','-'));

test('每个实际章节都有对应练习，新增练习的题干不重复', () => {
  for(const course of courses) for(const chapter of course.chapters)
    assert.ok(questions.some(q=>q.courseId===course.id && q.chapterId===chapter.id && chapter.concepts.includes(q.concept)), chapter.id);
  const extra=questions.filter(q=>q.id.startsWith('qx-'));
  assert.equal(extra.length,212);
  assert.equal(new Set(extra.map(q=>q.prompt)).size,extra.length);
  // This regression counts the original + first expansion corpus, excluding later authored sets.
  assert.deepEqual(Object.fromEntries(['math','cs','physics','data'].map(s=>[s,questions.filter(q=>q.subject===s && !/^(qa|qr|qn|q-core|q-revision|q-topic|q-programming-minutes|q-cs-trees-hash-tombstones|q-testing-branch-merge|q-testing-merge-verification)-/.test(q.id)).length])),{math:68,cs:68,physics:64,data:64});
});

test('数学新题按单位、向量、矩阵、微积分和计数定义独立验算', () => {
  assert.equal(number('number-units'),500/(1+4));
  assert.equal(number('number-units',2),2*50000/100);
  assert.equal(number('relations-equations'),(60-20)/8);
  assert.equal(answer('function-model'),'0<x<5');
  assert.equal(number('geometry-distance'),Math.hypot(4-1,6-2)*100);
  assert.equal(answer('vector-direction').replaceAll('−','-'),`(${-(3-1)},${-(-2+5)})`);
  assert.equal(number('geometry-projection'),3*1+4*0);
  assert.equal(number('geometry-projection',2),3**2);
  assert.equal(answer('matrix-product'),'2×4');
  assert.equal(answer('linear-transform'),'(2,6)');
  assert.equal(number('linear-transform',2),2*3);
  assert.equal(number('calculus-limit'),1+1);
  assert.equal(number('derivative'),2*2);
  assert.equal(number('calculus-extrema'),Math.max((-1)**2,0**2,2**2));
  assert.equal(number('calculus-integral'),3*4);
});

test('概率、建模与数值计算结果独立验算', () => {
  assert.ok(Math.abs(number('probability-events')-(1-0.7))<1e-12);
  assert.ok(Math.abs(number('probability-conditional')-0.9*0.8)<1e-12);
  assert.equal(number('statistics-summary'),(2+4+6)/3+3);
  assert.equal(number('discrete-counting'),5*4/2);
  assert.equal(number('discrete-graphs'),4*3/2);
  assert.equal(number('discrete-graphs',2),8-1);
  assert.equal(number('model-fitting'),9-12);
  assert.equal(number('model-validation'),5*(22-20));
  assert.equal(number('math-calculus-application'),20/2);
  assert.equal(number('math-probability-application'),18/(18+12)*100);
  assert.equal(number('math-modeling-application'),(Math.abs(10-12)+Math.abs(20-19)+Math.abs(30-33))/3);
  assert.ok(Math.abs(number('numerical-error')-Math.abs(10-9.8)/10*100)<1e-12);
  assert.equal(number('numerical-integral'),(0+2)*2/2);
  assert.equal(number('fixed-iteration'),0.5*4);
});

test('物理应用题保留模型条件并核算力、波、电路、热与光学', () => {
  assert.equal(number('motion-velocity'),3*4);
  assert.equal(number('motion-acceleration'),(8-2)/3);
  assert.equal(number('motion-forces'),(6-2)/2);
  assert.equal(number('motion-work'),2**2);
  assert.equal(number('motion-work',2),5*3);
  assert.equal(number('waves-period'),20/10);
  assert.equal(number('waves-propagation'),20/5);
  assert.equal(number('circuit-current'),6/3);
  assert.equal(number('circuit-connections'),1/(1/6+1/6));
  assert.equal(number('thermal-efficiency'),1000*0.3);
  assert.equal(number('control-sampling'),1/20);
  assert.equal(number('physics-motion-application'),6*1);
  assert.equal(number('physics-waves-application'),340*0.2/2);
  assert.equal(number('physics-circuits-application'),6/2);
  assert.equal(number('physics-thermal-application'),20+(80-20)/2);
  assert.equal(number('physics-control-application'),(1-0.5)*8);
  assert.equal(number('optics-lens'),Math.round(1/(1/10-1/30)));
  assert.equal(number('fluids-pressure'),1000*10*1);
  assert.equal(number('fluids-buoyancy'),1000*10*0.002);
  assert.equal(number('fluids-case'),2/5);
});

test('计算与数据练习按明确分母、聚类目标、时间窗口核算', () => {
  assert.equal(number('programming-variables'),Number('12')+3);
  assert.equal(number('programming-control'),[2,4,6].reduce((a,b)=>a+b,0));
  assert.equal(number('programming-functions'),2*3+2*4);
  assert.equal(number('data-grouping'),(2*10+8*20)/10);
  assert.equal(number('database-query'),3);
  assert.equal(number('cs-data-application'),(20+180)/(2+6));
  assert.equal(number('cs-systems-application'),9-2);
  assert.equal(number('regression-fit'),2*4+1);
  assert.equal(number('confusion-matrix'),16/20*100);
  assert.equal(number('class-imbalance'),(1000-10)/1000*100);
  assert.equal(number('data-timeseries-application'),(12+15+18)/3);
  assert.equal(number('data-communication-application'),60/80*100);
  assert.equal(number('clustering-distance'),Math.hypot(3,4));
  assert.equal(number('clustering-kmeans'),(2+4+9)/3);
  assert.equal(answer('data-quality-application'),'2与3');
});

test('题目材料与当前题对应，不能套用不相干图表或泄露推演结果', () => {
  const q = id => questions.find(item=>item.id===id);
  assert.match(questionFigure(q('qx-programming-control-1')), /total \+= n/);
  assert.match(questionFigure(q('p-q-displacement')), /第一段 \+6 m/);
  assert.match(questionFigure(q('p-q-displacement')), /第二段 −2 m/);
  assert.match(questionFigure(q('qx-derivative-1')), /\(2, 4\)/);
  assert.doesNotMatch(questionFigure(q('qx-derivative-1')), /斜率.*4|4x/);
  assert.equal(questionFigure(q('qx-security-identity-1')), '');
  assert.match(questionFigure(q('d-q-unit')), /同学 A/);
  assert.match(questionFigure(q('qx-confusion-matrix-1')), /<td>16<\/td><td>4<\/td>/);
});

test('距离图的坐标原点与坐标数值一致，横纵方向使用相同比例', () => {
  for(const id of ['q-geometry-distance','qx-geometry-distance-1','qx-clustering-distance-1']) {
    const markup=questionFigure(questions.find(q=>q.id===id));
    const points=[...markup.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"[^>]*data-coordinate="([\d.-]+),([\d.-]+)"/g)];
    assert.equal(points.length,2,id);
    for(const [,cx,cy,x,y] of points) {
      assert.equal(Number(cx),160+30*Number(x));
      assert.equal(Number(cy),215-30*Number(y));
    }
    const pixelDistance=Math.hypot(Number(points[1][1])-Number(points[0][1]),Number(points[1][2])-Number(points[0][2]));
    assert.equal(pixelDistance,5*30,'绘制长度应对应3-4-5直角三角形');
  }
});
