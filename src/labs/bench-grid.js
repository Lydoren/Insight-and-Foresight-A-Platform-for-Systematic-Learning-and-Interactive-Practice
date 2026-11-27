import { benchScene, benchText } from './bench-scene.js';

const sizes = [4, 8, 16, 32];
const source = x => 12 * x ** 2;
const analytic = (x, right) => x - x ** 4 + right * x;
const concise = value => Number(value.toPrecision(5)).toString();

export const gridDefinition = {
  subject: 'math',
  label: '边值问题与网格收敛',
  courseId: 'math-numerical-linear',
  chapterId: 'math-numerical-linear-temperature-model-verification',
  instrument: true,
  fields: [['right', '右端值 u(1)', 0, 1, .1, 0, '']],
  select: ['segments', '网格分段', sizes.map(size => [String(size), size + ' 段 · h = ' + 1 / size]), '8'],
  metrics: [['h', '网格步长 h', ''], ['residual', '最大方程残差', ''], ['error', '最大节点误差', '']],
  frameInterval: 340,
  intro: '固定两端的值，逐点解出温升，再加密网格检查误差。',
  formula: '−u″=12x²，u(0)=0。2Uᵢ−Uᵢ₋₁−Uᵢ₊₁=h²·12xᵢ²；解析解 u(x)=x−x⁴+u(1)x。',
  assumption: '在归一化长度 [0,1] 上用等距网格与中心差分。一次播放演示同一网格的求解过程。方程残差按除以 h² 后的算子计算，节点误差对照解析解。',
  guide: '先固定 8 段的最终读数，再切换到 16 段并播放。比较方程残差与最大节点误差，再改变右端值，检查哪项随边界改变。',
};

export function boundaryGrid(parameters = {}, frame = 0) {
  const requested = Number(parameters.segments);
  const segments = sizes.includes(requested) ? requested : 8;
  const right = Number.isFinite(parameters.right) ? Math.max(0, Math.min(1, parameters.right)) : 0;
  const h = 1 / segments;
  const totalSteps = segments + 2;
  const step = Number.isFinite(frame) ? Math.max(0, Math.min(totalSteps, Math.round(frame))) : 0;
  const values = Array(segments + 1).fill(null);
  values[0] = 0;
  values[segments] = right;

  const rhs = [];
  const pivots = [];
  if (step >= 1) {
    for (let i = 1; i < segments; i++) rhs[i] = h ** 2 * source(i * h);
    rhs[segments - 1] += right;
  }
  if (step >= 2) {
    pivots[1] = 2;
    for (let i = 2; i < segments; i++) {
      pivots[i] = 2 - 1 / pivots[i - 1];
      rhs[i] += rhs[i - 1] / pivots[i - 1];
    }
  }
  // Back substitution exposes exactly one interior value per playback step.
  const currentNode = segments - Math.max(0, Math.min(segments - 1, step - 2));
  for (let i = segments - 1; i >= currentNode; i--) {
    const nextUnknown = i === segments - 1 ? 0 : values[i + 1];
    values[i] = (rhs[i] + nextUnknown) / pivots[i];
  }

  const nodes = values.map((value, i) => ({ x: i * h, value }));
  const checks = [];
  let residual = null;
  let error = null;
  let explanation;
  if (step === totalSteps) {
    residual = Math.max(...nodes.slice(1, -1).map(({ x, value }, i) =>
      Math.abs(source(x) - (2 * value - values[i] - values[i + 2]) / h ** 2)));
    error = Math.max(...nodes.map(({ x, value }) => Math.abs(analytic(x, right) - value)));
    checks.push(
      { label: '离散方程最大残差', actual: residual, expected: 0, pass: residual < 1e-10 },
      { label: '最大节点误差与 h²/4', actual: error, expected: h ** 2 / 4,
        pass: Math.abs(error - h ** 2 / 4) < 1e-10 },
    );
    explanation = '离散方程最大残差为 ' + concise(residual) + '，最大节点误差为 ' + concise(error) + '。加密一倍再比较这两个量。';
  } else if (step === 0) {
    explanation = '标出两端值与网格位置。绿色曲线是已知解析解，底部小点表示尚待求值的位置。';
  } else if (step === 1) {
    explanation = '装配 ' + (segments - 1) + ' 条内部方程，并把已知右端值移到最后一条方程的右侧。';
  } else if (step === 2) {
    explanation = '从左到右消去每行的左侧未知量，最后一行只剩最右侧的内部节点。';
  } else {
    explanation = '从右往左代回已知节点，得到 U' + currentNode + ' = ' + concise(values[currentNode]) + '。';
  }
  return { segments, right, h, step, totalSteps, nodes, currentNode, residual, error, checks, explanation };
}

