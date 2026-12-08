import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizedScreenPoint, screenDiagram, screenGridThousandths, worldDiagram } from '../src/components/spatial-diagrams.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { projectionCodingCase, projectionExerciseId } from '../src/tools/coding-lab-bridge.js';
import { spatialComputingPage } from '../src/pages/spatial-computing.js';
import {
  cameraCoordinates, compareProjectionDistances, decodeProjection, encodeProjection, normalizeProjection, orbitCamera, rotateVertex, screenProjection, spatialProjection, viewportPlane,
} from '../src/labs/spatial-projection.js';

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-10, String(actual) + ' ≠ ' + expected);
}

function nearVector(actual, expected) {
  actual.forEach((value, index) => near(value, expected[index]));
}

test('sequential right-handed rotations follow the displayed X → Y → Z order', () => {
  nearVector(rotateVertex([0, 1, 0], { x: 90, y: 0, z: 0 }), [0, 0, 1]);
  nearVector(rotateVertex([0, 0, 1], { x: 0, y: 90, z: 0 }), [1, 0, 0]);
  nearVector(rotateVertex([1, 0, 0], { x: 0, y: 0, z: 90 }), [0, 1, 0]);
  nearVector(rotateVertex([0, 1, 0], { x: 90, y: 90, z: 90 }), [0, 1, 0]);
  near(Math.hypot(...rotateVertex([1, 2, 3], { x: -55, y: 37, z: 71 })), Math.sqrt(14));
});

test('camera basis is orthonormal and looks at the origin at any supported angle', () => {
  const camera = orbitCamera(51, -32, 7);
  nearVector(cameraCoordinates([0, 0, 0], camera), [0, 0, 7]);
  nearVector(cameraCoordinates(camera.position, camera), [0, 0, 0]);
  const target = shift => camera.position.map((value, index) => value + shift[index]);
  nearVector(cameraCoordinates(target(camera.right), camera), [1, 0, 0]);
  nearVector(cameraCoordinates(target(camera.up), camera), [0, 1, 0]);
  nearVector(cameraCoordinates(target(camera.forward), camera), [0, 0, 1]);
  nearVector(orbitCamera(0, 0, 5).position, [0, -5, 0]);
});

test('perspective divides by vertex depth; orthographic preserves equal lateral size', () => {
  const view = { width: 420, height: 300, focalLength: 420, distance: 6 };
  assert.deepEqual(screenProjection([1, 0.5, 3], { ...view, mode: 'perspective' }), { x: 350, y: 80, scale: 140 });
  assert.deepEqual(screenProjection([1, 0.5, 6], { ...view, mode: 'perspective' }), { x: 280, y: 115, scale: 70 });
  assert.deepEqual(screenProjection([1, 0.5, 3], { ...view, mode: 'orthographic' }), { x: 280, y: 115, scale: 70 });
  assert.deepEqual(screenProjection([1, 0.5, 6], { ...view, mode: 'orthographic' }), { x: 280, y: 115, scale: 70 });
  assert.equal(screenProjection([0, 0, 0.1], view), null);
  assert.equal(screenProjection([0, 0, -3], view), null);
});

test('screen-distance prediction compares equal camera parameters, including the center and equal depths', () => {
  const scene = {
    config: { vertex: 0 }, view: { distance: 10, focalLength: 120 }, points: [{ id: 'A', camera: [3, 4, 5] }],
  };
  for (const [camera, perspective, orthographic, comparison] of [
    [[3, 4, 5], 120, 60, 1], [[3, 4, 20], 30, 60, -1], [[3, 4, 10], 60, 60, 0], [[0, 0, 8], 0, 0, 0],
  ]) {
    scene.points[0].camera = camera;
    assert.deepEqual(compareProjectionDistances(scene), { point: 'A', perspective, orthographic, comparison, depth: camera[2] });
  }
});

test('projection replay opens the selected stage and accepts links without a stage', () => {
  assert.match(spatialComputingPage('yaw=31&stage=screen'), /data-spatial-current="screen"/);
  assert.match(spatialComputingPage('yaw=31&stage=camera'), /data-spatial-camera-line>/);
  assert.match(spatialComputingPage('yaw=31&stage=missing'), /data-spatial-current="world"/);
  assert.match(spatialComputingPage('yaw=31'), /data-spatial-current="world"/);
});

