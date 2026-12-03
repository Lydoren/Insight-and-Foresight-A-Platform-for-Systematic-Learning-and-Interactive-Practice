import { cameraCoordinates, orbitCamera, screenProjection, viewportPlane } from '../labs/spatial-projection.js';

const axes = [['x', [4.1, 0, 0]], ['y', [0, 4.1, 0]], ['z', [0, 0, 3.05]]];
const worldWidth = 720;
const worldHeight = 362;
const left = 48;
const right = 445;
const top = 22;
const bottom = 311;

function number(value) {
  return value.toFixed(2);
}

function segment(start, end, attributes = '') {
  return '<line x1="' + number(start.x) + '" y1="' + number(start.y) + '" x2="' + number(end.x)
    + '" y2="' + number(end.y) + '" ' + attributes + '/>';
}

function polygon(points, attributes) {
  return '<polygon points="' + points.map(point => number(point.x) + ',' + number(point.y)).join(' ') + '" ' + attributes + '/>';
}

function label(x, y, text, cls = '') {
  return '<text x="' + number(x) + '" y="' + number(y) + '" class="' + cls + '">' + text + '</text>';
}

function mesh(scene, points, dark) {
  const surfaces = scene.faces.map((indices, index) => ({
    depth: indices.reduce((sum, point) => sum + points[point].depth, 0) / indices.length,
    vertices: indices.map(point => points[point]),
    shade: (dark ? [0.22, 0.28, 0.26, 0.37, 0.17, 0.45] : [0.10, 0.09, 0.09, 0.16, 0.07, 0.20])[index],
  })).sort((a, b) => b.depth - a.depth);
  const active = scene.config.vertex;
  const selection = points[active];
  return surfaces.map(face => polygon(face.vertices, 'class="sp-face" fill-opacity="' + face.shade + '"')).join('')
    + scene.edges.map(([from, to]) => segment(points[from], points[to], 'class="sp-edge"')).join('')
    + points.map((point, index) => index === active ? '' : marker(point, index, scene.points[index].id, false)).join('')
    + marker(selection, active, scene.points[active].id, true)
    + label(selection.x + (selection.x >= (dark ? 665 : 417) ? -22 : 12), selection.y - 11, scene.points[active].id, 'sp-point-label');
}

function marker(point, index, title, active) {
  return '<circle cx="' + number(point.x) + '" cy="' + number(point.y) + '" r="' + (active ? 7 : 4)
    + '" class="sp-point' + (active ? ' sp-point-active' : '') + '" data-spatial-vertex="' + index
    + '"><title>顶点 ' + title + '</title></circle>';
}

export function worldDiagram(scene, observer) {
  const camera = orbitCamera(observer.yaw, observer.pitch, observer.distance);
  const view = { width: worldWidth, height: worldHeight, focalLength: 535, mode: 'perspective' };
  const cast = world => {
    const point = cameraCoordinates(world, camera);
    return { ...screenProjection(point, view), depth: point[2] };
  };
  function guideSegment(from, to, className = 'sp-floor-line') {
    const points = [cameraCoordinates(from, camera), cameraCoordinates(to, camera)];
    const floor = 0.3;
    if (points.every(point => point[2] < floor)) return '';
    const visible = points.map((point, index) => {
      if (point[2] >= floor) return point;
      const other = points[1 - index];
      const progress = (floor - point[2]) / (other[2] - point[2]);
      return point.map((value, axis) => value + progress * (other[axis] - value));
    });
    return segment(...visible.map(point => screenProjection(point, view)), 'class="' + className + '"');
  }
  const start = cast([-1, -1, -1]);
  const grid = [];
  for (let index = -7; index <= 7; index++) {
    grid.push(guideSegment([-7, index, -1], [7, index, -1]));
    grid.push(guideSegment([index, -7, -1], [index, 7, -1]));
  }
  const axisLines = axes.map(([name, offset]) => {
    const end = cast(offset.map(value => value - 1));
    return segment(start, end, 'class="sp-axis sp-axis-' + name + '" marker-end="url(#sp-axis-' + name + ')"')
      + label(end.x + (name === 'y' ? -17 : 8), end.y + (name === 'z' ? 15 : 17), name.toUpperCase(), 'sp-axis-label sp-axis-' + name);
  }).join('');
  const guide = observer.guide ? cameraGuide(scene, cast, guideSegment) : '';
  return '<svg viewBox="0 0 ' + worldWidth + ' ' + worldHeight + '" role="img" aria-label="三维坐标网格与可旋转模型">'
    + '<defs>' + axes.map(([name]) => '<marker id="sp-axis-' + name
      + '" markerWidth="7" markerHeight="7" refX="5.4" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" class="sp-axis-' + name + '"/></marker>').join('') + '</defs>'
    + grid.join('') + axisLines + guide + mesh(scene, scene.points.map(point => cast(point.world)), true) + '</svg>';
}

