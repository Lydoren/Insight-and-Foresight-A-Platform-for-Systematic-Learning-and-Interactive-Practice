import test from 'node:test';
import assert from 'node:assert/strict';
import {courses,knowledge,edges} from '../src/content/index.js';
import {buildKnowledgeMatrix,matrixKey,matrixSelection} from '../src/tools/knowledge-matrix.js';

test('全部课程矩阵逐条对应真实知识边，不把课程组织关系变成先修',()=>{
  const matrix=buildKnowledgeMatrix(courses,knowledge,edges);
  assert.equal(matrix.courses.length,courses.length);
  const originalKeys=new Set(edges.map(edge=>JSON.stringify([edge.from,edge.to,edge.type])));
  assert.equal(matrix.relationCount,originalKeys.size);
  assert.equal([...matrix.cells.values()].reduce((sum,cell)=>sum+cell.count,0),originalKeys.size);
  for(const cell of matrix.cells.values()){
    assert.equal(matrix.cells.get(matrixKey(cell.fromId,cell.toId)),cell);
    assert.equal(cell.count,cell.relations.length);
    assert.deepEqual(new Set(cell.types),new Set(cell.relations.map(({edge})=>edge.type)));
    for(const {from,to,edge}of cell.relations){
      assert.equal(from.courseId,cell.fromId);assert.equal(to.courseId,cell.toId);
      assert.equal(from.id,edge.from);assert.equal(to.id,edge.to);
      assert.ok(originalKeys.has(JSON.stringify([edge.from,edge.to,edge.type])));
    }
  }
  const cross=edges.filter(e=>knowledge.find(n=>n.id===e.from).courseId!==knowledge.find(n=>n.id===e.to).courseId);
  assert.equal(matrix.crossCourseCount,cross.length);
});

test('学科矩阵只显示该科全部课程，搜索按课程名称，空范围不伪造节点',()=>{
  for(const subject of ['math','cs','physics','data']){
    const matrix=buildKnowledgeMatrix(courses,knowledge,edges,{subject});
    assert.equal(matrix.courses.length,courses.filter(c=>c.subject===subject).length);
    assert.ok(matrix.courses.every(c=>c.subject===subject));
    for(const cell of matrix.cells.values()) assert.ok(cell.relations.every(r=>r.from.subject===subject&&r.to.subject===subject));
  }
  const query=buildKnowledgeMatrix(courses,knowledge,edges,{subject:'math',query:'  微分方程  '});
  assert.deepEqual(query.courses.map(c=>c.id),['math-differential','math-pde']);
  const prerequisite=query.cells.get(matrixKey('math-differential','math-pde'));
  assert.ok(prerequisite?.relations.some(({edge})=>edge.type==='前置'&&edge.from==='a-ode-case'));
  assert.equal(query.cells.has(matrixKey('math-pde','math-differential')),false);
  const none=buildKnowledgeMatrix(courses,knowledge,edges,{query:'not-a-real-course'});
  assert.equal(none.courses.length,0);assert.equal(none.cells.size,0);assert.equal(matrixSelection(none),null);
});

test('重复边去重、无效端点忽略，不自动补反向、传递或对角关系',()=>{
  const c=[{id:'a',subject:'math',title:'A'},{id:'b',subject:'cs',title:'B'},{id:'c',subject:'data',title:'C'}];
  const n=[{id:'na',courseId:'a'},{id:'nb',courseId:'b'},{id:'nc',courseId:'c'}];
  const e=[{from:'na',to:'nb',type:'前置'},{from:'na',to:'nb',type:'前置'},
    {from:'na',to:'nb',type:'应用'},{from:'nb',to:'nc',type:'关联'},
    {from:'missing',to:'nb',type:'前置'}];
  const snapshot=JSON.stringify([c,n,e]);
  const m=buildKnowledgeMatrix(c,n,e);
  assert.equal(m.relationCount,3);assert.equal(m.cells.size,2);
  assert.equal(m.cells.get(matrixKey('a','b')).count,2);
  assert.deepEqual(m.cells.get(matrixKey('a','b')).types,['前置','应用']);
  assert.equal(m.cells.has(matrixKey('b','a')),false);
  assert.equal(m.cells.has(matrixKey('a','c')),false);
  assert.equal(m.cells.has(matrixKey('c','b')),false,'关联保留原始记录位置，不增添另一条边');
  assert.equal(m.cells.has(matrixKey('a','a')),false);
  assert.equal(JSON.stringify([c,n,e]),snapshot);
});

test('选择空白格保留明确的空关系，过滤后回退到实际可见课程',()=>{
  const m=buildKnowledgeMatrix(courses,knowledge,edges,{subject:'physics'});
  const first=matrixSelection(m);
  assert.ok(first.cell&&first.cell.count>0);
  const retained=matrixSelection(m,first.fromId,first.toId);
  assert.deepEqual(retained,first);
  const stale=matrixSelection(m,'cs-web','data-quality');
  assert.deepEqual(stale,first);
  const emptyCell=m.courses.flatMap(from=>m.courses.map(to=>[from.id,to.id])).find(([from,to])=>!m.cells.has(matrixKey(from,to)));
  assert.ok(emptyCell);
  const empty=matrixSelection(m,...emptyCell);
  assert.equal(empty.cell,null);
  assert.equal(empty.fromId,emptyCell[0]);assert.equal(empty.toId,emptyCell[1]);
  const single=buildKnowledgeMatrix([{id:'x',subject:'math',title:'X'}],[],[]);
  assert.deepEqual(matrixSelection(single),{fromId:'x',toId:'x',cell:null});
});
