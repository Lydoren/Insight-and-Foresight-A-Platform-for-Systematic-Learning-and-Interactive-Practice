import test from 'node:test';
import assert from 'node:assert/strict';
import { conceptNeighborhood, routeGroups } from '../src/tools/knowledge-views.js';
import { courses, knowledge, edges } from '../src/content/index.js';
import { learningSystems } from '../src/content/course-system.js';
import { matchKnowledgeNodes } from '../src/tools/knowledge-search.js';
import { computerGraphCourses, computerGraphEdges, computerGraphNodes } from '../src/content/computer-roadmap.js';
import { syncGraphRail } from '../src/components/graph-rail.js';

test('图谱检索按真实实作名称找到承载它的章节点', () => {
  for (const [query, id] of [
    ['表达式编译器实作', 'n-cs-compilers-6'],
    ['任务名筛选挑战', 'n-cs-api-delivery-contract'],
  ]) {
    const ids = matchKnowledgeNodes(computerGraphNodes, computerGraphCourses, { query }).map(node => node.id);
    assert.ok(ids.includes(id), query+' 未命中 '+id);
  }
});

test('neighborhood separates direct prerequisites, uses and associations without invented transitive links', () => {
  const nodes = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }));
  const links = [{ from: 'a', to: 'b', type: '前置' }, { from: 'b', to: 'c', type: '应用' }, { from: 'd', to: 'b', type: '关联' }, { from: 'c', to: 'e', type: '前置' }, { from: 'missing', to: 'b', type: '前置' }];
  const result = conceptNeighborhood(nodes, links, 'b');
  assert.equal(result.center.id, 'b');
  assert.deepEqual(result.before.map(item => item.node.id), ['a']);
  assert.deepEqual(result.after.map(item => item.node.id), ['c']);
  assert.deepEqual(result.related.map(item => item.node.id), ['d']);
  assert.equal(result.links.length, 3);
  assert.equal(conceptNeighborhood(nodes, links, 'absent').center, null);
});

test('all real concept neighborhoods resolve valid unique neighbors', () => {
  for (const node of knowledge) {
    const result = conceptNeighborhood(knowledge, edges, node.id);
    const neighbors = [...result.before, ...result.after, ...result.related].map(item => item.node.id);
    assert.equal(new Set(neighbors).size, neighbors.length);
    assert.ok(!neighbors.includes(node.id));
    assert.ok(result.links.every(edge => edge.from === node.id || edge.to === node.id));
  }
});

test('learning route covers all courses of each subject in explicit stage order', () => {
  for (const [subject, system] of Object.entries(learningSystems)) {
    const groups = routeGroups(system, courses);
    assert.equal(groups.length, system.stages.length);
    const ordered = groups.flatMap(g => g.courses);
    assert.equal(ordered.length, courses.filter(c=>c.subject===subject).length);
    assert.ok(ordered.every(course => course.subject === subject));
    assert.deepEqual(ordered.map(c => c.id), system.stages.flatMap(s => s.courseIds));
  }
});

test('route search retains matching course in its real stage and does not mutate curriculum', () => {
  const system = learningSystems.math;
  const before = JSON.stringify(system);
  const first = courses.find(c => c.id === system.stages[0].courseIds[0]);
  const groups = routeGroups(system, courses, first.chapters[0].title);
  assert.ok(groups[0].courses.some(c => c.id === first.id));
  assert.equal(routeGroups(system, courses, 'zzzz-no-such-course').flatMap(g => g.courses).length, 0);
  assert.equal(JSON.stringify(system), before);
});

