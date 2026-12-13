import { test } from 'node:test';
import assert from 'node:assert/strict';
import { watchLocalImages } from '../src/components/local-images.js';

function environment() {
  const baseURI = 'https://test.invalid/project/';
  const timers = new Map(), probes = [], observed = new Set();
  let notify, fail;
  const win = Object.assign(new EventTarget(), {
    navigator: { onLine: true, connection: { saveData: false } },
    IntersectionObserver: class {
      constructor(callback) { notify = callback; }
      observe(target) { observed.add(target); }
      unobserve(target) { observed.delete(target); }
    },
    Image: class {
      constructor() { probes.push(this); }
      removeAttribute(name) { delete this[name]; }
    },
    setTimeout(fn, delay) { timers.set(fn, delay); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  });
  const doc = {
    defaultView: win, baseURI, hidden: false,
    addEventListener(type, callback) { if (type === 'error') fail = target => callback({ target }); },
  };
  watchLocalImages(doc);
  const picture = id => ({
    src: baseURI + 'assets/' + id + '.webp?v=3&image-retry=1', tagName: 'IMG',
    isConnected: true, naturalWidth: 0, closest: () => null,
  });
  function wait(delay) {
    for (const [fn, ms] of [...timers]) {
      if (ms === delay && timers.delete(fn)) fn();
    }
  }
  const show = (...images) => notify(images.map(target => ({ target, isIntersecting: true })));
  return { win, fail, probes, observed, picture, show, wait };
}

test('同一张图的恢复请求合并，先加载屏内图片，同时最多两张', () => {
  const { fail, probes, picture, show, wait, observed } = environment();
  const [a, b, c, d, e] = ['x', 'x', 'y', 'z', 'offscreen'].map(picture);
  [a,b,c,d,e].forEach(fail);
  show(a,b,c,d);
  assert.equal(probes.length, 0);
  wait(12000);
  assert.equal(probes.length, 2);
  assert.match(a.src, /retry=1$/);
  probes[0].onload();
  assert.equal(probes.length, 3);
  assert.equal(a.src, b.src);
  assert.match(b.src, /x\.webp\?v=3&image-retry=2$/);
  fail(b);
  probes[1].onerror();
  probes[2].onload();
  assert.equal(observed.size, 1);
  show(e);
  probes[3].onload();
  wait(12000);
  assert.equal(probes.length, 4);
  assert.equal(observed.size, 0);
});

test('恢复连接后可提前取图，迟到的资源不会覆盖已换的动作和已离开的页面', () => {
  const { win, picture, fail, show, probes, wait } = environment();
  const a = picture('old'), b = picture('removed'), c = picture('next');
  [a,b,c].forEach(fail);
  show(a,b,c);
  win.dispatchEvent(new Event('online'));
  assert.equal(probes.length, 2);
  a.src = 'https://test.invalid/project/assets/new.webp';
  b.isConnected = false;
  probes[0].onload();
  probes[1].onload();
  assert.match(a.src, /new\.webp$/);
  assert.match(b.src, /retry=1$/);
  wait(30000);
  assert.equal(probes[2].src, undefined);
  assert.match(c.src, /retry=1$/);
});

test('省流、离线、已载入和外部资源不会触发额外探测', () => {
  const { win, picture, fail, show, wait, probes } = environment();
  const a = picture('offline'), b = picture('ready'), c = picture('save');
  win.navigator.connection.saveData = true;
  fail(c);
  win.navigator.connection.saveData = false;
  const other = { ...picture('other'), src:'https://test.invalid/not-in-project.webp?image-retry=1' };
  fail(other);
  fail(a);
  fail(b);
  show(a,b,c,other);
  win.navigator.onLine = false;
  b.naturalWidth = 420;
  wait(12000);
  assert.equal(probes.length, 0);
  win.navigator.onLine = true;
  win.dispatchEvent(new Event('online'));
  assert.equal(probes.length, 1);
  assert.match(probes[0].src, /offline.webp/);
});
