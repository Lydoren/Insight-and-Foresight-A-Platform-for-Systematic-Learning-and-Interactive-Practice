import test from 'node:test';
import assert from 'node:assert/strict';
import { units } from '../src/content/core-gap-data.js';
import { courses, knowledge, questions } from '../src/content/index.js';

const close = (actual, expected, tolerance = 1e-8) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);

const welch = units.find(unit => unit.title.includes('Welch 区间'));
const regression = units.find(unit => unit.title.startsWith('多元回归系数的不确定性'));
const correct = (unit, number) => {
  const question = unit.questions[number];
  return question.choices[question.answer];
};

function moments(values) {
  const mean = values.reduce((sum, x) => sum + x, 0) / values.length;
  return {
    mean,
    variance: values.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (values.length - 1),
  };
}

// With t=√ν tan θ, the Student density transforms to cos^(ν−1)(θ) dθ up
// to a normalizer. Integrate it directly to check rounded course values.
function centralStudentProbability(t, nu) {
  const integrate = end => {
    const slices = 2000;
    const h = end / slices;
    let sum = 1 + Math.cos(end) ** (nu - 1);
    for (let i = 1; i < slices; i++) {
      sum += (i % 2 === 0 ? 2 : 4) * Math.cos(i * h) ** (nu - 1);
    }
    return sum * h / 3;
  };
  return integrate(Math.atan(t / Math.sqrt(nu))) / integrate(Math.PI / 2);
}

test('独立组 Welch 推导的原始数据、非整数自由度和 95% 区间可以复算', () => {
  const a = [8, 9, 10, 11, 12];
  const b = [3, 6, 9, 12, 15, 18, 21];
  const A = moments(a);
  const B = moments(b);
  const va = A.variance / a.length;
  const vb = B.variance / b.length;
  const se = Math.sqrt(va + vb);
  const nu = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  const difference = B.mean - A.mean;
  close(difference, 2);
  close(se, Number(correct(welch, 0)), 0.005);
  close(nu, Number(correct(welch, 1)), 0.005);
  close(centralStudentProbability(2.367, nu), 0.95, 0.00002);
  const bounds = [difference - 2.367 * se, difference + 2.367 * se];
  assert.deepEqual(bounds.map(n => n.toFixed(2)), ['-4.03', '8.03']);
  assert.match(welch.steps.join(' '), /\[−4\.03,8\.03\]/);
  assert.match(correct(welch, 2), /未拒绝零差异/);
});

test('多元回归由实际八条记录复核估计量、残差和系数区间', () => {
  const values = [4, 6, 10, 12, 8, 10, 14, 16];
  const x = [-1, -1, -1, -1, 1, 1, 1, 1];
  const z = [-1, -1, 1, 1, -1, -1, 1, 1];
  const dot = (a, b) => a.reduce((total, v, i) => total + v * b[i], 0);
  assert.equal(dot(x, z), 0);
  const columns = [values.map(() => 1), x, z];
  const coefficients = columns.map(column => dot(column, values) / dot(column, column));
  assert.deepEqual(coefficients, [10, 2, 3]);
  const fitted = values.map((_, i) => dot(coefficients, columns.map(column => column[i])));
  const sse = values.reduce((sum, y, i) => sum + (y - fitted[i]) ** 2, 0);
  assert.equal(sse, 8);
  const dof = values.length - coefficients.length;
  const residualVariance = sse / dof;
  assert.equal(correct(regression, 0), `${dof}，${residualVariance}`);
  close(centralStudentProbability(2.571, dof), 0.95, 0.00003);
  const margin = 2.57058 * Math.sqrt(residualVariance / dot(x, x));
  const ci = [coefficients[1] - margin, coefficients[1] + margin];
  assert.equal(correct(regression, 1), '[' + ci.map(n => n.toFixed(3)).join(',') + ']');
  assert.deepEqual(ci.map(n => (2 * n).toFixed(3)), ['1.701', '6.299']);

  const relatedZ = [-1, -1, -1, 1, -1, 1, 1, 1];
  const residualZ = relatedZ.map((v, i) => v - x[i] * dot(x, relatedZ) / dot(x, x));
  close(1 / dot(residualZ, residualZ), 1 / 6);
  assert.ok(1 / dot(residualZ, residualZ) > 1 / dot(z, z));
  assert.equal(dot(x, x) * dot(x, x) - dot(x, x) ** 2, 0);
  assert.match(correct(regression, 2), /不能分开识别/);
});

