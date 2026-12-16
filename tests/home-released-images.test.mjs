import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import test from 'node:test';
import { computerHomeMarkup } from '../src/pages/computer-home.js';

function homeImages(markup) {
  return new Map([...markup.matchAll(/<img\b[^>]*\bsrc="(assets\/[^"]+)"[^>]*>/gu)]
    .map(([element, file]) => [file, element]));
}

test('首页进阶实践使用实际发布的插画和原有目的地', async () => {
  const markup = computerHomeMarkup();
  const artwork = [
    ['algorithm', '#/computer-visual/series/algorithms', 'visual-door-algorithms.webp'],
    ['spatial', '#/spatial-computing', 'visual-door-spatial.webp'],
    ['code', '#/code/catalogue', 'shiji-door-code.webp'],
    ['research', '#/computer-visual/catalogue/research', 'learning-icons/home-research.webp'],
  ];
  for (const [id, href, file] of artwork) {
    const card = markup.match(new RegExp('<a class="cs-home-entry cs-home-entry-' + id + '"[^>]*>.*?</a>', 'u'))?.[0];
    assert.ok(card?.includes('href="' + href + '"'), id);
    assert.ok(card.includes('src="assets/' + file + '"'), id);
  }
  for (const file of homeImages(markup).keys()) {
    const slash = file.lastIndexOf('/');
    const directory = new URL('../' + file.slice(0, slash + 1), import.meta.url);
    assert.ok((await readdir(directory)).includes(file.slice(slash + 1)), '发布路径及大小写需匹配 ' + file);
  }
});

test('首页主图队列优先并延迟加载后续插画', () => {
  const images = homeImages(computerHomeMarkup());
  const hero = images.get('assets/shiji-home-dome.webp');
  assert.match(hero, /fetchpriority="high"/u);
  assert.doesNotMatch(hero, /loading="lazy"/u);
  assert.doesNotMatch(images.get('assets/home-milestones.webp'), /loading="lazy"/u);
  for (const [file, image] of images) {
    if (file === 'assets/shiji-home-dome.webp' || file === 'assets/home-milestones.webp') continue;
    assert.match(image, /loading="lazy"/u, file);
    assert.match(image, /decoding="async"/u, file);
    assert.match(image, /fetchpriority="low"/u, file);
  }
});
