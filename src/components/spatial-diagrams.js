import { cameraCoordinates, normalizedScreenPoint, orbitCamera, screenProjection, viewportPlane } from '../labs/spatial-projection.js';
export { normalizedScreenPoint, screenGridThousandths } from '../labs/spatial-projection.js';

const axes = ['x', 'y', 'z'];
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

function mesh(scene, points, dark, compact = false) {
  const surfaces = scene.faces.map((indices, index) => ({
    depth: indices.reduce((sum, point) => sum + points[point].depth, 0) / indices.length,
    vertices: indices.map(point => points[point]),
    shade: (dark ? [0.22, 0.28, 0.26, 0.37, 0.17, 0.45] : [0.10, 0.09, 0.09, 0.16, 0.07, 0.20])[index],
  })).sort((a, b) => b.depth - a.depth);
  const active = scene.config.vertex;
  const selection = points[active];
  const radius = compact ? 31 : 16;
  const xLimit = dark ? (compact ? 560 : worldWidth) : right;
  const yLimit = dark ? 0 : top;
  const outside = !dark && (selection.x < left || selection.x >= right || selection.y < top || selection.y >= bottom);
  const tagX = Math.min(xLimit - radius - 2, selection.x + (xLimit - selection.x < radius * 1.5 ? -2 : 2) * radius);
  const tagY = Math.max(yLimit + radius + 2, selection.y + (selection.y - yLimit < radius * 1.5 ? 2 : -2) * radius);
  return surfaces.map(face => polygon(face.vertices, 'class="sp-face" fill-opacity="' + face.shade + '"')).join('')
    + scene.edges.map(([from, to]) => segment(points[from], points[to], 'class="sp-edge"')).join('')
    + points.map((point, index) => index === active ? '' : marker(point, index, scene.points[index].id, false)).join('')
    + (outside ? '' : '<g class="sp-callout">' + segment(selection, { x:tagX, y:tagY })
    + '<rect x="' + number(tagX - radius) + '" y="' + number(tagY - radius) + '" width="' + radius * 2
    + '" height="' + radius * 2 + '" rx="' + radius * .38 + '"/>'
    + label(tagX, tagY, scene.points[active].id, 'sp-point-label') + '</g>'
    + '<circle class="sp-halo" cx="' + number(selection.x) + '" cy="' + number(selection.y) + '" r="' + (compact ? 21 : 13) + '"/>'
    + marker(selection, active, scene.points[active].id, true));
}

function marker(point, index, title, active) {
  return '<circle cx="' + number(point.x) + '" cy="' + number(point.y) + '" r="' + (active ? 7 : 4)
    + '" class="sp-point' + (active ? ' sp-point-active' : '') + '" data-spatial-vertex="' + index
    + '"><title>顶点 ' + title + '</title></circle>';
}

export function worldDiagram(scene, observer, trace) {
  const camera = orbitCamera(observer.yaw, observer.pitch, observer.distance + (observer.guide ? scene.config.distance * .66 : 0));
  if (observer.guide) {
    // The outside observer looks between the model and the simulated camera.
    camera.position = camera.position.map((value, i) => value + scene.camera.position[i] * .4);
  }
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
  const grid = [];
  for (let index = -7; index <= 7; index++) {
    grid.push(guideSegment([-7, index, -1], [7, index, -1]));
    grid.push(guideSegment([index, -7, -1], [index, 7, -1]));
  }
  // Keep this orientation key separate from the cube: no vertex is the world origin.
  const start = observer.compact ? {x:observer.guide ? 180 : 210, y:280} : {x:147, y:244};
  const length = observer.compact ? 48 : 88;
  const axisLines = axes.map((name, index) => {
    const dx = camera.right[index];
    const dy = -camera.up[index];
    const end = { x:start.x + length * dx, y:start.y + length * dy };
    const gap = (observer.compact ? 21 : 16) / Math.max(.1, Math.hypot(dx, dy));
    return segment(start, end, 'class="sp-axis sp-axis-' + name + '" marker-end="url(#sp-axis-' + name + ')"')
      + label(end.x + gap * dx, end.y + gap * dy, name.toUpperCase(), 'sp-axis-label sp-axis-' + name);
  }).join('');
  const guide = observer.guide ? cameraGuide(scene, cast, guideSegment, trace, observer.step) : '';
  const box = observer.compact ? (observer.guide ? '90 -4 529 370' : '125 0 425 362') : '0 0 720 362';
  return '<svg viewBox="' + box + '" role="img" aria-label="三维坐标网格与可旋转模型">'
    + '<defs>' + axes.map(name => '<marker id="sp-axis-' + name
      + '" markerWidth="7" markerHeight="7" refX="5.4" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" class="sp-axis-' + name + '"/></marker>').join('') + '</defs>'
    + grid.join('') + axisLines + guide + mesh(scene, scene.points.map(point => cast(point.world)), true, observer.compact) + '</svg>';
}

