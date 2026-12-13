import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { catalogueTiles, observeCatalogueCovers } from '../src/components/catalogue-covers.js';
import { courseArt } from '../src/components/course-art.js';
import { courseCatalogueEntries } from '../src/content/course-catalogue-data.js';
import { courseCataloguePage } from '../src/pages/course-catalogue.js';

test('课程总览初始标记保留方向图标和入口，不提前插入大型图板', () => {
  const html = courseCataloguePage();
  assert.match(html, /<img class="exercise-sticker cc-hero-mascot"[^>]*loading="lazy"/);
  assert.equal((html.match(/data-cc-art="/g) ?? []).length, 9);
  assert.match(html, /data-cc-art="math-basics"><img class="illustrated-icon/);
  assert.doesNotMatch(html, /assets\/course-[\w-]+-board\.|assets\/shiji-stickers\/(typing|retry)\.webp/);
  assert.match(html, /href="#\/learn\/math-basics\//);
});

test('图带覆盖现有整图课程及计算机入门，各缩略图位置完整且不重复', async () => {
  const expected = new Set(['cs-computer-use']);
  for (const { course } of courseCatalogueEntries) {
    if (/-board\.(webp|jpg)/.test(courseArt(course.id))) expected.add(course.id);
  }
  assert.deepEqual(new Set(catalogueTiles.keys()), expected);
  const strips = new Map();
  for (const { file, position } of catalogueTiles.values()) {
    if (!strips.has(file)) strips.set(file, []);
    strips.get(file).push(position);
  }
  for (const [file, positions] of strips) {
    const bytes = await readFile(new URL('../assets/' + file, import.meta.url));
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8X');
    const width = 1 + bytes.readUIntLE(24, 3);
    const height = 1 + bytes.readUIntLE(27, 3);
    assert.equal(width, height * positions.length, file);
    assert.deepEqual(positions, positions.map((_, i) => 100 * i / (positions.length - 1)), file);
  }
});

test('卡片接近视口才取图，切页和离开后旧通知不会触发新请求', () => {
  let notify;
  class Observer {
    constructor(callback) { notify = callback; }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  const doc = { defaultView:{ IntersectionObserver:Observer }, createElement:() => ({style:{},addEventListener(){}}) };
  const images = [];
  const cover = id => ({ ownerDocument:doc, dataset:{ccArt:id}, append:image=>images.push(image) });
  const first = cover('math-basics');
  const second = cover('cs-os');
  let current = first;
  const cards = { ownerDocument:doc, querySelectorAll:() => [current], contains:item=>item === current };
  const controller = new AbortController();
  const observe = observeCatalogueCovers(cards, controller.signal);
  observe();
  notify([{target:first, isIntersecting:false}]);
  assert.equal(images.length, 0);
  notify([{target:first, isIntersecting:true}]);
  assert.equal(images[0].src, 'assets/course-tiles-foundation.webp');
  current = second;
  observe();
  notify([{target:first, isIntersecting:true}]);
  controller.abort();
  notify([{target:second, isIntersecting:true}]);
  assert.equal(images.length, 1);
});
