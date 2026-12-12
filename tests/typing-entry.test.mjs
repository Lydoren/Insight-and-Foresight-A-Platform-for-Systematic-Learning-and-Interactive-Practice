import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { typingDrills } from '../src/tools/computer-studio.js';
import { prepareTypingEntry } from '../src/pages/typing-entry.js';
import { computerHomeMarkup } from '../src/pages/computer-home.js';

test('键盘直达链接逐项打开目标练习，错误链接不悄悄改到第一练', () => {
  const home = computerHomeMarkup();
  assert.ok(home.indexOf('class="cs-home-typing"') > 0);
  assert.ok(home.indexOf('class="cs-home-typing"') < home.indexOf('class="cs-home-actions"'));
  for (const drill of typingDrills) {
    const page = prepareTypingEntry(['computer-studio', 'typing', drill.id]);
    assert.equal(page.section, 'computer');
    assert.ok(page.html.includes('data-ty-initial="' + drill.id + '"'));
    assert.ok(page.html.includes('<option value="' + drill.id + '" selected>'));
    assert.equal(page.html.match(/data-studio-drill="/gu).length, typingDrills.length);
    assert.equal(page.html.match(/aria-pressed="true"/gu).length, 1);
    assert.equal(page.html.match(/<optgroup /gu).length, 4);
  }
  for (const route of ['computer-studio/project','computer-studio/typing/bogus','computer-studio/typing/home-keys/extra']) {
    assert.equal(prepareTypingEntry(route.split('/')), null);
  }
});

test('首屏入口与预加载使用同一版本，键盘及项目列表不打入完整应用', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const boot = [...html.matchAll(/assets\/site-runtime\/boot\.js\?v=([a-f0-9]{16})/gu)].map(match => match[1]);
  assert.equal(boot.length, 2);
  assert.equal(boot[0], boot[1]);
  for (const [name, limit] of [['boot', 245000], ['typing', 55000], ['project-gallery', 33000]]) {
    const info = await stat(new URL('../assets/site-runtime/' + name + '.js', import.meta.url));
    assert.ok(info.size < limit, name + ' bundle unexpectedly large, check content imports');
  }
});
