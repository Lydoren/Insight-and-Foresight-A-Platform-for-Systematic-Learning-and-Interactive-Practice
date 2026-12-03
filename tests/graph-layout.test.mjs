import test from 'node:test';
import assert from 'node:assert/strict';
import { subjects, courses, knowledge, edges } from '../src/content/index.js';
import { selectOverviewNodes, createGraphLayout, selectVisibleEdges, graphEdgePath, shortNodeLabel } from '../src/tools/graph-layout.js';

const counts = nodes => subjects.map(subject => nodes.filter(node => node.subject === subject.id).length);
const resetView = view => Object.assign(view, { graphSubject:'all', graphSearch:'', graphAll:false, graphNode:null, graphZoom:1, graphMode:'network' });

test('overview covers every real course with its first chapter and one connected concept', () => {
  const overview = selectOverviewNodes(knowledge, courses, edges, 'k-derivative');
  assert.equal(overview.length, courses.length * 2);
  assert.deepEqual(counts(overview), subjects.map(subject => courses.filter(course => course.subject === subject.id).length * 2));
  assert.equal(new Set(overview.map(node => node.id)).size, courses.length * 2);
  for (const course of courses) {
    const items = overview.filter(node => node.courseId === course.id);
    assert.equal(items.length, 2, course.id);
    assert.ok(items.some(node => node.chapterId === course.chapters[0].id), course.id);
    assert.ok(items.every(node => knowledge.includes(node)), course.id);
    assert.ok(items.some(node => edges.some(edge => edge.from === node.id || edge.to === node.id)), course.id);
  }
});

test('a deep-linked concept stays visible without changing course or subject counts', () => {
  for (const node of knowledge) {
    const items = selectOverviewNodes(knowledge, courses, edges, node.id);
    assert.equal(items.length, courses.length * 2);
    assert.ok(items.includes(node), node.id);
    assert.deepEqual(counts(items), subjects.map(subject => courses.filter(course => course.subject === subject.id).length * 2));
  }
});

test('overview and full atlas place compact labels in disjoint course cards', () => {
  const overview = selectOverviewNodes(knowledge, courses, edges, 'k-derivative');
  const cases = [[overview,subjects], [knowledge,subjects], [overview,subjects,{compact:true}], [knowledge,subjects,{compact:true}], ...subjects.map(subject => [knowledge.filter(node => node.subject === subject.id),[subject]])];
  for (const [nodes, scope, options] of cases) {
    const layout = createGraphLayout(nodes, scope, courses, options);
    assert.equal(layout.points.size, nodes.length);
    assert.equal(layout.groups.length, new Set(nodes.map(node => node.courseId)).size);
    for (const node of nodes) {
      const p = layout.points.get(node.id);
      const labelLength = [...shortNodeLabel(node)].length;
      assert.ok(labelLength <= 6, node.id);
      assert.ok(p.x + 14 + labelLength * (options?.compact ? 13.5 : 12.5) <= p.group.x + p.group.width - 5, node.id);
      assert.ok(p.y - 15 > p.group.y + 26 && p.y + 15 < p.group.y + p.group.height, node.id);
      assert.ok(p.x > 0 && p.y > 0 && p.x + p.width < layout.width && p.y < layout.height, node.id);
    }
    for (let i=0; i<layout.groups.length; i++) for (let j=i+1; j<layout.groups.length; j++) {
      const a=layout.groups[i], b=layout.groups[j];
      assert.ok(a.x+a.width<=b.x || b.x+b.width<=a.x || a.y+a.height<=b.y || b.y+b.height<=a.y);
    }
  }
});

function samples(path) {
  const tokens = path.match(/[MLHVC]|-?\d+(?:\.\d+)?/g); let i=0,x=0,y=0; const points=[];
  while (i<tokens.length) {
    const command=tokens[i++]; const x0=x,y0=y;
    if (command==='M') { x=Number(tokens[i++]); y=Number(tokens[i++]); continue; }
    if (command==='C') {
      const x1=Number(tokens[i++]), y1=Number(tokens[i++]), x2=Number(tokens[i++]), y2=Number(tokens[i++]);
      x=Number(tokens[i++]); y=Number(tokens[i++]);
      for (let k=0;k<=40;k++) { const t=k/40,s=1-t; points.push({x:s*s*s*x0+3*s*s*t*x1+3*s*t*t*x2+t*t*t*x,y:s*s*s*y0+3*s*s*t*y1+3*s*t*t*y2+t*t*t*y}); }
    } else {
      if (command==='H') x=Number(tokens[i++]);
      if (command==='V') y=Number(tokens[i++]);
      if (command==='L') {x=Number(tokens[i++]); y=Number(tokens[i++]);}
      const count=Math.max(1, Math.ceil(Math.hypot(x-x0,y-y0)/2));
      for(let k=0;k<=count;k++) points.push({x:x0+(x-x0)*k/count,y:y0+(y-y0)*k/count});
    }
  }
  return points;
}

