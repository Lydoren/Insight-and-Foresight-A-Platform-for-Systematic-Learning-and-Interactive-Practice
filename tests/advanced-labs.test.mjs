import test from 'node:test';
import assert from 'node:assert/strict';
import {advancedModels as models,LRU_SEQUENCE} from '../src/labs/advanced-models.js';
import {advancedDefinitions as configs,defaultParameters} from '../src/labs/advanced-config.js';
import {advancedVisual} from '../src/labs/advanced-visuals.js';
import {createPlayback} from '../src/labs/playback.js';
import {labDefinitions} from '../src/labs/index.js';
import {courses, knowledge} from '../src/content/index.js';
import {expansionDefinitions} from '../src/labs/expansion.js';
import { experimentReadingsCSV } from '../src/labs/advanced.js';
import { labLessons, labsForChapter } from '../src/labs/course-labs.js';
import { comparePacket, makePacket } from '../src/labs/reproduction.js';
const close=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
test('并行归约只在末轮传递落单项，并累计空闲槽', () => {
  const odd = { exponent: 3, workers: 2, sizeMode: 'odd' };
  const first = models.parallelReduction(odd, 1);
  assert.deepEqual(first.visibleCounts, [7, 2, 0, 0]);
  assert.equal(first.activeRound.carryIndex, null);
  const second = models.parallelReduction(odd, 2);
  assert.deepEqual(second.visibleCounts, [7, 4, 0, 0]);
  assert.equal(second.activeRound.carryIndex, 3);
  assert.equal(second.computed, 3);
  assert.equal(second.idleSlots, 1);
  const stage = advancedVisual('parallelReduction', odd, second);
  assert.match(stage, /stroke-dasharray="5 4"/u);
  assert.match(stage, /空闲 1 个 · 传递 4/u);
  for (const sizeMode of ['power', 'odd']) {
    for (const exponent of [2, 3, 4]) {
      for (const workers of [1, 2, 4, 8]) {
        const result = models.parallelReduction({ sizeMode, exponent, workers }, 100);
        const values = result.levels[0];
        const expectedWork = values.length - 1;
        const expectedRounds = result.levels.slice(0, -1).reduce((rounds, row) =>
          rounds + Math.ceil(Math.floor(row.length / 2) / workers), 0);
        assert.equal(values.length, 2 ** exponent - Number(sizeMode === 'odd'));
        assert.equal(result.work, expectedWork);
        assert.equal(result.computed, expectedWork);
        assert.equal(result.totalSteps, expectedRounds);
        assert.equal(result.idleSlots, expectedRounds * workers - expectedWork);
        assert.equal(result.sum, values.reduce((sum, value) => sum + value, 0));
      }
    }
  }
});

test('更新后的并行实验可复核已有八项复现文件和当前奇数项文件', () => {
  const existing = {
    format: 'zhiwei-experiment', version: 1, lab: 'parallelReduction',
    conditions: { exponent: 3, workers: 2 },
    samples: [
      { step: 0, values: { work: 7, span: 3, computed: 0, totalSteps: 4 } },
      { step: 4, values: { work: 7, span: 3, computed: 7, totalSteps: 4 } },
    ],
  };
  assert.equal(comparePacket(existing).parameters.sizeMode, 'power');
  assert.equal(comparePacket(existing).different, 0);
  const current = makePacket('parallelReduction', { exponent: 3, workers: 4, sizeMode: 'odd' }, 3);
  const comparison = comparePacket(current);
  assert.equal(comparison.different, 0);
  assert.equal(comparison.samples[1].rows.find(row => row.key === 'idleSlots').actual, 6);
});

