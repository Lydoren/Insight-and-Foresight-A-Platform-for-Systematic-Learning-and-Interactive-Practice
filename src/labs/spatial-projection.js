const vertices = {
  cube: [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ],
  pyramid: [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [0, 0, 1.25],
  ],
};

const faces = {
  cube: [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7]],
  pyramid: [[0, 3, 2, 1], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
};
const labels = { cube: ['G', 'D', 'F', 'H', 'E', 'B', 'A', 'C'], pyramid: ['E', 'D', 'B', 'C', 'A'] };

export const projectionStages = Object.freeze(['world', 'camera', 'projection', 'screen']);
export function adjacentProjectionStep(step, direction) {
  const index = projectionStages.indexOf(step);
  return projectionStages[index + Math.sign(direction)] ?? projectionStages[index] ?? 'world';
}

export const defaultProjection = Object.freeze({
  object: 'cube',
  mode: 'perspective',
  x: 0,
  y: 0,
  z: 0,
  yaw: 45,
  pitch: 20,
  distance: 6,
  focal: 3.5,
  vertex: 6,
});

function bounded(value, fallback, min, max) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

export function normalizeProjection(settings = {}) {
  const object = typeof settings.object === 'string' && Object.hasOwn(vertices, settings.object) ? settings.object : defaultProjection.object;
  return {
    object,
    mode: settings.mode === 'orthographic' ? 'orthographic' : 'perspective',
    x: bounded(settings.x, defaultProjection.x, -180, 180),
    y: bounded(settings.y, defaultProjection.y, -180, 180),
    z: bounded(settings.z, defaultProjection.z, -180, 180),
    yaw: bounded(settings.yaw, defaultProjection.yaw, -180, 180),
    pitch: bounded(settings.pitch, defaultProjection.pitch, -80, 80),
    distance: bounded(settings.distance, defaultProjection.distance, 3.5, 12),
    focal: bounded(settings.focal, defaultProjection.focal, 1.4, 4.8),
    vertex: Math.round(bounded(settings.vertex, Math.min(defaultProjection.vertex, vertices[object].length - 1), 0, vertices[object].length - 1)),
  };
}

export function encodeProjection(settings) {
  return new URLSearchParams(Object.entries(normalizeProjection(settings))).toString();
}

export function decodeProjection(encoded) {
  const query = new URLSearchParams(typeof encoded === 'string' ? encoded : '');
  const config = {};
  for (const [name, fallback] of Object.entries(defaultProjection)) {
    const value = query.get(name);
    if (typeof value !== 'string' || value === '') continue;
    if (typeof fallback === 'string') config[name] = value;
    else if (/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/u.test(value)) config[name] = Number(value);
  }
  return normalizeProjection(config);
}

const radians = angle => angle * Math.PI / 180;
const dot = (first, second) => first.reduce((sum, value, index) => sum + value * second[index], 0);

function rotationPath(vertex, angles) {
  const [x, y, z] = vertex;
  const [ax, ay, az] = [angles.x, angles.y, angles.z].map(radians);
  const y1 = y * Math.cos(ax) - z * Math.sin(ax);
  const z1 = y * Math.sin(ax) + z * Math.cos(ax);
  const x2 = x * Math.cos(ay) + z1 * Math.sin(ay);
  const z2 = -x * Math.sin(ay) + z1 * Math.cos(ay);
  return [[x, y1, z1], [x2, y1, z2],
    [x2 * Math.cos(az) - y1 * Math.sin(az), x2 * Math.sin(az) + y1 * Math.cos(az), z2]];
}

export function rotateVertex(vertex, angles) {
  return rotationPath(vertex, angles)[2];
}

export function orbitCamera(yaw, pitch, distance) {
  const horizontal = radians(yaw);
  const vertical = radians(pitch);
  const sinYaw = Math.sin(horizontal);
  const cosYaw = Math.cos(horizontal);
  const sinPitch = Math.sin(vertical);
  const cosPitch = Math.cos(vertical);
  const forward = [-cosPitch * sinYaw, cosPitch * cosYaw, -sinPitch];
  return {
    position: forward.map(value => -distance * value),
    right: [cosYaw, sinYaw, 0],
    up: [-sinPitch * sinYaw, sinPitch * cosYaw, cosPitch],
    forward,
  };
}

