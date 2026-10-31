import test from 'node:test';
import assert from 'node:assert/strict';
import { mountExtension } from '../src/labs/extension.js';
import { extensionDefinitions } from '../src/labs/extension-config.js';
function fixture() {
  const selectors=new Map(),listeners=new Map();
  const root={removed:false,querySelector(selector){if(!selectors.has(selector))selectors.set(selector,{innerHTML:'',textContent:'',value:'',disabled:false,setAttribute(){}});return selectors.get(selector);},addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);},removeEventListener(name,fn){const set=listeners.get(name);set?.delete(fn);if(!set?.size)listeners.delete(name);},remove(){this.removed=true;}};
  const dispatch=(event,target)=>Promise.all([...(listeners.get(event)||[])].map(fn=>fn({target})));
  return {root,listeners,host:{innerHTML:'',firstElementChild:root},click(action){return dispatch('click',{closest(selector){return selector==='[data-lab-action]'||(selector.includes('reset')&&['reset','next'].includes(action))?{dataset:{labAction:action}}:null;}});},input(key,value){return dispatch('input',{dataset:{labParam:key},value:String(value),matches:s=>s.includes('[data-lab-param]')});},change(key,value){return dispatch('change',{dataset:{labSelect:key},value:String(value),matches:s=>s.includes('[data-lab-select]')});}};
}

test('全部13个新增实验可挂载，保存快照和观察，不会串改已保存数据',async()=>{
  for(const type of Object.keys(extensionDefinitions)){
    const dom=fixture(),records=[],cleanup=mountExtension(dom.host,type,{onSave:r=>{records.push(r);return true;}});
    assert.ok(dom.root.querySelector('.lab-visual').innerHTML.length>100);
    dom.root.querySelector('textarea').value='把条件固定，再比较两次结果。';await dom.click('save');
    assert.equal(records[0].type,type);assert.equal(records[0].result.observation,'把条件固定，再比较两次结果。');
    const old=JSON.stringify(records[0]),field=extensionDefinitions[type].fields[0];dom.input(field[0],field[3]);
    assert.equal(JSON.stringify(records[0]),old);cleanup();cleanup();assert.equal(dom.listeners.size,0);assert.equal(dom.root.removed,true);
  }
});
test('积分参数与方法真正改变结果，重置恢复默认且保留观察文本',async()=>{
  const dom=fixture(),records=[],cleanup=mountExtension(dom.host,'integral',{onSave:r=>records.push(r)});
  dom.input('count',16);dom.change('method','middle');await dom.click('save');assert.equal(records[0].parameters.count,16);assert.equal(records[0].parameters.method,'middle');assert.ok(records[0].result.error<.01);
  dom.root.querySelector('textarea').value='不会因重置丢失';await dom.click('reset');await dom.click('save');assert.equal(records[1].parameters.count,8);assert.equal(records[1].parameters.method,'left');assert.equal(records[1].result.observation,'不会因重置丢失');cleanup();
});
test('BFS 下一步不会越界且到终点前不声称有路径',async()=>{
  const dom=fixture(),records=[],cleanup=mountExtension(dom.host,'bfs',{onSave:r=>records.push(r)});
  dom.input('step',0);await dom.click('save');assert.equal(records[0].result.distance,null);
  for(let i=0;i<10;i++)await dom.click('next');await dom.click('save');assert.equal(records[1].parameters.step,6);assert.deepEqual(records[1].result.path,[0,2,5]);assert.equal(dom.root.querySelector('[data-lab-action="next"]').disabled,true);cleanup();
});
test('保存失败不报成功，并且允许重试；无保存回调给出明确状态',async()=>{
  const dom=fixture();let success=false;const cleanup=mountExtension(dom.host,'confusion',{onSave:()=>success});
  await dom.click('save');assert.match(dom.root.querySelector('.lab-save-status').textContent,/失败/);success=true;await dom.click('save');assert.match(dom.root.querySelector('.lab-save-status').textContent,/已保存/);cleanup();
  const other=fixture(),end=mountExtension(other.host,'hash');await other.click('save');assert.match(other.root.querySelector('.lab-save-status').textContent,/未连接/);end();
});
