import test from 'node:test';
import assert from 'node:assert/strict';
import {mathScene} from '../src/labs/scenes-math.js';
import {labScene} from '../src/labs/scenes.js';
import {advancedDefinitions,defaultParameters} from '../src/labs/advanced-config.js';
import {advancedModels} from '../src/labs/advanced-models.js';
import {extensionDefinitions} from '../src/labs/extension-config.js';
import {extensionModels} from '../src/labs/extension-models.js';
test('数学场景在播放初态、终态及参数边界均生成有限坐标',()=>{
 for(const[id,c]of Object.entries({...advancedDefinitions,...extensionDefinitions})){if(c.subject!=='math')continue;const base=defaultParameters(c),model=advancedModels[id]||extensionModels[id],variants=[base,...c.fields.flatMap(([k,,min,max])=>[{...base,[k]:min},{...base,[k]:max}])];for(const p of variants){const max=model(p,0).totalSteps||0;for(const frame of[0,max]){const result=model(p,frame),html=labScene(id,p,result);assert.ok(html?.includes('role="img"'),id);assert.doesNotMatch(html,/\b(?:NaN|Infinity|undefined)\b/,id+JSON.stringify(p));}}}
});
test('二次项退化与奇异矩阵保留可见且有效的图形',()=>{
 for(const p of[{a:0,b:0,c:2},{a:0,b:2,c:-4}])assert.doesNotMatch(mathScene('function',p,{vertex:null,kind:p.b?'一次函数':'常数函数'}),/NaN|undefined/);
 const p={a:0,b:0,c:0,d:0},r={original:[[0,0],[1,0],[1,1],[0,1]],transformed:[[0,0],[0,0],[0,0],[0,0]]};assert.doesNotMatch(mathScene('matrix',p,r),/NaN|Infinity/);
 assert.doesNotMatch(mathScene('derivative',{h:0},{}),/NaN|Infinity/);
});
test('多个同时嵌入的图形使用独立裁剪标识，图形由真实参数驱动',()=>{
 const p={ux:2,uy:1,vx:1,vy:2},r=advancedModels.vector(p,100),first=mathScene('vector',p,r),second=mathScene('vector',p,r);
 assert.match(first,/u \+ v = \(3, 3\)/);assert.notEqual(first.match(/id="(math-scene-\d+)"/)[1],second.match(/id="(math-scene-\d+)"/)[1]);
 assert.equal(mathScene('unknown',{},{}),null);
});
