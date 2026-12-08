import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spatialPreviewFrame as frame, spatialPreviewStages } from '../src/tools/spatial-series-preview.js';
import { visualExperimentSeries } from '../src/content/visual-experiment-series.js';
import { spatialExperimentSeriesPage } from '../src/pages/spatial-experiment-series.js';
import { visualSeriesReturnLink } from '../src/components/visual-series-return.js';

test('the same scene changes coverage at projection, clipping and sampling stages', () => {
  const perspective=frame('projection',0);
  const orthographic=frame('projection',1);
  assert.deepEqual(perspective.vertices,orthographic.vertices);
  assert.equal(perspective.covered,33);
  assert.equal(orthographic.covered,31);
  assert.equal(frame('clipping',3).kept.length,4);
  assert.equal(frame('clipping',5).covered,0);
  assert.equal(frame('raster',0).covered,21);
  assert.equal(frame('raster',1).covered,20);
});

test('depth selection, texture correction and brightness preserve the pixel under inspection', () => {
  const pixel=117;
  const backgroundCloser=frame('depth',2).cells[pixel];
  const foregroundCloser=frame('depth',7).cells[pixel];
  assert.deepEqual(backgroundCloser.point,foregroundCloser.point);
  assert.equal(backgroundCloser.winner.face,'amber');
  assert.equal(foregroundCloser.winner.face,'teal');
  const corrected=frame('texture',0).cells[pixel];
  const screenLinear=frame('texture',1).cells[pixel];
  assert.equal(corrected.winner.depth,screenLinear.winner.depth);
  assert.deepEqual(corrected.winner.texel,[2,1]);
  assert.deepEqual(screenLinear.winner.texel,[3,1]);
  assert.notDeepEqual(corrected.winner.color,screenLinear.winner.color);
  assert.deepEqual(frame('lighting',90).cells[pixel].winner.color,[0,0,0]);
  assert.equal(frame('lighting',0).covered,frame('lighting',90).covered);
});

test('spatial series exposes each stage, the texture return path, and the independent project', () => {
  const { steps }=visualExperimentSeries.spatial;
  assert.deepEqual(steps.map(({id})=>id),spatialPreviewStages.map(({id})=>id));
  const rendered=spatialExperimentSeriesPage(visualExperimentSeries.spatial);
  for (const step of steps) assert.ok(rendered.includes('href="'+step.experiment+'"'));
  assert.match(rendered, /href="#\/computer-studio\/project\/render-stage"/u);
  const anchored=spatialExperimentSeriesPage(visualExperimentSeries.spatial,'texture');
  assert.match(anchored,/data-ss-initial="texture"/u);
  assert.match(anchored,/data-ss-stage="texture" aria-pressed="true"/u);
  assert.match(visualSeriesReturnLink(steps[5].experiment), /#\/computer-visual\/series\/spatial\/texture/u);
});
