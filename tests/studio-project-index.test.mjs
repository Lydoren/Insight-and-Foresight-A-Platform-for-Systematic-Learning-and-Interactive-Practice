import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectIndex } from '../src/components/studio-project-index.js';
import { computerStudioPage } from '../src/pages/computer-studio.js';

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

test('项目开发在默认工作台前给出八个互不重复的直达入口', () => {
  const gallery = computerStudioPage('project');
  assert.ok(gallery.indexOf('data-studio-project-index="gallery"') > 0);
  assert.ok(gallery.indexOf('学习任务看板</h2>') > gallery.indexOf('data-studio-project-link="dashboard"'));
  assert.deepEqual(Object.fromEntries(anchors(gallery).map(([,href,id])=>[id,href])),routes);
  assert.equal(anchors(gallery).some(match=>Boolean(match[3])),false);
  assert.equal(new Set(anchors(gallery).map(([,href])=>href)).size,8);
});

test('真实实作页面都在交互前支持一步切换项目', () => {
  for (const [id, workArea] of Object.entries({
    browser:'studio-project-grid', service:'studio-service-grid', sensor:'sn-workspace', compiler:'compiler-project-grid',
  })) {
    const detail = computerStudioPage('project',id);
    assert.ok(detail.indexOf('data-studio-project-index="compact"') > 0, id);
    assert.ok(detail.indexOf(workArea) > detail.indexOf('data-studio-project-link="dashboard"'), id);
    assert.deepEqual(anchors(detail).filter(match=>match[3]).map(([,href,id])=>[href,id]),[[routes[id],id]]);
    assert.equal(anchors(detail).length,8);
  }
});

test('自主项目切换栏标记自己的活动位置并保留原路由', () => {
  for (const id of ['learning-web','image-tool','schedule','dashboard']) {
    const compact = projectIndex(id);
    assert.deepEqual(Object.fromEntries(anchors(compact).map(([,href,id])=>[id,href])),routes);
    assert.deepEqual(anchors(compact).filter(match=>match[3]).map(([,href,id])=>[href,id]),[[routes[id],id]]);
  }
});
