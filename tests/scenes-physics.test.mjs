import test from 'node:test';
import assert from 'node:assert/strict';
import {physicsScene} from '../src/labs/scenes-physics.js';
import {labScene} from '../src/labs/scenes.js';
import {motion,pendulum,circuit} from '../src/labs/science-models.js';
import {extensionModels} from '../src/labs/extension-models.js';
import {extensionDefinitions} from '../src/labs/extension-config.js';
import {advancedModels} from '../src/labs/advanced-models.js';
import {advancedDefinitions,defaultParameters} from '../src/labs/advanced-config.js';
import {labDefinitions} from '../src/labs/index.js';
import {expansionDefinitions} from '../src/labs/expansion.js';
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<=eps,`${a} ≠ ${b}`);
const science={
 motion:{base:{initialPosition:0,initialVelocity:1,acceleration:.8,time:4},bounds:{initialVelocity:[-5,5],acceleration:[-2,2],time:[0,10]},model:motion},
 pendulum:{base:{length:1,amplitudeDegrees:8,time:0},bounds:{length:[.25,2.5],amplitudeDegrees:[0,20],time:[0,10]},model:pendulum},
 circuit:{base:{resistance1:10,resistance2:20,voltage:12,connection:'series'},bounds:{resistance1:[1,100],resistance2:[1,100],voltage:[0,24],connection:['series','parallel']},model:p=>circuit({resistances:[p.resistance1,p.resistance2],voltage:p.voltage,connection:p.connection})}
};
function checkSvg(svg,id){if(Object.hasOwn(expansionDefinitions,id)){assert.match(svg,/class="advanced-svg expansion-lab-plot(?: [^"]*)?"/);assert.match(svg,/role="img"/);assert.doesNotMatch(svg,/NaN|Infinity|undefined/);return;}assert.match(svg,new RegExp(`data-physics-scene="${id}"`));assert.match(svg,/class="lab-scene physics-scene"/);assert.match(svg,/viewBox="0 0 900 520"/);assert.doesNotMatch(svg,/NaN|Infinity|undefined|<image|data:image|background:/);assert.ok(svg.endsWith('</svg>'));for(const match of svg.matchAll(/\s(?:cx|cy|x1|y1|x2|y2|r|width|height)="([^"]*)"/g)){if(match[1].startsWith('#'))continue;assert.ok(Number.isFinite(Number(match[1].replace(/%$/, ''))),match[0]);} }
for(const [id,definition] of Object.entries(labDefinitions).filter(([id,d])=>d.subject==='physics'&&id!=='cableEcho')){
 test(id+' renders model defaults and every UI parameter limit',()=>{
  const config=advancedDefinitions[id]||extensionDefinitions[id],base=science[id]?.base||defaultParameters(config),bounds=science[id]?.bounds||Object.fromEntries(config.fields.map(([key,,min,max])=>[key,[min,max]])),model=science[id]?.model||advancedModels[id]||extensionModels[id];
  const variants=[base,...Object.entries(bounds).flatMap(([key,values])=>values.map(value=>({...base,[key]:value})))];
  for(const p of variants){const first=model(p,0),steps=advancedDefinitions[id]?[0,Math.floor(first.totalSteps/2),first.totalSteps]:[0];for(const step of steps)checkSvg(labScene(id,p,model(p,step)),id);}
 });
}
test('unknown scene leaves dispatch to other subjects',()=>assert.equal(physicsScene('vector',{},{}),null));
test('pendulum geometry uses the actual angle instead of an exaggerated display angle',()=>{
 const p={length:1,amplitudeDegrees:8,time:0},svg=physicsScene('pendulum',p,pendulum(p));
 const m=svg.match(/<circle data-angle-degrees="([^"]+)" cx="([^"]+)" cy="([^"]+)"/);assert.ok(m);close(Number(m[1]),8);close(Math.atan2(Number(m[2])-440,Number(m[3])-45)*180/Math.PI,8);
});
test('buoyancy immersion geometry and equal forces agree at equilibrium',()=>{
 const p={density:1000,volume:.005,mass:3},r=advancedModels.buoyancy(p,60),svg=physicsScene('buoyancy',p,r),m=svg.match(/data-immersed-fraction="[^"]+" x="360" y="([^"]+)" width="160" height="([^"]+)"/);assert.ok(m);close((Number(m[1])+Number(m[2])-235)/Number(m[2]),.6);
 const arrowTip=kind=>{const part=svg.match(new RegExp(`<g data-force="${kind}">([\\s\\S]*?)</g>`))[1];return part.match(/<path d="M([^ ]+) ([^L]+)L/).slice(1).map(Number);};
 const a=arrowTip('buoyancy'),b=arrowTip('weight'),center=Number(m[1])+80;close(center-a[1],b[1]-center);close(r.force,29.4);close(r.weight,29.4);
});
test('projectile picture uses equal spatial scale and the actual model trajectory',()=>{
 const p={speed:20,angle:45,gravity:9.8,fraction:.5},r=extensionModels.projectile(p),svg=physicsScene('projectile',p,r);
 const d=svg.match(/<path d="(M[^\"]+)" fill="none" stroke="#9a642e" stroke-width="2.6"/)[1];
 const pts=[...d.matchAll(/[ML]([^ ]+) ([^ ML]+)/g)].map(m=>[Number(m[1]),Number(m[2])]);assert.equal(pts.length,81);
 close((pts[40][0]-pts[0][0])/(r.range/2),(pts[0][1]-pts[40][1])/r.height);close(pts[0][1],pts.at(-1)[1]);
});
test('thin lens rays and image arrow meet at the correct 2f image',()=>{
 const p={focal:15,distance:30},svg=physicsScene('lens',p,extensionModels.lens(p));
 const tip=kind=>svg.match(new RegExp(`<g data-optical-${kind}="true">[\\s\\S]*?<path d="M([^ ]+) ([^L]+)L`)).slice(1).map(Number);
 const object=tip('object'),image=tip('image');close(object[0]+image[0],900);close(object[1]+image[1],520);
 const slope=(image[1]-object[1])/(image[0]-object[0]);close(object[1]+slope*(450-object[0]),260);
});
test('thin lens focal and extreme magnification cases stay finite without a false image',()=>{
 for(const p of [{focal:15,distance:15},{focal:30,distance:29},{focal:30,distance:31},{focal:30,distance:5}])checkSvg(physicsScene('lens',p,extensionModels.lens(p)),'lens');
 assert.doesNotMatch(physicsScene('lens',{focal:15,distance:15},extensionModels.lens({focal:15,distance:15})),/data-optical-image/);
});
