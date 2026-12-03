import assert from 'node:assert/strict';
import test from 'node:test';
import { courses,knowledge } from '../src/content/index.js';
import { labLessons } from '../src/labs/course-labs.js';
import { advancedDefinitions } from '../src/labs/advanced-config.js';
import { advancedModels } from '../src/labs/advanced-models.js';
import { experimentDesigns, experimentMatrix, experimentDesignHref, experimentDesignRecipe, experimentDesignCSV, normalizeExperimentDesigns } from '../src/tools/experiment-design.js';
import { experimentDesignPlot } from '../src/components/experiment-design-plot.js';
import { prepareDataset } from '../src/tools/analysis-model.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10, a+' vs '+b);
const limitsFor=design=>design.metrics.map(m=>m.threshold);

test('146 组参数都能从矩阵链接复现实验，关联章节和图谱真实存在',()=>{
  const index=buildSearchIndex({courses:[],knowledge:[],questions:[],projects:[],labs:{},experimentDesigns});
  let total=0;
  for(const design of Object.values(experimentDesigns)) {
    assert.equal(searchIndex(index,design.title,'designs')[0].href,'#/experiment-design/'+design.id);
    const lesson=courses.find(course=>course.id===design.courseId)?.chapters.find(ch=>ch.id===design.chapterId);
    const node=knowledge.find(node=>node.chapterId===lesson?.id);
    assert.equal(node?.experiment,design.lab);
    assert.ok(labLessons(design.lab).some(({chapter})=>chapter.id===lesson.id));
    const {matrix}=experimentMatrix(design,limitsFor(design));
    for(const cell of matrix.flat()){
      total++;
      const route=experimentDesignHref(design,cell).split('/');
      const recipe=experimentDesignRecipe(route[2],route[4],route[5],route[6]);
      assert.deepEqual(recipe.parameters,cell.parameters);
      const config=advancedDefinitions[design.lab];
      for(const [key,,min,max,step] of config.fields){
        if (!Object.hasOwn(recipe.parameters,key)) continue;
        const val=recipe.parameters[key], increment=(val-min)/step;
        assert.ok(val>=min&&val<=max&&Math.abs(increment-Math.round(increment))<1e-8,`${key}=${val}`);
      }
      assert.equal(advancedModels[design.lab](recipe.parameters,recipe.step).step,cell.launchStep);
      assert.doesNotMatch(experimentDesignPlot(design,cell),/NaN|Infinity|undefined/);
    }
  }
  assert.equal(total,146);
  assert.equal(experimentDesignRecipe('euler','cs','0','0'),null);
  assert.equal(experimentDesignRecipe('euler','math','0','3.0'),null);
  assert.equal(experimentDesignRecipe('euler','math','9','0'),null);
});

test('同一时刻欧拉误差、完整外存读写、中心反射、预计预警独立核算',()=>{
  const math=experimentDesigns.math;
  for(const row of experimentMatrix(math,limitsFor(math)).matrix) for(const cell of row){
    const {rate,h}=cell.parameters;
    assert.equal(cell.readings[1],4/h);
    close(cell.readings[0],Math.abs((1-rate*h)**(4/h)-Math.exp(-4*rate)));
  }
  const cs=experimentDesigns.cs;
  const rows=experimentMatrix(cs,limitsFor(cs)).matrix;
  assert.equal(rows[2][0].readings[0],72);
  assert.equal(rows[2][2].readings[0],48);
  const physics=experimentDesigns.physics;
  const cell=experimentMatrix(physics,limitsFor(physics)).matrix[3][4];
  const input=70.71**2/100;
  close(cell.readings[1],100*((input-50)/(input+50))**2);
  assert.ok(cell.readings[0]>cell.readings[1]);
  const data=experimentDesigns.data;
  const dataCells=experimentMatrix(data,limitsFor(data)).matrix;
  assert.equal(dataCells[0][0].readings[0],null);
  assert.equal(dataCells[0][0].status,'missing');
  close(dataCells[5][2].readings[0],100*170/(170+80));
  close(dataCells[5][2].readings[1],80);
});

test('双目标按原精度判断，调整目标只改变判定；CSV 可复查缺失与条件口径',()=>{
  for(const design of Object.values(experimentDesigns)){
    const defaults=limitsFor(design);
    const first=experimentMatrix(design,defaults);
    const relaxed=experimentMatrix(design,design.metrics.map(m=>m.edge==='min'?0:m.max));
    for(const [i,row] of first.matrix.entries()) for(const [j,cell] of row.entries()){
      const other=relaxed.matrix[i][j];
      assert.deepEqual(cell.readings,other.readings);
      assert.equal(other.status,cell.status==='missing'?'missing':'pass');
    }
    assert.deepEqual(relaxed.columns.map(c=>c.pass),relaxed.columns.map(c=>c.all-c.missing));
    const data=prepareDataset(experimentDesignCSV(design,defaults,first.matrix),{header:true});
    assert.equal(data.rows.length,first.matrix.flat().length);
    assert.ok(data.rows.every(row=>row.at(-1).startsWith('#/experiments/'+design.lab+'/design/')));
    if(design.id==='data')assert.equal(data.rows[0][2],'');
  }
  assert.deepEqual(normalizeExperimentDesigns({math:{row:99,column:0,limits:[.02,-1]},nope:{}}),{math:{row:3,column:0,limits:[.02,20]}});
});
