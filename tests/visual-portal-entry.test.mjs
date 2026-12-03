import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { computerVisualPage } from '../src/pages/computer-visual.js';
import { visualSeriesReturnLink } from '../src/components/visual-series-return.js';
import { visualExperimentSeries } from '../src/content/visual-experiment-series.js';
import { codingExercises } from '../src/content/coding-exercises.js';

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

test('系统系列按界面中的物理到软件顺序连接真实实验、课程和编程入口', async () => {
  const { steps, catalogue } = visualExperimentSeries.systems;
  const expected = [
    ['logic-gates', 'gates', 'logic-gate-trace'],
    ['stack-code', 'compilerTrace', 'expression-stack-machine'],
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