export function cameraCoordinates(vertex, camera) {
  const relative = vertex.map((value, index) => value - camera.position[index]);
  return [dot(relative, camera.right), dot(relative, camera.up), dot(relative, camera.forward)];
}

const projectionDivisor = (view, depth) => view.mode === 'orthographic' ? view.distance : depth;

export function screenProjection(cameraPoint, view) {
  const [x, y, depth] = cameraPoint;
  if (depth <= 0.1) return null;
  const scale = view.focalLength / projectionDivisor(view, depth);
  return { x: view.width / 2 + x * scale, y: view.height / 2 - y * scale, scale };
}

export function viewportPlane(camera, view, depth) {
  const divisor = projectionDivisor(view, depth);
  const halfWidth = view.width / 2 / view.focalLength * divisor;
  const halfHeight = view.height / 2 / view.focalLength * divisor;
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([horizontal, vertical]) =>
    camera.position.map((value, index) => value + depth * camera.forward[index]
      + horizontal * halfWidth * camera.right[index] + vertical * halfHeight * camera.up[index]));
}

function meshEdges(meshFaces) {
  const unique = new Map();
  for (const face of meshFaces) {
    face.forEach((from, index) => {
      const to = face[(index + 1) % face.length];
      const edge = from < to ? [from, to] : [to, from];
      unique.set(edge.join(':'), edge);
    });
  }
  return [...unique.values()];
}

const edges = Object.fromEntries(Object.entries(faces).map(([shape, value]) => [shape, meshEdges(value)]));

export function spatialProjection(settings, width = 420, height = 300) {
  const config = normalizeProjection(settings);
  const camera = orbitCamera(config.yaw, config.pitch, config.distance);
  const focalLength = height / 2 * config.focal;
  const view = { mode: config.mode, distance: config.distance, width, height, focalLength };
  const points = vertices[config.object].map((local, index) => {
    const world = rotateVertex(local, config);
    const cameraPoint = cameraCoordinates(world, camera);
    return { id: labels[config.object][index], local: [...local], world, camera: cameraPoint, screen: screenProjection(cameraPoint, view) };
  });
  return { config, points, camera, view, faces: faces[config.object], edges: edges[config.object] };
}

export function normalizedScreenPoint(point, view) {
  return [point.x / view.width * 3, 3 - point.y / view.height * 3];
}

export const screenGridThousandths = value => Math.floor(value * 1000 + 0.5);

export function pixelCell(point, { width, height }) {
  if (!point || !(point.x >= 0 && point.x < width && point.y >= 0 && point.y < height)) return null;
  return [Math.floor(point.x), Math.floor(point.y)];
}

// The plane one unit in front of the camera is shared with the 3D guide.
// Keep continuous coordinates through the grid conversion. Pixel indices
// are a separate readout and must not introduce rounding into the exercise.
export function projectionDerivation({ camera, config, points, view }) {
  const point = points[config.vertex];
  const [x, y, depth] = point.camera;
  const relative = point.world.map((value, i) => value - camera.position[i]);
  const terms = [camera.right, camera.up, camera.forward].map(axis =>
    relative.map((value, i) => value * axis[i]));
  const orthographic = view.mode === 'orthographic';
  const divisor = projectionDivisor(view, depth);
  const rayStart = camera.position.map((value, i) =>
    orthographic ? value + x * camera.right[i] + y * camera.up[i] : value);
  const onPlane = rayStart.map((value, i) => value + (point.world[i] - value) / depth);
  const grid = normalizedScreenPoint(point.screen, view);
  return {
    point, rotations: rotationPath(point.local, config), relative, terms,
    rayStart, onPlane, divisor,
    center: [view.width / 2, view.height / 2],
    offset: [x * point.screen.scale, y * point.screen.scale],
    cell: pixelCell(point.screen, view), grid, thousandths: grid.map(screenGridThousandths),
  };
}

export function compareProjectionDistances(scene) {
  const { view } = scene;
  const point = scene.points[scene.config.vertex];
  const [x, y, depth] = point.camera;
  const radius = Math.hypot(x, y);
  const perspective = Math.round(radius * view.focalLength / depth * 1000) / 1000;
  const orthographic = Math.round(radius * view.focalLength / view.distance * 1000) / 1000;
  const comparison = Math.sign(perspective - orthographic);
  return { point: point.id, perspective, orthographic, comparison, depth };
}
