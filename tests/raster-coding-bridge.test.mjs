import test from 'node:test';
import assert from 'node:assert/strict';
import { triangleRaster } from '../src/labs/bench-triangle-raster.js';
import {
  rasterCoverageExerciseId, rasterCodingCase, rasterCodingHref, readRasterReplay,
} from '../src/tools/raster-coding-bridge.js';

const rules = ['top-left', 'inclusive', 'inside'];
const tokenOf = href => href.split('/').at(-1);

test('像素核对使用全部八行，返回实验恢复扫描行、探针列和边规则', () => {
  assert.equal(rasterCoverageExerciseId, 'raster-coverage-audit');
  const parameters = { side: 4, edgeRule: 'inside', probeColumn: 3 };
  const link = rasterCodingHref(parameters, 2);
  assert.equal(link, '#/code/raster-coverage-audit/trace/4.inside.3.2');
  const snapshot = rasterCodingCase(tokenOf(link));
  assert.equal(snapshot.replay.href, '#/experiments/triangleRaster/replay/4.inside.3.2');
  assert.deepEqual(readRasterReplay(tokenOf(snapshot.replay.href)), { parameters, step: 2 });
  assert.match(snapshot.note, /全部 8 行.*扫描行和探针列/u);

  assert.deepEqual(snapshot.input, rasterCodingCase('4.inside.7.8').input);
  assert.deepEqual(snapshot.expected, { shared: 12, missing: 4, extra: 0, repeated: 0, union: 16 });
  assert.equal(triangleRaster(parameters, 2).probe.point[0], 3.5);
  assert.notEqual(triangleRaster(parameters, 2).covered, snapshot.expected.shared);
});

test('参照来自原方形，实际覆盖区分共享边重绘、漏画和外部背景', () => {
  for (let side = 2; side <= 6; side++) {
    for (const rule of rules) {
      const token = [side, rule, 2, 0].join('.');
      const snapshot = rasterCodingCase(token);
      const result = triangleRaster({ side, probeColumn: 2, edgeRule: rule }, 8);
      const { reference, hits } = snapshot.input;
      assert.equal(reference.length, 64);
      assert.equal(hits.length, 64);
      assert.deepEqual(snapshot.expected, {
        shared: result.covered, missing: result.missed, extra: 0, repeated: result.overlap, union: side * side,
      });
      for (let row = 0; row < 8; row++) {
        for (let column = 0; column < 8; column++) {
          const index = row * 8 + column;
          const within = row >= 1 && row <= side && column >= 1 && column <= side;
          const sharedEdge = row + column === side + 1;
          const expectedHits = !within || (sharedEdge && rule === 'inside') ? 0
            : sharedEdge && rule === 'inclusive' ? 2 : 1;
          assert.equal(reference[index], Number(within), token + ' 参照格 ' + index);
          assert.equal(hits[index], expectedHits, token + ' 归属格 ' + index);
        }
      }
    }
  }
});

test('扫描的首尾帧与探针边界可回放，拒绝非规范与超范围的书签', () => {
  for (const side of [2, 6]) {
    for (const edgeRule of rules) {
      for (const probeColumn of [0, 7]) {
        for (let step = 0; step <= 8; step++) {
          const parameters = { side, edgeRule, probeColumn };
          assert.deepEqual(readRasterReplay(tokenOf(rasterCodingHref(parameters, step))), { parameters, step });
        }
      }
    }
  }

  for (const token of [
    undefined, ['4.top-left.2.2'], '', '04.top-left.2.2', '7.top-left.2.2', '4.strict.2.2',
    '4.top-left.-1.2', '4.top-left.8.2', '4.top-left.2.9', '4.top-left.2.02', '4.top-left.2.2\n',
    '4.top-left.2.2/extra', '4%2etop-left.2.2',
  ]) {
    assert.equal(readRasterReplay(token), null);
    assert.equal(rasterCodingCase(token), null);
  }
  const good = { side: 4, edgeRule: 'top-left', probeColumn: 2 };
  assert.equal(rasterCodingHref(null, 0), null);
  assert.equal(rasterCodingHref(good, 8.5), null);
  assert.equal(rasterCodingHref({ ...good, side: '4' }, 0), null);
  assert.equal(rasterCodingHref({ ...good, probeColumn: 8 }, 0), null);
  assert.equal(rasterCodingHref({ ...good, edgeRule: '__proto__' }, 0), null);
});
