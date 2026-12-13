import test from 'node:test';
import assert from 'node:assert/strict';
import { installModuleLoader } from '../src/core/module-preload.js';

function setup({ saveData = false, supported = true } = {}) {
  const baseURI = 'https://test.invalid/course/';
  const boot = { href: baseURI+'assets/boot.js?v=c8', relList:{ supports: () => supported } };
  const requests = [boot], timers = new Map(), imports = [];
  const label = { querySelector: () => null };
  const document = Object.assign(new EventTarget(), {
    baseURI, hidden:false, head:{ append: link => requests.push(link) },
    getElementById: id => id === 'site-boot' ? boot : label,
    createElement: () => ({ remove() {} }),
  });
  let now = 0;
  const win = Object.assign(new EventTarget(), {
    document, performance: { now: () => now }, navigator: { onLine:true, connection:{ saveData } },
    setTimeout(fn, ms) { timers.set(fn, now+ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  });
  installModuleLoader(win, async href => {
    imports.push(href);
    if (!supported && imports.length === 1) throw new Error('import failed');
    return new URL(href).searchParams.get('retry') ? '备用' : '原始';
  });
  const tick = ms => {
    now += ms;
    for (const [fn, time] of timers) if (time <= now && timers.delete(fn)) fn();
  };
  async function finish(index, type = 'load') {
    requests[index]['on'+type]({ type });
    await Promise.resolve();
  }
  return { boot, win, document, requests, imports, finish, tick, label };
}

test('入口与后续预载共用请求，正常载入不探测，备用地址保留版本', async () => {
  const { boot, requests, imports, finish, tick } = setup();
  const initial = boot.loadModule(boot.href);
  await finish(0);
  assert.equal(await initial, '原始');
  const url = 'assets/graph.js?v=ef&part=2';
  boot.prepareModule(url);
  tick(6000);
  const page = boot.loadModule(url);
  assert.equal(page, boot.loadModule('https://test.invalid/course/assets/graph.js?v=ef&part=2'));
  tick(999);
  assert.equal(requests.length, 2);
  tick(1);
  assert.equal(requests[2].href,'https://test.invalid/course/assets/graph.js?v=ef&part=2&retry=1');
  await finish(2);
  assert.equal(await page,'备用');
  await finish(1);
  tick(30000);
  assert.deepEqual(imports,[boot.href, requests[2].href]);
  assert.equal(boot.loadModule(url),page);
  assert.equal(requests.length,3);
});

test('挂起时仅执行先成功的脚本，备用失败不取消原请求', async () => {
  for (const first of [0,1]) {
    const { boot, requests, imports, finish, tick } = setup();
    const page = boot.loadModule(boot.href);
    tick(7000);
    await finish(first,'error');
    assert.equal(imports.length,0);
    await finish(1-first);
    assert.equal(await page,first ? '原始' : '备用');
    assert.deepEqual(imports,[requests[1-first].href]);
  }
});

test('切出页面、进入后台和断网后暂停补载，重新激活只补一次', async () => {
  const { boot, win, document, requests, finish, tick, label } = setup();
  let current = false;
  const page = boot.loadModule(boot.href, () => current);
  tick(8000);
  assert.equal(requests.length,1);
  current = true;
  win.navigator.onLine = false;
  boot.loadModule(boot.href);
  assert.match(label.textContent,/网络已断开/);
  document.hidden = true;
  win.navigator.onLine = true;
  win.dispatchEvent(new Event('online'));
  assert.equal(requests.length,1);
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  win.dispatchEvent(new Event('online'));
  assert.equal(requests.length,2);
  await finish(1);
  assert.equal(await page,'备用');
});

test('省流模式只对明确失败的请求补载，双失败停止并交给界面处理', async () => {
  const { boot, requests, imports, finish, tick } = setup({ saveData:true });
  const result = boot.loadModule(boot.href);
  tick(9000);
  assert.equal(requests.length,1);
  await finish(0,'error');
  assert.equal(requests.length,2);
  await finish(1,'error');
  await assert.rejects(result,/页面资源载入失败/);
  tick(9000);
  assert.equal(requests.length,2);
  assert.deepEqual(imports,[]);
});

test('不支持 modulepreload 的浏览器可直接导入并重试一次', async () => {
  const { boot, imports } = setup({ supported:false });
  const result = boot.loadModule(boot.href);
  assert.equal(await result,'备用');
  assert.equal(boot.loadModule(boot.href),result);
  assert.deepEqual(imports,[boot.href,boot.href+'&retry=1']);
});
