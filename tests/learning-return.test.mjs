import test from 'node:test';
import assert from 'node:assert/strict';
import { rememberLearningOrigin, learningOrigin, captureLearningLink } from '../src/core/learning-return.js';
import { handleNavigationFocus } from '../src/components/site-navigation.js';

test('课程进入练习保留准确章节来源，返回课程不生成循环入口',()=>{
  const lesson='#/learn/math-numerical/numerical-integral',practice='#/practice/concept/numerical-integral';
  assert.equal(rememberLearningOrigin(lesson,practice,'数值积分'),true);
  assert.deepEqual(learningOrigin(practice),{hash:lesson,title:'数值积分'});
  assert.equal(rememberLearningOrigin(practice,lesson,'配套练习'),false);
  assert.equal(learningOrigin(lesson),null);
});

test('章节内跳转、全站目录、外部地址不成为任务来源',()=>{
  for(const [from,to]of [['#/learn/a/b','#/learn/a/c'],['#/courses','#/learn/b/a'],['#/learn/a/b','https://example.com/'],['#/learn/a/b','#/practice/<script>']])
    assert.equal(rememberLearningOrigin(from,to,'测试'),false);
});

test('新起点替换旧起点；读取结果不会修改已记录的来源',()=>{
  const target='#/experiments/navigation-test';
  rememberLearningOrigin('#/project/task-one',target,'实践一');
  rememberLearningOrigin('#/project/task-two',target,'实践二');
  const origin=learningOrigin(target);origin.title='外部改动';
  assert.deepEqual(learningOrigin(target),{hash:'#/project/task-two',title:'实践二'});
});

test('新窗口点击与全站导航不记录来源，返回入口不覆盖来源',()=>{
  const anchor={target:'',dataset:{},hasAttribute:()=>false,getAttribute:()=>'#/practice/concept/click-test'};
  const main={contains:()=>true,querySelector:()=>({textContent:'课程标题'})};
  const event={target:{closest:()=>anchor},button:0};
  captureLearningLink({...event,ctrlKey:true},main,'#/learn/a/click-test');
  assert.equal(learningOrigin(anchor.getAttribute()),null);
  captureLearningLink(event,{...main,contains:()=>false},'#/learn/a/click-test');
  assert.equal(learningOrigin(anchor.getAttribute()),null);
  anchor.dataset.learningReturn='';captureLearningLink(event,main,'#/learn/a/click-test');
  assert.equal(learningOrigin(anchor.getAttribute()),null);
  delete anchor.dataset.learningReturn;captureLearningLink(event,main,'#/learn/a/click-test');
  assert.equal(learningOrigin(anchor.getAttribute()).title,'课程标题');
});

test('Tab 移出移动菜单时收起，不抢焦点；菜单内移动保持展开',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'document');
  const inside={},outside={};const menu={open:true,contains:target=>target===inside};
  Object.defineProperty(globalThis,'document',{configurable:true,value:{querySelector:()=>menu}});
  try{
    handleNavigationFocus({target:inside});assert.equal(menu.open,true);
    handleNavigationFocus({target:outside});assert.equal(menu.open,false);
  }finally{if(original)Object.defineProperty(globalThis,'document',original);else delete globalThis.document;}
});
