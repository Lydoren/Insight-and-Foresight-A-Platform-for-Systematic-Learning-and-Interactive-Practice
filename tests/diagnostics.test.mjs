import {test,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {diagnosticCases} from '../src/content/diagnostics.js';
import {checkDiagnostic,diagnosticMarkdown} from '../src/tools/diagnostics.js';
import {studies} from '../src/content/studies.js';
import {buildSearchIndex,searchIndex} from '../src/tools/search-index.js';
import {createDefaultState,loadState,saveState} from '../src/core/storage.js';
test('eight diagnostic cases cover four subjects and resolve existing study links',()=>{
 assert.equal(diagnosticCases.length,8);assert.equal(new Set(diagnosticCases.map(x=>x.id)).size,8);
 for(const subject of ['math','cs','physics','data'])assert.equal(diagnosticCases.filter(x=>x.subject===subject).length,2);
 for(const item of diagnosticCases){assert.equal(studies.find(x=>x.id===item.study)?.subject,item.subject);assert.equal(item.choices.length,3);assert.equal(item.reasoning.length,3);assert.ok(item.correct>=0&&item.correct<3);assert.ok(item.code||item.rows.length);}
});
test('case answers agree with independently computed solutions',()=>{
 const feasible=[];for(let x=0;x<=4;x++)for(let y=0;y<=4;y++)if(2*x+y<=8&&x+2*y<=8)feasible.push(3*x+2*y);
 const expected=[Math.abs(2.6875-8/3),Math.max(...feasible),[2,4,6,8].indexOf(8),(0+8+10)/3,12*.5/1.5,20/(.1+.3+.1),(.9+.6)/2*100,(10+12+14)/3];
 diagnosticCases.forEach((item,i)=>assert.ok(Math.abs(item.answer-expected[i])<1e-12,item.id));
});
test('diagnostic check requires both cause and numeric result; parsing is strict',()=>{
 for(const item of diagnosticCases){assert.equal(checkDiagnostic(item,{choice:item.correct,answer:String(item.answer)}).passed,true);assert.equal(checkDiagnostic(item,{choice:(item.correct+1)%3,answer:String(item.answer)}).passed,false);assert.equal(checkDiagnostic(item,{choice:item.correct,answer:'9999'}).passed,false);for(const answer of ['','Infinity','NaN','4V','0x10','1,000'])assert.equal(checkDiagnostic(item,{answer}).valid,false);}
 assert.equal(checkDiagnostic(diagnosticCases[2],{choice:0,answer:'３'}).passed,true);
});
test('exports include original evidence and personal records without pretending to grade explanation',()=>{
 const item=diagnosticCases[2],md=diagnosticMarkdown(item,{choice:0,answer:'3',checked:true,reflection:'检查了末项'});
 assert.ok(md.includes(item.code));assert.ok(md.includes(item.claim));assert.ok(md.includes('检查了末项'));assert.ok(md.includes('解释未自动评分'));assert.ok(md.includes('\n'));
});
test('new study checks have independently verified answers and stable original steps',()=>{
 const expected={ 'reliable-calculation':(4*1.01-1.04)/3,'constrained-choice':.75*20+.25*180,'structure-cost':Math.floor(4900/(500-10))+1,'program-machine':9*128+385%128,'force-design':4.2*2.1,'energy-flow':12*.5**3,'fair-comparison':((.9*.75+.6*.25)-(.8*.75+.7*.25))*100,'trust-prediction':Math.abs((2+4+6)/3-8)};
 for(const study of studies){assert.equal(study.steps.length,4);assert.ok(Math.abs(study.steps[3].answer-expected[study.id])<1e-10,study.id);assert.equal(study.steps.filter(s=>s.id===study.steps[3].id).length,1);}
});
test('search indexes the diagnostic task without leaking its reference explanation',()=>{
 const index=buildSearchIndex({courses:[],knowledge:[],questions:[],projects:[],labs:{},diagnostics:diagnosticCases});
 assert.equal(index.length,8);assert.ok(searchIndex(index,'读数偏低','diagnostics').some(x=>x.href==='#/diagnose/physics/physics-loading'));
 for(const entry of index){const item=diagnosticCases.find(x=>x.id===entry.id);assert.ok(!entry.text.includes(item.reasoning.join(' ')));}
});
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
afterEach(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;});
test('storage keeps legacy notes, bounds diagnostic records, and ignores unsafe keys',()=>{
 let value='';Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>value,setItem:(k,v)=>{value=v;}}});
 const state=createDefaultState();state.notes['math/old']='旧笔记';state.diagnostics={'math-error':{choice:1,answer:'0.02083333',reflection:'a'.repeat(6000),checked:true},bad:{choice:100,answer:3,checked:'true'}};
 assert.equal(saveState(state),true);const read=loadState();assert.equal(read.notes['math/old'],'旧笔记');assert.equal(read.diagnostics['math-error'].reflection.length,5000);assert.equal(read.diagnostics['math-error'].checked,true);assert.equal(read.diagnostics.bad.choice,null);assert.equal(read.diagnostics.bad.answer,'');assert.equal(read.diagnostics.bad.checked,false);
 value='{"version":1,"diagnostics":{"__proto__":{"checked":true}}}';assert.deepEqual(loadState().diagnostics,{});
 value='{"version":1,"completed":["math/old"]}';assert.deepEqual(loadState().diagnostics,{});assert.deepEqual(loadState().completed,['math/old']);
});
