import test from 'node:test';
import assert from 'node:assert/strict';
import { codingExercises } from '../src/content/coding-exercises.js';
import {
  availableComputerExperiments, computerVisualTopics, filterComputerExperiments,
} from '../src/content/computer-visual-data.js';

const spatial = ['affine2D','spatial-computing','vector','matrix','projection','nearClipping','triangleRaster','depthBuffer','perspectiveUv','diffuseLighting','imageConvolution'];
const research = ['searchBenchmark','thresholdEvaluation','replicaRead','depthBuffer','imageConvolution','groupedValidation','residualMonitor','intervalCoverage','pca','trainingImputer','bootstrap','confidence','priorShift','usability-lab','abtest','sequentialLooks','selection','bayesianUpdate','missingMechanism'];
const ids = entries => entries.map(({id})=>id);

test('空间与科研专题按学习动作组织，保留每个实验原有分类和锚点', () => {
  const entries = availableComputerExperiments();
  const byId = new Map(entries.map(item=>[item.id,item]));
  const topics = new Map(computerVisualTopics.map(item=>[item.id,item.label]));
  assert.equal(topics.get('spatial'),'二维／三维空间');
  assert.equal(topics.get('research'),'科研复现');
  for (const [topic, expected] of [['spatial',spatial],['research',research]]) {
    assert.deepEqual(ids(filterComputerExperiments(entries,topic)),expected);
    for (const id of expected) {
      const item = byId.get(id);
      assert.notEqual(item.topic,topic);
      assert.ok(filterComputerExperiments(entries,item.topic).includes(item),id);
      assert.ok(item.chapter.startsWith('#/learn/'),id);
      assert.ok(item.practice.startsWith('#/practice/concept/'),id);
    }
  }
  const capacitor = byId.get('integratingFactor');
  assert.equal(capacitor.topic,'math');
  assert.ok(filterComputerExperiments(entries,'systems').includes(capacitor));
  assert.equal(capacitor.chapter,'#/learn/math-differential/ode-separation');
  assert.equal(byId.get('spatial-computing').observation,'#/spatial-computing');
  assert.equal(byId.get('nearClipping').observation,'#/experiments/nearClipping/from/n-cs-graphics-near-clipping');
  assert.equal(byId.get('nearClipping').chapter,'#/learn/cs-graphics/cs-graphics-near-clipping');
  assert.equal(byId.get('triangleRaster').observation,'#/experiments/triangleRaster/from/n-cs-graphics-triangle-rasterization');
  assert.equal(byId.get('searchBenchmark').observation,'#/experiments/searchBenchmark/from/n-cs-research-methods-measurement');
  assert.equal(byId.get('thresholdEvaluation').observation,'#/experiments/thresholdEvaluation/from/n-data-evaluation-5');
  assert.equal(byId.get('groupedValidation').observation,'#/experiments/groupedValidation/from/a-validation-folds');
  assert.equal(byId.get('groupedValidation').chapter,'#/learn/data-validation/validation-folds');
  assert.equal(byId.get('pca').observation,'#/experiments/pca/from/n-data-dimension-principal-directions');
  assert.equal(byId.get('pca').chapter,'#/learn/data-dimension/data-dimension-principal-directions');
  assert.equal(byId.get('split').observation,'#/experiments/split/from/d-validation-split');
  assert.equal(byId.get('replicaRead').observation,'#/experiments/replicaRead/from/n-cs-distributed-read-guarantees');
  assert.equal(byId.get('depthBuffer').observation,'#/experiments/depthBuffer/from/n-cs-graphics-depth-and-color');
  assert.equal(byId.get('perspectiveUv').observation,'#/experiments/perspectiveUv/from/n-cs-texture-mapping-perspective-interpolation');
  assert.equal(byId.get('perspectiveUv').chapter,'#/learn/cs-texture-mapping/cs-texture-mapping-perspective-interpolation');
  assert.equal(byId.get('diffuseLighting').observation,'#/experiments/diffuseLighting/from/n-cs-graphics-diffuse-lighting');
});