test('四科实验按类别完整注册，过程模型可显示参数边界',()=>{
 assert.equal(Object.keys(labDefinitions).length, 186);
 for (const [subject,count] of Object.entries({math:40, cs:69, physics:38, data:39})) {
   assert.equal(Object.values(labDefinitions).filter(d=>d.subject===subject).length,count,subject);
 }
 for(const [type,c] of Object.entries(configs)){const p=defaultParameters(c),cases=[p,...c.fields.flatMap(([key,,min,max])=>[{...p,[key]:min},{...p,[key]:max}])];for(const candidate of cases){const n=models[type](candidate,0).totalSteps;for(const step of [0,Math.floor(n/2),n]){const r=models[type](candidate,step);assert.ok(n>0&&r.step<=n);assert.doesNotMatch(advancedVisual(type,candidate,r),/NaN|Infinity|undefined/);const check=x=>{if(typeof x==='number')assert.ok(Number.isFinite(x));else if(x&&typeof x==='object')Object.values(x).forEach(check);};check(r);}}}
});
test('二分区间宽度按二分衰减，始终包含目标平方根',()=>{for(let i=0;i<20;i++){const r=models.bisection({target:2},i);assert.ok(r.a<=Math.sqrt(2)&&r.b>=Math.sqrt(2));close(r.width,3/2**i);assert.ok(r.error<=r.width/2);}});
test('欧拉方法与一次手算一致，缩短步长改善此衰减问题的误差',()=>{close(models.euler({h:.5,rate:.5},2).value,.75**2);const fine=models.euler({h:.1,rate:.5},40),coarse=models.euler({h:.5,rate:.5},8);close(fine.time,coarse.time);assert.ok(fine.error<coarse.error);});
test('随机试验可复现，零次频率未定义',()=>{const p={probability:.5,seed:7};assert.deepEqual(models.bernoulli(p,100),models.bernoulli(p,100));assert.equal(models.bernoulli(p,0).frequency,null);close(models.bernoulli(p,100).frequency,models.bernoulli(p,100).hits/100);});
test('逻辑门枚举全部8种输入，DFS每个节点访问一次',()=>{for(let i=0;i<8;i++){const r=models.gates({gate:'AND'},i);assert.equal(r.output,((i>>2)&((i>>1)&1))^(i&1));}for(let start=0;start<6;start++){const r=models.dfs({start},6);assert.equal(new Set(r.visited).size,6);assert.equal(r.visited[0],start);assert.deepEqual(r.stack,[]);if(start===0){assert.deepEqual(r.visited,[0,1,3,4,2,5]);assert.equal(r.parent[2],4);}}});
test('重传只增加一次发送和一次超时，缓存逐次结果符合LRU',()=>{const a=models.retry({rtt:100,timeout:400,lost:0},999),b=models.retry({rtt:100,timeout:400,lost:2},999);assert.equal(a.duration,400);assert.equal(b.duration,800);assert.equal(b.attempts,5);assert.equal(b.received,4);assert.equal(b.retransmissions,1);const r=models.lru({capacity:3},4);assert.deepEqual(r.cache,[1,3,2]);assert.equal(r.hits,1);assert.equal(models.lru({capacity:3},LRU_SEQUENCE.length).step,12);});
test('简谐振子守恒能量，四倍质量使周期翻倍',()=>{const p={mass:.5,k:20,amplitude:.1};for(let i=0;i<=180;i++){const r=models.spring(p,i);close(r.kinetic+r.potential,.1);}close(models.spring({...p,mass:2}).period,2*models.spring(p).period);close(models.spring(p,15).position,0);});
test('浮力由排水体积决定，波的反相抵消',()=>{const p={density:1000,volume:.005,mass:3};close(models.buoyancy(p,0).force,0);close(models.buoyancy(p,60).force,29.4);close(models.buoyancy(p,100).force,49);const r=models.waves({phase:180,frequency:1},50);assert.ok(r.points.every(v=>Math.abs(v.y)<1e-12));});
test('法拉第关系：磁通量峰值电动势零，四分之一周电动势峰值',()=>{const p={field:.4,area:.04,turns:40,frequency:1},a=models.induction(p,0),b=models.induction(p,15);close(a.flux,.016);close(a.emf,0);close(b.flux,0);close(b.emf,b.peak);});
test('聚类平方误差不随完整迭代增加，重抽均值来自样本',()=>{const p={count:3,seed:1};let last=Infinity;for(let i=0;i<=10;i++){const r=models.kmeans(p,i);assert.ok(r.loss<=last+1e-8);last=r.loss;}const b=models.bootstrap({size:8,seed:4},80);assert.ok(b.sample.every(n=>b.source.includes(n)));close(b.means.at(-1),b.sample.reduce((a,b)=>a+b,0)/8);assert.equal(models.bootstrap({size:8,seed:4},0).estimate,null);});
test('训练检验无重叠且留后严格按时间，分层可逆转总体判断',()=>{const r=models.split({train:.7,seed:4,method:'time'},40);assert.equal(r.train.length,28);assert.equal(r.test.length,12);assert.ok(r.train.every(i=>i<28));assert.ok(r.test.every(i=>i>=28));assert.ok(r.test.every(i=>!r.train.includes(i)));const c=models.confounding({easyA:50,easyB:300,weight:.5},3);assert.ok(c.overallA<c.overallB);assert.ok(c.adjustedA>c.adjustedB);close(c.difference,.1);});
test('播放按时间推进，暂停/定位/清理取消帧，减弱动画降低频率',()=>{
 for(const reducedMotion of [false,true]){const pending=new Map(),frames=[];let id=0;const api=createPlayback({getMax:()=>5,onFrame:n=>frames.push(n),interval:100,reducedMotion,request:fn=>{pending.set(++id,fn);return id;},cancel:i=>pending.delete(i)});const advance=t=>{const jobs=[...pending.values()];pending.clear();jobs.forEach(fn=>fn(t));};api.play();advance(0);advance(200);assert.equal(api.state().step,reducedMotion?0:2);assert.deepEqual(frames,reducedMotion?[0]:[0,2]);api.pause();assert.equal(pending.size,0);api.seek(4);api.next();assert.equal(api.state().step,5);api.play();assert.equal(api.state().step,0);api.dispose();assert.equal(pending.size,0);api.play();assert.equal(pending.size,0);}
});

