import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectIndex } from '../src/components/studio-project-index.js';
import { computerStudioPage, mountComputerStudio } from '../src/pages/computer-studio.js';

const routes = {
  browser:'#/computer-studio/project/browser',
  service:'#/computer-studio/project/service',
  sensor:'#/computer-studio/project/sensor',
  compiler:'#/computer-studio/project/compiler',
  'learning-web':'#/project/learning-web',
  'image-tool':'#/project/image-tool',
  schedule:'#/project/schedule',
  dashboard:'#/project/dashboard',
};

function anchors(source) {
  return [...source.matchAll(/<a href="([^"]+)" data-studio-project-link="([^"]+)"( aria-current="page")?>/gu)];
}

test('项目总览首屏直达运行看板与自主项目，八卡只载入项目入口', () => {
  const gallery = computerStudioPage('project');
  assert.ok(gallery.indexOf('data-studio-project-index="gallery"') > 0);
  assert.match(gallery,/data-studio-open-browser href="#\/computer-studio\/project\/browser"/u);
  assert.match(gallery,/data-studio-start-independent aria-controls="studio-independent-projects"/u);
  assert.doesNotMatch(gallery,/<iframe|data-studio-source|data-studio-project-notes/u);
  assert.deepEqual(Object.fromEntries(anchors(gallery).map(([,href,id])=>[id,href])),routes);
  assert.equal(anchors(gallery).some(match=>Boolean(match[3])),false);
  assert.equal(new Set(anchors(gallery).map(([,href])=>href)).size,8);
});

test('实作页的切换索引默认收起，展开后保留八条路线且只标记当前页', () => {
  for (const [id, workArea] of Object.entries({
    browser:'board-workspace', service:'studio-service-grid', sensor:'sn-workspace', compiler:'compiler-project-grid',
  })) {
    const detail = computerStudioPage('project',id);
    assert.ok(detail.indexOf('data-studio-project-index="compact"') > 0, id);
    assert.match(detail,/<details class="studio-project-switch" data-studio-project-switch><summary>/u);
    assert.ok(detail.indexOf(workArea) > detail.indexOf('data-studio-project-link="dashboard"'), id);
    assert.deepEqual(anchors(detail).filter(match=>match[3]).map(([,href,id])=>[href,id]),[[routes[id],id]]);
    assert.equal(anchors(detail).length,8);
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

test('项目总览安装时无需任何 iframe 或源码控件，即可聚焦自主项目组', () => {
  const effects = [];
  let start;
  const heading = { scrollIntoView: () => effects.push('scroll'), focus: () => effects.push('focus') };
  const button = { addEventListener: (name, handler) => { start = handler; } };
  const dispose = mountComputerStudio({
    dataset: {computerStudio:'project'},
    querySelector(selector) { return selector === '#studio-independent-projects' ? heading : button; },
  });
  start();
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