test('every registered course prerequisite is represented by a noncyclic concept prerequisite', async () => {
  const { courseDependencies } = await import('../src/content/course-system.js');
  const byId = new Map(knowledge.map(node => [node.id, node]));
  const signatures = new Set(edges.filter(edge => edge.type === '前置')
    .map(edge => JSON.stringify([edge.from, edge.to])));
  const coursePairs = new Set([...signatures].map(signature => {
    const [from, to] = JSON.parse(signature);
    return JSON.stringify([byId.get(from).courseId, byId.get(to).courseId]);
  }));
  for (const [course, prior] of Object.entries(courseDependencies)) {
    for (const source of prior) assert.ok(coursePairs.has(JSON.stringify([source, course])), source + ' → ' + course);
  }

  const checked = new Set();
  const visiting = new Set();
  function visit(id) {
    assert.ok(!visiting.has(id), '先修循环：' + id);
    if (checked.has(id)) return;
    visiting.add(id);
    for (const prior of byId.get(id).prerequisites) {
      assert.ok(signatures.has(JSON.stringify([prior, id])), prior + ' → ' + id);
      visit(prior);
    }
    visiting.delete(id);
    checked.add(id);
  }
  for (const id of byId.keys()) visit(id);
  assert.equal(checked.size, knowledge.length);
});