test('新增实验的章节、知识点、读数和过程状态相互对应', () => {
  const courseById = new Map(courses.map(course => [course.id, course]));
  const knowledgeById = new Map(knowledge.map(node => [node.id, node]));
  for (const [id, config] of Object.entries(expansionDefinitions)) {
    const chapter = courseById.get(config.courseId).chapters.find(item => item.id === config.chapterId);
    assert.equal(chapter.simulation, id);
    assert.equal(knowledgeById.get(chapter.concepts[0]).experiment, id);
    const parameters = defaultParameters(config);
    const model = models[id];
    const start = model(parameters, 0);
    const end = model(parameters, start.totalSteps);
    assert.equal(start.step, 0);
    assert.equal(end.step, start.totalSteps);
    assert.notEqual(advancedVisual(id, parameters, start), advancedVisual(id, parameters, end));
    for (const [metric] of config.metrics) assert.ok(Number.isFinite(end[metric]), id + '/' + metric);
  }
  assert.equal(Object.keys(expansionDefinitions).length, 91);
});

test('每个实验都双向关联到图谱章节，每门课都有适用实验', () => {
  const chapterNodes = new Map(knowledge.map(node => [node.chapterId, node]));
  for (const course of courses) assert.ok(course.chapters.some(ch => labsForChapter(ch.id).length),course.title);
  for (const id of Object.keys(labDefinitions)) {
    const lessons = labLessons(id);
    assert.ok(lessons.length, id);
    for (const { chapter } of lessons) {
      assert.ok(chapterNodes.has(chapter.id), id + '/' + chapter.id);
      assert.ok(labsForChapter(chapter.id).includes(id), id + '/' + chapter.id);
    }
  }
});

