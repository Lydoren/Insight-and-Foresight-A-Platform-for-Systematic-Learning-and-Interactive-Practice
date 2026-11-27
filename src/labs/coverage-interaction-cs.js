const clamp = (value, min, max, initial) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : initial;
const stepAt = (value, max) => Math.round(clamp(value, 0, max, 0));
const check = (label, actual, expected, tolerance = 1e-10) => ({ label, actual, expected, pass: Math.abs(actual - expected) <= tolerance });
const definition = (label, courseId, chapterId, settings) => ({ subject: 'cs', label, courseId, chapterId, instrument: true, frameInterval: 750, ...settings });

export const definitions = {
  floatRounding: definition('浮点舍入与半偶边界', 'cs-floating-point', 'cs-floating-point-rounding-scale', {
    fields: [['precision', '二进制有效位数', 2, 8, 1, 4, '位'], ['input', '待舍入的正数 x', .5, 8, .001953125, 1.3125, '']],
    select: ['rule', '舍入规则', [['nearestEven', '最近值，中点取偶'], ['towardZero', '向零舍入']], 'nearestEven'],
    metrics: [['spacing', '相邻点间隔', ''], ['rounded', '舍入结果', ''], ['error', '有符号误差', '']],
    intro: '在可表示点之间定位输入，比较两侧距离，再核对中点的半偶选择。',
    formula: '正规数写成 1.b₂…bₚ × 2ᵉ；在 [2ᵉ,2ᵉ⁺¹) 内相邻间隔 Δ=2ᵉ⁻ᵖ⁺¹。中点选保留有效位末位为 0 的结果。',
    assumption: '使用 2—8 位有效数字的正数二进制教学模型，不模拟完整 IEEE 754 的指数边界、负数或非正规数。输入作为浏览器 Number 读取；中点按精确相等判断，不把附近值当成中点。误差定义为舍入结果减输入。',
    guide: '默认 4 位、x=1.3125 是中点，结果为 1.25。再设 x=1.4375，结果转为 1.5。把 x 设为 2，比较左、右间隔；最后切换向零舍入。',
  }),
  pointingTargets: definition('指向目标与操作时间模型', 'cs-hci', 'cs-hci-usability-comparison', {
    fields: [['distance', '起点至目标中心 D', 120, 480, 20, 320, 'px'], ['width', '沿移动方向的目标宽 W', 8, 96, 4, 40, 'px'], ['intercept', '教学参数 a', 0, 300, 10, 80, 'ms'], ['slope', '教学参数 b', 20, 250, 10, 120, 'ms/bit']],
    select: ['comparison', '对照方案', [['wider', '目标宽度加倍'], ['nearer', '目标距离减半'], ['scale', '距离和宽度同时加倍']], 'wider'],
    metrics: [['difficulty', '任务难度 ID', 'bit'], ['movementTime', '原方案预测时间', 'ms'], ['comparisonTime', '对照预测时间', 'ms']],
    intro: '分别改变距离、目标宽度和模型系数，检验预测变化与比较条件。',
    formula: 'Shannon 形式：ID=log₂(D/W+1)；预测移动时间 MT=a+b·ID。W 沿移动方向测量，D 到目标中心。',
    assumption: 'Fitts 模型描述有目标的快速指向任务中的统计关系。这里的 a、b 仅为可调教学参数，未用用户或设备数据拟合。图形和过程条是计算示意，不是鼠标轨迹、实测耗时或命中率；不包含查找目标、阅读、键盘操作和系统等待。',
    guide: '先保持 a、b 不变，比较加宽目标与缩短距离。再将距离和宽度同时加倍，核对 ID 是否不变。若要验证真实界面，应另行记录同设备下的成功耗时、失败与方案顺序。',
    sources: [{ title: 'MacKenzie (1992), Fitts’ Law as a Research and Design Tool in HCI, Equation 10', url: 'https://www.yorku.ca/mack/hci1992.html' }],
  }),
};

function representable(precision) {
  const values = [], first = 2 ** (precision - 1);
  // Extend beyond the input range so even its endpoints have two neighbours.
  for (let exponent = -3; exponent <= 4; exponent++) {
    for (let mantissa = first; mantissa < 2 * first; mantissa++) {
      values.push({ value: mantissa * 2 ** (exponent - precision + 1), mantissa, exponent });
    }
  }
  return values;
}

