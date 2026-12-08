import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computerVisualCatalogueHref, normalizeComputerVisualQuery, readComputerVisualCatalogue,
  readResearchExperimentReturn, researchExperimentHref,
} from '../src/tools/computer-visual-route.js';

const base = '#/computer-visual/catalogue';
const defaultState = { topic: 'all', query: '', codeOnly: false, page: 0 };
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
  const state = { topic: 'algorithm', query: '排序 / 3D? # + 50%', codeOnly: true, page: 0 };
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
    topic: 'algorithm', query: '', codeOnly: true, page: 0,
  });
  assert.deepEqual(readComputerVisualCatalogue(['systems', 'q']), {
    topic: 'systems', query: '', codeOnly: false, page: 0,
  });
  assert.deepEqual(readComputerVisualCatalogue(null), defaultState);
  assert.equal(computerVisualCatalogueHref({ topic: 'topic/../code', codeOnly: 'false' }), base);
});

test('翻页地址携带全部已启用条件并与第一页旧地址兼容', () => {
  const state = { topic:'algorithm', query:'排序 / 3D? # + 50%', codeOnly:true, page:1 };
  const keyword = encodeURIComponent(state.query);
  const firstPage = base + '/algorithm/code/q/' + keyword;
  assert.equal(computerVisualCatalogueHref(state), firstPage + '/page/2');
  assert.deepEqual(readHref(firstPage + '/page/2'),state);
  assert.deepEqual(readHref(base + '/algorithm/page/2/q/' + keyword + '/code'),state);
  assert.equal(computerVisualCatalogueHref({...state,page:0}),firstPage);
  assert.deepEqual(readHref(firstPage + '/page/1'),{...state,page:0});
  assert.equal(computerVisualCatalogueHref({page:1}),base + '/all/page/2');
  assert.deepEqual(readHref(base + '/page/2'),{...defaultState,page:1});
  assert.deepEqual(readHref(base + '/q/page/page/3'),{...defaultState,query:'page',page:2});
});

test('无效页码按第一页处理，保留原专题、检索词和代码过滤', () => {
  const state = { ...defaultState,topic:'systems',query:'缓存',codeOnly:true };
  for (const page of ['0','02','-2','2.5','2e0','%32','9007199254740992','NaN','2\n']) {
    assert.deepEqual(readComputerVisualCatalogue(['systems','page',page,'q',encodeURIComponent(state.query),'code']),state);
  }
  assert.deepEqual(readComputerVisualCatalogue(['systems','page','q',encodeURIComponent(state.query),'code']),state);
  for (const page of [-1,0.25,'2',Infinity,Number.MAX_SAFE_INTEGER]) {
    assert.equal(computerVisualCatalogueHref({...state,page}),computerVisualCatalogueHref(state));
  }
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

test('科研实验回程可从普通入口和带课入口恢复筛选，不接收其他页面', () => {
  const state = { topic:'research', query:'对象 / + 50% # 🧪', codeOnly:true, page:1 };
  const returnHref = computerVisualCatalogueHref(state);
  for (const original of [
    '#/experiments/queueFeedback', '#/experiments/searchBenchmark/from/n-cs-research-methods-measurement',
  ]) {
    const linked = researchExperimentHref(original, state);
    assert.equal(linked, original + '/catalogue-back/' + encodeURIComponent(returnHref));
    const readLinked = readResearchExperimentReturn(linked.split('/').slice(3));
    assert.equal(readLinked, returnHref);
    assert.deepEqual(readHref(readLinked), state);
    assert.equal(researchExperimentHref(original, {...state, topic:'spatial'}), original);
  }
  assert.equal(researchExperimentHref('#/spatial-computing', state), '#/spatial-computing');
  for (const value of ['https://example.com/', '#/home', base + '/all', base + '/research/unknown']) {
    assert.equal(readResearchExperimentReturn(['catalogue-back', encodeURIComponent(value)]), '');
  }
  for (const segments of [[], ['from', 'source'], ['replay', 'case'], ['catalogue-back', '%E4']]) {
    assert.equal(readResearchExperimentReturn(segments), '');
  }
});