test('实验代码链接指向实际题目，筛选与专题、搜索可共同使用', () => {
  const entries = availableComputerExperiments();
  const routeKey = href=>href.split('/').slice(0,3).join('/');
  const exercises = new Map(codingExercises.map(exercise=>['#/code/'+exercise.id,exercise]));
  const sharedLab = { sort:'#/algorithm-workbench/sort', bfs:'#/computer-visual/traversal', dfs:'#/computer-visual/traversal',
    'usability-lab':'#/experiments/searchBenchmark' };
  for (const entry of filterComputerExperiments(entries,'all','',true)) {
    const relatedLab = sharedLab[entry.id] ?? routeKey(entry.observation);
    const exercise = exercises.get(entry.code);
    assert.ok(exercise,entry.id);
    assert.equal(routeKey(exercise.links.lab),relatedLab,entry.id);
    assert.ok(exercise.cases.length,entry.id);
  }
  const matching = (topic,query) => filterComputerExperiments(entries,topic,query,true).map(item=>[item.id,item.code]);
  assert.deepEqual(matching('spatial',''),[
    ['affine2D','#/code/affine-transform-replay'],
    ['spatial-computing','#/code/camera-grid-projection'],['nearClipping','#/code/near-plane-clip'],
    ['triangleRaster','#/code/raster-coverage-audit'],
    ['depthBuffer','#/code/depth-buffer-replay'],['perspectiveUv','#/code/perspective-uv-sample'],
    ['diffuseLighting','#/code/diffuse-lighting'],
    ['imageConvolution','#/code/filter-reference-audit'],
  ]);
  assert.deepEqual(matching('research',''),[
    ['searchBenchmark','#/code/paired-timing'],['thresholdEvaluation','#/code/ticket-threshold-audit'],
    ['replicaRead','#/code/replica-read-replay'],
    ['depthBuffer','#/code/depth-buffer-replay'],
    ['imageConvolution','#/code/filter-reference-audit'],
    ['groupedValidation','#/code/group-split-audit'],
    ['residualMonitor','#/code/delayed-label-monitor'],
    ['pca','#/code/sensor-pca-reconstruction'],['usability-lab','#/code/paired-timing'],
  ]);
  assert.deepEqual(matching('spatial','Z-buffer'),[['depthBuffer','#/code/depth-buffer-replay']]);
  assert.deepEqual(matching('spatial','透视 UV'),[['perspectiveUv','#/code/perspective-uv-sample']]);
  assert.deepEqual(matching('spatial','near clipping 线段插值'),[['nearClipping','#/code/near-plane-clip']]);
  assert.deepEqual(matching('spatial','漫反射'),[['diffuseLighting','#/code/diffuse-lighting']]);
  assert.deepEqual(matching('research','单调读'),[['replicaRead','#/code/replica-read-replay']]);
  assert.deepEqual(matching('research','GroupKFold 固定测试集'),[['groupedValidation','#/code/group-split-audit']]);
  assert.deepEqual(matching('research','PCA 协方差 重建误差'),[['pca','#/code/sensor-pca-reconstruction']]);
  assert.deepEqual(matching('systems','fsync 目录同步'),[['reportSave','#/code/report-save-recovery']]);
  assert.equal(entries.find(entry=>entry.id==='reportSave').observation,'#/experiments/reportSave/from/n-cs-file-systems-cache-and-flush');
  assert.deepEqual(matching('systems','流水线 读后即用'),[['pipelineCycle','#/code/audit-cpu-pipeline']]);
  assert.equal(entries.find(entry=>entry.id==='pipelineCycle').observation,'#/experiments/pipelineCycle/from/n-cs-architecture-5');
  assert.deepEqual(matching('systems','生产者消费者 唤醒重检'),[['boundedBuffer','#/code/bounded-buffer-wakeup']]);
  const buffer = entries.find(entry=>entry.id==='boundedBuffer');
  assert.equal(buffer.observation,'#/experiments/boundedBuffer/from/n-cs-concurrent-bounded-buffer');
  assert.equal(buffer.chapter,'#/learn/cs-concurrent/cs-concurrent-bounded-buffer');
  assert.deepEqual(matching('math','部分主元 原方程残差'),[['gaussianElimination','#/code/pivot-linear-system']]);
  const elimination = entries.find(entry=>entry.id==='gaussianElimination');
  assert.equal(elimination.observation,'#/experiments/gaussianElimination/from/n-math-numerical-linear-pivoted-elimination');
  assert.equal(elimination.chapter,'#/learn/math-numerical-linear/math-numerical-linear-pivoted-elimination');
  assert.deepEqual(matching('algorithm','稳定性'),[['sort','#/code/stable-work-order']]);
  assert.deepEqual(matching('algorithm','拓扑排序 环见证'),[['dependencyOrder','#/code/project-dependency-order']]);
  const dependency = entries.find(entry=>entry.id==='dependencyOrder');
  assert.equal(dependency.observation,'#/experiments/dependencyOrder/from/n-cs-graphs-4');
  assert.equal(dependency.chapter,'#/learn/cs-graphs/cs-graphs-4');
  assert.deepEqual(matching('algorithm','有序数组'),[['binary','#/code/first-sensor-reading']]);
  assert.deepEqual(matching('start','UTF8'),[['textBytes','#/code/utf8-byte-budget']]);
  const [terminal] = filterComputerExperiments(entries,'start','PowerShell 引号');
  assert.equal(terminal.id,'terminalFiles');
  assert.equal(terminal.observation,'#/experiments/terminalFiles/from/n-cs-computer-use-terminal');
  assert.equal(terminal.chapter,'#/learn/cs-computer-use/cs-computer-use-terminal');
  assert.deepEqual(matching('research','自助抽样'),[]);
});

test('目录识别专题中文词、空间分隔符和 UTF8 拼写，约束结果范围', () => {
  const entries = availableComputerExperiments();
  for (const query of ['二维/三维','二维／三维','二维三维','二维 3D','2D/3D']) {
    assert.deepEqual(ids(filterComputerExperiments(entries,'spatial',query)),spatial,query);
  }
  for (const query of ['科研','科研实验','科研向']) {
    assert.deepEqual(new Set(ids(filterComputerExperiments(entries,'all',query))),new Set(research),query);
  }
  assert.deepEqual(ids(filterComputerExperiments(entries,'all','图形渲染')),['triangleRaster']);
  assert.deepEqual(ids(filterComputerExperiments(entries,'all','算法可视化 二分')),['binary','searchBenchmark']);
  assert.deepEqual(ids(filterComputerExperiments(entries,'systems','算法可视化')),[]);
  for (const query of ['UTF8','UTF-8','ＵＴＦ８','ＵＴＦ−８']) {
    assert.deepEqual(ids(filterComputerExperiments(entries,'all',query)),['textBytes'],query);
  }
});