test('两个统计单元沿现有章节接入教案、图谱、三道配套题且不重排旧锚点', () => {
  for (const [unit, oldTitleStart] of [[welch, '用成对差值'], [regression, '从四次观测']]) {
    const course = courses.find(c => c.subject === 'data' && c.chapters.some(h => h.id === unit.chapterId));
    const chapter = course.chapters.find(h => h.id === unit.chapterId);
    const [original, added] = chapter.topics;
    assert.equal(original.id, 'topic-' + unit.chapterId + '-1');
    assert.ok(original.title.startsWith(oldTitleStart));
    assert.equal(added.id, 'topic-' + unit.chapterId + '-2');
    assert.equal(added.title, unit.title);
    assert.ok(knowledge.find(k => k.chapterId === unit.chapterId).topics.some(t => t.id === added.id));
    assert.deepEqual(added.prerequisiteChapters, unit.prerequisiteChapters);
    assert.ok(added.readingBefore.some(link => link.href.includes(added.prerequisiteChapters[0])));
    for (let index = 0; index < unit.questions.length; index++) {
      const question = questions.find(q => q.id === 'q-' + added.id + '-' + (index + 1));
      assert.equal(question.courseId, course.id);
      assert.equal(question.chapterId, chapter.id);
      assert.equal(question.choices[question.answer], correct(unit, index));
    }
  }
});

test('双重差分独立核对反事实插补、变动差和实施前差距', () => {
  const unit = units.find(row=>row.chapterId==='causal-case');
  const impute = (affectedBefore,comparisonBefore,comparisonAfter)=>
    affectedBefore + comparisonAfter - comparisonBefore;
  const oldScenario = impute(23,15,13);
  assert.equal(oldScenario,21);
  assert.equal(17-oldScenario,-4);
  const questionScenario = impute(70,55,53);
  assert.equal(63-questionScenario,-5);
  assert.match(correct(unit,0),/−5/);
  assert.deepEqual([24-16,23-12],[8,11]);
  assert.match(correct(unit,1),/8 变 11/);
  assert.match(correct(unit,2),/无法由该比较单独分离/);
});

test('分期实施独立核对可用同期参照、上线首期和目标汇总', () => {
  const unit = units.find(row=>row.chapterId==='data-causality-transfer');
  const a = [30,26,25,24], b = [20,21,19,18], c = [10,11,12,13];
  const differences = (left,right) => left.map((value,i)=>value-right[i]);
  const ac = differences(a,c), bc = differences(b,c);
  const firstA = ac[1]-ac[0], firstB = bc[2]-bc[1];
  assert.deepEqual([firstA,firstB],[-5,-3]);
  assert.equal(ac[2]-ac[0],-7);
  assert.match(correct(unit,0),/−7/);
  const ab = differences(a,b);
  assert.equal(ab[2]-ab[0],-4);
  const siteEffects = [...Array(4).fill(firstA), ...Array(6).fill(firstB)];
  assert.equal(siteEffects.reduce((sum,n)=>sum+n,0)/siteEffects.length,-3.8);
  assert.match(correct(unit,1),/−3\.8/);
  assert.match(correct(unit,2),/缺乏可用对照/);
});

