import test from 'node:test';
import assert from 'node:assert/strict';
import {workflowStages,noteKey} from '../src/tools/project-workflow.js';
const memory={};let inputs=[];const status={textContent:''},toast={textContent:'',classList:{add(){},remove(){}}};
globalThis.document={querySelector(selector){if(selector==='#main')return {};if(selector==='.pw-save-status')return status;if(selector==='#toast')return toast;if(selector==='[data-project-workbook]')return {dataset:{projectWorkbook:'image-tool'}};return null;},querySelectorAll(){return inputs;}};
globalThis.localStorage={getItem:key=>memory[key]||null,setItem:(key,value)=>{memory[key]=value;}};
const {state}=await import('../src/core/context.js');
const {renderProjectWorkbook,saveProject,handleProjectInput,handleProjectAction}=await import('../src/pages/project-workbook.js');
const originalSetTimeout=globalThis.setTimeout;

test('自主项目首屏开始按钮直达当前工作表的第一项输入',()=>{
 const markup=renderProjectWorkbook('learning-web',{});
 assert.match(markup,/data-project-start aria-controls="pw-current-editor"/u);
 assert.match(markup,/id="pw-current-editor"[\s\S]*data-project-field="goal"/u);
 assert.ok(markup.indexOf('data-project-field="goal"')<markup.indexOf('data-studio-project-switch'));
 const actions=[];
 const input={scrollIntoView:()=>actions.push('scroll'),focus:()=>actions.push('focus')};
 const element={closest:()=>({querySelector:selector=>selector==='#pw-current-editor [data-project-field]'?input:null})};
 assert.equal(handleProjectAction('project-focus',element,()=>actions.push('render')),true);
 assert.deepEqual(actions,['scroll','focus']);
});

test('editing a field persists a draft and revokes completed status without replacing legacy notes',()=>{
 state.projects['image-tool']={step:0,strategy:'keep',notes:{0:'保留旧记录'},complete:true};
 inputs=[{dataset:{projectField:'goal'},value:'把1200×800图像缩小到900宽'}];
 assert.equal(handleProjectInput({target:{matches:()=>true}}),true);
 assert.equal(state.projects['image-tool'].complete,false);
 assert.equal(state.projects['image-tool'].notes[0],'保留旧记录');
 assert.equal(state.projects['image-tool'].notes['wf-goal'],inputs[0].value);
 assert.ok(status.textContent.startsWith('已保存'));
 assert.ok(Object.values(memory).some(value=>value.includes('900')));
});
test('an empty workbook cannot be marked completed through its action handler',()=>{
 globalThis.setTimeout=()=>0;
 try{state.projects['image-tool']={step:4,strategy:'keep',notes:{}};inputs=[];let renders=0;assert.equal(handleProjectAction('finish-project',{dataset:{id:'image-tool'}},()=>renders++),true);assert.notEqual(state.projects['image-tool'].complete,true);assert.equal(renders,0);assert.ok(toast.textContent.includes('还需完善'));}finally{globalThis.setTimeout=originalSetTimeout;}
});
test('complete records can finish, invalid steps are ignored, and report layout contains all five stages',()=>{
 globalThis.setTimeout=()=>0;
 try{const notes=Object.fromEntries(workflowStages.flatMap(s=>s.fields.map(([key])=>[noteKey(key),'具体记录'])));Object.assign(notes,{'wf-test-0-case':'1200×800','wf-test-0-expected':'900×600','wf-test-0-actual':'900×600','wf-test-0-verdict':'pass'});state.projects['image-tool']={step:4,strategy:'keep',notes};inputs=[];let renders=0;handleProjectAction('finish-project',{dataset:{id:'image-tool'}},()=>renders++);assert.equal(state.projects['image-tool'].complete,true);assert.equal(renders,1);handleProjectAction('project-step',{dataset:{id:'image-tool',value:'99'}},()=>renders++);assert.equal(state.projects['image-tool'].step,4);const markup=renderProjectWorkbook('image-tool',{});for(const s of workflowStages)assert.ok(markup.includes(s.title));assert.ok(markup.includes('data-project-field="conclusion"'));assert.ok(markup.includes('工作簿已完成'));}finally{globalThis.setTimeout=originalSetTimeout;}
});
test('saving a project with a storage error gives an honest visible status',()=>{
 const original=localStorage.setItem;localStorage.setItem=()=>{throw new Error('quota');};
 try{inputs=[{dataset:{projectField:'goal'},value:'新目标'}];handleProjectInput({target:{matches:()=>true}});assert.ok(status.textContent.includes('保存失败'));assert.equal(saveProject('image-tool').notes['wf-goal'],'新目标');}finally{localStorage.setItem=original;}
});
