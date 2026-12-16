import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { graphStyles, shellPaths, visualPaths } from '../src/core/entry-styles.js';
import { codingCataloguePage } from '../src/pages/coding-catalogue.js';
import { readCodingCatalogue } from '../src/tools/coding-catalogue.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import { smallIllustratedIcon } from '../src/components/illustrated-icon.js';

test('entry styles preserve cascade anchors, fragment references and document-relative font URLs', async () => {
  const { styleSources } = await import('../assets/site-runtime/graph.js');
  const { default: visual } = await import('../assets/site-runtime/visual-styles.js');
  assert.deepEqual(Object.keys(styleSources).sort(), graphStyles.map(([path]) => path).sort());
  assert.deepEqual(Object.keys(visual).sort(), [...visualPaths].sort());
  for (const [,before] of graphStyles) if (before) assert.ok(shellPaths.includes(before), before);
  assert.match(styleSources['styles/computer-graph.css'], /url\(#fg-edge-arrow\)/);
  const boot = await readFile(new URL('../assets/site-runtime/boot.js', import.meta.url),'utf8');
  assert.ok(boot.includes('assets/fonts/NotoSerifSC-Home600.ttf'));
  assert.ok(!boot.includes('../../assets/fonts/'));
});

test('navigation and concept actions share one square tile per symbol', async () => {
  const names = ['home','lab','course','graph','practice','project','notes','code','research'];
  const art = await readFile(new URL('../assets/learning-icons/navigation.webp',import.meta.url));
  assert.equal(art.toString('ascii', 8,12), 'WEBP');
  const positions = new Set();
  for (const name of names) {
    const markup = smallIllustratedIcon(name);
    assert.match(markup, /src="assets\/learning-icons\/navigation\.webp"/);
    const [,position] = markup.match(/object-position:([\d.]+)%/);
    assert.ok(Number(position) >= 0 && Number(position) <= 100);
    positions.add(position);
  }
  assert.equal(positions.size,names.length);
  assert.match(smallIllustratedIcon('calendar'), /calendar\.webp/);
});

test('cold entries ship their first-screen styles and the shell contains the original navigation pictures',async()=>{
  for (const [name,path] of [['transfer','transfer'],['typing','typing-studio'],['project-gallery','project-workspaces']]) {
    const {styleSources}=await import('../assets/site-runtime/'+name+'.js');
    assert.ok(styleSources['styles/'+path+'.css'].length>0);
  }
  const boot=await readFile(new URL('../assets/site-runtime/boot.js', import.meta.url),'utf8');
  for (const file of ['learning-icons/navigation.webp','shiji-compass.webp']){
    const art=await readFile(new URL('../assets/'+file,import.meta.url));
    assert.ok(boot.includes(art.toString('base64')),file);
  }
  for (const file of ['visual-door-algorithms.webp','visual-door-spatial.webp','shiji-door-code.webp','home-milestones.webp']){
    const art=await readFile(new URL('../assets/'+file,import.meta.url));
    assert.ok(!boot.includes(art.toString('base64')),file);
  }
});

test('编程目录和代码区复用导航图带，系统与硬件沿用专属芯片图标', () => {
  const workspace = codingWorkspacePage('astar-reopen');
  for (const html of [codingCataloguePage(readCodingCatalogue([])), workspace]) {
    const icons = [...html.matchAll(/<img [^>]*src="assets\/learning-icons\/([^"]+)"[^>]*>/g)];
    assert.deepEqual([...new Set(icons.map(m => m[1]))].sort(), ['navigation.webp', 'systems.webp']);
    const positions = icons.filter(m => m[1] === 'navigation.webp')
      .map(m => m[0].match(/object-position:([\d.]+)%/)[1]);
    assert.ok(new Set(positions).size >= 5);
  }
  assert.match(workspace, /data-exercise-pose="think" loading="lazy"/);
});
