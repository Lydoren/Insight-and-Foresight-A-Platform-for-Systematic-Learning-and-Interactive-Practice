import test from 'node:test';
import assert from 'node:assert/strict';
import { rememberLearningOrigin, learningOrigin, goalLearningOrigin, captureLearningLink } from '../src/core/learning-return.js';

test('课程进入练习保留准确章节来源，返回课程不生成循环入口',()=>{
  const lesson='#/learn/math-numerical/numerical-integral',practice='#/practice/concept/numerical-integral';
  assert.equal(rememberLearningOrigin(lesson,practice,'数值积分'),true);
  assert.deepEqual(learningOrigin(practice),{hash:lesson,title:'数值积分'});
  assert.equal(rememberLearningOrigin(practice,lesson,'配套练习'),false);
  assert.equal(learningOrigin(lesson),null);
});

test('代码任务记住对应章节，回到章节时不生成循环入口',()=>{
  const lesson='#/learn/cs-research-methods/cs-research-methods-measurement';
  const exercise='#/code/paired-timing';
  assert.equal(rememberLearningOrigin(lesson,exercise,'区分测量噪声与真实差异'),true);
  assert.deepEqual(learningOrigin(exercise),{hash:lesson,title:'区分测量噪声与真实差异'});
  assert.equal(rememberLearningOrigin(exercise,lesson,'代码工作台'),false);
  assert.equal(learningOrigin(lesson),null);
});

test('从已筛选的代码目录进入题目，保持带标点的查询和方向',()=>{
  const catalogue='#/code/catalogue/graphics/stage/algorithms/q/sRGB%202.0';
  const code='#/code/diffuse-lighting';
  assert.equal(rememberLearningOrigin(catalogue,code,'编程练习目录'),true);
  assert.deepEqual(learningOrigin(code),{hash:catalogue,title:'编程练习目录'});
  assert.equal(rememberLearningOrigin(code,catalogue+'/from/diffuse-lighting','代码工作台'),false);
});

test('从代码目录续写带实验参数的草稿，保留返回筛选',()=>{
  const catalogue='#/code/catalogue/data/stage/algorithms/q/%E4%B8%BB%E5%85%83';
  const code='#/code/pivot-linear-system/trace/v1.l.2.2.0iiy0jag0jag0jag0jag0k28.2/language/python';
  assert.equal(rememberLearningOrigin(catalogue,code,'编程练习目录'),true);
  assert.deepEqual(learningOrigin(code),{hash:catalogue,title:'编程练习目录'});
  assert.equal(rememberLearningOrigin(catalogue,code+'/extra','编程练习目录'),false);
});

test('章节内跳转、全站目录、外部地址不成为任务来源',()=>{
  for(const [from,to]of [['#/learn/a/b','#/learn/a/c'],['#/courses','#/learn/b/a'],['#/learn/a/b','https://example.com/'],['#/learn/a/b','#/practice/<script>']])
    assert.equal(rememberLearningOrigin(from,to,'测试'),false);
});

test('实验目录返回保留筛选、页码和自然关键词中的标点',()=>{
  const keyword=encodeURIComponent("A* (2.5) / 50% / O'Reilly! ~ / x < 0");
  const source='#/computer-visual/catalogue/algorithm/code/q/'+keyword+'/page/2';
  const target='#/experiments/catalogue-return-test';
  assert.equal(rememberLearningOrigin(source,target,'实验目录'),true);
  assert.deepEqual(learningOrigin(target),{hash:source,title:'实验目录'});
  assert.equal(rememberLearningOrigin(target,source,'实验'),false);
});

test('目录查询容许的标点局限在关键词中，编码脚本标签与控制字符仍被拒绝',()=>{
  const base='#/computer-visual/catalogue/algorithm';
  const target='#/experiments/catalogue-return-invalid';
  for (const source of [
    base+'/q/'+encodeURIComponent('<script>alert(1)</script>')+'/page/2',
    base+'/q/'+encodeURIComponent('A*(2)\n')+'/page/2',
    base+'/q/'+encodeURIComponent('A\u0000')+'/page/2',
    base+'/q/A.%FF/page/2',
    base+'(2)/q/A*',
    '#/learn/course/lesson(2)',
    'javascript:alert(1)',
    '//example.test/computer-visual/catalogue/q/A*',
  ]) assert.equal(rememberLearningOrigin(source,target,'实验目录'),false,source);
  assert.equal(learningOrigin(target),null);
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

test('目标路线可以打开同属课程区的模块，选另一个目标时不加返回链', () => {
  const goal = '#/computer/path/first-project';
  const module = '#/computer/deployment';
  assert.equal(rememberLearningOrigin(goal, module, '第一次独立交付'), true);
  assert.deepEqual(goalLearningOrigin(module), { hash: goal, title: '第一次独立交付' });
  assert.equal(rememberLearningOrigin(goal, '#/computer/path/web-release', '第一次独立交付'), false);
});

test('从目标进入一门课后，同课翻页继续保留原来的目标路线', () => {
  const goal = '#/computer/path/web-release';
  const first = '#/learn/route-test-course/start';
  const next = '#/learn/route-test-course/end';
  const other = '#/learn/other-test-course/start';
  rememberLearningOrigin(goal, first, '全栈应用与持续维护');
  assert.equal(rememberLearningOrigin(first, next, '第一节'), true);
  assert.deepEqual(goalLearningOrigin(next), { hash: goal, title: '全栈应用与持续维护' });
  assert.equal(rememberLearningOrigin(next, other, '最后一节'), false);
  assert.equal(goalLearningOrigin(other), null);
  assert.equal(rememberLearningOrigin(next, goal, '最后一节'), false);
});

test('课程总览到课章保留公式查询与页码', () => {
  const keyword = encodeURIComponent("O(n log n) / 50% / A*");
  const source = '#/computer/catalogue/core/q/' + keyword + '/page/2';
  const lesson = '#/learn/cs-algorithms/catalogue-query-return';
  const next = '#/learn/cs-algorithms/catalogue-query-return-next';
  assert.equal(rememberLearningOrigin(source, lesson, '课程总览'), true);
  assert.deepEqual(learningOrigin(lesson), { hash: source, title: '课程总览' });
  assert.equal(rememberLearningOrigin(lesson, source, '算法课章'), false);
  assert.equal(rememberLearningOrigin(lesson, next, '算法课章'), true);
  assert.deepEqual(learningOrigin(next), { hash: source, title: '课程总览' });
});

test('课程总览的非法查询不会成为课章的返回入口', () => {
  const base = '#/computer/catalogue/core/q/';
  const lesson = '#/learn/cs-algorithms/catalogue-query-invalid';
  for (const query of [
    encodeURIComponent('<script>alert(1)</script>'),
    encodeURIComponent('O(n)\n'),
    'O(n)%FF',
    'x'.repeat(1201),
  ]) assert.equal(rememberLearningOrigin(base + query, lesson, '课程总览'), false);
  assert.equal(learningOrigin(lesson), null);
});
