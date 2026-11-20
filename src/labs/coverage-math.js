const defaults = { level: 4, rotation: -65, direction: 0, mode: 'fixed' };
const totalSteps = 120;
const radians = degrees => degrees * Math.PI / 180;

export const coverageMathDefinitions = {
  surfaceGradient: {
    subject: 'math',
    label: '等高线、梯度与方向变化率',
    intro: '移动探针，对比梯度方向、选定方向和等高线的切向。',
    courseId: 'math-multivariable',
    chapterId: 'math-multivariable-gradient-direction',
    instrument: true,
    frameInterval: 64,
    fields: [
      ['level', '探针所在等高值', 1, 8, 1, defaults.level, ''],
      ['rotation', '主轴转角', -75, 75, 5, defaults.rotation, '°'],
      ['direction', '固定方向角', -180, 180, 5, defaults.direction, '°'],
    ],
    select: ['mode', '测量方向', [
      ['fixed', '按固定方向角'], ['ascent', '沿梯度上升'], ['tangent', '沿等高线切向'], ['descent', '沿梯度下降'],
    ], defaults.mode],
    presets: [
      ['沿梯度上升', { ...defaults, mode: 'ascent' }],
      ['沿等高线', { ...defaults, mode: 'tangent' }],
      ['固定水平方向', { ...defaults }],
    ],
    formula: 'u=x cosφ+y sinφ，v=−x sinφ+y cosφ，f=2u²+v²。∇f=Rφ(4u,2v)，Dₑf=∇f·e，‖e‖=1。',
    assumption: '坐标和函数值均无量纲。探针每帧沿同一等高线增加 3° 参数角；动画步数表示位置遍历。绿色与铜色箭头都按单位方向显示，梯度的大小由下方读数给出。固定方向角只在相应选项下使用。',
    guide: '先保持固定方向角播放，比较同一方向在不同位置的变化率。切换到沿等高线，检查读数接近零，再用梯度方向核对最大上升率。',
    metrics: [
      ['value', '当前等高值'],
      ['gradientNorm', '梯度大小'],
      ['directionalDerivative', '方向变化率'],
    ],
  },
};

function bounded(value, low, high, fallback) {
  return Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : fallback;
}

function rotate(vector, cosine, sine) {
  return [cosine * vector[0] - sine * vector[1], sine * vector[0] + cosine * vector[1]];
}

function surfaceGradient(parameters = {}, frame = 0) {
  const level = bounded(parameters.level, 1, 8, defaults.level);
  const rotation = bounded(parameters.rotation, -75, 75, defaults.rotation);
  const direction = bounded(parameters.direction, -180, 180, defaults.direction);
  const modes = ['fixed', 'ascent', 'tangent', 'descent'];
  const mode = modes.includes(parameters.mode) ? parameters.mode : defaults.mode;
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const theta = radians(15 + 360 * step / totalSteps);
  const phi = radians(rotation);
  const cosine = Math.cos(phi), sine = Math.sin(phi);
  const u = Math.sqrt(level / 2) * Math.cos(theta);
  const v = Math.sqrt(level) * Math.sin(theta);
  const point = rotate([u, v], cosine, sine);
  const gradient = rotate([4 * u, 2 * v], cosine, sine);
  const gradientNorm = Math.hypot(...gradient);
  const gradientDirection = gradient.map(value => value / gradientNorm);
  const curveTangent = rotate([-Math.sqrt(level / 2) * Math.sin(theta), Math.sqrt(level) * Math.cos(theta)], cosine, sine);
  const tangentNorm = Math.hypot(...curveTangent);
  const tangentDirection = curveTangent.map(value => value / tangentNorm);
  const directionVector = mode === 'ascent' ? gradientDirection
    : mode === 'descent' ? gradientDirection.map(value => -value)
      : mode === 'tangent' ? tangentDirection : [Math.cos(radians(direction)), Math.sin(radians(direction))];
  const directionalDerivative = gradient.reduce((sum, value, i) => sum + value * directionVector[i], 0);
  return {
    step, totalSteps, level, rotation, direction, mode, theta, point, gradient, gradientNorm,
    gradientDirection, tangentDirection, directionVector, directionalDerivative, value: 2 * u * u + v * v,
  };
}

export const coverageMathModels = { surfaceGradient };

const palette = { paper: '#f8f5e9', ink: '#294f3d', grid: '#b9c2ab', teal: '#158b82', green: '#216a3c', copper: '#ad652e' };
const map = { x: 320, y: 192, scale: 46.5, left: 36, right: 604, top: 45, bottom: 326 };
let drawing = 0;
const clean = (value, precision = 3) => Math.abs(value) < 1e-10 ? '0' : Number(value.toFixed(precision)).toString();
const px = x => map.x + x * map.scale;
const py = y => map.y - y * map.scale;

function text(x, y, content, attributes = '') {
  const fontSize = attributes.includes('font-size=') ? '' : 'font-size="14" ';
  return '<text x="' + x + '" y="' + y + '" fill="' + palette.ink + '" ' + fontSize + attributes + '>' + content + '</text>';
}
function line(x1, y1, x2, y2, attributes) {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" ' + attributes + '/>';
}
function contour(level, rotation) {
  const phi = radians(rotation), c = Math.cos(phi), s = Math.sin(phi);
  return Array.from({ length: 121 }, (_, i) => {
    const t = i * 2 * Math.PI / 120;
    const [x, y] = rotate([Math.sqrt(level / 2) * Math.cos(t), Math.sqrt(level) * Math.sin(t)], c, s);
    return (i ? 'L' : 'M') + clean(px(x)) + ' ' + clean(py(y));
  }).join(' ') + ' Z';
}
function arrow(id, color) {
  return '<marker id="' + id + '" viewBox="0 0 9 8" refX="8" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
    + '<path d="M0 0L9 4L0 8L2.2 4Z" fill="' + color + '"/></marker>';
}

