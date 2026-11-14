export const deepenMathDefinitions = {
  iterativeLinear: {
    subject: 'math',
    label: '方程组迭代与残差',
    intro: '跟随铜色轨迹靠近方程交点，再用残差曲线判断当前结果是否达标。',
    courseId: 'math-numerical-linear',
    chapterId: 'math-numerical-linear-jacobi-iteration',
    instrument: true,
    frameInterval: 300,
    fields: [
      ['coupling', '耦合系数 c', 0, 1.15, .01, .55, ''],
      ['limit', '最大迭代轮数', 12, 24, 2, 20, '轮'],
      ['initial', '初值 u₀ = v₀', -2, 2, .2, -1.6, ''],
      ['digits', '阈值指数 ε = 10⁻ᵈ', 1, 5, 1, 3, ''],
    ],
    select: ['method', '更新方法', [['jacobi', '雅可比'], ['seidel', '高斯–赛德尔']], 'jacobi'],
    presets: [
      ['手算样例 ½', { method: 'jacobi', coupling: .5, initial: 0, digits: 2 }],
      ['接近收敛边界', { method: 'jacobi', coupling: .95, initial: 0 }],
      ['观察发散', { method: 'jacobi', coupling: 1.12, initial: 0 }],
      ['同条件改用高斯–赛德尔', { method: 'seidel', coupling: .5, initial: 0, digits: 2 }],
    ],
    formula: 'u+cv=1−c，cu+v=c−1。设 b₁=1−c、b₂=c−1，则 uₖ₊₁=b₁−cvₖ。雅可比用 vₖ₊₁=b₂−cuₖ，高斯–赛德尔的第二式改用 uₖ₊₁。',
    assumption: 'c≠1 时交点为 (1,−1)，读数使用相对二范数残差 ‖b−Ax‖₂/‖b‖₂，目标是小于等于 ε。c=1 时两条方程重合，右端为零，改用绝对二范数残差。等值线取同一种残差，右图对数纵轴以 10⁻⁶ 为下限，零值与更小读数绘在下沿。左图横轴与纵轴采用同一比例，坐标范围按本轮实验的完整轨迹固定，方便逐步对照。轮数以一次完整更新为单位，谱半径描述从任意初值出发的收敛保证。',
    guide: '先选手算样例，核对第 1、2 轮残差。把阈值设为 1%，比较雅可比在 c=0.60 和 c=0.95 时前 12 轮是否达标。切换高斯–赛德尔，比较第一轮和第六轮的残差。将 c 调到 1，观察为什么残差为零也不能确认唯一解。',
    metrics: [
      ['residual', '当前残差'],
      ['bestResidual', '截止当前最小残差'],
      ['rate', '迭代矩阵谱半径'],
    ],
  },
};

