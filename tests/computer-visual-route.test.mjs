import test from 'node:test';
import assert from 'node:assert/strict';
import { computerVisualCatalogueHref, normalizeComputerVisualQuery, readComputerVisualCatalogue } from '../src/tools/computer-visual-route.js';

const base = '#/computer-visual/catalogue';
const defaultState = { topic: 'all', query: '', codeOnly: false };
const readHref = href => readComputerVisualCatalogue(href.slice(base.length).split('/').filter(Boolean));

test('实验目录旧分类书签保留，默认目录省略 all', () => {
  assert.deepEqual(readComputerVisualCatalogue(), defaultState);
  assert.deepEqual(readHref(base + '/all'), defaultState);
  assert.equal(computerVisualCatalogueHref(defaultState), base);
  for (const topic of ['start', 'algorithm', 'systems', 'build', 'math']) {
    const state = { ...defaultState, topic };
    assert.deepEqual(readHref(base + '/' + topic), state);
    assert.equal(computerVisualCatalogueHref(state), base + '/' + topic);
  }
});

test('带代码与查询合用时按固定顺序编码，支持中文、空格和路径保留字符', () => {
  const state = { topic: 'algorithm', query: '排序 / 3D? # + 50%', codeOnly: true };
  const keyword = encodeURIComponent(state.query);
  const href = base + '/algorithm/code/q/' + keyword;
  assert.equal(computerVisualCatalogueHref(state), href);
  assert.deepEqual(readHref(href), state);
  assert.deepEqual(readHref(base + '/algorithm/q/' + keyword + '/code'), state);
  assert.equal(computerVisualCatalogueHref({ ...defaultState, query: '3D' }), base + '/all/q/3D');
  assert.equal(computerVisualCatalogueHref({ ...defaultState, codeOnly: true }), base + '/all/code');
  assert.deepEqual(readHref(base + '/code'), { ...defaultState, codeOnly: true });
  for (const topic of ['spatial', 'research']) {
    const topical = { ...state, topic };
    assert.deepEqual(readHref(computerVisualCatalogueHref(topical)), topical);
  }
});

test('未知专题、无效转义和截断的查询不会阻止打开目录', () => {
  assert.deepEqual(readComputerVisualCatalogue(['unknown']), defaultState);
  assert.deepEqual(readComputerVisualCatalogue(['algorithm', 'code', 'q', '%E4%B8']), {
    topic: 'algorithm', query: '', codeOnly: true,
  });
  assert.deepEqual(readComputerVisualCatalogue(['systems', 'q']), {
    topic: 'systems', query: '', codeOnly: false,
  });
  assert.deepEqual(readComputerVisualCatalogue(null), defaultState);
  assert.equal(computerVisualCatalogueHref({ topic: 'topic/../code', codeOnly: 'false' }), base);
});

test('查询上限与浏览器字段一致，截断后不会留下半个 Unicode 字符', () => {
  const text = '实'.repeat(118);
  const emoji = '🧪';
  const within = text + emoji;
  assert.equal(normalizeComputerVisualQuery(within + '验'), within);
  assert.equal(normalizeComputerVisualQuery(text + '验' + emoji), text + '验');
  assert.equal(normalizeComputerVisualQuery('算法\n' + String.fromCharCode(0xd800)), '算法\uFFFD');
  const href = computerVisualCatalogueHref({ query: within + '验' });
  assert.deepEqual(readHref(href), { ...defaultState, query: within });
  assert.deepEqual(readComputerVisualCatalogue(['all', 'q', encodeURIComponent(within + '验')]), {
    ...defaultState, query: within,
  });
});