test('displayed viewing-plane corners reach the corresponding pixel boundaries', () => {
  const camera = orbitCamera(37, 21, 6);
  const view = { width: 420, height: 300, focalLength: 420, distance: 6 };
  for (const mode of ['perspective', 'orthographic']) {
    for (const depth of [1, 2, 8]) {
      viewportPlane(camera, { ...view, mode }, depth).forEach((point, index) => {
        const screen = screenProjection(cameraCoordinates(point, camera), { ...view, mode });
        near(screen.x, [0, 420, 420, 0][index]);
        near(screen.y, [0, 0, 300, 300][index]);
      });
    }
  }
});

test('projection scenes keep physical vertices, surface topology, and labeled finite pixels aligned', () => {
  for (const [object, counts] of [['cube', [8, 12, 6]], ['pyramid', [5, 8, 5]]]) {
    const scene = spatialProjection({ object, vertex: 17, x: 130, y: 87, z: -125, yaw: 120, pitch: 72, distance: 3.5 });
    assert.deepEqual([scene.points.length, scene.edges.length, scene.faces.length], counts);
    assert.equal(scene.config.vertex, counts[0] - 1);
    assert.equal(new Set(scene.edges.map(edge => edge.join(':'))).size, counts[1]);
    assert.ok(scene.faces.flat().every(index => index >= 0 && index < scene.points.length));
    assert.equal(new Set(scene.points.map(point => point.id)).size, scene.points.length);
    assert.ok(scene.points.some(point => point.id === 'A'));
    for (const point of scene.points) {
      assert.ok(point.camera[2] > 0 && Number.isFinite(point.screen.x) && Number.isFinite(point.screen.y));
      near(Math.hypot(...point.local), Math.hypot(...point.world));
    }
  }
  const invalid = normalizeProjection({ object: '__proto__', x: Infinity, focal: 200, distance: 0, pitch: -200 });
  assert.deepEqual([invalid.object, invalid.x, invalid.focal, invalid.distance, invalid.pitch], ['cube', 0, 4.8, 3.5, -80]);
});

test('camera guides and grids remain finite when an observer moves inside their bounds', () => {
  for (const yaw of [-179, -90, -45, 0, 45, 90, 180]) {
    for (const pitch of [-70, 0, 70]) {
      for (const mode of ['perspective', 'orthographic']) {
        const scene = spatialProjection({ mode, distance: 12, yaw: -yaw, pitch });
        const drawing = worldDiagram(scene, { yaw, pitch, distance: 5, guide: true });
        assert.doesNotMatch(drawing + screenDiagram(scene), /NaN|Infinity/);
        assert.match(drawing, /class="sp-point sp-point-active"/);
      }
    }
  }
});

test('a shared projection recreates the model, camera and screen data and validates invalid link values', () => {
  const settings = { object: 'pyramid', mode: 'orthographic', x: -120, y: 18, z: 1e-7,
    yaw: 67, pitch: -24, focal: 3.9, distance: 4.2, vertex: 3 };
  assert.deepEqual(spatialProjection(decodeProjection(encodeProjection(settings))), spatialProjection(settings));
  const invalid = decodeProjection('object=__proto__&vertex=99&pitch=&focal=Infinity&distance=999&extra=123');
  assert.deepEqual(invalid, normalizeProjection({vertex: 99, distance: 999}));
});

test('projection exercise checks hand-calculated landing points against both live projection modes', () => {
  const exercise = codingExercises.find(({ id }) => id === projectionExerciseId);
  for (const { input:{ view, vertices }, expected } of exercise.cases) {
    assert.deepEqual(expected, vertices.map(({ id,camera }) => {
      const screen = screenProjection(camera, view);
      return { id, grid:screen ? normalizedScreenPoint(screen,view).map(screenGridThousandths) : null };
    }));
  }
  for (const value of [-1.0625, 1.0625]) assert.equal(screenGridThousandths(value),value<0?-1062:1063);
  for (const mode of ['perspective','orthographic']) {
    const encoded = encodeProjection({ mode, yaw:-32, pitch:21, z:49, vertex:6 });
    const scene = spatialProjection(decodeProjection(encoded));
    const { input, expected } = projectionCodingCase(encoded);
    assert.deepEqual(input.vertices.map(vertex => vertex.camera),scene.points.map(point => point.camera));
    const display = expected[scene.config.vertex].grid.map(value => (value/1000).toFixed(3)).join(', ');
    assert.ok(spatialComputingPage(encoded).includes('('+display+')'));
    assert.match(spatialComputingPage(encoded), /用当前参数写代码/u);
  }
});