test('四个新实验从旧课衔接进入，并保留主课程链接', () => {
  for (const [id, primary, related] of [
    ['functionProjection', 'math-function-spaces-best-approximation', 'math-spectral-orthogonal-fit'],
    ['stateWorkflow', 'cs-software-design-workflow-verification', 'database-transaction'],
    ['lineReflection', 'physics-transmission-lines-reflection-and-load', 'physics-ac-circuits-series-impedance'],
    ['spatialInterpolation', 'data-spatial-modeling-weighted-interpolation', 'validation-folds'],
  ]) {
    assert.equal(labLessons(id)[0].chapter.id, primary);
    assert.ok(labsForChapter(related).includes(id));
    assert.ok(labsForChapter(primary).includes(id));
  }
});

test('四套新增实验通过主课程和相应的旧章节进入', () => {
  for (const [id, main, ...related] of [
    ['curveCurvature','math-curves-curvature-and-radius','vector-direction','math-vector-calculus-space-curves'],
    ['huffmanBuild','cs-information-coding-huffman-merge','cs-trees-5'],
    ['hydrogenSpectrum','physics-atomic-spectra-hydrogen-lines','physics-light-measurement-photoelectric-threshold','physics-modern-atomic-spectrum'],
    ['intervalCoverage','data-prediction-intervals-finite-calibration','validation-nested'],
  ]) {
    assert.equal(labLessons(id)[0].chapter.id,main);
    for (const chapterId of related) assert.ok(labsForChapter(chapterId).includes(id));
  }
});

test('区间使用有限样本秩和独立测试记录，条件改变时读数更新', () => {
  const model = models.intervalCoverage;
  const options = {size:12, level:80, scenario:'standard'};
  assert.equal(model(options,11).q,null);
  assert.equal(model(options,12).q,2.12);
  assert.equal(model(options,12).coverage,null);
  const result = model(options,24);
  assert.equal(result.rank,11);
  close(result.coverage,11 / 12);
  close(result.width,4.24);
  const shifted = model({...options,scenario:'slower'},24);
  assert.equal(shifted.q,result.q);
  assert.equal(shifted.misses,5);
  const high = model({...options,size:9,level:95},99);
  assert.equal(high.rank,10);
  assert.equal(high.q,null);
  assert.equal(high.coverage,null);
});

test('实验 CSV 带导出时的进度、当前参数、读数单位和对照值', () => {
  const id='intervalCoverage';
  const parameters={size:12,level:75,scenario:'slower'};
  const result={step:22,coverage:0.75,width:4,misses:2};
  const baseline={parameters:{size:20,level:80,scenario:'standard',step:31},metrics:{coverage:0.8,width:3,misses:1}};
  const csv=experimentReadingsCSV(id,parameters,result,baseline);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv,/"当前","测试场景","新流程更慢",""/);
  assert.match(csv,/"当前","实测覆盖率","75","%"/);
  assert.match(csv,/"对照","进度","31","步"/);
  assert.match(csv,/"对照","区间宽度","3","分钟"/);
  assert.doesNotMatch(experimentReadingsCSV(id,parameters,result,null),/"对照"/);
});

test('留出的空间测点从插值计算排除，权重由距离与幂次决定', () => {
  const model = models.spatialInterpolation;
  for (const power of [1,2,4]) {
    for (const neighbors of [1,4,8]) {
      for (const step of [0,4,8,16,24,32,36]) {
        const result = model({power,neighbors}, step);
        const sorted = [...result.training].sort((a,b) => (
          (a.x-result.selected.x)**2+(a.y-result.selected.y)**2
          -(b.x-result.selected.x)**2-(b.y-result.selected.y)**2
        )).slice(0,neighbors);
        const raw = sorted.map(station => 1 / Math.hypot(station.x-result.selected.x,station.y-result.selected.y)**power);
        assert.ok(!sorted.some(station=>station.id===result.selected.id));
        assert.equal(result.weights.length, neighbors);
        close(result.weights.reduce((sum,item)=>sum+item.share,0),1);
        close(result.predicted,sorted.reduce((sum,station,i)=>sum + station.value*raw[i],0)/raw.reduce((a,b)=>a+b,0));
        close(result.error,result.predicted-result.actual);
      }
    }
  }
});