export function floatRounding(parameters = {}, progress = 0) {
  const precision = Math.round(clamp(parameters.precision, 2, 8, 4));
  const input = clamp(parameters.input, .5, 8, 1.3125);
  const rule = parameters.rule === 'towardZero' ? 'towardZero' : 'nearestEven';
  const step = stepAt(progress, 5), totalSteps = 5, values = representable(precision);
  const upperIndex = values.findIndex(point => point.value >= input);
  const exact = values[upperIndex].value === input;
  const lowerIndex = exact ? upperIndex : upperIndex - 1;
  const lower = values[lowerIndex], upper = values[upperIndex];
  const leftDistance = input - lower.value, rightDistance = upper.value - input;
  const tie = !exact && leftDistance === rightDistance;
  let selected = lower;
  if (!exact && rule === 'nearestEven') {
    selected = leftDistance < rightDistance ? lower : leftDistance > rightDistance ? upper : lower.mantissa % 2 === 0 ? lower : upper;
  }
  const roundedValue = selected.value, signedError = roundedValue - input;
  const spacingBelow = lower.value - values[lowerIndex - 1].value;
  const spacingAbove = values[upperIndex + 1].value - upper.value;
  const spacing = exact ? spacingAbove : upper.value - lower.value;
  const midpoint = exact ? null : (lower.value + upper.value) / 2;
  const binary = selected.mantissa.toString(2);
  const representation = binary[0] + '.' + binary.slice(1) + ' × 2^' + selected.exponent;
  const start = Math.max(0, lowerIndex - 3), points = values.slice(start, start + 8);
  const checks = step >= 4 ? [
    check('结果可由有效位和指数重建', roundedValue, selected.mantissa * 2 ** (selected.exponent - precision + 1)),
    check('误差与两值之差一致', signedError, roundedValue - input),
  ] : [];
  if (step >= 4 && rule === 'nearestEven') {
    checks.push(check('最近舍入满足半间隔误差界', Number(Math.abs(signedError) <= spacing / 2), 1));
    if (tie) checks.push(check('中点结果保留偶数尾位', selected.mantissa % 2, 0));
  }
  if (step >= 4 && rule === 'towardZero') checks.push(check('正数向零不越过输入', Number(roundedValue <= input && (exact || input < upper.value)), 1));
  const decision = exact ? '输入已经可表示，结果保持不变。'
    : rule === 'towardZero' ? '输入为正数，向零舍入选择左侧点；它未必是最近点。'
      : tie ? '两侧距离完全相等：选择有效位末位为 0 的点，不固定向上或向下。'
        : '两侧距离不同：选择更近的可表示点，不使用中点规则。';
  const explanations = [
    '先固定二进制有效位数，定位待表示的输入 x=' + format(input) + '。',
    exact ? '输入与一个可表示点重合；查看它两边的间距，特别留意二的整数次幂。' : '输入落在 ' + format(lower.value) + ' 与 ' + format(upper.value) + ' 之间；这些点由有效位和指数共同决定。',
    exact ? '输入无需舍入。恰在二的整数次幂时，左右相邻间隔可能不同。' : '左距 ' + format(leftDistance) + '，右距 ' + format(rightDistance) + '；' + (tie ? '当前恰好位于中点。' : '当前不在中点。'),
    decision,
    '有符号误差为 ' + format(roundedValue) + ' − ' + format(input) + ' = ' + format(signedError) + '。' + (rule === 'nearestEven' ? '最近舍入检查半间隔界。' : '向零舍入不保证半间隔误差界。'),
    exact ? '该点左间隔 ' + format(spacingBelow) + '，右间隔 ' + format(spacingAbove) + '。改变输入尺度，观察可表示点的疏密。' : decision + ' 改变有效位数后，需重新定位相邻点。',
  ];
  return { precision, input, rule, step, totalSteps, exact, tie, lower, upper, selected, points, midpoint, leftDistance, rightDistance,
    spacingBelow, spacingAbove, spacing, roundedValue, signedError, representation,
    rounded: step >= 3 ? roundedValue : null, error: step >= 4 ? signedError : null, checks, explanation: explanations[step] };
}

