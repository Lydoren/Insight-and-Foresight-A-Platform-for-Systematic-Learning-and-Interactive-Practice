import {test,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {compareMethods} from '../src/tools/comparisons.js';
import {comparisons} from '../src/content/comparisons.js';
import {studyChallenges} from '../src/content/study-challenges.js';
import {studies} from '../src/content/studies.js';
import {courses} from '../src/content/index.js';
import {createDefaultState,saveState,loadState} from '../src/core/storage.js';
test('integral estimates match independent closed forms at every supported grid',()=>{
 for(let n=2;n<=24;n++){const r=compareMethods('math',n);assert.ok(Math.abs(r.values[0]-(8/3-4/n+4/(3*n*n)))<1e-12);assert.ok(Math.abs(r.values[1]-(8/3+4/(3*n*n)))<1e-12);}
});
test('binary search reports actual visits and finds the last element',()=>{
 for(let n=2;n<=128;n++){const r=compareMethods('cs',n);assert.equal(r.values[0],n);assert.equal(r.series.at(-1),n);assert.equal(r.values[1],Math.floor(Math.log2(n))+1);}
});
test('meter loading follows the divider equation and falls with increasing impedance',()=>{
 assert.equal(compareMethods('physics',1).values[1],4);
 let last=0;for(let n=1;n<=100;n++){const v=compareMethods('physics',n).values[1];assert.ok(Math.abs(v-12*n/(2*n+1))<1e-12);assert.ok(v>last&&v<6);last=v;}
});
test('forecast ranking changes with an isolated spike; no same-day value enters a forecast',()=>{
 assert.deepEqual(compareMethods('data',0).values,[2,4]);assert.deepEqual(compareMethods('data',6).values,[3,2]);
 const r=compareMethods('data',12);assert.deepEqual(r.series[1],[26,16]);assert.deepEqual(r.series[2],[16,18]);assert.deepEqual(r.values,[6,0]);
});
test('all parameter boundaries are validated',()=>{
 for(const [id,c] of Object.entries(comparisons)){for(const n of [NaN,Infinity,c.min-1,c.max+1,3.5,'4'])assert.throws(()=>compareMethods(id,n));for(const n of [c.min,c.max])assert.ok(compareMethods(id,n).values.every(Number.isFinite));}
 assert.throws(()=>compareMethods('unknown',4));
});
test('all four workspaces and eight capstones connect to existing learning content',()=>{
 for(const c of Object.values(comparisons)){assert.ok(courses.some(x=>x.id===c.course));assert.ok(studies.some(x=>x.id===c.study));}
 assert.deepEqual(Object.keys(studyChallenges).sort(),studies.map(x=>x.id).sort());
 for(const c of Object.values(studyChallenges)){assert.equal(c.steps.length,3);assert.equal(c.checks.length,2);}
});
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
afterEach(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;});
test('comparison records persist without discarding old learning or accepting bad parameters',()=>{
 let data='';Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>data,setItem:(k,v)=>{data=v;}}});
 const state=createDefaultState();state.notes['math/old']='原笔记';state.comparisons={math:{parameter:4,reflection:'判断'},cs:{parameter:999},data:{parameter:0,reflection:'x'.repeat(6000)}};
 assert.ok(saveState(state));const r=loadState();assert.equal(r.notes['math/old'],'原笔记');assert.equal(r.comparisons.math.parameter,4);assert.equal(r.comparisons.math.reflection,'判断');assert.equal(r.comparisons.cs,undefined);assert.equal(r.comparisons.data.reflection.length,5000);
 data=JSON.stringify({version:1,completed:['math/old']});assert.deepEqual(loadState().comparisons,{});assert.deepEqual(loadState().completed,['math/old']);
});

import {studyMarkdown} from '../src/tools/studies.js';
test('capstone exports retain the task and independent reflection',()=>{const item=studies.find(x=>x.id==='trust-prediction');const report=studyMarkdown(item,{[item.id+'/capstone']:{reflection:'高峰日代价需要单独考虑'}});assert.ok(report.includes(studyChallenges[item.id].question));assert.ok(report.includes('高峰日代价需要单独考虑'));assert.ok(report.includes('综合挑战记录'));});