test('设备检测在每帧只纳入已揭示的结果，先验改变预测幅度', () => {
  const model = models.bayesianUpdate;
  for (const observations of [1, 7, 10, 20]) {
    for (let passed = 0; passed <= observations; passed++) {
      for (let frame = 0; frame <= observations; frame++) {
        const result = model({ observations, passed }, frame);
        assert.equal(result.events.filter(Boolean).length, passed);
        assert.equal(result.posterior.reduce((sum, value) => sum + value, 0), 4 + frame);
        close(result.nextPass, (2 + result.events.slice(0, frame).filter(Boolean).length) / (4 + frame));
      }
    }
  }
  close(model({}, 10).posteriorMean, 10 / 14);
  close(model({ prior: 'concentrated' }, 10).posteriorMean, 16 / 26);
  assert.deepEqual(model({ observations: 3, passed: 10 }, 99).posterior, [5, 2]);
});

test('缺失实验按设备展开，加权只修复组间失衡', () => {
  const model = models.missingMechanism;
  assert.equal(model({ mode: 'group' }, 0).observed, null);
  for (const mode of ['random','group','value']) {
    for (const missingPercent of [0, 10, 30, 40]) {
      for (let step = 0; step <= 40; step++) {
        const result = model({ mode, missingPercent }, step);
        assert.equal(result.known + result.missing, step);
      }
      const end = model({ mode, missingPercent }, 40);
      assert.equal(end.missing, 40 * missingPercent / 100);
      close(end.complete, 9.3);
      if (mode === 'value' && missingPercent > 0) assert.ok(end.adjusted < end.complete);
      else close(end.adjusted, end.complete);
    }
  }
  close(model({ mode: 'group', missingPercent: 30 }, 40).observed, (7.3 * 20 + 11.3 * 8) / 28);
});

test('八个新增实验的关键读数可由独立算式复算', () => {
  const first = models.fourierSignal({ limit: 7, amplitude: 1, phase: 'odd' }, 1);
  close(first.midpoint, 4 / Math.PI);
  close(first.mse, 1 - 8 / Math.PI ** 2);
  const boxes = models.stepIntegral({ levels: 3, upperLimit: 1 }, 3);
  close(boxes.upper - boxes.lower, 1 / 8);
  assert.ok(boxes.lower < 1 / 3 && boxes.upper > 1 / 3);

  const scan = models.queryPlan({ pages: 32, selectivity: 25, distribution: 'clustered' }, 100);
  assert.equal(scan.scanRead, 32);
  assert.equal(scan.indexRead, 2 + 3 + 8);
  const tree = models.parallelReduction({ exponent: 3, workers: 2 }, 100);
  assert.equal(tree.work, 7);
  assert.equal(tree.span, 3);
  assert.equal(tree.totalSteps, 4);
  assert.equal(tree.sum, 22);

  const heat = models.heatDiffusion({ diffusivity: 10, ratio: 0.4, left: 20, right: 20 }, 1);
  close(heat.center, 0.2 * 80 + 0.4 * (65 + 65));
  close(heat.time, 4);
  assert.deepEqual([heat.profile[0], heat.profile.at(-1)], [20, 20]);
  const band = models.bandDispersion({ gap: 0.6, temperature: 350 }, 40);
  close(band.conduction - band.valence, 0.6);
  close(band.electronProbability, 1 / (1 + Math.exp(0.3 / (8.617333262e-5 * 350))), 1e-12);

  const power = models.designPower({ sampleSize: 25, effect: 0.4, alpha: '0.05' }, 100);
  close(power.falseAlarm, 0.05);
  close(power.power, 0.63876, 1e-5);
  const rank = models.rankingMetrics({ limit: 3, scheme: 'a' }, 3);
  close(rank.precision, 2 / 3);
  close(rank.recall, 2 / 3);
  close(rank.ndcg, (7 + 3 / 2) / (7 + 3 / Math.log2(3) + 1 / 2));
});

