import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultResizeOptions, maxImageSide, resizeBatch, resizeGeometry } from '../src/tools/image-resize.js';

test('同一张横图可以左右对齐裁切，竖图用纵向焦点对齐', () => {
  const base = { ...defaultResizeOptions, width: 2, height: 2 };
  const left = resizeGeometry(6, 4, { ...base, focusX: 0 });
  const right = resizeGeometry(6, 4, { ...base, focusX: 1 });
  assert.deepEqual(left, { source: [0, 0, 4, 4], destination: [0, 0, 2, 2] });
  assert.deepEqual(right, { source: [2, 0, 4, 4], destination: [0, 0, 2, 2] });
  assert.deepEqual(resizeGeometry(3, 8, { ...base, focusY: 1 }).source, [0, 5, 3, 3]);
});

test('留边居中保留比例，拉伸使用整张原图铺满画布', () => {
  const params = { ...defaultResizeOptions, width: 4, height: 4 };
  assert.deepEqual(resizeGeometry(8, 4, { ...params, mode: 'contain' }),
    { source: [0, 0, 8, 4], destination: [0, 1, 4, 2] });
  assert.deepEqual(resizeGeometry(8, 4, { ...params, mode: 'stretch' }),
    { source: [0, 0, 8, 4], destination: [0, 0, 4, 4] });
  for (const width of [0, 0.25, Infinity, maxImageSide + 1]) {
    assert.equal(resizeGeometry(8, 4, { ...params, width }), null);
  }
  assert.equal(resizeGeometry(8, 4, { ...params, focusX: -0.1 }), null);
});

test('批量交付按文件尺寸去重并保留不同方向', () => {
  assert.deepEqual(resizeBatch(['square', 'wide', 'portrait', 'current'], defaultResizeOptions), [
    { width: 640, height: 640, filename: 'image-640x640.png' },
    { width: 960, height: 540, filename: 'image-960x540.png' },
    { width: 540, height: 960, filename: 'image-540x960.png' },
  ]);
  assert.equal(resizeBatch(['square', 'current'], { ...defaultResizeOptions, width: 0 }).length, 1);
});