function cameraGuide(scene, cast, clip, trace, step) {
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
  if (trace) {
    const onPlane = cast(trace.onPlane);
    edges.push(clip(trace.rayStart, trace.point.world, 'sp-selected-ray'));
    if (Number.isFinite(onPlane.x)) edges.push('<circle class="sp-intersection" cx="' + number(onPlane.x) + '" cy="' + number(onPlane.y) + '" r="6"/>');
    if (step === 'camera') {
      for (const [index, axis] of [scene.camera.right, scene.camera.up, scene.camera.forward].entries()) {
        const tip = scene.camera.position.map((v, i) => v + axis[i] * 1.3);
        const key = ['x', 'y', 'z'][index];
        edges.push(clip(scene.camera.position, tip, 'sp-basis sp-axis-' + key));
        const tipPoint = cast(tip);
        if (Number.isFinite(tipPoint.x)) edges.push(label(tipPoint.x + 4, tipPoint.y - 6, ['R','U','F'][index], 'sp-basis-label sp-axis-' + key));
      }
    }
  }
  return edges.join('') + (!Number.isFinite(camera.x) ? ''
    : '<circle cx="' + number(camera.x) + '" cy="' + number(camera.y) + '" r="5" class="sp-camera-point"/>'
      + label(camera.x + (camera.x > 535 ? -73 : 7), camera.y + 32, '相机', 'sp-camera-label'));
}

export function screenDiagram(scene, step = 'world', compact = false) {
  const pixels = step === 'screen';
  const grid = [];
  for (let index = 0; index <= 6; index++) {
    const x = left + (right - left) * index / 6;
    const y = bottom - (bottom - top) * index / 6;
    grid.push(segment({x, y:top}, {x, y:bottom + 6}, 'class="sp-plane-line"'));
    grid.push(segment({x:left - 6, y}, {x:right, y}, 'class="sp-plane-line"'));
    if (!compact || (pixels && index === 6)) {
      grid.push(label(x, bottom + (compact ? 43 : 25), pixels ? scene.view.width * index / 6 : index / 2, 'sp-tick sp-tick-x'));
    }
    if (!compact || (pixels && (index === 0 || index === 6))) {
      grid.push(label(left - 10, y + (compact ? 10 : 5), pixels ? scene.view.height * (6 - index) / 6 : index / 2, 'sp-tick sp-tick-y'));
    }
  }
  const meshPoints = scene.points.map(point => {
    const [x, y] = normalizedScreenPoint(point.screen, scene.view);
    return { x: left + x / 3 * (right - left), y: bottom - y / 3 * (bottom - top), depth: point.camera[2] };
  });
  const center = { x:(left+right)/2, y:(top+bottom)/2 };
  const selected = meshPoints[scene.config.vertex];
  const origin = pixels ? { x:left, y:top } : center;
  const guides = step === 'projection' || pixels
    ? segment(origin, {x:selected.x,y:origin.y}, 'class="sp-projection-line"')
      + segment({x:selected.x,y:origin.y}, selected, 'class="sp-projection-line"')
      + segment({x:origin.x,y:selected.y}, selected, 'class="sp-projection-line sp-projection-minor"')
      + '<circle class="sp-intersection" cx="' + origin.x + '" cy="' + origin.y + '" r="5"/>'
    : '';
  const axes = pixels
    ? '<path class="sp-plane-axis" d="M48 321V22H460M43 314L48 321L53 314M453 17L460 22L453 27"/>'
      + label(465, 27, 'u', 'sp-plane-axis-label') + label(58, 317, 'v', 'sp-plane-axis-label')
    : '<path class="sp-plane-axis" d="M48 13V311H460M43 20L48 13L53 20M453 306L460 311L453 316"/>'
      + label(468, 316, 'x', 'sp-plane-axis-label') + label(59, 29, 'y', 'sp-plane-axis-label');
  const box = compact ? (pixels ? '-36 -12 553 390' : '8 -12 495 366') : '0 0 490 344';
  return '<svg viewBox="' + box + '" role="img" aria-label="'
    + (pixels ? '以左上角为原点的屏幕像素图' : '以左下角为原点的二维投影网格') + '">'
    + '<defs><clipPath id="sp-screen-clip"><rect x="' + left + '" y="' + top + '" width="' + (right - left)
    + '" height="' + (bottom - top) + '"/></clipPath></defs>'
    + grid.join('') + axes
    + '<g clip-path="url(#sp-screen-clip)">' + guides + mesh(scene, meshPoints, false, compact) + '</g></svg>';
}