export function pointingTargets(parameters = {}, progress = 0) {
  const distance = clamp(parameters.distance, 120, 480, 320), width = clamp(parameters.width, 8, 96, 40);
  const intercept = clamp(parameters.intercept, 0, 300, 80), slope = clamp(parameters.slope, 20, 250, 120);
  const comparison = ['wider', 'nearer', 'scale'].includes(parameters.comparison) ? parameters.comparison : 'wider';
  const step = stepAt(progress, 5), totalSteps = 5;
  const scenario = (d, w) => ({ distance: d, width: w, ratio: d / w, difficulty: Math.log2(d / w + 1), time: intercept + slope * Math.log2(d / w + 1) });
  const baseline = scenario(distance, width);
  const alternative = comparison === 'wider' ? scenario(distance, width * 2)
    : comparison === 'nearer' ? scenario(distance / 2, width) : scenario(distance * 2, width * 2);
  const comparisonLabel = { wider: '宽度加倍', nearer: '距离减半', scale: '距离与宽度加倍' }[comparison];
  const checks = step >= 4 ? [
    check('难度的指数反算', 2 ** baseline.difficulty - 1, baseline.ratio),
    check('时间分为常数项与难度项', baseline.time - intercept, slope * baseline.difficulty),
  ] : [];
  if (step >= 5) checks.push(comparison === 'scale'
    ? check('同比缩放保持难度', alternative.difficulty, baseline.difficulty)
    : check('同系数下更低难度缩短预测时间', Number(alternative.time < baseline.time), 1));
  const explanations = [
    '从起点到目标中心定义 D，沿移动方向定义宽度 W。先保证两者使用相同坐标单位。',
    '距离 D=' + format(distance) + ' px；更远的目标会增加 D/W，其余条件暂时保持不变。',
    '宽度 W=' + format(width) + ' px；它描述沿移动方向允许落入的范围，不是控件面积。',
    '代入 ID=log₂(D/W+1)，当前难度为 ' + format(baseline.difficulty) + ' bit。它是模型变量，不是成功率。',
    '用教学参数 a=' + format(intercept) + ' ms、b=' + format(slope) + ' ms/bit，得到预测 ' + format(baseline.time) + ' ms；没有采集用户操作数据。',
    comparisonLabel + '后的预测为 ' + format(alternative.time) + ' ms。' + (comparison === 'scale' ? 'D/W 未变，所以模型给出相同预测。' : '这里比较的是同一组系数下的模型结果；真实改善需要任务对照验证。'),
  ];
  return { distance, width, intercept, slope, comparison, comparisonLabel, step, totalSteps, baseline, alternative,
    difficulty: step >= 3 ? baseline.difficulty : null,
    movementTime: step >= 4 ? baseline.time : null, comparisonTime: step >= 5 ? alternative.time : null,
    predictedDifference: step >= 5 ? alternative.time - baseline.time : null,
    checks, explanation: explanations[step] };
}

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
function format(value) {
  if (value === null) return '—';
  if (value !== 0 && Math.abs(value) < 1e-7) return value.toExponential(4);
  return Number(value.toFixed(9)).toString();
}
const text = (x, y, value, attributes = '') => `<text x="${x}" y="${y}" ${attributes}>${escape(value)}</text>`;
const line = (x1, y1, x2, y2, attributes = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attributes}/>`;
const rect = (x, y, width, height, attributes = '') => `<rect x="${x}" y="${y}" width="${width}" height="${height}" ${attributes}/>`;
const circle = (x, y, radius, attributes = '') => `<circle cx="${x}" cy="${y}" r="${radius}" ${attributes}/>`;
let serial = 0;
function scene(label, draw) {
  const id = 'coverage-cs-' + ++serial;
  return `<svg class="advanced-svg expansion-lab-plot learning-path-scene" viewBox="0 0 800 460" role="img" aria-label="${escape(label)}"><defs><linearGradient id="${id}-band" x2="0" y2="1"><stop stop-color="#e4eef5"/><stop offset="1" stop-color="#f9fbfc"/></linearGradient><marker id="${id}-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z" fill="#366fa7"/></marker></defs><g font-family="NotoSC,sans-serif" font-size="17" fill="#23413d">${draw(id)}</g></svg>`;
}

function floatScene(_parameters, r) {
  return scene(`浮点舍入第${r.step}步，输入${format(r.input)}，${r.precision}位，${r.tie ? '处于中点' : r.exact ? '恰好可表示' : '不在中点'}，结果${format(r.rounded)}`, id => {
    const min = r.points[0].value, max = r.points.at(-1).value;
    const X = value => 65 + (value - min) / (max - min) * 670;
    const dense = r.points.slice(1).some((point, index) => X(point.value) - X(r.points[index].value) < 75);
    const captionY = dense ? 279 : 269;
    const points = r.step >= 1 ? r.points.map((point, index) => {
      const chosen = r.step >= 3 && point.value === r.roundedValue;
      return line(X(point.value), 182, X(point.value), 205, 'stroke="#9fb8ce"')
        + circle(X(point.value), 194, chosen ? 8 : 5, `fill="${chosen ? '#1e7657' : '#fffdf7'}" stroke="${chosen ? '#1e7657' : '#366fa7'}" stroke-width="2"`)
        + text(X(point.value), dense && index % 2 ? 248 : 228, format(point.value), 'text-anchor="middle" font-size="12"');
    }).join('') : '';
    const distances = r.step >= 2 && !r.exact
      ? line(X(r.midpoint), 113, X(r.midpoint), 210, 'stroke="#af9471" stroke-dasharray="4 4"')
        + text(X(r.midpoint), 101, '中点 ' + format(r.midpoint), 'text-anchor="middle" font-size="14" fill="#9a7134"')
        + text(65, captionY, '左距 ' + format(r.leftDistance) + '　右距 ' + format(r.rightDistance), 'font-size="17"')
      : r.step >= 2 ? text(65, captionY, '输入已在可表示点上；无需舍入。') : text(65, captionY, '先展开相邻点，再比较距离。', 'fill="#74838d"');
    const selected = r.step >= 3 ? line(X(r.input), 147, X(r.roundedValue), 182, `stroke="#1e7657" stroke-width="2" marker-end="url(#${id}-arrow)"`) : '';
    return text(55, 31, '有限有效位下的可表示点', 'font-size="23" font-weight="650"')
      + text(745, 31, r.precision + ' 位 · 第 ' + r.step + ' / 5 步', 'text-anchor="end" font-size="16"')
      + circle(64, 64, 5, 'fill="#fffdf7" stroke="#b67b34" stroke-width="2"') + text(77, 70, '待舍入输入', 'font-size="14"')
      + circle(219, 64, 5, 'fill="#fffdf7" stroke="#366fa7" stroke-width="2"') + text(232, 70, '可表示点', 'font-size="14"')
      + circle(354, 64, 5, 'fill="#1e7657"') + text(367, 70, '所选结果', 'font-size="14"')
      + rect(55, 183, 690, 22, `fill="url(#${id}-band)"`)
      + line(55, 194, 750, 194, `stroke="#366fa7" stroke-width="2" marker-end="url(#${id}-arrow)"`)
      + points + line(X(r.input), 148, X(r.input), 184, 'stroke="#b67b34" stroke-dasharray="4 3"')
      + circle(X(r.input), 139, 7, 'fill="#fffdf7" stroke="#b67b34" stroke-width="3"')
      + text(X(r.input), 123, 'x = ' + format(r.input), 'text-anchor="middle" font-size="15" fill="#9a7134"')
      + selected + distances
      + line(55, 289, 745, 289, 'stroke="#d6e0e6"')
      + text(55, 320, r.rule === 'nearestEven' ? '最近值，中点取偶' : '正数向零舍入', 'font-size="21" font-weight="650"')
      + text(55, 352, r.step >= 3 ? '所选二进制：' + r.representation : '定位 → 比距离 → 选点 → 验误差', 'font-size="17"')
      + text(55, 385, r.step >= 4 ? '误差 = ' + format(r.signedError) : '误差待计算', 'font-size="20" fill="#366fa7"')
      + text(470, 320, r.step >= 3 ? '结果 ' + format(r.roundedValue) : '结果待选择', 'font-size="22" font-weight="650"')
      + text(470, 352, r.exact ? '左间隔 ' + format(r.spacingBelow) : '相邻间隔 ' + format(r.spacing), 'font-size="16"')
      + text(470, 383, r.exact ? '右间隔 ' + format(r.spacingAbove) : r.tie ? '中点取有效位偶数尾位' : '不将中点附近误判为中点', 'font-size="16"')
      + text(55, 437, '二进制正数教学模型；数轴随邻近点缩放。', 'font-size="15" fill="#667d8b"');
  });
}

function targetScene(_parameters, r) {
  return scene(`指向目标计算第${r.step}步，距离${r.distance}像素，宽度${r.width}像素，模型预测${format(r.movementTime)}毫秒，非实测`, id => {
    const extent = Math.max(r.baseline.distance + r.baseline.width / 2, r.alternative.distance + r.alternative.width / 2);
    const scale = 440 / extent, X = value => 65 + value * scale;
    const row = (model, y, label, visible) => {
      if (!visible) return text(65, y, '对照方案在最后一步展开', 'fill="#84949e" font-size="16"');
      const center = X(model.distance), w = model.width * scale;
      return text(65, y - 48, label, 'font-size="18" font-weight="650"')
        + line(65, y, center, y, 'stroke="#a8bccb" stroke-dasharray="4 4"')
        + rect(center - w / 2, y - 31, w, 62, `fill="url(#${id}-band)" stroke="#366fa7" stroke-width="2"`)
        + circle(65, y, 7, 'fill="#366fa7" stroke="white" stroke-width="2"')
        + line(center, y - 33, center, y + 33, 'stroke="#91aec2" stroke-dasharray="3 3"')
        + (r.step >= 1 ? line(65, y + 46, center, y + 46, `stroke="#366fa7" marker-start="url(#${id}-arrow)" marker-end="url(#${id}-arrow)"`)
          + text((65 + center) / 2, y + 66, 'D = ' + format(model.distance) + ' px', 'text-anchor="middle" font-size="14"') : '')
        + (r.step >= 2 ? text(center, y - 9, 'W', 'text-anchor="middle" font-size="16"')
          + text(center, y + 15, format(model.width), 'text-anchor="middle" font-size="13"') : '');
    };
    const barMax = Math.max(r.baseline.time, r.alternative.time), barWidth = value => value / barMax * 300;
    const bars = r.step >= 4 ? rect(100, 351, barWidth(r.baseline.time), 17, 'rx="3" fill="#366fa7"')
      + text(65, 365, '原', 'font-size="14"') + text(410, 365, format(r.baseline.time) + ' ms', 'font-size="14"')
      + (r.step >= 5 ? rect(100, 383, barWidth(r.alternative.time), 17, 'rx="3" fill="#8caec5"')
        + text(65, 397, '改', 'font-size="14"') + text(410, 397, format(r.alternative.time) + ' ms', 'font-size="14"') : '')
      : text(65, 365, '先定义距离与宽度，再计算时间预测。', 'fill="#74838d" font-size="16"');
    return text(55, 31, '距离、目标宽度与时间预测', 'font-size="23" font-weight="650"')
      + text(745, 31, '第 ' + r.step + ' / 5 步', 'text-anchor="end" font-size="16"')
      + row(r.baseline, 123, '原方案', true) + row(r.alternative, 270, r.comparisonLabel, r.step >= 5)
      + line(540, 60, 540, 408, 'stroke="#d5e0e7"')
      + text(565, 89, 'Shannon 形式', 'font-size="19" font-weight="650"')
      + text(565, 122, 'ID = log₂(D/W + 1)', 'font-size="17"')
      + text(565, 153, 'MT = a + b × ID', 'font-size="17"')
      + text(565, 200, 'D/W = ' + format(r.baseline.ratio), 'font-size="18"')
      + text(565, 233, 'ID = ' + format(r.difficulty), 'font-size="18"')
      + text(565, 276, 'a = ' + format(r.intercept) + ' ms', 'font-size="17"')
      + text(565, 308, 'b = ' + format(r.slope) + ' ms/bit', 'font-size="17"')
      + text(565, 359, '模型预测', 'font-size="23" font-weight="650" fill="#366fa7"')
      + text(565, 389, '未采集个人操作数据', 'font-size="15" fill="#6a7d89"')
      + bars + text(55, 441, '两行使用同一绘图比例；过程条展示计算步骤，不是人的移动轨迹。', 'font-size="15" fill="#667d8b"');
  });
}

export const models = { floatRounding, pointingTargets };
export const visuals = { floatRounding: floatScene, pointingTargets: targetScene };
