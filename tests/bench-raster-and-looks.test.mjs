import test from 'node:test';
import assert from 'node:assert/strict';
import { triangleRaster, triangleRasterDefinition, triangleRasterVisual } from '../src/labs/bench-triangle-raster.js';
import { sequentialLooks, sequentialLooksDefinition, sequentialLooksVisual } from '../src/labs/bench-sequential-looks.js';

test('三角形所有尺寸每一行的共享边只写一次，其他规则独立计算漏与重',()=>{
  for(let side=2;side<=6;side++){
    for(let row=0;row<=8;row++){
      const eligibleRows=Math.max(0,Math.min(side,row-1));
      const covered=eligibleRows*side;
      for(const [rule,expected] of Object.entries({
        'top-left':[covered,0,0],inside:[covered-eligibleRows,0,eligibleRows],
        inclusive:[covered,eligibleRows,0],
      })){
        const result=triangleRaster({side,probeColumn:2,edgeRule:rule},row);
        assert.deepEqual([result.covered,result.overlap,result.missed],expected,rule);
        assert.ok(result.cells.every(cell=>cell.y<row));
        assert.equal(result.cells.length,covered);
      }
    }
  }
  const shared=triangleRaster({side:4,probeColumn:2,edgeRule:'top-left'},4);
  assert.deepEqual(shared.probe.point,[2.5,3.5]);
  assert.deepEqual(shared.probe.owners,[1]);
  assert.deepEqual(shared.probe.weights,[[.375,0,.625]]);
  const both=triangleRaster({side:4,probeColumn:2,edgeRule:'inclusive'},4);
  assert.deepEqual(both.probe.owners,[0,1]);
  const excluded=triangleRaster({side:4,probeColumn:2,edgeRule:'inside'},4);
  assert.deepEqual(excluded.probe.owners,[]);
});

test('两次查看按 256 条等可能完整路径独立核对三种精确误报风险',()=>{
  let repeat=0,last=0,split=0,first=0;
  for(let pattern=0;pattern<256;pattern++){
    const text=pattern.toString(2).padStart(8,'0');
    const early=text.startsWith('1111');
    const final=text.replaceAll('0','').length>=7;
    repeat+=Number(early||final);
    last+=Number(final);
    split+=Number(pattern===255);
    first+=Number(early);
  }
  const params={looks:2,batch:4,alpha:6.25,focus:'repeat'};
  const initial=sequentialLooks(params,0), halfway=sequentialLooks(params,1), result=sequentialLooks(params,2);
  assert.equal(initial.rounds.length,0);
  assert.ok(initial.paths.every(path=>path.points.length===0));
  assert.equal(halfway.repeat,first/256);
  assert.equal(halfway.last,0);
  assert.equal(halfway.split,0);
  assert.deepEqual([result.repeat,result.last,result.split],[repeat/256,last/256,split/256]);
  assert.equal(result.rounds[1].first.repeat,(repeat-first)/256);
  assert.deepEqual(result.rounds.map(round=>round.boundaries),[
    {repeat:4,last:null,split:null},{repeat:7,last:7,split:8},
  ]);
});

test('全部允许的整数步合法，分配预算留在目标内，误报按首次而非重复计算',()=>{
  for(let looks=2;looks<=8;looks++){
    for(let batch=2;batch<=6;batch++){
      for(const alpha of [1,4.25,6.25,12.5]){
        const result=sequentialLooks({looks,batch,alpha,focus:'split'},99);
        assert.equal(result.rounds.length,looks);
        assert.ok(result.last<=alpha/100+1e-12);
        assert.ok(result.split<=alpha/100+1e-12);
        assert.ok(result.repeat>=result.last-1e-12);
        assert.ok(result.repeat>=result.split-1e-12);
        for(const method of ['repeat','split','last']){
          assert.equal(result.rounds.reduce((sum,row)=>sum+row.first[method],0),result[method]);
          let previous=0;
          for(const row of result.rounds){assert.ok(row.risk[method]>=previous);previous=row.risk[method];}
        }
        for(const path of result.paths){
          assert.ok(path.points.length<=looks*batch);
          if(path.firstCross) assert.equal(path.firstCross.n%batch,0);
        }
      }
    }
  }
});

test('实验画布展示运动中的真实读数，零步与边界没有无效坐标',()=>{
  for(const [definition,calculate,visual,params] of [
    [triangleRasterDefinition,triangleRaster,triangleRasterVisual,{side:6,probeColumn:6,edgeRule:'inclusive'}],
    [sequentialLooksDefinition,sequentialLooks,sequentialLooksVisual,{looks:8,batch:6,alpha:1,focus:'split'}],
  ]){
    const max=calculate(params).totalSteps;
    for(const frame of [0,1,max]){
      const result=calculate(params,frame);
      assert.ok(definition.instrument);
      const svg=visual(params,result);
      assert.match(svg,/class="advanced-svg expansion-lab-plot bench-scene"/);
      assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
      assert.match(svg,/aria-label=/);
    }
  }
});