test('两个因果设计单元保留原章节，图谱和题库引用有效', () => {
  const course = courses.find(row=>row.id==='data-causality');
  for (const chapterId of ['causal-case','data-causality-transfer']) {
    const chapter = course.chapters.find(row=>row.id===chapterId);
    const topic = chapter.topics[0];
    const node = knowledge.find(row=>row.chapterId===chapterId);
    assert.equal(topic.id,'topic-'+chapterId+'-1');
    assert.ok(topic.readingBefore.some(item=>item.href.includes(topic.prerequisiteChapters[0])));
    assert.ok(node.topics.some(item=>item.id===topic.id));
    assert.equal(questions.filter(item=>item.id.startsWith('q-'+topic.id+'-')&&item.courseId===course.id&&item.concept===chapter.concepts[0]).length,3);
  }
});

function invertedScoreInterval(successes, actual) {
  if (actual === 0) return null;
  const observed = successes / actual;
  function contains(candidate) {
    const variance = candidate * (1 - candidate) / actual;
    return Math.abs(observed - candidate) <= 1.96 * Math.sqrt(variance);
  }
  function boundary(first, last) {
    const firstAccepted = contains(first);
    for (let i = 0; i < 52; i++) {
      const middle = (first + last) / 2;
      if (contains(middle) === firstAccepted) first = middle;
      else last = middle;
    }
    return (first + last) / 2;
  }
  return [contains(0) ? 0 : boundary(0, observed), contains(1) ? 1 : boundary(observed, 1)];
}

test('独立反解比分检验核对召回区间、满召回下界与 0 分母', () => {
  const unit = units.find(row => row.chapterId === 'confusion-matrix');
  const interval = invertedScoreInterval(4,5);
  const sameRate = invertedScoreInterval(80,100);
  const fullyRecalled = invertedScoreInterval(10,10);
  const show = value => value.toFixed(3);
  assert.equal(correct(unit,0),'[' + interval.map(show).join(',') + ']');
  assert.deepEqual(sameRate.map(show),['0.711','0.867']);
  assert.equal(correct(unit,1),show(fullyRecalled[0]));
  assert.equal(fullyRecalled[1],1);
  assert.equal(invertedScoreInterval(0,0),null);
  assert.match(correct(unit,2),/补充真实异常样本/);
});

test('以完整站点为单位枚举配对抽样并核对区间、目标和相关层级', () => {
  const unit = units.find(row => row.chapterId === 'data-model-explanation-repeatability');
  const oldErrors = [[9,7],[4,6],[1,5,3],[8]];
  const newErrors = [[4,8],[6,8],[4,9,8],[4]];
  const mean = values => values.reduce((sum,x) => sum+x,0)/values.length;
  const pairedRows = oldErrors.map((group, i) => group.map((old, j) => newErrors[i][j] - old));
  const siteDifferences = pairedRows.map(mean);
  assert.deepEqual(siteDifferences,[-2,2,4,-4]);
  assert.equal(correct(unit,0),mean(siteDifferences)+' 分钟');
  assert.equal(mean(pairedRows.flat()),1);
  const repeated = [0,0,1,3].map(i => siteDifferences[i]);
  assert.equal(correct(unit,1),String(mean(repeated)).replace('-', '−')+' 分钟');
  const allMeans = siteDifferences
    .flatMap(a => siteDifferences.flatMap(b => siteDifferences.flatMap(c => siteDifferences.map(d => mean([a,b,c,d])))))
    .sort((a,b) => a-b);
  assert.equal(allMeans.length,256);
  assert.deepEqual([allMeans[6],allMeans[249]],[-3,3]);
  close(Math.sqrt(mean(allMeans.map(value => (value - mean(allMeans)) ** 2))),Math.sqrt(2.5));
  const stations = Array.from({length:12},(_,i) => ({line:Math.floor(i/3)}));
  assert.equal(new Set(stations.map(station => station.line)).size,4);
  assert.match(correct(unit,2),/按线路抽取/);
});

