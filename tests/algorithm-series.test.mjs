import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { visualExperimentSeries, visualSeriesHref } from '../src/content/visual-experiment-series.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { courses } from '../src/content/index.js';
import { visualExperimentSeriesPage } from '../src/pages/visual-experiment-series.js';
import { prepareVisualSeriesEntry } from '../src/pages/visual-series-entry.js';
import { traceLinks } from '../src/components/trace-navigation.js';
import { visualSeriesLocation, visualSeriesReturnLink } from '../src/components/visual-series-return.js';

const {steps, catalogue} = visualExperimentSeries.algorithms;
const base = visualSeriesHref('algorithms');

test('seven ordered steps provide direct resources with one shared banner and inline illustrations',async()=>{
  const html = visualExperimentSeriesPage('algorithms');
  assert.equal(prepareVisualSeriesEntry(['computer-visual','series','algorithms']).html,html);
  assert.deepEqual([...html.matchAll(/<img src="([^"]+)"/gu)].map(m=>m[1]),['assets/discovery-algorithms.webp']);
  await access(new URL('../assets/discovery-algorithms.webp',import.meta.url));
  assert.match(html,/<h1>算法可视化<\/h1>/u);
  assert.ok(html.indexOf('data-series-index') < html.indexOf('data-series-step'));
  assert.ok(html.includes('href="' + catalogue + '"'));
  const order = ['search','sort','traversal','dependencies','weighted','astar','knapsack'];
  assert.deepEqual(steps.map(item=>item.id),order);
  assert.deepEqual([...html.matchAll(/data-series-jump="([^"]+)"/gu)].map(m=>m[1]),order);
  const cards = [...html.matchAll(/<li data-series-step="([^"]+)"[^>]*>(.*?)<\/li>/gsu)];
  assert.deepEqual(cards.map(m=>m[1]),order);
  for (const [i,step] of steps.entries()) {
    const body = cards[i][2];
    assert.ok(html.includes('aria-controls="series-step-' + step.id + '"'));
    assert.ok(body.includes('id="series-step-' + step.id + '"'));
    assert.ok(body.includes('<svg class="va-art"'));
    for (const key of ['lesson','code','experiment']) assert.ok(body.includes('data-series-' + key + ' href="' + step[key] + '"'),step.id+' '+key);
    const [, , course, chapter] = step.lesson.split('/');
    assert.ok(courses.find(item=>item.id===course)?.chapters.some(item=>item.id===chapter));
    assert.ok(codingExercises.some(item=>'#/code/'+item.id===step.code));
    assert.equal(visualSeriesLocation(step.experiment).href,base+'/'+step.id);
    const selected = visualExperimentSeriesPage('algorithms',step.id);
    assert.equal((selected.match(/aria-current="location"/gu)??[]).length,1);
    assert.match(selected,new RegExp('data-series-jump="'+step.id+'"[^>]*aria-current="location"'));
  }
  assert.equal(steps.find(step=>step.id==='astar').code,'#/code/astar-reopen');
});

test('original experiments and alternative comparison workbenches all return to their owning step',()=>{
  for (const [id,original,mode] of [
    ['weighted','#/computer-visual/traversal/weighted','path'],
    ['knapsack','#/experiments/knapsack/from/n-cs-algorithm-design-knapsack-table','knapsack'],
  ]) {
    const step=steps.find(item=>item.id===id);
    assert.equal(step.experiment,original);
    assert.equal(step.comparison,'#/algorithm-workbench/'+mode);
    assert.ok(visualExperimentSeriesPage('algorithms').includes('data-series-comparison href="'+step.comparison+'"'));
    for (const href of [original,step.comparison,step.comparison+'/replay-token']) {
      const info=visualSeriesLocation(href);
      assert.equal(info.section,base);
      assert.equal(info.href,base+'/'+id);
      assert.ok(visualSeriesReturnLink(href).includes('href="'+base+'/'+id+'"'));
    }
    assert.ok(traceLinks(mode).includes('href="'+base+'/'+id+'"'));
  }
  assert.equal(visualSeriesLocation('#/algorithm-workbench/unknown'),undefined);
  assert.equal(visualSeriesReturnLink(undefined),'');
  assert.ok(traceLinks('astar').includes('href="'+base+'/astar"'));
});

test('compact system tabs retain full names for assistive technology',()=>{
  const html=visualExperimentSeriesPage('systems');
  for (const step of visualExperimentSeries.systems.steps) {
    assert.ok(step.indexTitle.length<=4);
    assert.ok(html.includes('aria-label="'+step.title+'"'));
    assert.ok(html.includes('aria-controls="series-step-'+step.id+'"'));
    assert.ok(html.includes('data-series-step="'+step.id+'"'));
  }
});