test('四个新实验的基准、边界与推进结果可独立复算', () => {
  const markov = models.markovTraffic({ enter: 20, leave: 30, initial: 10 }, 2);
  close(markov.jam, 0.325);
  close(markov.jamStationary, 0.4);
  assert.equal(markov.convergenceStep, 5);
  const periodic = models.markovTraffic({ enter: 100, leave: 100, initial: 10 }, 3);
  close(periodic.jam, 0.9);
  assert.equal(periodic.convergenceStep, null);

  const quorum = models.distributedQuorum({ delay: 80, scenario: 'two-offline' }, 999);
  assert.equal(quorum.acks, 3);
  assert.equal(quorum.commitTime, 92);
  const partition = models.distributedQuorum({ delay: 80, scenario: 'no-majority' }, 999);
  assert.equal(partition.acks, 2);
  assert.equal(partition.commitTime, null);

  const beats = models.acousticBeats({ firstFrequency: 220, secondFrequency: 224 }, 0);
  assert.equal(beats.beatFrequency, 4);
  assert.equal(beats.beatPeriod, 0.25);
  assert.equal(models.acousticBeats({ firstFrequency: 220, secondFrequency: 220 }, 80).beatPeriod, null);

  const start = models.exposureRates({}, 0);
  assert.equal(start.rateA, null);
  assert.equal(start.ratio, null);
  const end = models.exposureRates({}, 999);
  assert.equal(end.countA, 12);
  assert.equal(end.countB, 18);
  close(end.rateA, 1.2);
  close(end.rateB, 0.9);
  close(end.ratio, 4 / 3);
  const blank = models.exposureRates({ eventsB: 0 }, 999);
  assert.equal(blank.rateB, 0);
  assert.equal(blank.ratio, null);
  for (let frame = 1; frame <= end.totalSteps; frame++) {
    const prior = models.exposureRates({}, frame - 1);
    const current = models.exposureRates({}, frame);
    assert.ok(current.countA >= prior.countA && current.countB >= prior.countB);
    assert.ok(current.observedA <= current.hoursA && current.observedB <= current.hoursB);
  }
});

test('实验目录覆盖四科各四个阶段，按课与章节排列且没有重复入口', async () => {
  const { orderedLabStages, labLessons } = await import('../src/labs/course-labs.js');
  const order = new Map(courses.map((course, i) => [course.id, i]));
  const all = [];
  for (const subject of ['math', 'cs', 'physics', 'data']) {
    const stages = orderedLabStages(subject);
    assert.equal(stages.length, 4);
    assert.ok(stages.every(stage => stage.items.length));
    const items = stages.flatMap(stage => stage.items);
    for (let i = 1; i < items.length; i++) {
      const a = items[i - 1], b = items[i];
      assert.ok(order.get(a.course) <= order.get(b.course), a.id + ' → ' + b.id);
      if (a.course === b.course) assert.ok(a.chapter <= b.chapter);
    }
    all.push(...items.map(item => item.id));
  }
  assert.deepEqual(all.sort(), Object.keys(labDefinitions).sort());
  assert.equal(labLessons('sliding')[0].chapter.id, 'cs-programming-transfer');
  assert.equal(labLessons('pca')[0].chapter.id, 'data-dimension-principal-directions');
  assert.equal(labLessons('knapsack')[0].course.id, 'math-discrete');
});