function drawSurface(_parameters, result) {
  const id = 'surface-gradient-' + (++drawing);
  const [x, y] = result.point;
  const [gx, gy] = result.gradientDirection;
  const [ex, ey] = result.directionVector;
  const background = 'stroke="' + palette.grid + '" stroke-opacity=".32"';
  const ticks = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
  const grid = ticks.map(value => line(px(value), map.top, px(value), map.bottom, background)).join('')
    + [-2, -1, 0, 1, 2, 3].map(value => line(map.left, py(value), map.right, py(value), background)).join('');
  const axes = line(map.left, py(0), map.right, py(0), 'stroke="#637e4a" stroke-width="1.4" marker-end="url(#' + id + '-axis)"')
    + line(px(0), map.bottom, px(0), map.top, 'stroke="#637e4a" stroke-width="1.4" marker-end="url(#' + id + '-axis)"');
  const labels = [-6, -4, -2, 0, 2, 4, 6].map(value => text(px(value), py(0) + 20, value, 'text-anchor="middle"')).join('')
    + [-2, -1, 1, 2, 3].map(value => text(px(0) - 8, py(value) + 5, value, 'text-anchor="end"')).join('');
  const rings = [8, 6, 4, 2, 1].map((level, index) => '<path d="' + contour(level, result.rotation)
    + '" stroke="' + palette.teal + '" stroke-width="' + (level === result.level ? '2.5' : '1.6')
    + '" fill="url(#' + id + '-fill)" fill-opacity="' + (0.10 + index * 0.035) + '"/>').join('');
  const ownRing = [8, 6, 4, 2, 1].includes(result.level) ? '' : '<path d="' + contour(result.level, result.rotation)
    + '" fill="none" stroke="' + palette.teal + '" stroke-width="2.3"/>';
  const pointX = px(x), pointY = py(y);
  const tip = 1.13 * map.scale;
  const vector = (vx, vy, color, marker) => line(pointX, pointY, pointX + vx * tip, pointY - vy * tip,
    'stroke="' + color + '" stroke-width="3" marker-end="url(#' + id + '-' + marker + ')"');
  const pathTangent = line(px(x - result.tangentDirection[0] * .70), py(y - result.tangentDirection[1] * .70),
    px(x + result.tangentDirection[0] * .70), py(y + result.tangentDirection[1] * .70),
    'stroke="#3c8e7c" stroke-width="1.25" stroke-dasharray="3 4" opacity=".7"');
  return '<svg class="advanced-svg expansion-lab-plot" data-surface-gradient viewBox="0 0 640 360" role="img" aria-label="探针 (' + clean(x) + ',' + clean(y)
    + ')，等高值 ' + clean(result.value) + '，梯度大小 ' + clean(result.gradientNorm)
    + '，方向变化率 ' + clean(result.directionalDerivative) + '。">'
    + '<defs>' + arrow(id + '-axis', '#637e4a') + arrow(id + '-gradient', palette.green) + arrow(id + '-direction', palette.copper)
    + '<radialGradient id="' + id + '-fill"><stop stop-color="#129a93"/><stop offset="1" stop-color="#a8ded3"/></radialGradient>'
    + '<radialGradient id="' + id + '-probe" cx=".30" cy=".24"><stop stop-color="#ffe9a0"/><stop offset=".44" stop-color="#efb126"/><stop offset="1" stop-color="#b86b11"/></radialGradient>'
    + '<clipPath id="' + id + '-clip"><rect x="' + map.left + '" y="' + map.top + '" width="' + (map.right-map.left) + '" height="' + (map.bottom-map.top) + '"/></clipPath></defs>'
    + '<rect width="640" height="360" rx="10" fill="' + palette.paper + '"/>'
    + text(36, 27, 'f = 2u² + v²', 'font-size="18" font-weight="650"')
    + text(605, 27, '探针 (' + clean(x, 2) + ', ' + clean(y, 2) + ')', 'text-anchor="end"')
    + grid + '<g clip-path="url(#' + id + '-clip)">' + rings + ownRing + axes + labels + pathTangent
    + vector(gx, gy, palette.green, 'gradient') + vector(ex, ey, palette.copper, 'direction')
    + '<circle cx="' + pointX + '" cy="' + pointY + '" r="12" fill="#e5b43f" opacity=".16"/>'
    + '<circle cx="' + pointX + '" cy="' + pointY + '" r="7" fill="url(#' + id + '-probe)" stroke="#b07825" stroke-width="1.4"/>'
    + '</g>' + text(608, py(0) - 7, 'x') + text(px(0) + 9, map.top + 6, 'y')
    + line(36, 345, 54, 345, 'stroke="' + palette.green + '" stroke-width="3"')
    + text(62, 350, '单位梯度方向')
    + line(232, 345, 250, 345, 'stroke="' + palette.copper + '" stroke-width="3"')
    + text(258, 350, '选定单位方向')
    + text(605, 350, '转角 φ = ' + clean(result.rotation) + '°', 'text-anchor="end"') + '</svg>';
}

export const coverageMathVisuals = { surfaceGradient: drawSurface };
