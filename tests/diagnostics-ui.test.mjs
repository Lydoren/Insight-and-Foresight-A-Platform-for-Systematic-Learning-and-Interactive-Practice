import {test} from 'node:test';
import assert from 'node:assert/strict';
const elements={
 '[data-diagnostic]':{dataset:{diagnostic:'cs-boundary'}},
 'input[name="diagnostic-cause"]:checked':{value:'0'},
 '#diagnostic-number':{value:'3'},'#diagnostic-reflection':{value:'末项反例'},'#diagnostic-status':{textContent:''},
 '#diagnostic-feedback':{remove(){this.removed=true;}},'#main':{},'#toast':{textContent:'',classList:{add(){},remove(){}}}
};
globalThis.document={querySelector:s=>elements[s]||null};
let saved='';globalThis.localStorage={getItem:()=>saved,setItem:(k,v)=>{saved=v;}};
const {state}=await import('../src/core/context.js');
const {diagnosticPage,handleDiagnosticInput,handleDiagnosticSubmit}=await import('../src/pages/diagnostics.js');
test('checking is explicit; editing invalidates feedback while preserving the reflection',()=>{
 let renders=0,prevented=false;handleDiagnosticSubmit({target:{id:'diagnostic-form'},preventDefault(){prevented=true;}},()=>renders++);
 assert.equal(prevented,true);assert.equal(renders,1);assert.equal(state.diagnostics['cs-boundary'].checked,true);
 elements['#diagnostic-number'].value='2';handleDiagnosticInput({target:{id:'diagnostic-number'}});
 assert.equal(state.diagnostics['cs-boundary'].checked,false);assert.equal(state.diagnostics['cs-boundary'].reflection,'末项反例');assert.equal(elements['#diagnostic-feedback'].removed,true);assert.ok(saved.includes('末项反例'));
});
test('records are escaped; reference derivation stays hidden until a check',()=>{
 state.diagnostics['cs-boundary']={answer:'<img>',reflection:'<script>alert(1)</script>',choice:null,checked:false};
 const html=diagnosticPage('cs','cs-boundary');assert.ok(!html.includes('<script>alert'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('id="diagnostic-feedback"'));assert.ok(html.includes('shiji-stickers/hypothesis.webp'));
});
test('storage failure is visible without losing the draft in memory',()=>{
 const save=localStorage.setItem;localStorage.setItem=()=>{throw Error('quota');};
 try{elements['#diagnostic-reflection'].value='需要保留的推导';handleDiagnosticInput({target:{id:'diagnostic-reflection'}});assert.equal(state.diagnostics['cs-boundary'].reflection,'需要保留的推导');assert.match(elements['#diagnostic-status'].textContent,/保存失败/);}finally{localStorage.setItem=save;}
});
