import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { traceModes, readTraceInput, traceLink } from '../src/tools/algorithm-workbench.js';
import { traceTopics } from '../src/content/trace-topics.js';
import { algorithmWorkbenchPage } from '../src/pages/algorithm-workbench.js';
import { sectionRailMarkup } from '../src/components/site-navigation.js';
import { prepareWorkbench } from '../src/pages/workbench-entry.js';
import { astarCodingHref } from '../src/tools/astar-coding-bridge.js';

test('五项算法的页签、左栏与对应课程、知识点保持一致', async () => {
  const keys = Object.keys(traceModes);
  assert.deepEqual(Object.keys(traceTopics), keys);
  const rail = sectionRailMarkup('computer-visual', true);
  const globalRail = sectionRailMarkup('computer-visual');
  for (const mode of keys) {
    const { course, chapter } = traceModes[mode];
    const href = '#/algorithm-workbench/' + mode;
    const html = algorithmWorkbenchPage(mode);
    assert.equal(prepareWorkbench(['algorithm-workbench', mode]).html, html);
    assert.ok(rail.includes('href="' + href + '"'));
    assert.ok(!globalRail.includes('href="' + href + '"'));
    assert.ok(html.includes('href="#/learn/' + course + '/' + chapter + '"'));
    assert.ok(html.includes('href="#/map/node/' + traceTopics[mode][3] + '"'));
    const nav = html.match(/<nav class="trace-modes".*?<\/nav>/s)[0];
    assert.equal((nav.match(/aria-current/g) ?? []).length, 1);
    assert.ok(nav.includes('href="' + href + '" title="' + traceTopics[mode][0] + '" aria-current'));
    for (const other of keys) assert.ok(nav.includes('href="#/algorithm-workbench/' + other + '"'));
    assert.ok(html.indexOf('trace-code') < html.indexOf('data-playback="play"'));
    assert.ok(html.includes('data-series-return'));
    assert.ok(html.includes('src="assets/discovery-' + mode + '.webp"'));
    for (const [,src] of html.matchAll(/<img [^>]*src="(assets\/[^"]+)"/g)) {
      await access(new URL('../' + src, import.meta.url));
    }
  }
});

test('查找和选路有预测控件，重复值、缺失值和零代价示例相互独立', () => {
  const search = algorithmWorkbenchPage();
  const path = algorithmWorkbenchPage('path');
  for (const html of [search,path]) {
    assert.ok(html.includes('data-predict-go'));
    assert.ok(html.includes('data-trace-sample'));
    assert.ok(html.includes('data-trace-edit'));
    assert.ok(html.includes('data-trace-feedback'));
  }
  assert.match(search, /找 3 · 6 项/);
  assert.match(search, /空数组/);
  assert.match(path, /零权边/);
  assert.match(path, /断路/);
  assert.equal(algorithmWorkbenchPage('constructor').includes('data-trace-mode'), false);
});

test('A* 分享帧直达保留同一地图和进度的代码题', () => {
  const input = readTraceInput('astar', 'blocked', '2');
  const segments = traceLink('astar', input, 2).slice(2).split('/');
  const { html } = prepareWorkbench(segments);
  assert.ok(html.includes('data-astar-code href="' + astarCodingHref(input, 2) + '"'));
});
