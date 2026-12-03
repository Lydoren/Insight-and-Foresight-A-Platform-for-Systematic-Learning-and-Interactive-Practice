import { cameraCoordinates, screenProjection } from './spatial-projection.js';

const camera = {
  position: [0, 0, -2],
  right: [1, 0, 0],
  up: [0, 1, 0],
  forward: [0, 0, 1],
};
const view = { mode: 'perspective', focalLength: 2, width: 0, height: 0 };
const near = 1;
const far = 10;

function point(vertex) {
  const atCamera = cameraCoordinates(vertex, camera);
  const depth = atCamera[2];
  const image = depth >= near && depth <= far ? screenProjection(atCamera, view) : null;
  return {
    model: vertex,
    camera: atCamera,
    plane: image ? [image.x, -image.y] : null,
  };
}

export function projectionLessonModel() {
  const a = point([2, 1, 2]);
  const b = point([4, 2, 6]);
  const moved = point([a.model[0], a.model[1], b.model[2]]);
  return {
    a, b, moved, near, far,
    focal: view.focalLength,
    overlap: a.plane.every((value, index) => value === b.plane[index]),
    checkChoices: [a.plane, moved.plane, a.camera.slice(0, 2)],
  };
}
