import test from 'node:test';
import assert from 'node:assert/strict';
import { computerGraphEdges, computerGraphNodes } from '../src/content/computer-roadmap.js';
import { buildPrerequisiteNetwork, defaultPrerequisiteNode, isPrerequisiteNetwork, prerequisiteFocusHref } from '../src/tools/prerequisite-network.js';

test('先修聚焦限定在真实的有向先修边并保留可分享的知识点路由', () => {
  const { previous, next, studyGroups, selected } = buildPrerequisiteNetwork(computerGraphNodes, computerGraphEdges, defaultPrerequisiteNode);
  assert.equal(selected.label, '数组寻址');
  assert.deepEqual(previous.map(({ node }) => node.id), ['k-programming-variables','k-algorithms-cost']);
  assert.deepEqual(next.map(({ node }) => node.id), ['n-cs-sequences-2']);
  assert.ok(!studyGroups.flat().some(node => node.id === selected.id));
  assert.equal(prerequisiteFocusHref(selected.id), '#/map/network/focus/n-cs-sequences-1');
  assert.equal(isPrerequisiteNetwork(['map','network','focus']), true);
  assert.equal(isPrerequisiteNetwork(['map','network','focus',selected.id]), true);
  assert.equal(isPrerequisiteNetwork(['map','network','focus',selected.id,'extra']), false);
  assert.equal(isPrerequisiteNetwork(['map','network','cs']), false);
});

test('所有发布概念的先修分组无循环，跨组先修顺序有效且不会纳入归档节点', () => {
  const nodesById=new Set(computerGraphNodes.map(node=>node.id));
  for (const target of computerGraphNodes) {
    const plan=buildPrerequisiteNetwork(computerGraphNodes,computerGraphEdges,target.id);
    const ordered=plan.studyGroups.flatMap((group,stage) => group.map(({ id }) => [id,stage]));
    const index=new Map(ordered);
    assert.equal(plan.cycle,false,target.id);
    assert.equal(index.size,plan.prerequisiteCount,target.id);
    for (const id of index.keys()) assert.ok(nodesById.has(id) && id !== target.id);
    for (const {type,from,to} of computerGraphEdges) {
      if (type === '前置' && (index.has(to) || target.id === to)) {
        assert.ok(index.has(from), from+' -> '+to);
        if (index.has(to)) assert.ok(index.get(from) < index.get(to), from+' -> '+to);
      }
    }
  }
});

test('跨组并行保留共享祖先一次，循环和未知范围不会生成伪顺序', () => {
  const items=['a','b','c','d'].map(id=>({id,label:id}));
  const depends = (from,to,type='前置') => ({from,to,type});
  const edges=[depends('a','b'),depends('a','c'),depends('b','d'),depends('c','d'),depends('a','d','关联'),depends('old','d')];
  const result=buildPrerequisiteNetwork(items,edges,'d');
  assert.deepEqual(result.studyGroups.map(group=>group.map(node=>node.id)),[['a'],['b','c']]);
  assert.equal(result.prerequisiteCount,3);
  const cycle=buildPrerequisiteNetwork(items,[...edges,depends('c','a')],'d');
  assert.equal(cycle.cycle,true);
  assert.deepEqual(cycle.studyGroups,[]);
  assert.equal(buildPrerequisiteNetwork(items,edges,'old'),null);
});