function bounded(value, min, max, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

function iterativeLinear(parameters = {}, frame = 0) {
  const c = bounded(parameters.coupling, 0, 1.15, .55);
  const initial = bounded(parameters.initial, -2, 2, -1.6);
  const totalSteps = Math.round(bounded(parameters.limit, 12, 24, 20));
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const digits = Math.round(bounded(parameters.digits, 1, 5, 3));
  const threshold = 10 ** -digits;
  const seidel = parameters.method === 'seidel';
  const b = 1 - c;
  const bNorm = Math.hypot(b, -b);
  const relative = bNorm !== 0;
  const normalizer = relative ? bNorm : 1;
  const residualAt = (u, v) => Math.hypot(b - (u + c * v), -b - (c * u + v)) / normalizer;
  const trajectory = [{ u: initial, v: initial, residual: residualAt(initial, initial) }];

  for (let index = 0; index < totalSteps; index++) {
    const old = trajectory.at(-1);
    const u = b - c * old.v;
    const v = -b - c * (seidel ? u : old.u);
    trajectory.push({ u, v, residual: residualAt(u, v) });
  }
  const history = trajectory.slice(0, step + 1);
  const { u, v, residual } = history.at(-1);
  const maxCoordinate = Math.max(...trajectory.map(point => Math.max(Math.abs(point.u), Math.abs(point.v))));
  const maxResidual = Math.max(...trajectory.map(point => point.residual));
  return {
    c, step, totalSteps, u, v, residual, history, threshold, digits, relative, bNorm, maxCoordinate, maxResidual,
    reached: residual <= threshold,
    firstReached: history.findIndex(point => point.residual <= threshold),
    bestResidual: Math.min(...history.map(point => point.residual)),
    rate: seidel ? c ** 2 : c,
  };
}

const colors = {
  ink: '#263a31', green: '#526c42', indigo: '#35476a', copper: '#bd661c',
  muted: '#516447', line: '#a8af8e', panel: '#fcf9ea',
};
const left = { x: 44, y: 49, size: 243 };
const right = { x: 411, y: 54, width: 204, height: 238 };
let sceneNumber = 0;

const number = value => {
  if (value !== 0 && (Math.abs(value) < .001 || Math.abs(value) >= 1e4)) return value.toExponential(2);
  return Number(value.toFixed(3)).toString();
};

function attribute(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

function scale(result) {
  const maxPoint = Math.max(2, result.maxCoordinate * 1.04);
  const magnitude = maxPoint <= 2.5 ? 2.5 : Math.ceil(maxPoint / 2.5) * 2.5;
  const pixels = left.size / (2 * magnitude);
  return {
    magnitude, pixels,
    toX: value => left.x + left.size / 2 + value * pixels,
    toY: value => left.y + left.size / 2 - value * pixels,
  };
}

function contourBands(result, space) {
  const { magnitude, pixels, toX, toY } = space;
  const { c, relative, bNorm } = result;
  const levels = [5, 4, 3, 2, 1.4, .9, .4];
  const centerX = toX(1), centerY = toY(-1);
  if (!relative) {
    return levels.map((level, i) =>
      '<path d="M' + toX(-magnitude) + ' ' + toY(magnitude)
      + 'L' + toX(magnitude) + ' ' + toY(-magnitude) + '" stroke="' + colors.green
      + '" stroke-width="' + level * pixels + '" stroke-opacity="' + (i < 4 ? .046 : .08) + '"/>').join('');
  }
  return levels.map((level, i) => {
    const scaled = level * bNorm * magnitude / 2.5 * pixels;
    return '<ellipse cx="' + centerX + '" cy="' + centerY + '" rx="' + scaled / (1 + c)
      + '" ry="' + scaled / Math.abs(1 - c)
      + '" transform="rotate(-45 ' + centerX + ' ' + centerY + ')" fill="' + colors.green
      + '" fill-opacity="' + (.025 + i * .018) + '" stroke="' + colors.green + '" stroke-opacity=".26" stroke-width=".7"/>';
  }).join('');
}

function plotEquations(result, space, id) {
  const { magnitude, toX, toY } = space;
  const ticks = Array.from({ length: 11 }, (_, index) => magnitude * (index - 5) / 5);
  const grid = ticks.map(tick => '<path d="M' + toX(tick) + ' 49V292M44 ' + toY(tick) + 'H287" stroke="'
    + colors.line + '" stroke-width=".8"/>').join('');
  const labels = ticks.filter((_, index) => index % 2 === 0 || index === 5).map(tick =>
    '<text x="' + toX(tick) + '" y="307" text-anchor="middle">' + number(tick) + '</text>'
    + '<text x="37" y="' + (toY(tick) + 4) + '" text-anchor="end">' + number(tick) + '</text>').join('');
  const curve = (values, opacity) => '<polyline points="' + values.map(({ u, v }) => toX(u) + ',' + toY(v)).join(' ')
    + '" fill="none" stroke="' + colors.copper + '" stroke-opacity="' + opacity
    + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
  const highlighted = result.history.slice(-7).map(({ u, v, residual }, index, points) => {
    const active = index === points.length - 1;
    const x = toX(u), y = toY(v);
    const title = 'u=' + number(u) + '，v=' + number(v) + '，残差=' + number(residual);
    return (active ? '<circle cx="' + x + '" cy="' + y + '" r="10" fill="#e7a751" fill-opacity=".3"/>' : '')
      + '<circle cx="' + x + '" cy="' + y + '" r="' + (active ? 5 : 3.2) + '" fill="url(#' + id + '-copper)" stroke="#8a501f" stroke-width=".8"><title>'
      + title + '</title></circle>';
  }).join('');
  const b = 1 - result.c;
  const equation = (x1, y1, x2, y2, stroke) =>
    '<path d="M' + toX(x1) + ' ' + toY(y1) + 'L' + toX(x2) + ' ' + toY(y2)
    + '" fill="none" stroke="' + stroke + '" stroke-width="1.8"/>';
  // Choose the free coordinate directly to render the c=0 equations without division.
  const first = equation(b + result.c * magnitude, -magnitude, b - result.c * magnitude, magnitude, colors.green);
  const second = equation(-magnitude, -b + result.c * magnitude, magnitude, -b - result.c * magnitude, colors.indigo);
  const target = result.relative ? '<path d="M' + (toX(1) - 6) + ' ' + toY(-1) + 'h12m-6 -6v12" stroke="' + colors.ink
    + '" stroke-width="1.5"><title>唯一交点 (1, −1)</title></path>' : '';
  const chart = '<rect x="44" y="49" width="243" height="243" rx="2" fill="url(#' + id + '-paper)"/>'
    + '<g clip-path="url(#' + id + '-grid)">' + contourBands(result, space)
    + grid + first + second + target
    + curve(result.history, .48) + curve(result.history.slice(-7), 1) + highlighted + '</g>';
  const metadata = '<text x="305" y="91">' + (result.relative ? '唯一交点' : '方程重合') + '</text>'
    + '<text x="305" y="111" font-weight="700">' + (result.relative ? '(1, −1)' : '无唯一解') + '</text>'
    + '<path d="M305 140h17" stroke="' + colors.green + '" stroke-width="2"/><text x="328" y="144">方程一</text>'
    + '<path d="M305 164h17" stroke="' + colors.indigo + '" stroke-width="2"/><text x="328" y="168">方程二</text>'
    + '<path d="M305 188h17" stroke="' + colors.copper + '" stroke-width="2"/><text x="328" y="192">轨迹</text>'
    + '<text x="305" y="237">当前坐标</text>'
    + '<text x="305" y="257" font-weight="700">u = ' + number(result.u) + '</text>'
    + '<text x="305" y="277" font-weight="700">v = ' + number(result.v) + '</text>';
  return chart + labels + metadata
    + '<path d="M44 49V292H287" fill="none" stroke="' + colors.ink + '" stroke-width="1.2"/>'
    + '<text x="44" y="43">v</text><text x="286" y="43" text-anchor="end">u →</text>';
}

function plotResidual(result, id) {
  const maxResidual = Math.max(1, result.maxResidual);
  const maxExp = Math.ceil(Math.log10(maxResidual));
  const minExp = -6;
  const x = k => right.x + k * right.width / result.totalSteps;
  const y = residual => right.y + (maxExp - Math.max(minExp, Math.log10(residual))) / (maxExp - minExp) * right.height;
  const powerLabel = exp => {
    const powers = { '-6': '⁻⁶', '-5': '⁻⁵', '-4': '⁻⁴', '-3': '⁻³', '-2': '⁻²', '-1': '⁻¹', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴' };
    return '10' + (powers[exp] ?? '^' + exp);
  };
  const rows = Array.from({ length: maxExp - minExp + 1 }, (_, index) => {
    const exp = maxExp - index;
    const rowY = y(10 ** exp);
    return '<path d="M411 ' + rowY + 'H615" stroke="#d8dac6"/>'
      + (index % (maxExp >= 2 ? 2 : 1) === 0 || exp === minExp
        ? '<text x="403" y="' + (rowY + 4) + '" text-anchor="end">' + powerLabel(exp) + '</text>' : '');
  }).join('');
  const columns = [...new Set([0, 4, 8, 12, 16, 20, result.totalSteps].filter(step => step <= result.totalSteps))]
    .filter(step => step === result.totalSteps || step <= result.totalSteps - 3)
    .map(step => '<path d="M' + x(step) + ' 54V292" stroke="#d8dac6"/>'
      + '<text x="' + x(step) + '" y="307" text-anchor="middle">' + step + '</text>').join('');
  const points = result.history.map(({ residual }, k) => x(k) + ',' + y(residual)).join(' ');
  const dots = result.history.map(({ residual }, k) =>
    '<circle cx="' + x(k) + '" cy="' + y(residual) + '" r="' + (k === result.step ? 4 : 2.3)
    + '" fill="url(#' + id + '-jade)" stroke="#385b39" stroke-width=".7"/>').join('');
  const targetY = y(result.threshold);
  const actualY = y(result.residual);
  return '<rect x="411" y="54" width="204" height="238" fill="#f7f5e8"/>' + rows + columns
    + '<path d="M411 54V292H615" fill="none" stroke="' + colors.ink + '"/>'
    + '<path d="M411 ' + targetY + 'H615" stroke="' + colors.copper + '" stroke-width="1.4" stroke-dasharray="5 3"/>'
    + '<polyline points="' + points + '" fill="none" stroke="' + colors.green + '" stroke-width="2.2"/>' + dots
    + '<circle cx="' + x(result.step) + '" cy="' + actualY + '" r="7" fill="' + colors.green + '" fill-opacity=".2"/>'
    + '<text x="516" y="325" text-anchor="middle">完整迭代轮数 k</text>'
    + '<path d="M444 37h24" stroke="' + colors.copper + '" stroke-width="1.4" stroke-dasharray="5 3"/>'
    + '<text x="474" y="41">阈值 ' + powerLabel(-result.digits) + '</text>';
}

export const deepenMathModels = { iterativeLinear };
export const deepenMathVisuals = {
  iterativeLinear(_parameters, result) {
    const id = 'linear-scene-' + (++sceneNumber);
    const residualLabel = result.relative ? '相对残差' : '绝对残差';
    const progress = '第 ' + result.step + ' 轮，坐标 (' + number(result.u) + ', ' + number(result.v) + ')，'
      + residualLabel + ' ' + number(result.residual) + '，阈值 ' + number(result.threshold)
      + (result.reached ? '，当前已达到残差阈值' : '，当前未达到残差阈值')
      + (result.relative ? '' : '，两条方程重合，无唯一解');
    return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 337" role="img" aria-label="' + attribute(progress) + '"><title>'
      + progress + '</title><defs><clipPath id="' + id + '-grid"><rect x="44" y="49" width="243" height="243"/></clipPath>'
      + '<linearGradient id="' + id + '-paper" x2="1" y2="1"><stop stop-color="#f4f1d8"/><stop offset="1" stop-color="#e9eccf"/></linearGradient>'
      + '<radialGradient id="' + id + '-copper" cx=".34" cy=".23" r=".76"><stop stop-color="#fff5d2"/><stop offset=".48" stop-color="#e9a65b"/><stop offset="1" stop-color="#9b4613"/></radialGradient>'
      + '<radialGradient id="' + id + '-jade" cx=".34" cy=".23" r=".76"><stop stop-color="#e3eec5"/><stop offset="1" stop-color="#577749"/></radialGradient>'
      + '</defs><rect x="1" y="1" width="638" height="335" rx="9" fill="' + colors.panel + '" stroke="#dedcc8"/>'
      + '<g fill="' + colors.ink + '" font-family="system-ui,sans-serif" font-size="12">'
      + '<text x="44" y="25" font-size="16" font-weight="720">方程与迭代方向</text>'
      + '<text x="411" y="25" font-size="16" font-weight="720">' + residualLabel + '（对数刻度）</text>'
      + plotEquations(result, scale(result), id) + plotResidual(result, id)
      + '<text x="44" y="325" fill="' + colors.muted + '">第 ' + result.step + ' 轮 · '
      + (result.reached ? '达到残差阈值' : '尚未达到残差阈值') + '</text></g></svg>';
  },
};