test('normalized multiword queries resolve all selectable neighborhood results and legacy lab actions', async () => {
  const before = globalThis.document, beforeLocation = globalThis.location;
  globalThis.location = { hash: '#/map/neighborhood' };
  globalThis.document = { querySelector: () => null };
  try {
    const { view } = await import('../src/core/context.js');
    const { graph } = await import('../src/pages/knowledge.js');
    const { knowledgeTerms, matchKnowledgeNodes } = await import('../src/tools/knowledge-search.js');
    const {computerGraphNodes,computerGraphCourses}=await import('../src/content/computer-roadmap.js');
    const snapshot = {...view};
    try {
      assert.deepEqual(knowledgeTerms('  ＲＬＣ   电流 '), ['rlc', '电流']);
      assert.ok(matchKnowledgeNodes(knowledge, courses, {query:'ＲＬＣ  电流',subject:'physics'})
        .some(node => node.id === 'n-physics-ac-circuits-series-resonance'));
      const matching = matchKnowledgeNodes(computerGraphNodes, computerGraphCourses, {query:'微积分'});
      Object.assign(view, {graphMode:'neighborhood', graphSearch:'微积分', graphSubject:'all', graphNode:null});
      const list = graph();
      assert.match(list,/aria-label="匹配的知识点"/);
      assert.equal((list.match(/data-keep-graph-search="true"/gu)||[]).length,matching.length);
      globalThis.location.hash='#/map/node/n-math-complex-1';
      Object.assign(view, {graphMode:'network', graphSearch:'', graphSubject:'math', graphNode:'n-math-complex-1'});
      assert.match(graph(),/href="#\/experiments\/complex\/from\/n-math-complex-1"/u);
      globalThis.location.hash='#/map/route/physics';
      Object.assign(view,{graphMode:'route',graphSearch:'',graphSubject:'physics',graphNode:'n-physics-ac-circuits-series-resonance'});
      const hardwareRoute = graph();
      assert.match(hardwareRoute,/建议先学：<a[^>]*href="#\/learn\/physics-circuits\//u);
      assert.match(hardwareRoute, />测量与标定</u);
      assert.match(hardwareRoute, />电路与信号</u);
      assert.doesNotMatch(hardwareRoute, /(?:运动与守恒|波动光学|工程与近代物理)/u);
      globalThis.location.hash='#/map/panorama/physics';
      Object.assign(view,{graphMode:'panorama',panoramaCourse:'physics-transmission-lines'});
      const hardwarePanorama = graph();
      assert.match(hardwarePanorama, />测量与标定</u);
      assert.match(hardwarePanorama, />电路与信号</u);
      assert.match(hardwarePanorama, /href="#\/series\/physics"/u);
      assert.match(hardwarePanorama, /href="#\/learn\/physics-transmission-lines\//u);
      assert.doesNotMatch(hardwarePanorama, /(?:运动与守恒|材料与传输|工程与近代物理)/u);
      globalThis.location.hash='#/map/node/n-physics-ac-circuits-sine-and-rms';
      Object.assign(view, {graphMode:'neighborhood', graphSearch:'', graphSubject:'physics', graphNode:'n-physics-ac-circuits-sine-and-rms'});
      const circuit = graph();
      assert.match(circuit, /href="#\/map\/node\/p-circuit-current"/u);
      assert.doesNotMatch(circuit, /href="#\/map\/node\/a-physics-waves-transfer"/u);
      globalThis.location.hash='#/map/node/n-physics-electromagnetism-plane-wave-case';
      const archived = graph();
      assert.match(archived, /href="#\/learn\/physics-electromagnetism\/physics-electromagnetism-plane-wave-case"/u);
      assert.match(archived, /href="#\/map\/node\/n-physics-electromagnetism-displacement-current"/u);
    } finally { Object.assign(view, snapshot); }
  } finally { globalThis.document = before; globalThis.location = beforeLocation; }
});

test('图谱索引在课程视图中保留方向，返回全部时清除方向并保留稳定的高亮路由', () => {
  const routes = ['#/map', '#/map/tree', '#/map/matrix', '#/map/panorama', '#/map/route', '#/map/neighborhood'];
  const links = routes.map(mapRoute => ({ dataset: { mapRoute }, href: mapRoute }));
  const root = { ownerDocument: { querySelector: () => ({ querySelectorAll: () => links }) } };
  syncGraphRail(root, null, 'cs');
  assert.deepEqual(links.map(link=>link.href), routes.map(href=>href==='#/map'?href:href+'/cs'));
  assert.deepEqual(links.map(link=>link.dataset.mapRoute), routes);
  syncGraphRail(root, null, 'all');
  assert.deepEqual(links.map(link=>link.href), routes);
});

test('多分支概念保留每个直接邻居及其方向，混合分支才逐项标注关系', async () => {
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null };
  try {
    const { alternateGraph } = await import('../src/pages/knowledge-views.js');
    const { view } = await import('../src/core/context.js');
    const original = { ...view };
    try {
      for (const id of ['k-programming-variables', 'k-number-units']) {
        const group = conceptNeighborhood(computerGraphNodes, computerGraphEdges, id);
        Object.assign(view, { graphSubject:'all', graphSearch:'', graphNode:id });
        const html = alternateGraph('neighborhood', () => '');
        assert.match(html, /class="kv-neighborhood kv-branched"/);
        assert.equal((html.match(/data-action="graph-detail"/g) ?? []).length, 1);
        for (const side of ['before','after']) {
          const part = html.split('kv-neighbour-column '+side+'"')[1].split('</section>')[0];
          const types = new Set(group[side].map(link=>link.edge.type));
          assert.deepEqual([...part.matchAll(/data-value="([^"]+)"/g)].map(match=>match[1]),
            group[side].map(link=>link.node.id));
          assert.equal((part.match(/class="kv-relation-label"/g) ?? []).length, types.size>1 ? group[side].length : 0);
        }
      }
    } finally {
      for (const key of Object.keys(view)) if (!Object.hasOwn(original, key)) delete view[key];
      Object.assign(view, original);
    }
  } finally {
    globalThis.document = previousDocument;
  }
});

test('图谱内显示的课程领域名称在关系网、学习路线与概念邻域均能搜索', async () => {
  const beforeDocument = globalThis.document;
  const beforeLocation = globalThis.location;
  globalThis.document = { querySelector: () => null };
  globalThis.location = { hash: '#/map/network' };
  const { view } = await import('../src/core/context.js');
  const { graph } = await import('../src/pages/knowledge.js');
  const { computerGraphNodes, computerGraphCourses, computerGraphSubjects } = await import('../src/content/computer-roadmap.js');
  const previousView = { ...view };
  try {
    for (const { id, title } of computerGraphSubjects) {
      const expectedNodes = computerGraphNodes.filter(node => node.subject === id).length;
      const expectedCourses = computerGraphCourses.filter(course => course.subject === id).length;
      Object.assign(view, { graphMode: 'network', graphSearch: title, graphSubject: id, graphNode: null });
      const network = graph();
      assert.ok(network.includes('aria-label="'+title+' ('+expectedNodes+') 个知识点"'), title);
      assert.equal((network.match(/class="graph-node kg-node/gu) ?? []).length, expectedNodes, title);
      assert.match(network, new RegExp(title+' \\('+expectedNodes+'\\)'), title);
      globalThis.location.hash = '#/map/route/'+id;
      Object.assign(view, { graphMode: 'route', graphNode: null });
      const route = graph();
      assert.equal((route.match(/class="kv-route-course"/gu) ?? []).length, expectedCourses, title);
      const covers = [...route.matchAll(/class="kv-course-art" aria-hidden="true" data-cc-art="([^"]+)"/gu)];
      assert.deepEqual(covers.map(match => match[1]).sort(),
        computerGraphCourses.filter(course => course.subject === id).map(course => course.id).sort(), title);
      assert.doesNotMatch(route, /assets\/course-(?:tiles-|[^"]+-board\.)/u);
      globalThis.location.hash = '#/map/neighborhood/'+id;
      Object.assign(view, { graphMode: 'neighborhood', graphNode: null });
      assert.equal((graph().match(/data-keep-graph-search="true"/gu) ?? []).length, expectedNodes, title);
      globalThis.location.hash = '#/map/network';
    }
  } finally {
    for (const key of Object.keys(view)) if (!Object.hasOwn(previousView, key)) delete view[key];
    Object.assign(view, previousView);
    globalThis.document = beforeDocument;
    globalThis.location = beforeLocation;
  }
});

test('路线切换先展示课程，滚入视野后只替换仍挂载的课程插图', async () => {
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null };
  const { view } = await import('../src/core/context.js');
  const { mountKnowledgeController } = await import('../src/components/knowledge-controller.js');
  const previousMode = view.graphMode;
  const events = new Map();
  const observed = new Set();
  let intersect;
  class Observer {
    constructor(callback) { intersect = target => callback([{ target, isIntersecting: true }]); }
    observe(target) { observed.add(target); }
    unobserve(target) { observed.delete(target); }
    disconnect() { observed.clear(); }
  }
  let covers = [];
  const cover = () => ({ dataset: { ccArt: 'cs-local-networks' }, innerHTML: '占位图' });
  const root = {
    ownerDocument: { querySelector: () => null, defaultView: { IntersectionObserver: Observer } },
    addEventListener: (name, callback) => events.set(name, callback),
    querySelectorAll: selector => selector === '[data-cc-art]' ? covers : [],
    contains: el => covers.includes(el),
  };
  const switchTo = value => events.get('click')({
    target: { closest: () => ({ dataset: { action: 'graph-view', value } }) },
    preventDefault() {}, stopPropagation() {},
  });
  let dispose;
  try {
    view.graphMode = 'tree';
    dispose = mountKnowledgeController(root, {
      autoLocate: false,
      render() { covers = view.graphMode === 'route' ? [cover(), cover()] : []; },
      replaceHash() {},
    });
    switchTo('route');
    assert.equal(observed.size, 2);
    const [visible, stale] = covers;
    assert.equal(visible.innerHTML, '占位图');
    intersect(visible);
    assert.match(visible.innerHTML, /course-switch-observatory\.webp/);
    switchTo('tree');
    assert.equal(observed.size, 0);
    intersect(stale);
    assert.equal(stale.innerHTML, '占位图');
    switchTo('route');
    assert.equal(observed.size, 2);
    dispose();
    assert.equal(observed.size, 0);
    intersect(covers[0]);
    assert.equal(covers[0].innerHTML, '占位图');
  } finally {
    dispose?.();
    view.graphMode = previousMode;
    globalThis.document = previousDocument;
  }
});
