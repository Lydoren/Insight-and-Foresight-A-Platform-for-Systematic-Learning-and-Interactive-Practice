import test from 'node:test';
import assert from 'node:assert/strict';
import { access, stat } from 'node:fs/promises';
import { computerLabIds } from '../src/content/computer-roadmap.js';
import { computerVisualPage } from '../src/pages/computer-visual.js';
import { visualSeriesReturnLink } from '../src/components/visual-series-return.js';
import { visualExperimentSeries } from '../src/content/visual-experiment-series.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { availableComputerExperiments, computerVisualTopics } from '../src/content/computer-visual-data.js';
import { computerVisualCatalogueHref, readComputerVisualCatalogue } from '../src/tools/computer-visual-route.js';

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
    assert.ok(nav.replaceAll('<wbr>','').replace(/<svg[^>]*>.*?<\/svg>/gu,'').includes('id="cv-launch-'+id+'">'+title+'</strong>'));
    assert.ok(nav.includes('aria-labelledby="cv-launch-'+id+'"'));
    const imageBase = 'assets/visual-door-'+id;
    const art = nav.match(new RegExp('cv-launch-'+id+'"[^>]*><picture[^>]*>(.*?)</picture>', 'u'))?.[1];
    assert.ok(art, 'Missing responsive art for '+id);
    for (const [attribute, variant] of [['src', '.webp'], ['srcset', '-mobile.webp']]) {
      assert.ok(art.includes(attribute+'="'+imageBase+variant+'"'));
      await access(new URL('../'+imageBase+variant,import.meta.url));
    }
  }
  assert.match(markup,/data-cv-jump>.*开始图搜索/u);
  assert.match(markup,/href="#\/computer-visual\/catalogue"[^>]*>.*浏览实验目录/u);
  assert.match(markup,/<nav class="cv-jumpbar" aria-label="本页导航">/u);
  assert.match(markup,/data-cv-featured-jump/u);
  assert.match(markup,/data-cv-directory-jump/u);
  const mainActions = markup.match(/<div class="cv-hero-actions">(.*?)<\/div>/u)?.[1];
  assert.ok(mainActions.indexOf('data-cv-jump') < mainActions.indexOf('href="#/computer-visual/catalogue"'));
  assert.match(markup,/assets\/shiji-stickers\/lab-discover[.]webp/u);
  await access(new URL('../assets/shiji-stickers/lab-discover.webp',import.meta.url));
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

