import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectIndex } from '../src/components/studio-project-index.js';
import { computerStudioPage, mountComputerStudio } from '../src/pages/computer-studio.js';
import { prepareProjectGalleryEntry } from '../src/pages/project-gallery-entry.js';

const routes = {
  quiz:'#/computer-studio/project/quiz',
  browser:'#/computer-studio/project/browser',
  service:'#/computer-studio/project/service',
  sensor:'#/computer-studio/project/sensor',
  compiler:'#/computer-studio/project/compiler',
  planner:'#/computer-studio/project/planner',
  'learning-web':'#/project/learning-web',
  'image-tool':'#/computer-studio/project/image-tool',
  schedule:'#/project/schedule',
  dashboard:'#/project/dashboard',
  'dashboard-studio':'#/computer-studio/project/dashboard',
  'render-stage':'#/computer-studio/project/render-stage',
  prediction:'#/computer-studio/project/prediction',
  journal:'#/computer-studio/project/journal',
  topology:'#/computer-studio/project/topology',
  batch:'#/computer-studio/project/batch',
};

function anchors(source) {
  return [...source.matchAll(/<a href="([^"]+)" data-studio-project-link="([^"]+)"( aria-current="page")?>/gu)];
}

test('项目总览首屏直达可运行项目、交付路线与模板', () => {
  const gallery = computerStudioPage('project');
  assert.ok(gallery.indexOf('data-studio-project-index="gallery"') > 0);
  assert.match(gallery,/data-studio-open-first-project href="#\/computer-studio\/project\/quiz"/u);
  assert.match(gallery,/data-gallery-jump="studio-pick-project" aria-controls="studio-pick-project"/u);
  assert.match(gallery,/data-gallery-jump="studio-delivery-route"/u);
  assert.match(gallery,/data-gallery-template/u);
  assert.doesNotMatch(gallery,/<iframe|data-studio-source|data-studio-project-notes/u);
  assert.deepEqual(Object.fromEntries(anchors(gallery).map(([,href,id])=>[id,href])),routes);
  assert.equal(anchors(gallery).some(match=>Boolean(match[3])),false);
  assert.equal(new Set(anchors(gallery).map(([,href])=>href)).size,Object.keys(routes).length);
});

test('轻入口仅接管项目总览，保留完整索引和首行配图，离开时释放点击事件', () => {
  const entry = prepareProjectGalleryEntry(['computer-studio', 'project']);
  assert.equal(entry.html, computerStudioPage('project'));
  assert.equal(entry.section, 'computer-studio/project');
  const cards = [...entry.html.matchAll(/<li class="pd-card"><a [^>]*>(<img [^>]*>)/gu)].map(match => match[1]);
  assert.equal(cards.length, Object.values(routes).filter(href => href.startsWith('#/computer-studio/project/')).length);
  assert.ok(cards.slice(0, 3).every(image => !image.includes('loading="lazy"')));
  assert.ok(cards.slice(3).every(image => image.includes('loading="lazy"')));
  for (const route of [...Object.values(routes), '#/computer-studio/typing', '#/computer-studio/project/service/filter']) {
    assert.equal(prepareProjectGalleryEntry(route.split('/').slice(1)), null, route);
  }
  let signal;
  const dispose = entry.mount({
    querySelector(selector) {
      assert.equal(selector, '[data-computer-studio="project"]');
      return { addEventListener(type, handler, options) {
        assert.equal(type, 'click');
        assert.equal(typeof handler, 'function');
        signal = options.signal;
      } };
    },
  });
  assert.equal(signal.aborted, false);
  dispose();
  assert.equal(signal.aborted, true);
});

test('实作页的切换索引默认收起，展开后保留所有项目且只标记当前页', () => {
  for (const [id, workArea] of Object.entries({
    'dashboard-studio':'data-dashboard-workspace', 'render-stage':'render-stage-workspace', journal:'journal-workspace', topology:'topology-project-workspace', batch:'batch-project-workspace',
    quiz:'quiz-project-grid', planner:'planner-workspace', browser:'board-workspace', service:'studio-service-flow', sensor:'sn-workspace', compiler:'compiler-project-grid', 'image-tool':'rz-workspace',
  })) {
    const detail = computerStudioPage('project', id === 'dashboard-studio' ? 'dashboard' : id);
    assert.ok(detail.indexOf('data-studio-project-index="compact"') > 0, id);
    assert.match(detail,/<details class="studio-project-switch" data-studio-project-switch><summary>/u);
    assert.ok(detail.indexOf(workArea) > detail.indexOf('data-studio-project-link="dashboard"'), id);
    assert.deepEqual(anchors(detail).filter(match=>match[3]).map(([,href,id])=>[href,id]),[[routes[id],id]]);
    assert.equal(anchors(detail).length,Object.keys(routes).length);
  }
});

test('看板直达预览、源码编辑、文件下载和自动验收', () => {
  const browser = computerStudioPage('project','browser');
  assert.match(browser,/data-studio-run-board aria-controls="board-preview-panel"/u);
  assert.match(browser,/<iframe[^>]*data-studio-preview[^>]*src="assets\/studio-task-board\.html"/u);
  assert.ok(browser.indexOf('data-studio-preview') < browser.indexOf('id="studio-source-title"'));
  assert.match(browser,/href="assets\/studio-task-board\.html" download="学习任务看板.html"/u);
  assert.match(browser,/<textarea data-studio-source/u);
  assert.match(browser,/data-board-verify/u);
  const normalService = computerStudioPage('project','service');
  const filterService = computerStudioPage('project','service','filter');
  assert.match(normalService,/data-studio-filter-challenge href="#\/computer-studio\/project\/service\/filter"/u);
  assert.doesNotMatch(normalService,/studio-service-filter-shiji/u);
  assert.match(filterService,/data-studio-service-filter.*studio-service-filter-shiji-mobile\.webp/isu);
  assert.match(filterService,/data-studio-service-jump="challenge"/u);
});

test('项目总览的上方索引可滚动并聚焦所选区域', () => {
  const effects = [];
  let onClick;
  const heading = { scrollIntoView: () => effects.push('scroll'), focus: () => effects.push('focus') };
  const button = { dataset: {galleryJump:'studio-delivery-route'}, hasAttribute: () => false };
  const dispose = mountComputerStudio({
    dataset: { computerStudio:'project' },
    addEventListener(name, handler) { if (name === 'click') onClick = handler; },
    querySelector(selector) { return selector === '#studio-delivery-route' ? heading : null; },
  });
  onClick({target: {closest: () => button}});
  assert.deepEqual(effects, ['scroll','focus']);
  dispose();
});

test('自主项目切换栏标记自己的活动位置并保留原路由', () => {
  for (const id of ['learning-web','image-tool','schedule','dashboard']) {
    const compact = projectIndex(id);
    assert.deepEqual(Object.fromEntries(anchors(compact).map(([,href,id])=>[id,href])),routes);
    assert.deepEqual(anchors(compact).filter(match=>match[3]).map(([,href,id])=>[href,id]),[[routes[id],id]]);
  }
});
