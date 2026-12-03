import test from 'node:test';
import assert from 'node:assert/strict';
import {mountAdvanced} from '../src/labs/advanced.js';
import {advancedDefinitions} from '../src/labs/advanced-config.js';
function fixture(){
 const listeners = new Map();
 const node = (dataset = {}) => {
  const children = new Map();
  return {
   dataset, innerHTML:'', textContent:'', value:'', disabled:false, children:[],
   append(child) { this.children.push(child); },
   querySelector(selector) {
    if (!children.has(selector)) children.set(selector,node());
    return children.get(selector);
   },
   setAttribute() {},
   toggleAttribute() {},
  };
 };
 const groups = {
  '[data-logic-gate]': ['AND','OR','XOR'].map(logicGate => node({logicGate})),
  '[data-logic-row]': Array.from({length:8}, (_, index) => node({logicRow:String(index)})),
  '[data-logic-wire]': ['a','b','first','c','output'].map(logicWire => node({logicWire})),
 };
 const root = Object.assign(node(), {
  removed:false,
  querySelectorAll(selector) { return groups[selector] ?? []; },
  addEventListener(n,f) { if (!listeners.has(n)) listeners.set(n,new Set()); listeners.get(n).add(f); },
  removeEventListener(n,f) { listeners.get(n)?.delete(f); if (!listeners.get(n)?.size) listeners.delete(n); },
  remove() { this.removed=true; },
 });
 const dispatch=(name,target)=>Promise.all([...(listeners.get(name)||[])].map(fn=>fn({target})));
 const ownerDocument={createElement(tag){return {tagName:tag.toUpperCase(),dataset:{}};}};
 return{root,listeners,host:{innerHTML:'',firstElementChild:root,ownerDocument},click(action){return dispatch('click',{closest:s=>s==='[data-advanced-action]'?{dataset:{advancedAction:action}}:null});},preset(index){return dispatch('click',{closest:s=>s==='[data-advanced-preset]'?{dataset:{advancedPreset:String(index)}}:null});},seek(n){return dispatch('input',{dataset:{},value:String(n),matches:s=>s==='[data-playback-range]'});},input(k,v){return dispatch('input',{dataset:{advancedParam:k},value:String(v),matches:()=>false});}};
}
test('所有过程实验挂载、时间轴、保存快照和卸载清理',async()=>{
 for(const [type,c] of Object.entries(advancedDefinitions)){
  const dom=fixture(),records=[],cleanup=mountAdvanced(dom.host,type,{onSave:r=>{records.push(r);return true;}});
  if (type === 'gates') {
   assert.match(dom.host.innerHTML, /class="logic-circuit".*<svg/u);
   assert.equal(dom.root.querySelector('[data-logic-code]').href, '#/code/logic-gate-trace/trace/and.0');
  } else {
   assert.match(dom.root.querySelector('.advanced-visual').innerHTML,/role="img"/);
  }
  await dom.seek(2);dom.root.querySelector('textarea').value='先预测，再改变参数并解释。';await dom.click('save');
  assert.equal(records[0].type,type);assert.equal(records[0].parameters.step,2);assert.equal(records[0].result.observation,'先预测，再改变参数并解释。');
  const previous=JSON.stringify(records[0]);if(c.fields.length)await dom.input(c.fields[0][0],c.fields[0][3]);await dom.seek(3);assert.equal(JSON.stringify(records[0]),previous);
  await dom.click('reset');await dom.click('save');assert.equal(records[1].parameters.step,0);assert.match(dom.root.querySelector('.advanced-save-status').textContent,/已保存/);cleanup();cleanup();assert.equal(dom.listeners.size,0);assert.equal(dom.root.removed,true);
 }
});
test('失败与未连接保存不产生虚假的成功反馈',async()=>{
 const dom=fixture(),cleanup=mountAdvanced(dom.host,'spring',{onSave:()=>false});await dom.click('save');assert.match(dom.root.querySelector('.advanced-save-status').textContent,/失败/);cleanup();
 const other=fixture(),end=mountAdvanced(other.host,'bisection');await other.click('save');assert.match(other.root.querySelector('.advanced-save-status').textContent,/未连接/);end();
});

test('快速对照同步参数和下拉框，复位时间轴并保留对照读数', async () => {
 const dom = fixture(), records = [];
 const cleanup = mountAdvanced(dom.host, 'queryPlan', { onSave: record => { records.push(record); } });
 assert.match(dom.host.innerHTML, /命中集中.*命中分散/);
 await dom.seek(5);
 await dom.click('baseline');
 await dom.preset(1);
 assert.equal(dom.root.querySelector('[data-advanced-select]').value, 'scattered');
 await dom.click('save');
 assert.equal(records[0].parameters.distribution, 'scattered');
 assert.equal(records[0].parameters.step, 0);
 assert.equal(records[0].result.baseline.parameters.distribution, 'clustered');
 assert.equal(records[0].result.baseline.parameters.step, 5);
 cleanup();
});

test('编码实验的原生代码链接跟随示例并随重置返回默认示例', async () => {
 const dom = fixture();
 const cleanup = mountAdvanced(dom.host, 'textBytes');
 const [codeLink] = dom.root.querySelector('.lab-controls').children;
 assert.equal(codeLink.tagName, 'A');
 assert.equal(codeLink.href, '#/code/utf8-byte-budget/trace/mixed');
 await dom.preset(1);
 assert.equal(codeLink.href, '#/code/utf8-byte-budget/trace/accent');
 await dom.click('reset');
 assert.equal(codeLink.href, '#/code/utf8-byte-budget/trace/mixed');
 cleanup();
});
