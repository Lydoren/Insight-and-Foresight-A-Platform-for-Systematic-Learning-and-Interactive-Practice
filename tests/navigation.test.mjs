import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { capturePage, restorePage, rememberPage, recalledPage } from '../src/core/navigation.js';

const originals = new Map(['document', 'window', 'CSS'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
afterEach(() => {
  for (const [key, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
});

function element({id='',dataset={},open=false,summary='',scrollLeft=0,scrollTop=0,value=''}={}) {
  return {id,dataset,open,scrollLeft,scrollTop,value,selectionStart:0,selectionEnd:0,
    querySelector(selector){return selector==='summary'?{textContent:summary}:null;},
    focus(options){this.focusOptions=options;document.activeElement=this;},
    setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end;}};
}

function environment({areas={},details=[],active=null,y=0,bySelector={}}={}) {
  const documentStub={body:element(),activeElement:active,
    querySelectorAll(selector){if(selector==='#main details')return details;
      if(selector==='#main details[open]')return details.filter(item=>item.open);
      return areas[selector]||[];},
    querySelector(selector){return bySelector[selector]||null;}};
  const windowStub={scrollY:y,scrollTo(options){this.scrollY=options.top;this.lastScroll=options;}};
  for(const[key,value]of Object.entries({document:documentStub,window:windowStub,CSS:{escape:value=>String(value).replaceAll('"','\\"')}}))
    Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
  return {document:documentStub,window:windowStub};
}

test('换矩阵单元时恢复画布横纵滚动与窗口位置，恢复焦点不再次滚动',()=>{
  const cell=element({dataset:{action:'matrix-cell',from:'math-basics',to:'math-calculus'}});
  const canvas=element({scrollLeft:610,scrollTop:220});
  environment({areas:{'.km-scroll':[canvas]},active:cell,y:145});
  const snapshot=capturePage();
  const replacement=element({dataset:cell.dataset});
  const nextCanvas=element();
  const next=environment({areas:{'.km-scroll':[nextCanvas]},bySelector:{[snapshot.focus]:replacement}});
  restorePage(snapshot);
  assert.equal(nextCanvas.scrollLeft,610);assert.equal(nextCanvas.scrollTop,220);
  assert.equal(next.window.scrollY,145);
  assert.equal(next.document.activeElement,replacement);
  assert.deepEqual(replacement.focusOptions,{preventScroll:true});
});

test('返回筛选目录恢复原筛选与当前题，但不改动最新的学习记录和草稿',()=>{
  const state={notes:{lesson:'已经补充的新笔记'},transfers:{task:{explanation:'最新草稿'}}};
  const view={practiceSubject:'physics',practiceCourse:'physics-motion',question:8,choice:2,checked:false,
    practiceSearch:'速度',transferFilter:'progress',transferSubject:'math'};
  environment({y:320});rememberPage('#/navigation-test/list',view);
  view.practiceSubject='data';view.question=0;view.choice=null;view.practiceSearch='';view.transferFilter='all';
  state.notes.lesson+='，继续修改';
  const before=structuredClone(state);
  const page=recalledPage('#/navigation-test/list',view);
  assert.equal(view.practiceSubject,'physics');assert.equal(view.question,8);assert.equal(view.choice,2);
  assert.equal(view.practiceSearch,'速度');assert.equal(view.transferFilter,'progress');
  assert.equal(page.y,320);assert.deepEqual(state,before);
});

test('恢复后的展开数组与阶段对象不引用历史快照，未再次记忆前修改不污染原历史',()=>{
  environment();
  const view={graphTreeOpen:['subject:math'],seriesStages:{math:'methods'},reviewIds:['q1']};
  rememberPage('#/navigation-test/isolation',view);
  view.graphTreeOpen.push('course:later');
  recalledPage('#/navigation-test/isolation',view);
  assert.deepEqual(view.graphTreeOpen,['subject:math']);
  view.graphTreeOpen.push('course:new');view.seriesStages.math='advanced';view.reviewIds.push('q2');
  recalledPage('#/navigation-test/isolation',view);
  assert.deepEqual(view.graphTreeOpen,['subject:math']);
  assert.equal(view.seriesStages.math,'methods');assert.deepEqual(view.reviewIds,['q1']);
});

test('同名详情只恢复原来展开的那一项，不将全部联系说明打开',()=>{
  const old=[element({open:true,summary:'联系说明'}),element({open:false,summary:'联系说明'})];
  environment({details:old});const snapshot=capturePage();
  const current=[element({summary:'联系说明'}),element({summary:'联系说明'})];
  environment({details:current});restorePage(snapshot);
  assert.equal(current[0].open,true);assert.equal(current[1].open,false);
});

test('显式收起知识树不会被旧DOM展开状态覆盖，返回时由已恢复view渲染树',()=>{
  const tree=element({dataset:{treeKey:'course:math-basics'},open:true,summary:'函数'});
  environment({details:[tree]});const snapshot=capturePage();
  const collapsed=element({dataset:{treeKey:'course:math-basics'},open:false,summary:'函数'});
  environment({details:[collapsed]});restorePage(snapshot);
  assert.equal(collapsed.open,false);
});

test('同一阶段卡片位置换成另一门课后，不继承旧课程的展开状态',()=>{
  const parent=(href,child)=>({children:[child],tagName:'ARTICLE',parentElement:null,
    querySelectorAll(){return [{getAttribute(){return href;}}];}});
  const original=element({open:true,summary:'学习目标与先修'});original.tagName='DETAILS';
  original.parentElement=parent('#/learn/math-basics',original);
  environment({details:[original]});const snapshot=capturePage();
  const next=element({summary:'学习目标与先修'});next.tagName='DETAILS';
  next.parentElement=parent('#/learn/math-linear',next);
  environment({details:[next]});restorePage(snapshot);assert.equal(next.open,false);
  next.parentElement=parent('#/learn/math-basics',next);
  restorePage(snapshot);assert.equal(next.open,true);
});

test('搜索框更新保留光标和选区；已移除焦点控件不会阻止滚动恢复',()=>{
  const input=element({id:'graph-search',value:'微积分'});input.selectionStart=1;input.selectionEnd=2;
  environment({active:input,y:80});const snapshot=capturePage();
  const nextInput=element({id:'graph-search',value:'微积分'});
  environment({bySelector:{'#graph-search':nextInput}});restorePage(snapshot);
  assert.equal(nextInput.selectionStart,1);assert.equal(nextInput.selectionEnd,2);
  const missing=environment();assert.doesNotThrow(()=>restorePage(snapshot));assert.equal(missing.window.scrollY,80);
});

test('未知历史目标不覆盖当前筛选；可跳过焦点恢复避免浏览器返回时抢占输入',()=>{
  const view={question:4,graphSubject:'math'};
  environment();assert.equal(recalledPage('#/navigation-test/never-visited',view),undefined);
  assert.deepEqual(view,{question:4,graphSubject:'math'});
  const target=element({id:'target'});environment({active:target,y:72});const snapshot=capturePage();
  const live=element({id:'live'}),replacement=element({id:'target'});
  const next=environment({active:live,bySelector:{'#target':replacement}});
  restorePage(snapshot,{focus:false});assert.equal(next.document.activeElement,live);assert.equal(next.window.scrollY,72);
});
