import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createStageFrame, renderStageFrame, stageCenterPixel, stageDefaults, stageResult, stageWidth } from './model.mjs';

const packet = JSON.parse(await readFile(new URL('../../scene.json',import.meta.url),'utf8'));

test('中心像素被两块展板覆盖，最近的是紫色 A1 三角形',()=>{
  const { sample,actual } = stageResult({ scene:stageDefaults,pixel:stageCenterPixel });
  assert.equal(actual,'front');
  assert.deepEqual(sample.fragments.map(fragment=>fragment.triangle),['A1','B2']);
  const near = sample.winner;
  assert.ok(Math.abs(near.depth-2.9694211501)<1e-8);
  assert.ok(Math.abs(near.uv[0]-.7458308971)<1e-8);
  assert.ok(Math.abs(near.uv[0]-near.affine[0])>.02);
});

test('移远紫色展板使中心青色清晰可见；角落保留背景',()=>{
  assert.equal(stageResult({scene:{...stageDefaults,front:4.4},pixel:stageCenterPixel}).actual,'back');
  assert.equal(stageResult({scene:stageDefaults,pixel:{x:0,y:0}}).actual,'none');
});

test('用户场景的像素颜色与写入输出缓冲区的字节一致',()=>{
  const result=stageResult(packet);
  const rgba=renderStageFrame(createStageFrame(result.scene));
  const offset=(result.pixel.y*stageWidth+result.pixel.x)*4;
  assert.deepEqual([...rgba.subarray(offset,offset+4)],[...result.sample.color,255]);
});

if (packet.expected) test('核对作者设定的可见展板',()=>{
  const result=stageResult(packet);
  assert.equal(result.actual,result.expected);
});
