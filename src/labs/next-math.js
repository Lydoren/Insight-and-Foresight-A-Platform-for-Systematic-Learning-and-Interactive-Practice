export const nextMathDefinitions = {
  markovTraffic: {
    subject: 'math',
    label: '交通状态的长期分布',
    intro: '在畅通与拥堵之间逐步更新，观察两种状态的概率是否趋于稳定。',
    courseId: 'math-markov',
    chapterId: 'math-markov-stationary-distribution',
    instrument: true,
    frameInterval: 310,
    presets: [['逐步稳定', { enter: 20, leave: 30, initial: 10 }], ['往复振荡', { enter: 100, leave: 100, initial: 10 }]],
    fields: [
      ['enter', '畅通转拥堵概率 a', 0, 100, 1, 20, '%'],
      ['leave', '拥堵转畅通概率 b', 0, 100, 1, 30, '%'],
      ['initial', '初始拥堵占比', 0, 100, 1, 10, '%'],
    ],
    formula: 'qₜ₊₁ = a + (1 − a − b)qₜ。若 a + b > 0，平稳拥堵占比为 a/(a + b)。',
    assumption: '每一步对应同样长的观测间隔，转移概率固定。曲线展示模型推算的精确分布。箭头标签是条件概率，流带的亮度和粗细随上一步跨状态的概率质量改变。参考步数从初始状态计算，误差指当前拥堵概率与平稳值之差的绝对值，小于 1 个百分点才算达到，计算结果可能超过 24 步的图示范围。无法定义唯一平稳值或始终达不到阈值时显示横线。',
    guide: '把初始拥堵占比设为 0% 和 80%，分别播放并比较两条轨迹到 40% 参考线的距离。再将 a 和 b 都调到 100%，观察明明存在平稳分布，为什么仍会逐步来回跳变。',
    metrics: [['clearStationary', '平稳畅通概率', '%'], ['jamStationary', '平稳拥堵概率', '%'], ['convergenceStep', '误差小于 1 个百分点', '步']],
  },
};

const totalSteps = 24;
const boundedPercent = (value, fallback) => Math.max(0, Math.min(100, Math.round(Number.isFinite(value) ? value : fallback)));

function firstConvergedStep(initial, enter, leave) {
  const sum = enter + leave;
  if (sum === 0) return null;
  const difference = Math.abs(initial * sum - 100 * enter);
  if (difference < sum) return 0;
  const factor = Math.abs(100 - sum);
  if (factor === 0) return 1;
  if (factor === 100) return null;

  const estimate = Math.floor(Math.log(sum / difference) / Math.log(factor / 100)) + 1;
  // Compare the integer cross-products to keep exact equality outside the strict threshold.
  const belowLimit = step => BigInt(difference) * BigInt(factor) ** BigInt(step) < BigInt(sum) * 100n ** BigInt(step);
  if (!belowLimit(estimate)) return estimate + 1;
  return belowLimit(estimate - 1) ? estimate - 1 : estimate;
}

function markovTraffic(parameters = {}, frame = 0) {
  const enterPercent = boundedPercent(parameters.enter, 20);
  const leavePercent = boundedPercent(parameters.leave, 30);
  const initialPercent = boundedPercent(parameters.initial, 10);
  const enter = enterPercent / 100;
  const leave = leavePercent / 100;
  const initial = initialPercent / 100;
  const step = Math.max(0, Math.min(totalSteps, Math.round(Number(frame) || 0)));
  const combined = enterPercent + leavePercent;
  const jamStationary = combined === 0 ? null : enterPercent / combined;
  const clearStationary = jamStationary === null ? null : 1 - jamStationary;
  const history = [initial];
  for (let index = 1; index <= step; index++) {
    const last = history[index - 1];
    history.push((1 - last) * enter + last * (1 - leave));
  }
  const jam = history.at(-1);
  const previous = history[Math.max(0, step - 1)];
  return {
    step, totalSteps, enter, leave, jam, clear: 1 - jam, history,
    intoJam: (1 - previous) * enter,
    intoClear: previous * leave,
    jamStationary, clearStationary,
    convergenceStep: firstConvergedStep(initialPercent, enterPercent, leavePercent),
  };
}

const green = '#326044';
const amber = '#995024';
const ink = '#37463b';
const brass = '#9c783a';
const graph = { left: 332, right: 606, top: 92, bottom: 276 };
const x = step => graph.left + step / totalSteps * (graph.right - graph.left);
const y = probability => graph.bottom - probability * (graph.bottom - graph.top);
const percent = value => (value * 100).toFixed(1).replace(/\.0$/, '') + '%';
const probabilityLabel = value => value.toFixed(2);
let sceneNumber = 0;

