import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mountNavigationLight } from '../src/components/site-navigation.js';

function fixture() {
  const listeners = new Map();
  const frames = new Map();
  const appearance = new Map();
  const attributes = new Set();
  const bodyClasses = new Set();
  let serial = 0;
  const mediaQueries = new Map();
  const viewport = {
    matchMedia(name) {
      const listeners = [];
      const media = {
        matches:name.startsWith('(any-hover'),
        addEventListener:(_type, cb) => listeners.push(cb),
        set(match) { this.matches=match; listeners.forEach(fn=>fn()); },
      };
      mediaQueries.set(name,media);
      return media;
    },
    requestAnimationFrame(cb) { frames.set(++serial,cb); return serial; },
    cancelAnimationFrame(id) { frames.delete(id); },
  };
  const nav = {
    ownerDocument:{defaultView:viewport,body:{classList:{contains:name=>bodyClasses.has(name)}}},
    getBoundingClientRect:()=>({width:400,height:50,left:50,right:450,top:10,bottom:60}),
    style:{setProperty:(name,value)=>appearance.set(name,value)},
    toggleAttribute:(name,state)=>state&&attributes.add(name),
    removeAttribute:name=>attributes.delete(name),
    addEventListener:(type,fn)=>listeners.set(type,fn),
  };
  mountNavigationLight(nav);
  return {
    frames,appearance,attributes,mediaQueries,bodyClasses,
    pointer:(clientX,clientY,pointerType='mouse')=>listeners.get('pointermove')({clientX,clientY,pointerType}),
    leave:()=>listeners.get('pointerleave')(),
    paint() { const ready=[...frames.values()]; frames.clear(); ready.forEach(fn=>fn()); },
  };
}

test('流光合并同一帧的鼠标移动，使用导航上的最新局部坐标',()=>{
  const nav=fixture();
  nav.pointer(67,23);
  nav.pointer(177,30);
  assert.equal(nav.frames.size,1);
  nav.paint();
  assert.equal(nav.appearance.get('--nav-light-x'),'127.0px');
  assert.equal(nav.appearance.get('--nav-light-y'),'20.0px');
  assert.ok(nav.attributes.has('data-nav-glow'));
  nav.pointer(300,45);
  nav.leave();
  assert.equal(nav.frames.size,0);
  assert.equal(nav.attributes.has('data-nav-glow'),false);
});

test('触屏、导航外和减少动态效果时保持静态，切换设置会取消待绘制效果',()=>{
  const nav=fixture();
  nav.pointer(100,35,'touch');
  assert.equal(nav.frames.size,0);
  nav.pointer(600,30);
  nav.paint();
  assert.equal(nav.attributes.has('data-nav-glow'),false);
  nav.pointer(100,35);
  nav.paint();
  nav.pointer(110,40);
  nav.mediaQueries.get('(prefers-reduced-motion: reduce)').set(true);
  nav.pointer(130,30);
  assert.equal(nav.frames.size,0);
  assert.equal(nav.attributes.has('data-nav-glow'),false);
  nav.mediaQueries.get('(prefers-reduced-motion: reduce)').set(false);
  nav.pointer(100,35);
  nav.bodyClasses.add('reduce-motion');
  nav.paint();
  assert.equal(nav.attributes.has('data-nav-glow'),false);
  nav.pointer(100,35);
  assert.equal(nav.frames.size,0);
  nav.bodyClasses.delete('reduce-motion');
  nav.mediaQueries.get('(forced-colors: active)').set(true);
  nav.pointer(100,35);
  assert.equal(nav.frames.size,0);
});
