import assert from 'node:assert/strict';
import test from 'node:test';
import { projectionLessonModel } from '../src/labs/projection-lesson.js';

test('课程的两个点共享投影射线而深度不同', () => {
  const model = projectionLessonModel();
  assert.deepEqual(model.a.camera, [2, 1, 4]);
  assert.deepEqual(model.b.camera, [4, 2, 8]);
  assert.deepEqual(model.a.plane, [1, 0.5]);
  assert.deepEqual(model.b.plane, model.a.plane);
  assert.equal(model.overlap, true);
  assert.equal(model.focal, 2);
});

test('独立检查只移动 A 的深度，投影各分量减半', () => {
  const { a, moved, checkChoices } = projectionLessonModel();
  assert.deepEqual(moved.camera, [2, 1, 8]);
  assert.deepEqual(moved.camera.slice(0, 2), a.camera.slice(0, 2));
  assert.deepEqual(moved.plane, [0.5, 0.25]);
  assert.deepEqual(checkChoices, [[1, 0.5], [0.5, 0.25], [2, 1]]);
});