function plotMarkup(result) {
  const horizontal = [0, .2, .4, .6, .8, 1].map(tick =>
    '<path d="M' + graph.left + ' ' + y(tick) + 'H' + graph.right + '" stroke="#ded5c4"/>'
    + '<text x="323" y="' + (y(tick) + 4) + '" text-anchor="end">' + tick.toFixed(1) + '</text>'
  ).join('');
  const vertical = [0, 6, 12, 18, 24].map(tick =>
    '<path d="M' + x(tick) + ' ' + graph.top + 'V' + graph.bottom + '" stroke="#ded5c4"/>'
    + '<text x="' + x(tick) + '" y="295" text-anchor="middle">' + tick + '</text>'
  ).join('');
  const curves = [
    [green, result.history.map(value => 1 - value), result.clearStationary],
    [amber, result.history, result.jamStationary],
  ];
  const traces = curves.map(([color, history, equilibrium]) => {
    const samples = history.map((value, index) => x(index).toFixed(2) + ',' + y(value).toFixed(2)).join(' ');
    const reference = equilibrium === null ? ''
      : '<path d="M' + graph.left + ' ' + y(equilibrium) + 'H' + graph.right
        + '" stroke="' + color + '" stroke-width="1.15" stroke-opacity=".65" stroke-dasharray="4 4"/>';
    return reference + '<polyline points="' + samples + '" fill="none" stroke="' + color
      + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
      + '<circle cx="' + x(result.step) + '" cy="' + y(history.at(-1)) + '" r="4.2" fill="' + color
      + '" stroke="#f9f3e8" stroke-width="1.4"/>';
  }).join('');
  return '<g fill="' + ink + '" font-size="12">'
    + '<text x="469" y="45" text-anchor="middle" font-size="17" font-weight="700">状态概率随时间变化</text>'
    + '<path d="M342 66h18" stroke="' + green + '" stroke-width="2.6"/>'
    + '<text x="365" y="70">畅通</text>'
    + '<path d="M415 66h18" stroke="' + amber + '" stroke-width="2.6"/>'
    + '<text x="438" y="70">拥堵</text>'
    + (result.jamStationary === null ? '' : '<path d="M488 66h18" stroke="#726856" stroke-dasharray="4 3"/>'
      + '<text x="511" y="70">平稳值</text>')
    + horizontal + vertical
    + '<path d="M' + graph.left + ' ' + graph.top + 'V' + graph.bottom + 'H' + graph.right + '" fill="none" stroke="' + ink + '"/>'
    + traces + '<text x="469" y="320" text-anchor="middle" font-size="14">时间步</text></g>';
}

function plate(xPosition, yPosition, value, id) {
  return '<g transform="translate(' + xPosition + ' ' + yPosition + ')">'
    + '<rect x="-19" y="-10" width="38" height="20" rx="4" fill="url(#' + id + '-plate)" stroke="#a78743"/>'
    + '<circle cx="-15.5" cy="0" r="1.1" fill="' + brass + '"/>'
    + '<circle cx="15.5" cy="0" r="1.1" fill="' + brass + '"/>'
    + '<text y="4.4" text-anchor="middle" fill="#53482c" font-size="12.5" font-weight="700">'
    + probabilityLabel(value) + '</text></g>';
}

const crossRoutes = [
  { path: 'M100 150C128 104 190 104 218 150', sourceX: 100, targetX: 218, bendX: 28, edgeY: 150, bendY: 104 },
  { path: 'M218 220C190 266 128 266 100 220', sourceX: 218, targetX: 100, bendX: -28, edgeY: 220, bendY: 266 },
];

function brassRoute(path, id, width, opacity) {
  return '<path d="' + path + '" fill="none" stroke="#b39054" stroke-opacity=".18" stroke-width="' + (width + 4) + '" stroke-linecap="round"/>'
    + '<path d="' + path + '" fill="none" stroke="url(#' + id + '-brass)" stroke-width="' + width
    + '" opacity="' + opacity + '" stroke-linecap="round" marker-end="url(#' + id + '-arrow)"/>';
}

function movingFlow(route, mass, step, color) {
  if (step === 0 || mass === 0) return '';
  const time = (step % 6 + 1) / 7;
  const rest = 1 - time;
  const { sourceX, targetX, bendX, edgeY, bendY } = route;
  const cx = rest ** 3 * sourceX + 3 * rest ** 2 * time * (sourceX + bendX)
    + 3 * rest * time ** 2 * (targetX - bendX) + time ** 3 * targetX;
  const cy = (rest ** 3 + time ** 3) * edgeY + 3 * rest * time * bendY;
  return '<circle cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2)
    + '" r="' + (3 + Math.sqrt(mass) * 5).toFixed(2) + '" fill="' + color + '" fill-opacity=".86" stroke="#fff9dd" stroke-width="1.3"/>';
}