test('real edges use card gutters without crossing any concept label', () => {
  for (const nodes of [selectOverviewNodes(knowledge,courses,edges,'k-derivative'),knowledge]) {
    const layout=createGraphLayout(nodes,subjects,courses);
    const actual=selectVisibleEdges(edges,nodes).visible;
    const labels=[...layout.points.values()].map(p=>({x:p.x+13,y:p.y-9,width:p.width-27,height:19}));
    for (const edge of actual) {
      const path=graphEdgePath(layout.points.get(edge.from),layout.points.get(edge.to));
      assert.equal(path.includes('NaN'),false);
      assert.ok(samples(path).every(p=>labels.every(r=>p.x<=r.x||p.x>=r.x+r.width||p.y<=r.y||p.y>=r.y+r.height)), `${edge.from} -> ${edge.to}`);
    }
  }
});

test('full atlas retains focused relations and hides unrelated inter-course edges', () => {
  for (const selected of knowledge) {
    const { visible, hidden, candidates }=selectVisibleEdges(edges,knowledge,{full:true,selectedId:selected.id});
    assert.ok(visible.every(edge=>edges.includes(edge)));
    assert.ok(visible.filter(edge=>edge.from===selected.id||edge.to===selected.id).length===edges.filter(edge=>edge.from===selected.id||edge.to===selected.id).length);
    assert.ok(visible.every(edge=>edge.from===selected.id||edge.to===selected.id||knowledge.find(node=>node.id===edge.from).courseId===knowledge.find(node=>node.id===edge.to).courseId));
    assert.equal(visible.length+hidden,candidates.length);
    assert.ok(hidden>0);
  }
});

test('graph UI preserves search, detail destinations, complete subject views and empty results', async () => {
  const before=globalThis.document; globalThis.document={querySelector:()=>null};
  try {
    const {view}=await import('../src/core/context.js');
    const {graph}=await import('../src/pages/knowledge.js');
    const {computerGraphCourses:scopedCourses,computerGraphNodes:scopedNodes,computerGraphSubjects:scopedSubjects}=await import('../src/content/computer-roadmap.js');
    resetView(view);
    view.graphNode='k-derivative';
    const overview=graph();
    assert.equal((overview.match(/class="graph-node kg-node/g)||[]).length,scopedCourses.reduce((sum,course)=>sum+Math.min(2,course.chapters.length),0));
    assert.equal((overview.match(/class="kg-course-group"/g)||[]).length,scopedCourses.length);
    for (const subject of scopedSubjects) {
      const group = scopedCourses.filter(course => course.subject === subject.id);
      const count = group.reduce((sum,course)=>sum+Math.min(2,course.chapters.length),0);
      assert.ok(overview.includes(`${count} 个知识点 / ${group.length} 门课程`));
    }
    assert.match(overview,/href="#\/learn\/math-calculus\/derivative"/);
    assert.ok(overview.includes('href="#/experiments/derivative/from/k-derivative"'));
    assert.match(overview,/href="#\/practice\//);
    assert.match(overview,/tabindex="0" aria-label="导数：某一点的变化/);
    view.graphAll=true;
    assert.equal((graph().match(/class="graph-node kg-node/g)||[]).length,scopedNodes.length);
    for (const subject of scopedSubjects) {
      resetView(view); view.graphSubject=subject.id;
      const html=graph();
      assert.equal((html.match(/class="graph-node kg-node/g)||[]).length,scopedNodes.filter(node => node.subject === subject.id).length);
      assert.match(html,/本类课程知识点已展开/);
    }
    resetView(view);view.graphSearch='微积分';
    assert.ok((graph().match(/class="graph-node kg-node/g)||[]).length >= courses.find(course => course.id === 'math-calculus').chapters.length);
    view.graphSearch='不存在的超长搜索词';
    const empty=graph();assert.match(empty,/暂未找到相关知识点/);assert.equal(empty.includes('NaN'),false);
    resetView(view);
  } finally {globalThis.document=before;}
});
