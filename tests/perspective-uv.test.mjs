import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  evaluatePerspectiveUv,interpolatePerspectiveUv,perspectiveUvCodingHref,perspectiveUvEvidence,
  perspectiveUvReplayHref,readPerspectiveUvReplay,uvDefaultPixel,uvDepthPresets,uvExperimentConfig,
  uvNearestTexel,uvSample,uvScreenVertices,uvScreenWeights,uvTextureColor,
} from '../src/labs/perspective-uv.js';
import { hasLinkedCodingCase,labCaseFor } from '../src/tools/coding-workspace-trace.js';

test('实验几何以整数像素中心取样，三个顶点的权重精确，外部位置不采样', () => {
  assert.deepEqual(uvScreenVertices.map(uvScreenWeights),[[1,0,0],[0,1,0],[0,0,1]]);
  assert.deepEqual(uvScreenWeights(uvDefaultPixel),[.25,.25,.5]);
  for (const point of [[0,0],[239,175],[94.5,90],[-1,20],[240,20]]) assert.equal(uvScreenWeights(point),null);
  for (const point of [[25,21],[86,61],[117,73],[100,100]]) {
    const weights=uvScreenWeights(point);
    const predicted=[0,1].map(axis=>weights.reduce((sum,lambda,i)=>sum+lambda*uvScreenVertices[i][axis],0));
    assert.ok(predicted.every((value,i)=>Math.abs(value-point[i])<1e-8), String(point));
  }
});

test('同一个屏幕像素的仿射和透视读数在等深一致，增大斜度产生更明显的真实采样差异', () => {
  const readings=uvDepthPresets.map(({w})=>{
    const config=uvExperimentConfig(w,uvDefaultPixel);
    return perspectiveUvEvidence(config,3);
  });
  const [flat,moderate,steep]=readings;
  assert.deepEqual(flat.result,{affineUv:[.25,.5],perspectiveUv:[.25,.5],texel:[2,4],affineTexel:[2,4]});
  assert.deepEqual(moderate.reciprocalW,[1,.5,.25]);
  assert.deepEqual(moderate.weightsOverW,[.25,.125,.125]);
  assert.deepEqual(moderate.numerator,[.125,.125]);
  assert.equal(moderate.denominator,.5);
  assert.deepEqual(moderate.result,{affineUv:[.25,.5],perspectiveUv:[.25,.25],texel:[2,2],affineTexel:[2,4]});
  assert.deepEqual(steep.result,{affineUv:[.25,.5],perspectiveUv:[.2,.2],texel:[1,1],affineTexel:[2,4]});
  const delta=result=>Math.hypot(...result.affineUv.map((value,i)=>value-result.perspectiveUv[i]));
  assert.ok(delta(steep.result)>delta(moderate.result) && delta(moderate.result)>delta(flat.result));
});

test('数值与独立反投影权重重算相符，格点从左上开始且使用舍入前结果', () => {
  const input={weights:[.13,.42,.45],w:[.5,2.25,10],uv:[[-.5,2],[.6,.25],[.2,.4]],size:[11,5]};
  const homogeneous=input.weights.map((lambda,i)=>lambda*input.w[(i+1)%3]*input.w[(i+2)%3]);
  const factor=homogeneous.reduce((a,b)=>a+b,0);
  const independent=input.uv[0].map((_,axis)=>input.uv.reduce((total,point,i)=>total+point[axis]*homogeneous[i]/factor,0));
  const exact=interpolatePerspectiveUv(input.weights,input.w,input.uv);
  assert.ok(exact.perspectiveUv.every((value,i)=>Math.abs(value-independent[i])<1e-12));
  assert.deepEqual(evaluatePerspectiveUv(input).texel,[0,4]);
  assert.deepEqual(uvNearestTexel([1,1],[8,8]),[7,7]);
  assert.deepEqual(uvNearestTexel([-.3,.25],[8,8]),[0,2]);
  assert.deepEqual(uvTextureColor(0,0),uvTextureColor(3,3));
  const edge=evaluatePerspectiveUv({weights:[1,0,0],w:[1,1,1],uv:[[.24999991,.5],[1,0],[0,1]],size:[8,8]});
  assert.deepEqual(edge.perspectiveUv,[.25,.5]);
  assert.deepEqual(edge.texel,[1,4]);
});

test('回放、精确代码样本及 JSON 证据之间的输入与步骤保持一致', () => {
  const config=uvExperimentConfig([1,3.5,5.5],[86,61]);
  const href=perspectiveUvReplayHref(config,2);
  const token=href.split('/').at(-2);
  assert.deepEqual(readPerspectiveUvReplay(token),config);
  for (const invalid of ['v1.02.8.94.90','v1.1.8.94.90','v1.4.13.94.90','v1.4.8.000.0','v1.4.8.0.0','v2.4.8.94.90']) {
    assert.equal(readPerspectiveUvReplay(invalid),null);
  }
  assert.equal(perspectiveUvReplayHref(config,4),'');
  assert.equal(hasLinkedCodingCase('perspective-uv-sample'),true);
  const codeHref=perspectiveUvCodingHref(config,2);
  const linked=labCaseFor('perspective-uv-sample',codeHref.split('/').at(-1));
  assert.deepEqual(linked.input,uvSample(config));
  assert.deepEqual(linked.expected,evaluatePerspectiveUv(uvSample(config)));
  assert.equal(linked.replay.href,href);
  assert.equal(labCaseFor('perspective-uv-sample',token+'.4'),null);
  const evidence=JSON.parse(JSON.stringify(perspectiveUvEvidence(config,2)));
  assert.equal(evidence.replay,href);
  assert.deepEqual(evidence.input,linked.input);
});
