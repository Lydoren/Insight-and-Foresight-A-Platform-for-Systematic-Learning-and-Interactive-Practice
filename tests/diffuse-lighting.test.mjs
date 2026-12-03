import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeDiffuseLightingConfig, diffuseLightingMaterials, diffuseLightingPlan, diffuseLightingPresets,
  diffuseResult, encodeDiffuseLightingConfig, shadeDiffuse } from '../src/tools/diffuse-lighting.js';

const front={normal:[0,0,1],light:[0,0,1],material:[1,1,1],strength:1};
const close=(actual,expected)=>{
  assert.ok(Math.abs(actual-expected)<1e-12,actual+' != '+expected);
};

test('单位方向点积保留正负号，擦边和背光把漫反射截断为零',()=>{
  assert.deepEqual(shadeDiffuse(front),{dot:1,cosine:1,linear:[1,1,1],srgb:[255,255,255]});
  assert.deepEqual(shadeDiffuse({...front,light:[-3,0,0]}),{dot:0,cosine:0,linear:[0,0,0],srgb:[0,0,0]});
  assert.deepEqual(shadeDiffuse({...front,light:[0,0,-5]}),{dot:-1,cosine:0,linear:[0,0,0],srgb:[0,0,0]});
  const oblique=shadeDiffuse({...front,light:[3,0,-4]});
  close(oblique.dot,-.8);
  assert.equal(oblique.cosine,0);
  assert.deepEqual(oblique.srgb,[0,0,0]);
});

test('最大分量预缩放使中等、极大和极小向量都按方向计算',()=>{
  const sample={...front,normal:[2,4,0],light:[5,0,0]};
  const original=shadeDiffuse(sample);
  close(original.dot,1/Math.sqrt(5));
  const big=Number.MAX_VALUE;
  const tiny=Number.MIN_VALUE;
  const extremes=[
    {normal:[big/2,big,0],light:[big,0,0]},
    {normal:[tiny,2*tiny,0],light:[tiny,0,0]},
  ];
  for(const vectors of extremes)assert.deepEqual(shadeDiffuse({...sample,...vectors}),original);
  const parallel=shadeDiffuse({...front,normal:[big,big,big],light:[tiny,tiny,tiny]});
  assert.equal(parallel.dot,1);
  assert.ok(parallel.linear.every(Number.isFinite));
});

test('亮度和材质在线性空间逐通道相乘，半亮白色编码为 188',()=>{
  assert.deepEqual(shadeDiffuse({...front,strength:.5}),{dot:1,cosine:1,linear:[.5,.5,.5],srgb:[188,188,188]});
  assert.deepEqual(shadeDiffuse({...front,strength:0,material:[.25,.5,.8]}),
    {dot:1,cosine:1,linear:[0,0,0],srgb:[0,0,0]});
  assert.deepEqual(shadeDiffuse({...front,material:[0,.25,.5],strength:.5}),
    {dot:1,cosine:1,linear:[0,.125,.25],srgb:[0,99,137]});
});

test('sRGB 分段点附近和双语千分数舍入使用固定规则',()=>{
  const shade=shadeDiffuse({...front,material:[.001,.0031308,.0034]});
  assert.deepEqual(shade.linear,[.001,.0031308,.0034]);
  assert.deepEqual(shade.srgb,[3,10,11]);
  assert.deepEqual(diffuseResult({...front,material:[.0005,.0015,.1255]}),
    {linearMilli:[1,2,126],rgb:[2,5,99]});
  assert.deepEqual(diffuseResult({...front,light:[1,0,.001]}),{linearMilli:[1,1,1],rgb:[3,3,3]});
});

test('角度从正 Z 轴朝正 X 轴量取，默认斜照得到蓝灰的可复算 RGB',()=>{
  const plan=diffuseLightingPlan();
  assert.deepEqual(plan.config,{normalAngle:0,lightAngle:60,strength:100,material:'slate'});
  assert.deepEqual(plan.input.normal,[0,0,1]);
  assert.equal(plan.input.light[1],0);
  close(plan.input.light[0],Math.sqrt(3)/2);
  close(plan.input.light[2],.5);
  assert.equal(plan.angle,60);
  close(plan.shading.dot,.5);
  assert.deepEqual(diffuseResult(plan.input),{linearMilli:[125,250,400],rgb:[99,137,170]});
  const custom=diffuseLightingPlan({normalAngle:30.25,lightAngle:-35.4,strength:60,material:'amber'});
  assert.deepEqual(custom.config,{normalAngle:30,lightAngle:-35,strength:60,material:'amber'});
  assert.equal(custom.angle,65);
  assert.ok(custom.input.light[0]<0);
  assert.deepEqual(custom.input.material,[.8,.45,.15]);
  close(custom.shading.dot,Math.cos(65*Math.PI/180));
  close(custom.shading.linear[1],Math.cos(65*Math.PI/180)*.6*.45);
});

