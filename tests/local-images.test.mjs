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

const svgNamespace = 'http://www.w3.org/2000/svg';
const xlink = 'http://www.w3.org/1999/xlink';
function svgImage(href, legacy = false) {
  const attributes = new Map([[legacy ? 'xlink:href' : 'href', href]]);
  return {
    tagName: 'image', localName: 'image', namespaceURI: svgNamespace,
    isConnected: true, attributes,
    getAttribute(name) { return attributes.get(name) ?? null; },
    setAttribute(name, value) { attributes.set(name, value); },
    getAttributeNS(ns, name) {
      assert.equal(ns, xlink);
      return this.getAttribute('xlink:' + name);
    },
    setAttributeNS(ns, name, value) {
      assert.equal(ns, xlink);
      attributes.set(name, value);
    },
  };
}

test('SVG image retries the selected local href once, preserving query, fragment and legacy xlink', () => {
  const { fail, flush } = fixture();
  for (const legacy of [false, true]) {
    const svg = svgImage('assets/board.webp?part=5#sprite', legacy);
    fail(svg);
    fail(svg);
    flush();
    const expected = [[legacy ? 'xlink:href' : 'href', 'https://test.invalid/course/assets/board.webp?part=5&image-retry=1#sprite']];
    assert.deepEqual([...svg.attributes], expected);
    fail(svg);
    flush();
    assert.deepEqual([...svg.attributes], expected);
  }
});

test('SVG image waits for reconnection and leaves removed or replaced references alone', () => {
  const { fail, flush, win } = fixture();
  const original = 'assets/board.webp';
  const [ready, removed, changed] = Array.from({length:3}, () => svgImage(original));
  win.navigator.onLine = false;
  [ready, removed, changed].forEach(fail);
  flush();
  assert.equal(ready.getAttribute('href'), original);
  removed.isConnected = false;
  changed.setAttribute('href', 'assets/next.webp');
  win.navigator.onLine = true;
  win.dispatchEvent(new Event('online'));
  assert.equal(ready.getAttribute('href'), 'https://test.invalid/course/assets/board.webp?image-retry=1');
  assert.equal(removed.getAttribute('href'), original);
  assert.equal(changed.getAttribute('href'), 'assets/next.webp');
});

test('only embedded SVG image elements in the current site assets directory can be retried', () => {
  const { fail, flush } = fixture();
  for (const href of ['#local', 'data:,', '../assets/board.webp', 'https://example.org/assets/board.webp',
    'https://[', 'assets/board.webp?image-retry=0', '']) {
    const svg = svgImage(href);
    fail(svg);
    flush();
    assert.equal(svg.getAttribute('href'), href);
  }
  const other = svgImage('assets/board.webp');
  other.namespaceURI = 'http://www.w3.org/1999/xhtml';
  fail(other);
  flush();
  assert.equal(other.getAttribute('href'), 'assets/board.webp');
});

test('a stalled first-screen picture keeps its original URL until a replacement loads', () => {
  const baseURI = 'https://local.invalid/course/';
  const tasks = [];
  const probes = [];
  const win = Object.assign(new EventTarget(), {
    navigator: {onLine:true,connection:{saveData:true}},
    innerHeight: 740,
    MutationObserver: class { observe() {} },
    Image: class { constructor() { probes.push(this); } },
    clearTimeout: () => {},
    setTimeout: fn => tasks.push(fn),
  });
  function picture(name, top=5) {
    return {tagName:'IMG', complete:false, isConnected:true, naturalWidth:0,
      src:baseURI+'assets/'+name+'.webp', closest:()=>null,
      getBoundingClientRect:()=>({width:150,height:80,top,bottom:top+80})};
  }
  const images = [picture('below',800),picture('active'),picture('changed'),picture('extra')];
  const main = {querySelectorAll:()=>images};
  watchLocalImages({baseURI,defaultView:win,getElementById:()=>main,addEventListener() {}});
  tasks.shift()();
  assert.equal(probes.length,0);
  win.navigator.connection.saveData = false;
  win.dispatchEvent(new Event('online'));
  tasks.shift()();
  assert.equal(probes.length,2);
  assert.equal(probes[0].src,images[1].src+'?image-retry=1');
  images[2].src=baseURI+'assets/new-pose.webp';
  probes[0].onload();
  probes[1].onload();
  assert.equal(images[1].src,probes[0].src);
  assert.equal(images[2].src,baseURI+'assets/new-pose.webp');
});