test('召回和模型差异各有连续的课程、题库和图谱入口', () => {
  for (const id of ['confusion-matrix','data-model-explanation-repeatability']) {
    const course = courses.find(row => row.chapters.some(chapter => chapter.id === id));
    const chapter = course.chapters.find(row => row.id === id);
    const unit = units.find(row => row.chapterId === id);
    const topic = chapter.topics.find(row => row.id === 'topic-'+id+'-1');
    assert.equal(topic.title,unit.title);
    assert.ok(knowledge.find(row => row.chapterId === id).topics.some(row => row.id === topic.id));
    for (const prior of unit.prerequisiteChapters) {
      assert.ok(topic.readingBefore.some(row => row.href.includes(prior)),prior);
    }
    assert.equal(questions.filter(row => row.id.startsWith('q-'+topic.id+'-') && row.courseId === course.id).length,3);
  }
});

test('从逐类人数独立核对先验变化、条件率变化以及正确的抽查规则', () => {
  const unit = units.find(row=>row.chapterId==='data-classification-transfer');
  function credibility(positives, trueAlerts, falseAlerts) {
    const records = Array.from({length:1000},(_,index) => {
      if (index < positives) return {event:true,alert:index < trueAlerts};
      return {event:false,alert:index - positives < falseAlerts};
    });
    const alerts = records.filter(item=>item.alert);
    return (100*alerts.filter(item=>item.event).length/alerts.length).toFixed(1)+'%';
  }
  assert.equal(credibility(100,80,90),'47.1%');
  assert.equal(correct(unit,0),credibility(20,16,98));
  assert.equal(correct(unit,1),credibility(20,12,196));
  assert.match(correct(unit,2),/抽查预警与未预警/);
});

test('直接按缺餐和剩餐的货币成本核对分位数损失', () => {
  const unit = units.find(row=>row.chapterId==='data-seasonal-forecasting-horizon-and-coverage');
  const cost = (needed,cooked) => cooked < needed ? (needed - cooked)*4 : cooked - needed;
  const shortageValue = cost(95,80) / 5;
  assert.equal(Number(correct(unit,0)),shortageValue);
  const days = [60,85,95];
  const dailyCosts = days.map(need=>cost(need,90));
  const [a,b] = correct(unit,1).split('/').map(Number);
  assert.equal(a/b,dailyCosts.reduce((sum,value)=>sum+value,0)/days.length/5);
  const possiblePlans = Array.from({length:100},(_,quantity)=>[quantity,days.reduce((sum,need)=>sum+cost(need,quantity),0)]);
  assert.equal(possiblePlans.toSorted((x,y)=>x[1]-y[1])[0][0],95);
  assert.match(correct(unit,2),/未用于选法的后续日期/);
});

test('逐次变更风险集，独立核对 Greenwood 项和边界', () => {
  const unit = units.find(row=>row.chapterId==='data-time-to-event-km-steps');
  const timeline = [{events:2,exit:0},{events:0,exit:3},{events:1,exit:0}];
  let remaining = 10, survival = 1, contribution = 0;
  for (const [index,{events,exit}] of timeline.entries()) {
    const after = remaining - events;
    if (events) contribution += 1/after - 1/remaining;
    survival *= after/remaining;
    if (index===0) close(Number(correct(unit,0)),contribution);
    remaining = after - exit;
  }
  close(survival,0.64);
  close(contribution,0.075);
  const se = Math.sqrt(survival**2*contribution);
  assert.equal(correct(unit,1),se.toFixed(3));
  assert.equal(2*(2-2),0);
  assert.match(correct(unit,2),/零分母/);
});

test('新数据单元连接三张已有课图，连同先修和独立练习进入索引', () => {
  for (const id of ['data-classification-transfer','data-seasonal-forecasting-horizon-and-coverage','data-time-to-event-km-steps']) {
    const course = courses.find(row=>row.chapters.some(chapter=>chapter.id===id));
    const chapter = course.chapters.find(row=>row.id===id);
    const topicId = 'topic-' + id + '-1';
    const topic = chapter.topics.find(unit=>unit.id===topicId);
    assert.ok(topic.readingBefore.length);
    assert.ok(knowledge.find(row=>row.chapterId===id).topics.some(row=>row.id===topicId));
    assert.equal(questions.filter(row=>row.id.startsWith('q-' + topicId + '-') && row.chapterId === id).length,3);
  }
});