test('线性求解、断电恢复、交流扫频与季节回测符合独立推导', () => {
  const jacobi = models.iterativeLinear({ coupling: .5, initial: 0 }, 7);
  close(jacobi.residual, 0.5 ** 7);
  close(jacobi.u, 1 - 0.5 ** 7);
  const seidel = models.iterativeLinear({ coupling: .5, initial: 0, method: 'seidel' }, 1);
  close(seidel.u, 0.5);
  close(seidel.v, -0.75);
  assert.equal(models.iterativeLinear({ coupling: 1 }, 1).relative, false);
  assert.ok(models.iterativeLinear({ coupling: 1.12, initial: 0 }, 10).residual > 1);

  const recovery = { writeMs:120, failure:'during-checkpoint' };
  assert.equal(models.journalingRecovery(recovery, 5 * 6).violations, 1);
  assert.equal(models.journalingRecovery(recovery, 999).inodeSizeKiB, 8);
  assert.equal(models.journalingRecovery(recovery, 999).violations, 0);
  assert.equal(models.journalingRecovery({ failure:'before-commit' }, 999).inodeSizeKiB, 4);

  const rlc = models.rlcSweep({}, 50);
  close(rlc.frequency, 1 / (2 * Math.PI * Math.sqrt(.04 * 68e-6)));
  close(rlc.phase, 0);
  close(rlc.current, 100);
  close(rlc.bandwidth, 12 / (2 * Math.PI * .04));
  for (const position of [25, 75]) close(models.rlcSweep({}, position).current, 100 / Math.SQRT2);

  const replay = models.seasonalBacktest({ horizon: 9 }, 999);
  assert.ok(replay.points.every(point =>
    point.origin + 9 === point.target && point.previous === point.target - 14 && point.previous <= point.origin));
  assert.ok(replay.points.every(point => point.seasonal === replay.values[point.previous]));
  close(replay.seasonalMAE, replay.points.reduce((sum, point) => sum + Math.abs(point.error), 0) / replay.points.length);
});

test('四个新增工作台保持容量、像素和观测口径', () => {
  const flow = models.augmentingPaths({ strategy: 'cross-first' }, 999);
  assert.equal(flow.value, 9);
  assert.equal(flow.cutCapacity, flow.value);
  for (const node of ['a', 'b', 'c', 'd']) {
    const balance = flow.edges.reduce((net, edge, i) =>
      net + (edge.to === node ? flow.flows[i] : 0) - (edge.from === node ? flow.flows[i] : 0), 0);
    assert.equal(balance, 0);
  }
  assert.ok(flow.history.some(entry => entry.path.includes('c→a')));
  const image = models.imageConvolution({ kernel: 'sobel', contrast: 100, noise: 0 }, 2);
  assert.equal(image.current, 400);
  assert.equal(image.output.flat().filter(Number.isFinite).length, 3);
  close(models.imageConvolution({ kernel: 'smooth', contrast: 0, noise: 0 }, 0).current, 32);

  const dark = models.photoelectricSweep({ work: 2.5, intensity: 2 }, 0);
  assert.equal(dark.emits, false);
  assert.equal(dark.energy, 0);
  const light = models.photoelectricSweep({ work: 2.5, intensity: 1 }, 70);
  close(light.energy, 4.135667696 - 2.5);
  const bright = models.photoelectricSweep({ work: 2.5, intensity: 2 }, 70);
  assert.equal(light.energy, bright.energy);
  assert.equal(light.threshold, bright.threshold);

  const afterCensor = models.retentionCurve({}, 12);
  close(afterCensor.survival, 0.9);
  assert.equal(afterCensor.risk, 8);
  const tied = models.retentionCurve({}, 16);
  close(tied.survival, 0.9 * 7 / 8);
  assert.equal(tied.risk, 6);
  const cutoff = models.retentionCurve({ limit: 4 }, 16);
  close(cutoff.survival, tied.survival);
  assert.equal(cutoff.risk, 0);
});
