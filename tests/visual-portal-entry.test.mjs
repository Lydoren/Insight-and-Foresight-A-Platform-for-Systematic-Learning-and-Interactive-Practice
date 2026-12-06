import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { computerVisualPage } from '../src/pages/computer-visual.js';
import { visualSeriesReturnLink } from '../src/components/visual-series-return.js';
import { visualExperimentSeries } from '../src/content/visual-experiment-series.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { availableComputerExperiments } from '../src/content/computer-visual-data.js';

test('the first lab navigation links directly to four thematic workspaces', async()=>{
  const markup=computerVisualPage();
  const nav=markup.match(/<nav class="cv-launches"[^>]*>(.*?)<\/nav>/su)?.[1];
  assert.ok(nav);
  assert.ok(markup.indexOf('cv-launches')<markup.indexOf('cv-directory-layout'));
  for(const [id,title,href] of [
    ['algorithms','算法可视化','#/computer-visual/series/algorithms'],
    ['spatial','二维／三维空间','#/computer-visual/series/spatial'],
    ['systems','系统与硬件','#/computer-visual/series/systems'],
    ['rules','规则推理','#/experiments/ruleInference'],
  ]) {
    assert.ok(nav.includes('href="'+href+'" class="cv-launch cv-launch-'+id+'"'));
    assert.ok(nav.replaceAll('<wbr>','').includes('id="cv-launch-'+id+'">'+title+'</strong>'));
    assert.ok(nav.includes('aria-labelledby="cv-launch-'+id+'"'));
    await access(new URL('../assets/visual-portal-'+id+'.webp',import.meta.url));
  }
  assert.match(markup,/data-cv-jump>.*开始图搜索/u);
  assert.match(markup,/href="#\/computer-visual\/catalogue"[^>]*>.*浏览实验目录/u);
  assert.match(markup,/data-cv-featured-jump/u);
  assert.ok(markup.includes('assets/visual-portal-hero-mobile.webp'));
});

test('standalone catalogue selects its deep-linked topic without rendering featured players',()=>{
  const markup=computerVisualPage({catalogue:true,topic:'systems'});
  assert.match(markup,/<h1>实验目录<\/h1>/u);
  assert.match(markup,/data-cv-topic="systems" aria-pressed="true"/u);
  assert.match(markup,/data-cv-lab="cacheAddress"/u);
  assert.match(markup,/data-cv-lab="compilerTrace"/u);
  assert.doesNotMatch(markup,/data-cv-lab="binary"|data-traversal/u);
});

test('实验目录在首绘恢复页码，科研面板只在科研主题露出', async () => {
  const list = availableComputerExperiments();
  const extract = source => [...source.matchAll(/data-cv-lab="([^"]+)"/gu)].map(match => match[1]);
  const second = computerVisualPage({ catalogue:true,page:1 });
  assert.deepEqual(extract(second),list.slice(12,24).map(item => item.id));
  const final = list.length - (list.length % 12 || 12);
  assert.deepEqual(extract(computerVisualPage({ catalogue:true,page:999 })),list.slice(final).map(item => item.id));
  assert.match(second,/data-cv-research-index hidden/u);
  const research = computerVisualPage({ catalogue:true,topic:'research' });
  assert.match(research,/data-cv-research-index><details class="research-experiment-index" data-research-index/u);
  assert.equal([...research.matchAll(/data-research-direction=/gu)].length,5);
  assert.match(research,/class="cv-minor cv-result-graph" href="#\/map\/node\//u);
  for (const asset of ['experiment-catalogue-shiji','experiment-catalogue-shiji-mobile']) {
    assert.ok(second.includes('assets/'+asset+'.webp'));
    await access(new URL('../assets/'+asset+'.webp',import.meta.url));
  }
});

test('算法系列在图遍历后连接任务依赖的实验、课程与代码', async () => {
  const { steps } = visualExperimentSeries.algorithms;
  const index = steps.findIndex(step => step.id === 'dependencies');
  assert.deepEqual(steps.slice(index - 1, index + 2).map(step => step.id),
    ['traversal', 'dependencies', 'weighted']);
  const step = steps[index];
  assert.equal(step.experiment, '#/experiments/dependencyOrder/from/n-cs-graphs-4');
  assert.equal(step.lesson, '#/learn/cs-graphs/cs-graphs-4');
  assert.equal(step.code, '#/code/project-dependency-order');
  assert.match(visualSeriesReturnLink(step.experiment), /#\/computer-visual\/series\/algorithms\/dependencies/u);
  await access(new URL('../assets/series-dependencies.webp', import.meta.url));
});

test('系统系列按界面中的物理到软件顺序连接真实实验、课程和编程入口', async () => {
  const { steps, catalogue } = visualExperimentSeries.systems;
  const expected = [
    ['logic-gates', 'gates', 'logic-gate-trace'],
    ['stack-code', 'compilerTrace', 'expression-stack-machine'],
    ['pipeline', 'pipelineCycle', 'audit-cpu-pipeline'],
    ['cache-address', 'cacheAddress', 'direct-cache-trace'],
    ['virtual-pages', 'virtualMemoryTrace', 'page-fault-counter'],
    ['cpu-scheduling', 'scheduler', 'scheduler-log-metrics'],
  ];
  assert.equal(steps.length, expected.length);
  assert.equal(catalogue, '#/computer-visual/catalogue/systems');
  for (const [index, [id, lab, exercise]] of expected.entries()) {
    const step = steps[index];
    assert.equal(step.id, id);
    assert.ok(step.experiment.startsWith('#/experiments/' + lab + '/from/'));
    assert.ok(step.lesson.startsWith('#/learn/'));
    assert.equal(step.code ?? null, exercise === null ? null : '#/code/' + exercise);
    if (exercise !== null) assert.ok(codingExercises.some(entry => entry.id === exercise));
    assert.ok(visualSeriesReturnLink(step.experiment).includes('href="#/computer-visual/series/systems/' + id + '"'));
    await access(new URL('../assets/series-' + id + '.webp', import.meta.url));
  }
});
