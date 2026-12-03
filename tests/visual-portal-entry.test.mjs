import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { computerVisualPage } from '../src/pages/computer-visual.js';

test('the first lab navigation links directly to four thematic workspaces', async()=>{
  const markup=computerVisualPage();
  const nav=markup.match(/<nav class="cv-launches"[^>]*>(.*?)<\/nav>/su)?.[1];
  assert.ok(nav);
  assert.ok(markup.indexOf('cv-launches')<markup.indexOf('cv-directory-layout'));
  for(const [id,title,href] of [
    ['algorithms','算法可视化','#/computer-visual/series/algorithms'],
    ['spatial','二维／三维空间','#/computer-visual/series/spatial'],
    ['systems','系统与硬件','#/computer-visual/catalogue/systems'],
    ['rules','规则推理','#/experiments/ruleInference'],
  ]) {
    assert.ok(nav.includes('href="'+href+'" class="cv-launch cv-launch-'+id+'"'));
    assert.ok(nav.replaceAll('<wbr>','').includes('id="cv-launch-'+id+'">'+title+'</strong>'));
    assert.ok(nav.includes('aria-labelledby="cv-launch-'+id+'"'));
    await access(new URL('../assets/visual-portal-'+id+'.webp',import.meta.url));
  }
  assert.match(markup,/data-cv-jump>.*开始图搜索/u);
  assert.match(markup,/href="#\/computer-visual\/catalogue"[^>]*>.*浏览实验目录/u);
  assert.match(markup,/data-cv-featured-jump/u);
  assert.ok(markup.includes('assets/visual-portal-hero-mobile.webp'));
});

test('standalone catalogue selects its deep-linked topic without rendering featured players',()=>{
  const markup=computerVisualPage({catalogue:true,topic:'systems'});
  assert.match(markup,/<h1>实验目录<\/h1>/u);
  assert.match(markup,/data-cv-topic="systems" aria-pressed="true"/u);
  assert.match(markup,/data-cv-lab="cacheAddress"/u);
  assert.doesNotMatch(markup,/data-cv-lab="binary"|data-traversal/u);
});
