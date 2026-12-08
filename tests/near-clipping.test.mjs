import test from 'node:test';
import assert from 'node:assert/strict';
import {
  nearClipCodingCase, nearClipCodingHref, nearClipFrames, nearClipPresets, nearClipReplayHref,
  nearClipResult, readNearClipReplay, validNearClipInput,
} from '../src/tools/near-clipping.js';

test('逐边生成交点，累积保留后用有向扇形拆出两个三角面', () => {
  const frames = nearClipFrames(nearClipPresets[0].input);
  assert.deepEqual(frames.map(frame => frame.points.map(point => point.label)),
    [[],['AB','B'],['AB','B','C'],['AB','B','C','CA'],['AB','B','C','CA']]);
  assert.deepEqual(frames[1].intersection.t,[1,5]);
  assert.deepEqual(frames[3].intersection.t,[3,4]);
  assert.deepEqual(frames[4].result,{
    vertices:[[-1600,-2000,2000],[4000,-2000,6000],[-2000,4000,5000],[-2750,-500,2000]],
    screen:[[-800,-1000],[667,-333],[-400,800],[-1375,-250]],
    triangles:[[0,1,2],[0,2,3]],
  });
});

test('完全可见的顶点仍按输出绕序排列，完全在外的原面整片剔除', () => {
  assert.deepEqual(nearClipFrames(nearClipPresets[1].input).at(-1).points.map(point => point.label),['B','C','A']);
  assert.deepEqual(nearClipResult(nearClipPresets[2].input),{vertices:[],screen:[],triangles:[]});
});

test('保留在面上的相切点和相切边，共线的三点不生成面片', () => {
  const touching=nearClipFrames(nearClipPresets[3].input);
  assert.equal(touching.slice(1,4).some(frame => frame.intersection),false);
  assert.equal(touching.at(-1).result.vertices.length,2);
  assert.deepEqual(touching.at(-1).result.triangles,[]);
  const point=nearClipResult({near:2,vertices:[[-2,0,2],[2,-2,0],[0,3,-1]]});
  assert.deepEqual(point,{vertices:[[-2000,0,2000]],screen:[[-1000,0]],triangles:[]});
  assert.deepEqual(nearClipResult({near:2,vertices:[[0,0,2],[1,1,3],[2,2,4]]}).triangles,[]);
});

test('从精确交点透视除法，正负半格向远离零侧舍入', () => {
  const out=nearClipResult({near:2,vertices:[[0,0,-1],[3,-1,15],[-3,1,15]]});
  assert.deepEqual(out.vertices[0],[563,-188,2000]);
  assert.deepEqual(out.vertices[3],[-563,188,2000]);
  assert.deepEqual(out.screen[0],[281,-94]);
  assert.deepEqual(out.screen[3],[-281,94]);
});

test('拒绝超界、非整数和缺行，在边界值上保留有效回放地址', () => {
  const near=6;
  const vertices=[[-12,-12,-8],[12,12,16],[0,0,6]];
  const input={near,vertices};
  assert.ok(validNearClipInput(input));
  for (let step=0; step<=4; step++) {
    const href=nearClipReplayHref(input,step);
    const token=href.split('/').at(-1);
    assert.deepEqual(readNearClipReplay(token),{parameters:{input},step});
    assert.equal(nearClipCodingHref(input,step).split('/').at(-1),token);
    assert.deepEqual(nearClipCodingCase(token).expected,nearClipResult(input));
    assert.equal(nearClipCodingCase(token).replay.href,href);
  }
  assert.equal(nearClipReplayHref(input,5),'');
  assert.equal(readNearClipReplay('v1.6.aaaaaaaaa.09'),null);
  assert.equal(readNearClipReplay('v1.6.aaaaaaaaS.4'),null);
  assert.equal(readNearClipReplay('v1.6.aaaaaaaa0.4'),null);
  for (const broken of [
    {near:0,vertices},
    {near,vertices:[[13,0,16],vertices[1],vertices[2]]},
    {near,vertices:[[1.1,0,16],vertices[1],vertices[2]]},
    {near,vertices:Array(3)},
  ]) {
    assert.equal(validNearClipInput(broken),false);
    assert.equal(nearClipResult(broken),null);
  }
});
