import test from 'node:test';
import assert from 'node:assert/strict';
import {projects} from '../src/content/index.js';
import {workflowStages,projectBriefs,noteKey,evaluateProject,projectRecordText} from '../src/tools/project-workflow.js';
import {createDefaultState,saveState,loadState} from '../src/core/storage.js';
const full=()=>({notes:Object.fromEntries([...workflowStages.flatMap(s=>s.fields.map(([key])=>[noteKey(key),'具体过程记录'])),['wf-test-0-case','输入1200×800，目标宽900'],['wf-test-0-expected','高度600'],['wf-test-0-actual','高度600'],['wf-test-0-verdict','pass']])});
test('each existing project has an explicit deliverable and independent check example',()=>{for(const p of projects){assert.ok(projectBriefs[p.id]?.deliverable,p.id);assert.equal(projectBriefs[p.id].example.length,3);assert.equal(projectBriefs[p.id].criteria.length,3);}});
test('blank, legacy-only and failed verification records cannot mark workflow complete',()=>{assert.equal(evaluateProject({}).complete,false);assert.equal(evaluateProject({complete:true,notes:{0:'以前的记录'}}).complete,false);const r=full();assert.equal(evaluateProject(r).complete,true);r.notes['wf-test-0-verdict']='fail';assert.equal(evaluateProject(r).complete,false);r.notes['wf-test-0-verdict']='pass';r.notes['wf-limits']=' ';assert.equal(evaluateProject(r).complete,false);});
test('partially entered checks block completion while unused rows do not',()=>{const r=full();assert.equal(evaluateProject(r).count,5);r.notes['wf-test-1-case']='空输入';assert.equal(evaluateProject(r).testsComplete,false);r.notes['wf-test-1-case']='';assert.equal(evaluateProject(r).testsComplete,true);});
test('new field keys round-trip using existing notes schema, preserving old records',()=>{const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let raw='';Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(_,v)=>raw=v,getItem:()=>raw}});try{const state=createDefaultState();state.projects.survey={...full(),step:3,strategy:'keep'};state.projects.survey.notes[0]='原阶段记录';assert.equal(saveState(state),true);assert.deepEqual(loadState().projects.survey,state.projects.survey);}finally{if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage;}});
test('export includes evidence, verification and unchanged legacy notes',()=>{const r=full();r.notes[0]='旧记录请保留';const text=projectRecordText(projects[0],r);assert.ok(text.includes('高度600'));assert.ok(text.includes('旧记录请保留'));assert.ok(text.includes('不等于作品已经通过专业审查'));});
test('independent project examples have checkable numeric results',()=>{
 assert.equal([5,8,3,6,4].reduce((a,b)=>a+b)/5,5.2);
 assert.equal(800*900/1200,600);
 const tasks=[[2,3],[3,5],[4,6]];let best=0;for(let mask=0;mask<8;mask++){let time=0,value=0;for(let i=0;i<3;i++)if(mask&(1<<i)){time+=tasks[i][0];value+=tasks[i][1];}if(time<=5)best=Math.max(best,value);}assert.equal(best,8);
 const equivalent=1/(1/10000+1/100000);assert.ok(Math.abs(5*equivalent/(10000+equivalent)-2.381)<.0001);
 const sequence=[10,12,11,15,14,18];assert.equal(sequence.slice(3).reduce((sum,value,i)=>sum+Math.abs(value-sequence[i+2]),0)/3,3);
});
