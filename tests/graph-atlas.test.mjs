import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasConcepts, atlasRelation, atlasShareHref, atlasShareId, fitCourseHeading } from '../src/tools/graph-atlas.js';
import { selectVisibleEdges } from '../src/tools/graph-layout.js';

test('按实际课程限制范围，关系筛选只展示已登记的边', () => {
  const nodes=[{ id:'a', subject:'cs', courseId:'code' },{ id:'b', subject:'cs', courseId:'code' },{ id:'c', subject:'math', courseId:'numeric' }];
  const edges=[{ from:'a', to:'b', type:'前置' },{ from:'c', to:'b', type:'应用' },{ from:'a', to:'b', type:'关联' }];
  const course=atlasConcepts(nodes,'cs','code');
  assert.deepEqual(course.map(x=>x.id),['a','b']);
  assert.deepEqual(atlasConcepts(nodes,'math','code'),[]);
  assert.deepEqual(selectVisibleEdges(edges,course,{relation:atlasRelation('前置')}).visible,[edges[0]]);
  assert.deepEqual(selectVisibleEdges(edges,course,{relation:atlasRelation('应用')}).visible,[]);
  assert.equal(atlasRelation('无效类别'),'all');
});

test('知识点分享与画布课程标签使用有界的实际值', () => {
  const id='n-math-linear-1';
  assert.equal(atlasShareId(atlasShareHref(id).split('/').slice(1)),id);
  assert.equal(atlasShareId(['map','network','at','invalid%']),null);
  assert.equal(atlasShareId(['map','network','at',id,'extra']),null);
  assert.equal(fitCourseHeading('线性代数',95),'线性代数');
  const title=fitCourseHeading('一个特别特别长的课程标题',95);
  assert.ok([...title].length<=5&&title.endsWith('…'));
});
