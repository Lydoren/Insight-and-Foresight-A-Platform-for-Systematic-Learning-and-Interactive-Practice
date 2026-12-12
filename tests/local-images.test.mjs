import { test } from 'node:test';
import assert from 'node:assert/strict';
import { watchLocalImages } from '../src/components/local-images.js';

function fixture() {
  const baseURI = 'https://test.invalid/course/';
  const tasks = [];
  const win = new EventTarget();
  win.setTimeout = fn => tasks.push(fn);
  win.navigator = { onLine: true };
  let fail;
  watchLocalImages({
    baseURI, defaultView: win,
    addEventListener(type, handler, capture) {
      assert.equal(type, 'error');
      assert.equal(capture, true);
      fail = target => handler({ target });
    },
  });
  const img = { tagName:'IMG', src:baseURI+'assets/hero.webp', isConnected:true, naturalWidth:0, closest:() => null };
  return { img, win, fail, flush: () => tasks.splice(0).forEach(fn => fn()) };
}

test('a failed local image retries once, while offline retries wait for connectivity', () => {
  const { img, win, fail, flush } = fixture();
  const src = img.src;
  win.navigator.onLine = false;
  fail(img);
  flush();
  assert.equal(img.src, src);
  win.navigator.onLine = true;
  win.dispatchEvent(new Event('online'));
  assert.equal(img.src, src+'?image-retry=1');
  let assignments = 0;
  Object.defineProperty(img, 'src', { get: () => src+'?image-retry=1', set: () => assignments++ });
  fail(img);
  flush();
  win.dispatchEvent(new Event('online'));
  assert.equal(assignments, 0);
});

test('recovery does not overwrite a changed pose or touch remote and removed images', () => {
  const { img, fail, flush } = fixture();
  const remote = { ...img, src:'https://remote.invalid/assets/image.webp' };
  const removed = { ...img };
  [img, removed, remote].forEach(fail);
  img.src = img.src.replace('hero','done');
  removed.isConnected = false;
  flush();
  for (const target of [img, removed, remote]) assert.doesNotMatch(target.src, /retry/);
});

test('only the failing mobile source retries before falling back to the desktop image', () => {
  const { img, fail, flush } = fixture();
  const source = { srcset:'assets/mobile.webp', removeAttribute(key) { delete this[key]; } };
  img.closest = () => ({ querySelectorAll: () => [source] });
  img.currentSrc = new URL(source.srcset,img.src.replace('assets/hero.webp','')).href;
  fail(img);
  flush();
  assert.equal(source.srcset, img.currentSrc+'?image-retry=1');
  img.currentSrc = source.srcset;
  fail(img);
  flush();
  assert.equal(source.srcset, undefined);
  assert.equal(img.src, 'https://test.invalid/course/assets/hero.webp');
});