function cameraGuide(scene, cast, clip) {
  const near = viewportPlane(scene.camera, scene.view, 1);
  const far = viewportPlane(scene.camera, scene.view, Math.min(scene.config.distance - 0.4, 4));
  const camera = cast(scene.camera.position);
  const edges = [];
  for (let index = 0; index < near.length; index++) {
    const next = (index + 1) % near.length;
    edges.push(clip(near[index], near[next], 'sp-guide-line'));
    edges.push(clip(far[index], far[next], 'sp-guide-line'));
    edges.push(clip(near[index], far[index], 'sp-guide-line'));
    if (scene.config.mode === 'perspective') edges.push(clip(scene.camera.position, near[index], 'sp-guide-line'));
  }
  return edges.join('') + (!Number.isFinite(camera.x) ? ''
    : '<circle cx="' + number(camera.x) + '" cy="' + number(camera.y) + '" r="5" class="sp-camera-point"/>'
      + label(camera.x + 9, camera.y - 10, '相机', 'sp-camera-label'));
}

export function normalizedScreenPoint(point, view) {
  return [point.x / view.width * 3, 3 - point.y / view.height * 3];
}

export const screenGridThousandths = value => Math.floor(value * 1000 + 0.5);

export function screenDiagram(scene) {
  const grid = [];
  for (let index = 0; index <= 6; index++) {
    const x = left + (right - left) * index / 6;
    const y = bottom - (bottom - top) * index / 6;
    grid.push(segment({x, y:top}, {x, y:bottom + 6}, 'class="sp-plane-line"'));
    grid.push(segment({x:left - 6, y}, {x:right, y}, 'class="sp-plane-line"'));
    grid.push(label(x, bottom + 24, (index / 2).toFixed(1), 'sp-tick sp-tick-x'));
    grid.push(label(left - 13, y + 5, (index / 2).toFixed(1), 'sp-tick sp-tick-y'));
  }
  const meshPoints = scene.points.map(point => {
    const [x, y] = normalizedScreenPoint(point.screen, scene.view);
    return { x: left + x / 3 * (right - left), y: bottom - y / 3 * (bottom - top), depth: point.camera[2] };
  });
  return '<svg viewBox="0 0 490 344" role="img" aria-label="带有横纵刻度的二维投影图">'
    + '<defs><clipPath id="sp-screen-clip"><rect x="' + left + '" y="' + top + '" width="' + (right - left)
    + '" height="' + (bottom - top) + '"/></clipPath></defs>'
    + grid.join('') + '<path class="sp-plane-axis" d="M48 13V311H460M43 20L48 13L53 20M453 306L460 311L453 316"/>'
    + label(468, 316, 'x', 'sp-plane-axis-label') + label(59, 19, 'y', 'sp-plane-axis-label')
    + '<g clip-path="url(#sp-screen-clip)">' + mesh(scene, meshPoints, false) + '</g></svg>';
}
