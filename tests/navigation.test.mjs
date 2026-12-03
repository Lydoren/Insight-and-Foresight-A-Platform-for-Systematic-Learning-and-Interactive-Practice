import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { capturePage, restorePage, rememberPage, recalledPage, captureAssignmentStep, restoreAssignmentStep, captureTopicLink, restoreTopicLink, revealTopic, cancelTopicAlignment } from '../src/core/navigation.js';

const originals = new Map(['document', 'window', 'CSS'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
afterEach(() => {
  cancelTopicAlignment();
  for (const [key, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
});

function element({id='',dataset={},open=false,summary='',scrollLeft=0,scrollTop=0,value=''}={}) {
  return {id,dataset,open,scrollLeft,scrollTop,value,selectionStart:0,selectionEnd:0,
    attributes:{},setAttribute(key,value){this.attributes[key]=value;},removeAttribute(key){delete this.attributes[key];},
    scrollIntoView(options){this.scrollOptions=options;},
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

test('导航返回时在原来的桌面、手机或页首栏目恢复链接焦点',()=>{
  const href='#/computer-visual';
  for(const [container, expected] of [
    ['.main-nav','#header .main-nav a[href="#/computer-visual"]'],
    ['.site-compact-nav','#header .site-compact-nav a[href="#/computer-visual"]'],
    ['#header','#header .site-navigation > a[href="#/computer-visual"]'],
  ]){
    const previous=Object.assign(element(),{
      matches:selector=>selector==='a[href^="#/"]',
      getAttribute:()=>href,
      closest:selector=>selector===container,
    });
    environment({active:previous});
    const snapshot=capturePage();
    assert.equal(snapshot.focus,expected);
    const destination=element();
    const restored=environment({bySelector:{[expected]:destination}});
    restorePage(snapshot);
    assert.equal(restored.document.activeElement,destination);
  }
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

test('返回手机练习恢复章节横滚及收起的默认展开目录',()=>{
  const strip=element({scrollLeft:871});
  const picker=element({id:'test-practice-picker',open:false,summary:'章节'});
  environment({areas:{'.pw-chapters':[strip]},details:[picker]});
  const snapshot=capturePage();
  const replacement=element({id:'test-practice-picker',open:true,summary:'章节'}),nextStrip=element();
  environment({areas:{'.pw-chapters':[nextStrip]},details:[replacement]});
  restorePage(snapshot);
  assert.equal(replacement.open,false);assert.equal(nextStrip.scrollLeft,871);
});

test('旧会话快照仍可恢复展开状态，新增详情不被旧快照关闭',()=>{
  const current=element({id:'original',open:false}),newDetail=element({id:'new',open:true});
  environment({details:[current,newDetail]});
  restorePage({y:0,scrolls:[],openDetails:['id:original']});
  assert.equal(current.open,true);assert.equal(newDetail.open,true);
});

test('返回原章保留跨课作业段标记，且不改保存的精确阅读位置',()=>{
  const marker=element({dataset:{lessonJump:'lesson-assignment'}});
  environment({bySelector:{'[data-lesson-jump][aria-current="location"]':marker},y:2174});
  const saved=capturePage();
  const nextMarker=element({dataset:{lessonJump:'lesson-assignment'}}),other=element({dataset:{lessonJump:'lesson-reading'}});
  const current=environment({areas:{'[data-lesson-jump]':[nextMarker,other]}});restorePage(saved);
  assert.equal(nextMarker.attributes['aria-current'],'location');assert.equal(other.attributes['aria-current'],undefined);
  assert.equal(current.window.scrollY,2174);
});

test('只有显式作业步骤链接定位下一章作业段，消费后浏览器返回不再定位',()=>{
  const destination='#/learn/math-real-analysis/math-real-analysis-riemann-bounds';
  const anchor={target:'',hasAttribute:()=>false,getAttribute:()=>destination};
  const target=element({id:'lesson-assignment'}),marker=element({dataset:{lessonJump:'lesson-assignment'}});
  environment({bySelector:{'#lesson-assignment':target},areas:{'[data-lesson-jump]':[marker]}});
  captureAssignmentStep({target:{closest:()=>anchor},button:0});
  assert.equal(restoreAssignmentStep(destination),true);
  assert.deepEqual(target.scrollOptions,{block:'start',behavior:'instant'});
  assert.deepEqual(target.focusOptions,{preventScroll:true});assert.equal(marker.attributes['aria-current'],'location');
  assert.equal(restoreAssignmentStep(destination),false);
  captureAssignmentStep({target:{closest:()=>anchor},button:0,ctrlKey:true});assert.equal(restoreAssignmentStep(destination),false);
  captureAssignmentStep({target:{closest:()=>null},button:0});assert.equal(restoreAssignmentStep(destination),false);
});

test('明确点入深入单元覆盖旧关闭快照，展开且聚焦；返回历史不重复定位',()=>{
  const href='#/learn/math-calculus/calculus-integral/topic-calculus-integral-1';
  const anchor={target:'',dataset:{},hasAttribute:()=>false,getAttribute:()=>href};
  const summary=element(),detail=element({id:'topic-calculus-integral-1',open:false});
  detail.matches=selector=>selector==='details.core-topic-detail';detail.querySelector=selector=>selector==='summary'?summary:null;
  const current=environment({bySelector:{'#topic-calculus-integral-1':detail}});
  captureTopicLink({target:{closest:()=>anchor},button:0});assert.equal(restoreTopicLink(href),true);
  assert.equal(detail.open,true);assert.equal(current.document.activeElement,summary);
  assert.deepEqual(detail.scrollOptions,{block:'start',behavior:'instant'});
  assert.equal(restoreTopicLink(href),false);
});

test('返回任务、新标签点击与普通章节链接不抢占单元阅读位置',()=>{
  const href='#/learn/math-calculus/calculus-integral/topic-calculus-integral-1';
  const anchor={target:'',dataset:{learningReturn:''},hasAttribute:()=>false,getAttribute:()=>href};
  environment();
  captureTopicLink({target:{closest:()=>anchor},button:0});assert.equal(restoreTopicLink(href),false);
  delete anchor.dataset.learningReturn;
  captureTopicLink({target:{closest:()=>anchor},button:0,ctrlKey:true});assert.equal(restoreTopicLink(href),false);
  anchor.getAttribute=()=>'#/learn/math-calculus/calculus-integral';
  captureTopicLink({target:{closest:()=>anchor},button:0});assert.equal(restoreTopicLink(href),false);
});

function delayedTopicEnvironment(){
  const id='topic-cs-trees-6-1',hash='#/learn/cs-trees/cs-trees-6/'+id;
  const summary=element(),detail=element({id});detail.isConnected=true;detail.scrollCount=0;
  detail.scrollIntoView=function(){this.scrollCount++;};detail.matches=()=>true;
  detail.querySelector=()=>summary;
  const env=environment({bySelector:{['#'+id]:detail}}),listeners=new Map(),frames=new Map();let frameId=0,resolveFonts;
  env.document.fonts={ready:new Promise(resolve=>{resolveFonts=resolve;})};env.window.location={hash};
  env.window.addEventListener=(type,fn)=>{if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn);};
  env.window.removeEventListener=(type,fn)=>listeners.get(type)?.delete(fn);
  env.window.requestAnimationFrame=fn=>{frames.set(++frameId,fn);return frameId;};
  env.window.cancelAnimationFrame=id=>frames.delete(id);
  return {...env,id,hash,detail,summary,listeners,frames,resolveFonts,
    emit:type=>{for(const fn of [...listeners.get(type)||[]])fn();},
    settle:async()=>{resolveFonts();await Promise.resolve();for(const [id,fn] of [...frames]){frames.delete(id);fn();}},
  };
}

test('冷启动深入单元在字体完成后只校正一次，清理监听并保留焦点',async()=>{
  const env=delayedTopicEnvironment();assert(revealTopic(env.id,env.hash));
  assert.equal(env.detail.scrollCount,1);assert.equal(env.document.activeElement,env.summary);
  await env.settle();assert.equal(env.detail.scrollCount,2);assert.equal(env.document.activeElement,env.summary);
  assert([...env.listeners.values()].every(set=>set.size===0));assert.equal(env.frames.size,0);
  await env.settle();assert.equal(env.detail.scrollCount,2);
});

test('等待字体时主动滚动、触摸、按键、焦点或路由操作均取消延迟定位',async()=>{
  for(const type of ['wheel','touchstart','pointerdown','keydown','focusin','hashchange','popstate']){
    const env=delayedTopicEnvironment();revealTopic(env.id,env.hash);env.emit(type);await env.settle();
    assert.equal(env.detail.scrollCount,1,type);assert([...env.listeners.values()].every(set=>set.size===0));
  }
});

test('字体等待结束前关闭单元、换节点或无事件改路由也不会抢回阅读位置',async()=>{
  for(const change of [env=>{env.detail.open=false;},env=>{env.detail.isConnected=false;},env=>{env.window.location.hash='#/courses';},env=>{env.document.activeElement=element();}]){
    const env=delayedTopicEnvironment();revealTopic(env.id,env.hash);change(env);await env.settle();
    assert.equal(env.detail.scrollCount,1);
  }
});

test('返回快照与同页重渲染优先于字体延迟定位，已排队帧也能取消',async()=>{
  const env=delayedTopicEnvironment();revealTopic(env.id,env.hash);
  env.resolveFonts();await Promise.resolve();assert.equal(env.frames.size,1);
  restorePage({y:2468,scrolls:[]});assert.equal(env.window.scrollY,2468);
  await env.settle();assert.equal(env.detail.scrollCount,1);assert.equal(env.frames.size,0);
});

test('新的明确深链替换旧字体任务，旧回调不能再次滚动',async()=>{
  const env=delayedTopicEnvironment();revealTopic(env.id,env.hash);revealTopic(env.id,env.hash);
  assert.equal(env.detail.scrollCount,2);await env.settle();assert.equal(env.detail.scrollCount,3);
});
