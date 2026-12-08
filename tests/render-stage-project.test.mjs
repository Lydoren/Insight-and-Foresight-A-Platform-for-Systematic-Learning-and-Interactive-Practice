import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { checkedStagePacket, createStageFrame, inspectStagePixel, renderStageFrame, stageCenterPixel, stageDefaults, stageHeight, stageResult, stageWidth }
  from '../assets/render-stage/model.mjs';
import { createRenderStageArchive } from '../src/tools/render-stage-project-download.js';

test('同一像素的覆盖、深度与透视正确纹理证据可独立重算',()=>{
  const initial=stageResult({scene:stageDefaults,pixel:stageCenterPixel,expected:'front'});
  assert.equal(initial.passed,true);
  assert.deepEqual(initial.sample.fragments.map(sample=>sample.triangle),['A1','B2']);
  const { winner }=initial.sample;
  assert.ok(winner.depth<initial.sample.fragments[1].depth);
  assert.ok(Math.abs(winner.uv[0]-.74583)<1e-5);
  assert.ok(Math.abs(winner.uv[0]-winner.affine[0])>.02);
  assert.equal(stageResult({scene:{...stageDefaults,front:4.4},pixel:stageCenterPixel,expected:'front'}).passed,false);
  assert.equal(stageResult({scene:stageDefaults,pixel:{x:0,y:0}}).actual,'none');
});

test('转动镜头会改变像素，深度与覆盖视图仍使用同一最近片元',()=>{
  const colors=[];
  for (const mode of ['texture','depth','coverage']) {
    const frame=createStageFrame({...stageDefaults,mode});
    const evidence=inspectStagePixel(frame,stageCenterPixel);
    assert.equal(evidence.winner.triangle,'A1');
    colors.push(evidence.color.join(','));
    const offset=(32*stageWidth+48)*4;
    const pixels=renderStageFrame(frame);
    assert.equal(pixels.length,stageWidth*stageHeight*4);
    assert.deepEqual([...pixels.subarray(offset,offset+4)],[...evidence.color,255]);
  }
  assert.equal(new Set(colors).size,3);
  const rotated=createStageFrame({...stageDefaults,yaw:30,pitch:-10});
  assert.notDeepEqual(rotated.triangles[0].coordinates,createStageFrame(stageDefaults).triangles[0].coordinates);
  assert.throws(()=>checkedStagePacket({scene:stageDefaults,pixel:{x:96,y:0}}),/X 坐标/u);
});

test('下载包保留用户场景和预期，包含本机浏览器工作台与 CLI 命令',async()=>{
  const state={scene:{...stageDefaults,front:4.4},pixel:stageCenterPixel,expected:'back'};
  const zip=await createRenderStageArchive(state,{fetch:async url=>new Response(await readFile(url))});
  const bytes=Buffer.from(await zip.arrayBuffer());
  const entries=new Map();
  let offset=0;
  while(bytes.readUInt32LE(offset)===0x04034b50){
    const length=bytes.readUInt16LE(offset+26);
    const start=offset+30+length+bytes.readUInt16LE(offset+28);
    const end=start+bytes.readUInt32LE(offset+18);
    entries.set(bytes.toString('utf8',offset+30,offset+30+length),bytes.toString('utf8',start,end));
    offset=end;
  }
  assert.equal(entries.size,12);
  const read=path=>entries.get('shiji-render-stage/'+path);
  assert.deepEqual(JSON.parse(read('scene.json')),state);
  assert.equal(JSON.parse(read('package.json')).scripts.view,'node assets/render-stage/serve.mjs');
  assert.match(read('index.html'),/src\/styles\/render-stage-project\.css/u);
  assert.match(read('open.mjs'),/assets\/render-stage\/player\.mjs/u);
});
