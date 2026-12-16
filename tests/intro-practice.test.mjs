import test from 'node:test';
import assert from 'node:assert/strict';
import { keyboardTarget, checkKeyboard, checkFile, tracePath, checkImage } from '../src/tools/intro-practice.js';

test('输入练习保留首个错位的原字符，正确前缀仍需接着输入', () => {
  assert.equal(keyboardTarget,'(a=1)');
  for (let i=0; i<keyboardTarget.length; i++) {
    const prefix = keyboardTarget.slice(0,i);
    const incomplete = checkKeyboard(prefix);
    assert.equal(incomplete.ok,false);
    assert.equal(incomplete.index,i);
    assert.equal(incomplete.expected,keyboardTarget[i]);
    assert.equal(incomplete.actual,'');
    const omitted = checkKeyboard(prefix+keyboardTarget.slice(i+1));
    assert.equal(omitted.index,i);
    if (i < keyboardTarget.length-1) assert.match(omitted.message,/漏/u);
  }
  assert.equal(checkKeyboard(keyboardTarget).ok,true);
  assert.equal(checkKeyboard(keyboardTarget).index,-1);
  for (const [input,index,actual,reason] of [
    ['（Ａ＝１）',0,'（',/全角/u], ['(a＝1)',2,'＝',/半角/u],
    ['(A=1)',1,'A',/大写/u], ['( a=1)',1,' ',/空白/u],
    ['(a=1) ',5,' ',/空白/u], ['(a=1))',5,')',/多余/u], ['(a😀1)',2,'😀',/第 3/u],
  ]) {
    const result = checkKeyboard(input);
    assert.equal(result.ok,false);
    assert.equal(result.index,index);
    assert.equal(result.expected,keyboardTarget[index] || '');
    assert.equal(result.actual,actual);
    assert.match(result.message,reason);
  }
});

test('隐藏后缀只影响显示，不能让 index.html.txt 或大小写不一致的文件通过', () => {
  const folder = 'learning-notes';
  const valid = checkFile(folder,'index.html');
  assert.equal(valid.ok,true);
  assert.equal(valid.path,'learning-notes/index.html');
  assert.equal(valid.hiddenName,'index');
  assert.equal(valid.extension,'.html');
  const trap = checkFile(folder,'index.html.txt');
  assert.equal(trap.path,'learning-notes/index.html.txt');
  assert.equal(trap.hiddenName,'index.html');
  assert.equal(trap.extension,'.txt');
  assert.match(trap.message,/\.txt/u);
  assert.equal(trap.ok,false);
  assert.equal(checkFile(folder,'index.html.txt.txt').hiddenName,'index.html.txt');
  for (const name of ['index', '.html', 'index.', 'index.html ', 'INDEX.HTML', 'index.txt.html', '../index.html']) {
    assert.equal(checkFile(folder,name).ok,false,name);
  }
  for (const wrong of ['', 'Learning-Notes','learning_notes','learning-notes/',' learning-notes']) {
    assert.equal(checkFile(wrong,'index.html').ok,false,wrong);
  }
});

test('帮助页按目录逐层追踪，首页从项目根目录读取同一张图', () => {
  const target = 'assets/pin.png';
  const traced = tracePath('../'+target);
  assert.equal(traced.ok,true);
  assert.equal(traced.path,target);
  assert.deepEqual(traced.steps.map(step=>[step.part,step.path]), [
    ['', 'docs'], ['..',''], ['assets','assets'], ['pin.png',target],
  ]);
  assert.equal(tracePath('./../assets/./pin.png').ok,true);
  assert.equal(tracePath('../docs/../assets/pin.png').ok,true);
  assert.equal(tracePath(target).path,'docs/'+target);
  assert.equal(tracePath(target).ok,false);
  assert.match(tracePath(target).message,/\.\.\//u);
  assert.equal(tracePath('../assets/PIN.png').ok,false);
  const result = checkImage('./'+target);
  assert.equal(result.ok,true);
  assert.equal(result.status,200);
  assert.equal(result.path,traced.path);
  assert.equal(checkImage('../'+target).status,null);
});

test('保存后重载依实际地址判断大小写、文件存在性及网页误作图片', () => {
  const stale = checkImage('assets/Pin.png');
  assert.equal(stale.status,404);
  assert.equal(stale.ok,false);
  assert.equal(stale.path,'assets/Pin.png');
  assert.match(stale.message,/大小写/u);
  assert.equal(checkImage('assets/pin.png').status,200);
  assert.equal(stale.status,404);
  for (const page of ['index.html','docs/help.html']) {
    const response = checkImage(page);
    assert.equal(response.status,200);
    assert.equal(response.ok,false);
    assert.match(response.label,/网页/u);
  }
  for (const wrong of ['assets/pin.png.txt','assets/pin.png/', 'assets/pin.png/.','pin.png','assets/missing.png']) {
    assert.equal(checkImage(wrong).status,404,wrong);
    assert.equal(checkImage(wrong).ok,false,wrong);
  }
});

test('项目练习拒绝绝对地址、越界或非路径输入，保留走到根目录的轨迹', () => {
  const invalid = tracePath('../../assets/pin.png');
  assert.equal(invalid.ok,false);
  assert.equal(invalid.path,'');
  assert.match(invalid.message,/离开项目/u);
  assert.equal(invalid.steps.at(-1).part,'..');
  assert.equal(invalid.steps.length,3);
  for (const input of ['', '/', '/assets/pin.png', 'C:/project/assets/pin.png', 'assets\\pin.png', '//example.org/pin.png',
    'https://example.org/assets/pin.png','../../assets/pin.png','%2e%2e/assets/pin.png','<img src="assets/pin.png">']) {
    assert.equal(tracePath(input).ok,false,input);
    const image = checkImage(input);
    assert.equal(image.status,null,input);
    assert.equal(image.ok,false);
    assert.equal(image.label,'未发起请求');
  }
});