test('实验轻入口与源码共享首绘和全部目录记录', async () => {
  const file = new URL('../assets/site-runtime/visual.js', import.meta.url);
  const lightweight = await import(file.href);
  assert.ok((await stat(file)).size < 250 * 1024);
  assert.equal(typeof lightweight.mountComputerVisual, 'function');
  assert.equal(lightweight.computerVisualPage(), computerVisualPage());
  const list = availableComputerExperiments();
  assert.equal(list.length, computerLabIds.size + 2);
  assert.deepEqual(new Set(list.map(item=>item.id)), new Set([...computerLabIds,'spatial-computing','usability-lab']));
  for (const id of ['abtest','sequentialLooks','selection','bayesianUpdate','missingMechanism']) {
    assert.ok(list.find(item=>item.id===id)?.extraTopics.includes('research'),id);
  }
  assert.ok(list.find(item=>item.id==='projection')?.extraTopics.includes('spatial'));
  const address = list.find(item => item.id === 'arrayAddress');
  assert.equal(address.topic, 'algorithm');
  assert.equal(address.observation, '#/experiments/arrayAddress/from/n-cs-sequences-1');
  assert.equal(address.code, '#/code/array-byte-address');
  const batch=list.find(item=>item.id==='batchSavepoint');
  assert.equal(batch.topic,'build');
  assert.equal(batch.code,'#/code/verify-batch-savepoint');
  const packet=list.find(item=>item.id==='packetRoute');
  assert.equal(packet.topic,'systems');
  assert.equal(packet.code,'#/code/packet-route-trace');
  const journal=list.find(item=>item.id==='journalCommit');
  assert.equal(journal.topic,'systems');
  assert.equal(journal.code,'#/code/journal-valid-prefix');
  const backtrack=list.find(item=>item.id==='gradientBacktrack');
  assert.equal(backtrack.topic,'math');
  assert.equal(backtrack.code,'#/code/gradient-backtrack-step');
  const texture=list.find(item=>item.id==='perspectiveUv');
  assert.ok(texture.extraTopics.includes('spatial'));
  assert.equal(texture.code,'#/code/perspective-uv-sample');
  for (const id of ['residualMonitor', 'intervalCoverage']) {
    assert.ok(list.find(item => item.id === id)?.extraTopics.includes('research'), id);
  }
  const restored = [];
  for (let page = 0; page < Math.ceil(list.length / 12); page++) {
    const options = { catalogue:true, topic:'all', page };
    const published = lightweight.computerVisualPage(options);
    assert.equal(published, computerVisualPage(options));
    restored.push(...[...published.matchAll(/data-cv-lab="([^"]+)"/gu)].map(match => match[1]));
  }
  assert.deepEqual(restored, list.map(item => item.id));
  for (const { id:topic } of computerVisualTopics) {
    const href = computerVisualCatalogueHref({ topic, query: '二分查找 / BFS', codeOnly: true, page: 2 });
    const segments = href.split('/').slice(3);
    const filters = readComputerVisualCatalogue(segments);
    assert.deepEqual(lightweight.readComputerVisualCatalogue(segments), filters);
    assert.equal(lightweight.computerVisualCatalogueHref(filters), href);
    assert.equal(lightweight.computerVisualPage({ catalogue:true, ...filters }), computerVisualPage({ catalogue:true, ...filters }));
  }
  assert.equal(lightweight.computerVisualPage({ catalogue:true, topic:'research' }), computerVisualPage({ catalogue:true, topic:'research' }));
});

test('实验目录在首绘恢复页码，科研面板只在科研主题露出', async () => {
  const list = availableComputerExperiments();
  const extract = source => [...source.matchAll(/data-cv-lab="([^"]+)"/gu)].map(match => match[1]);
  const second = computerVisualPage({ catalogue:true,page:1 });
  assert.deepEqual(extract(second),list.slice(12,24).map(item => item.id));
  const final = list.length - (list.length % 12 || 12);
  assert.deepEqual(extract(computerVisualPage({ catalogue:true,page:999 })),list.slice(final).map(item => item.id));
  assert.match(second,/data-cv-research-index hidden/u);
  assert.doesNotMatch(second,/assets\/research-card-/u);
  assert.equal(new Set([...second.matchAll(/class="cv-topic-art cv-topic-tile" src="([^"]+)"/gu)].map(match=>match[1])).size,1);
  assert.match(second,/data-cv-src="assets\//u);
  const research = computerVisualPage({ catalogue:true,topic:'research' });
  assert.match(research,/data-cv-research-index><section class="research-experiment-index" data-research-index/u);
  assert.match(research,/<h1 tabindex="-1">科研复现实验<\/h1>/u);
  assert.ok(research.indexOf('data-research-index') < research.indexOf('cv-search-form'));
  assert.equal([...research.matchAll(/data-research-direction=/gu)].length,6);
  assert.match(research,/class="cv-minor cv-result-graph" href="#\/map\/node\//u);
  assert.match(research,/class="cv-open" href="#\/experiments\/searchBenchmark\/from\/[^/]+\/catalogue-back\//u);
  for (const asset of ['experiment-catalogue-shiji','experiment-catalogue-shiji-mobile']) {
    assert.ok(second.includes('assets/'+asset+'.webp'));
    await access(new URL('../assets/'+asset+'.webp',import.meta.url));
  }
  for (const asset of ['research-landing-shiji','research-landing-shiji-mobile',
    'research-card-algorithms','research-card-systems','research-card-graphics','research-card-reliability','research-card-ai-data']) {
    assert.ok(research.includes('assets/'+asset+'.webp'));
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
    ['bounded-buffer', 'boundedBuffer', 'bounded-buffer-wakeup'],
    ['durable-journal','journalCommit','journal-valid-prefix'],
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
    await access(new URL('../' + (step.art ?? 'assets/series-' + id + '.webp'), import.meta.url));
  }
  assert.equal(steps.at(-2).lesson,'#/learn/cs-concurrent/cs-concurrent-bounded-buffer');
  assert.equal(steps.at(-1).experiment,'#/experiments/journalCommit/from/n-cs-durable-storage-valid-prefix');
});

test('空间系列在投影与像素覆盖之间提供近面裁剪的实验、课程、代码和返回链接', () => {
  const { steps } = visualExperimentSeries.spatial;
  const index = steps.findIndex(step => step.id === 'clipping');
  assert.deepEqual(steps.slice(index - 1, index + 2).map(step => step.id), ['projection', 'clipping', 'raster']);
  const step = steps[index];
  assert.equal(step.experiment, '#/experiments/nearClipping/from/n-cs-graphics-near-clipping');
  assert.equal(step.lesson, '#/learn/cs-graphics/cs-graphics-near-clipping');
  assert.equal(step.code, '#/code/near-plane-clip');
  assert.match(visualSeriesReturnLink(step.experiment), /#\/computer-visual\/series\/spatial\/clipping/u);
});
