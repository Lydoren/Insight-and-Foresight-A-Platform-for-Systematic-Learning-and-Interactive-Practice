import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mountSiteLight } from '../src/components/site-light.js';

function setup() {
  const doc = new EventTarget();
  const viewport = new EventTarget();
  const root = new EventTarget();
  const media = new Map();
  const frames = new Map();
  const attributes = new Map();
  const properties = new Map();
  let inAppReduced = false;
  let observer;
  let request = 0;
  let removed = false;
  const layer = {
    style: { setProperty: (key, value) => properties.set(key, value) },
    setAttribute: (key, value) => attributes.set(key, value),
    toggleAttribute: (key, state) => state && attributes.set(key, ''),
    removeAttribute: key => attributes.delete(key),
    remove: () => { removed = true; },
  };
  const body = { classList: { contains: name => name === 'reduce-motion' && inAppReduced }, prepend: node => {
    assert.equal(node, layer);
  }};
  Object.assign(doc, { body, documentElement: root, defaultView: viewport, hidden: false, createElement: () => layer });
  Object.assign(viewport, {
    matchMedia(name) {
      const query = new EventTarget();
      query.matches = name.startsWith('(any-hover');
      media.set(name, query);
      return query;
    },
    requestAnimationFrame: callback => (frames.set(++request, callback), request),
    cancelAnimationFrame: id => frames.delete(id),
    MutationObserver: class {
      constructor(callback) { observer = callback; }
      observe(node, options) { assert.equal(node,body); assert.deepEqual(options.attributeFilter,['class']); }
      disconnect() { observer = null; }
    },
  });
  const stop = mountSiteLight(doc);
  const emit = (target, event, data = {}) => target.dispatchEvent(Object.assign(new Event(event), data));
  return {
    frames, properties, attributes, stop,
    pointer: (clientX=40, clientY=60, pointerType='mouse', type='pointermove') =>
      emit(doc,type,{clientX,clientY,pointerType}),
    draw() {
      const waiting = [...frames.values()];
      frames.clear();
      waiting.forEach(task => task());
    },
    setHidden(hidden) { doc.hidden = hidden; emit(doc,'visibilitychange'); },
    setReduce(enabled) { inAppReduced = enabled; observer(); },
    setMedia(name, matches) { const query = media.get(name); query.matches = matches; emit(query,'change'); },
    leave: () => emit(root,'pointerleave'),
    cancel: () => emit(doc,'pointercancel'),
    navigate: () => emit(viewport,'hashchange'),
    blur: () => emit(viewport,'blur'),
    removed: () => removed,
  };
}

const active = 'data-site-light-active';

test('全站背景流光只提交同一帧最后一个鼠标位置', () => {
  const site = setup();
  assert.equal(site.attributes.get('aria-hidden'),'true');
  site.pointer(100,200);
  site.pointer(310,420);
  assert.equal(site.frames.size,1);
  assert.equal(site.attributes.has(active),false);
  site.draw();
  assert.equal(site.attributes.has(active),true);
  assert.equal(site.properties.get('--site-light-x'),'310px');
  assert.equal(site.properties.get('--site-light-y'),'420px');
  site.stop();
});

test('触控、切页、失去焦点、离开窗体或取消指针时熄灭并撤销待画帧', () => {
  const site = setup();
  for(const clear of [site.leave,site.navigate,site.blur,site.cancel,()=>site.pointer(160,250,'touch','pointerdown')]){
    site.pointer();
    site.draw();
    assert.equal(site.attributes.has(active),true);
    site.pointer(40,105);
    clear();
    assert.equal(site.attributes.has(active),false);
    assert.equal(site.frames.size,0);
  }
  site.pointer(160,230,'pen');
  assert.equal(site.frames.size,0);
  site.stop();
});

test('减少动效、高对比、无鼠标和隐藏页立即禁用，恢复后等待新鼠标动作', () => {
  const site = setup();
  const prefs = [site.setReduce,site.setHidden,
    enabled=>site.setMedia('(prefers-reduced-motion: reduce)',enabled),
    enabled=>site.setMedia('(forced-colors: active)',enabled),
    enabled=>site.setMedia('(any-hover: hover) and (any-pointer: fine)',!enabled)];
  for(const set of prefs){
    site.pointer();
    site.draw();
    site.pointer(60,105);
    assert.equal(site.attributes.has(active),true);
    assert.equal(site.frames.size,1);
    set(true);
    site.pointer(70,80);
    assert.equal(site.frames.size,0);
    assert.equal(site.attributes.has(active),false);
    set(false);
    assert.equal(site.attributes.has(active),false);
  }
  site.stop();
  assert.equal(site.removed(),true);
  site.pointer();
  assert.equal(site.frames.size,0);
});
