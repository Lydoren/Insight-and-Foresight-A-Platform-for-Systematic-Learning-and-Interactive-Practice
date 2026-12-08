import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculusModes, calculusPreview } from '../src/tools/calculus-preview.js';
import { calculusDirectionPreview } from '../src/pages/calculus-direction-preview.js';

test('secant slopes approach the tangent and the linear approximation has the square of the gap as error', () => {
  const large=calculusPreview('slope',1,1.5);
  const small=calculusPreview('slope',1,.25);
  assert.deepEqual([large.secant,large.tangent,small.secant,small.tangent],[3.5,2,2.25,2]);
  const approximation=calculusPreview('approximation',-2,.5);
  assert.deepEqual([approximation.actual,approximation.linear,approximation.error],[2.25,2,.25]);
});

test('changing the resolution preserves the exact integral and lowers midpoint error', () => {
  const low=calculusPreview('integral',1,4);
  const high=calculusPreview('integral',1,12);
  assert.equal(low.exact,4.875);
  assert.equal(high.exact,low.exact);
  assert.equal(high.rectangles.length,12);
  assert.ok(high.estimate>low.estimate && high.error<low.error);
});

test('the same gradient can lower or raise the exact objective when the step changes', () => {
  const short=calculusPreview('gradient',1,.125);
  const long=calculusPreview('gradient',1,.5);
  assert.deepEqual(short.gradient,[1,8]);
  assert.deepEqual(short.next,[.875,0]);
  assert.equal(short.before,4.5);
  assert.equal(short.after,.3828125);
  assert.equal(long.before,short.before);
  assert.equal(long.after,36.125);
});

test('the four illustrated controls share a focusable panel and the independent project is reachable from it', () => {
  const markup=calculusDirectionPreview();
  for (const mode of calculusModes) {
    assert.ok(markup.includes('data-calc-mode="'+mode.id+'" aria-controls="calc-preview-panel"'));
    assert.ok(markup.includes('assets/calculus-'+mode.id+'.webp'));
  }
  assert.match(markup, /href="#\/computer-studio\/project\/prediction"/u);
  assert.match(markup, /href="#\/computer\/path\/prediction-training"/u);
});