export function gridVisual(_parameters, result) {
  const exact = Array.from({ length: 81 }, (_, i) => ({ x: i / 80, value: analytic(i / 80, result.right) }));
  const yMax = Math.ceil(Math.max(...exact.map(point => point.value)) * 4) / 4;
  const compact = globalThis.matchMedia?.('(max-width: 760px)').matches === true;
  const left = compact ? 381 : 354;
  const top = 63;
  const right = compact ? 730 : 744;
  const bottom = 382;
  const X = x => left + (right - left) * x;
  const Y = value => bottom - (bottom - top) * value / yMax;
  const grid = '#d4cab9';
  const ink = '#245346';
  const gold = '#a2611c';
  const line = (x1, y1, x2, y2, style) =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" ' + style + '/>';
  const mark = (x, y, radius, style) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" ' + style + '/>';
  const poly = (nodes, style) =>
    '<polyline points="' + nodes.map(({ x, value }) => X(x) + ',' + Y(value)).join(' ') + '" fill="none" ' + style + '/>';
  const tickText = 'font-size="15" fill="#354e44"';
  let gridLines = '';
  for (let i = 0; i <= 8; i++) {
    const x = i / 8;
    const y = yMax * i / 8;
    const xPixel = X(x);
    const yPixel = Y(y);
    gridLines += line(xPixel, top, xPixel, bottom, 'stroke="' + grid + '"');
    gridLines += line(left, yPixel, X(1), yPixel, 'stroke="' + grid + '"');
    if (i % 2 === 0) {
      gridLines += benchText(xPixel, bottom + 26, concise(x), tickText + ' text-anchor="middle"');
      if (i > 0) gridLines += benchText(left - 9, yPixel + 5, concise(y), tickText + ' text-anchor="end"');
    }
  }

  const drawnNodes = result.nodes.filter(point => point.value !== null);
  const active = result.step >= 3 && result.step < result.totalSteps ? result.currentNode : -1;
  const stepTitle = result.step === 0 ? '标出边界'
    : result.step === 1 ? '装配方程'
    : result.step === 2 ? '顺序消元'
    : result.error === null ? '回代求值'
    : '核对误差';
  const drawing = gridLines
    + '<path d="M' + left + ' 46l-5 12h10z M' + (right + 18) + ' 382l-13 -5v10z" fill="' + ink + '"/>'
    + line(left, bottom, right + 11, bottom, 'stroke="' + ink + '" stroke-width="2"')
    + line(left, bottom, left, 52, 'stroke="' + ink + '" stroke-width="2"')
    + benchText(left + 11, 48, 'u', 'font-family="serif" font-style="italic" font-size="26" fill="' + ink + '"')
    + benchText(right + 24, 388, 'x', 'font-family="serif" font-style="italic" font-size="26" fill="' + ink + '"')
    + poly(exact, 'stroke="' + ink + '" stroke-width="3"')
    + (result.error !== null ? poly(drawnNodes, 'stroke="' + gold + '" stroke-width="1.6" stroke-dasharray="4 5"') : '')
    + result.nodes.filter(point => point.value === null).map(({ x }) =>
      mark(X(x), bottom, 2, 'fill="#927d63"')).join('')
    + drawnNodes.map(({ x, value }) => {
      const xPixel = X(x);
      const yPixel = Y(value);
      const radius = result.segments > 16 ? 3 : 4;
      const highlight = x === active * result.h ? mark(xPixel, yPixel, 9,
        'fill="#e5bb7b" stroke="' + gold + '" stroke-width="1.2" opacity=".65"') : '';
      return highlight + mark(xPixel, yPixel, radius, 'fill="#ba7829" stroke="#7d4a16" stroke-width="1.1"');
    }).join('')
    + line(369, 446, 393, 446, 'stroke="' + ink + '" stroke-width="3"')
    + benchText(401, 452, '解析解', 'font-size="17"')
    + mark(485, 446, 4, 'fill="#ba7829" stroke="#7d4a16"')
    + benchText(496, 452, '网格解', 'font-size="17"')
    + benchText(741, 452, stepTitle, 'text-anchor="end" font-size="19" font-weight="650" fill="' + ink + '"');
  return benchScene('boundaryGrid', {
    label: '边值问题与网格收敛。' + result.explanation,
    kicker: '网格步长',
    value: String(result.h),
    detail: result.segments + ' 等分',
    drawing,
  });
}