function medallion(cx, name, chance, tone, id) {
  return '<g transform="translate(' + cx + ' 185)">'
    + '<ellipse cx="0" cy="34" rx="39" ry="9" fill="#544024" opacity=".13"/>'
    + '<circle r="40" fill="url(#' + id + '-brass)" stroke="#89632f" stroke-width=".8"/>'
    + '<circle r="36.5" fill="url(#' + id + '-' + tone + ')" stroke="#e2d1a8" stroke-width="1.4"/>'
    + '<path d="M-26 -18Q-15 -33 2 -33" fill="none" stroke="#fff6d8" stroke-width="1.6" opacity=".56"/>'
    + '<text y="-1" text-anchor="middle" fill="#fff9e9" font-size="19" font-weight="700">' + name + '</text>'
    + '<text y="18" text-anchor="middle" fill="#fff9e9" font-size="14">' + percent(chance) + '</text></g>';
}

function flowMarkup(result, id) {
  return brassRoute(crossRoutes[0].path, id, 3 + 4 * Math.sqrt(result.intoJam), result.enter === 0 ? .24 : 1)
    + brassRoute(crossRoutes[1].path, id, 3 + 4 * Math.sqrt(result.intoClear), result.leave === 0 ? .24 : 1)
    + brassRoute('M50 152C10 123 12 219 45 206', id, 3, result.enter === 1 ? .24 : 1)
    + brassRoute('M268 152C307 123 306 219 273 206', id, 3, result.leave === 1 ? .24 : 1)
    + movingFlow(crossRoutes[0], result.intoJam, result.step, amber)
    + movingFlow(crossRoutes[1], result.intoClear, result.step, green)
    + medallion(76, '畅通', result.clear, 'jade', id)
    + medallion(242, '拥堵', result.jam, 'copper', id)
    + plate(159, 107, result.enter, id) + plate(159, 264, result.leave, id)
    + plate(41, 133, 1 - result.enter, id) + plate(277, 133, 1 - result.leave, id);
}

function markovVisual(_parameters, result) {
  const id = 'markov-scene-' + (++sceneNumber);
  const label = '第 ' + result.step + ' 步，畅通 ' + percent(result.clear) + '，拥堵 ' + percent(result.jam)
    + (result.jamStationary === null ? '。任意初始分布保持原样。' : '，平稳拥堵概率 ' + percent(result.jamStationary) + '。');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 340" role="img" aria-label="' + label + '">'
    + '<title>' + label + '</title><defs>'
    + '<linearGradient id="' + id + '-brass" x1="0" y1="0" x2="0" y2="1">'
    + '<stop stop-color="#d0ad65"/><stop offset=".28" stop-color="#ffefbd"/><stop offset=".53" stop-color="#a67b35"/><stop offset=".76" stop-color="#8b632c"/><stop offset="1" stop-color="#c9a761"/></linearGradient>'
    + '<linearGradient id="' + id + '-plate" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff4d0"/><stop offset="1" stop-color="#debf84"/></linearGradient>'
    + '<radialGradient id="' + id + '-jade" cx=".34" cy=".21" r=".82"><stop stop-color="#7a9d6d"/><stop offset=".57" stop-color="#436c48"/><stop offset="1" stop-color="#254735"/></radialGradient>'
    + '<radialGradient id="' + id + '-copper" cx=".36" cy=".21" r=".83"><stop stop-color="#dc9b63"/><stop offset=".61" stop-color="#a9572c"/><stop offset="1" stop-color="#7a3e23"/></radialGradient>'
    + '<linearGradient id="' + id + '-paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f9f5ec"/><stop offset="1" stop-color="#eee5d5"/></linearGradient>'
    + '<marker id="' + id + '-arrow" viewBox="0 0 10 10" markerWidth="2.5" markerHeight="2.5" refX="8.5" refY="5" orient="auto"><path d="M0 0L10 5L0 10L2.5 5Z" fill="#ad8745" stroke="#6c572f" stroke-width=".6"/></marker>'
    + '</defs><rect width="640" height="340" rx="12" fill="url(#' + id + '-paper)"/>'
    + flowMarkup(result, id) + plotMarkup(result) + '</svg>';
}

export const nextMathModels = { markovTraffic };
export const nextMathVisuals = { markovTraffic: markovVisual };