test('四个情境具有独立读数，对跨过 180° 的配置报告真实夹角',()=>{
  assert.deepEqual(diffuseLightingPresets.map(preset=>preset.id),['front','slanted','grazing','back']);
  assert.deepEqual(diffuseLightingPresets.map(preset=>diffuseLightingPlan(preset.config).angle),[0,60,90,120]);
  const [frontPlan,slanted,grazing,back]=diffuseLightingPresets.map(preset=>diffuseLightingPlan(preset.config));
  assert.ok(frontPlan.shading.srgb.every((value,index)=>value>slanted.shading.srgb[index]));
  assert.deepEqual(grazing.input.light,[1,0,0]);
  assert.equal(grazing.shading.dot,0);
  assert.deepEqual(grazing.shading.srgb,[0,0,0]);
  assert.ok(back.shading.dot<0);
  assert.deepEqual(back.shading.srgb,[0,0,0]);
  const arc=diffuseLightingPlan({normalAngle:-90,lightAngle:180,strength:100,material:'white'});
  assert.equal(arc.angle,90);
  assert.deepEqual(arc.input.light,[0,0,-1]);
  assert.equal(arc.shading.dot,0);
});

test('光照拒绝零方向、非有限分量、缺失材料和越界亮度',()=>{
  for(const patch of [
    {normal:[0,0,0]},{light:[0,0,0]},{light:Array(3)},{light:[1,1,Infinity]},
    {normal:[1,NaN,0]},{normal:[1,0]},{normal:['1',0,0]},{light:[1,1,1,1]},
    {material:[-.001,1,1]},{material:[1,1,1.001]},{material:Array(3)},{material:'white'},
    {strength:-.001},{strength:1.001},{strength:Infinity},{strength:'1'},
  ]) {
    assert.equal(shadeDiffuse({...front,...patch}),null);
    assert.equal(diffuseResult({...front,...patch}),null);
  }
  assert.equal(shadeDiffuse(null),null);
  assert.equal(diffuseLightingPlan({normalAngle:91}),null);
  assert.equal(diffuseLightingPlan({lightAngle:-181}),null);
  assert.equal(diffuseLightingPlan({strength:2.5}),null);
  assert.equal(diffuseLightingPlan({material:'constructor'}),null);
});

test('参数短链规范往返，相同参数生成相同的独立模型快照',()=>{
  assert.equal(encodeDiffuseLightingConfig(),'0.60.100.slate');
  for(const config of [...diffuseLightingPresets.map(preset=>preset.config),
    {normalAngle:90,lightAngle:-180,strength:0,material:'white'},
    {normalAngle:-62,lightAngle:118,strength:42,material:'amber'}]) {
    const token=encodeDiffuseLightingConfig(config);
    assert.doesNotMatch(token,/[/#]/u);
    assert.deepEqual(decodeDiffuseLightingConfig(token),config);
    assert.deepEqual(diffuseLightingPlan(decodeDiffuseLightingConfig(token)),diffuseLightingPlan(config));
  }
  for(const bad of [null,'','0.60.100.slate/1','-0.60.100.slate','0.+60.100.slate','0.060.100.slate',
    '91.60.100.slate','0.181.100.slate','0.60.101.amber','0.60.100.constructor','0.60.100.slate\n']) {
    assert.equal(decodeDiffuseLightingConfig(bad),null);
  }
  const plan=diffuseLightingPlan();
  plan.input.material[0]=0;
  plan.config.lightAngle=10;
  assert.deepEqual(diffuseLightingMaterials.slate,[.25,.5,.8]);
  assert.equal(diffuseLightingPlan().config.lightAngle,60);
});
