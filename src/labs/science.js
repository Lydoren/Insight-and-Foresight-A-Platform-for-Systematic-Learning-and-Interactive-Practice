import { registerExperimentReading } from './experiment-evidence.js';
import { motion, pendulum, circuit, regression, sampling } from './science-models.js';
import {labScene} from './scenes.js';
import { parseCSV, numericSummary } from '../tools/data-analysis.js';

const COPPER = '#a36a3d';
const TEAL = '#218183';
const INK = '#233b35';
let instance = 0;
const escapeHTML = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const number = (value, digits = 3) => {
  if (value === null || value === undefined) return '未定义';
  if (!Number.isFinite(value)) return '超出范围';
  if (value !== 0 && (Math.abs(value) >= 1e6 || Math.abs(value) < 0.001)) return value.toExponential(2);
  return Number(value.toFixed(digits)).toString();
};
const metric = (label, value, unit = '') => `<div class="science-metric"><span>${label}</span><strong>${value}<small>${unit}</small></strong></div>`;
const numericSnapshot = (value) => JSON.parse(JSON.stringify(value));

function domain(values, includeZero = false) {
  const data = includeZero ? [...values, 0] : values;
  let min = data[0]; let max = data[0];
  for (const value of data) { min = Math.min(min, value); max = Math.max(max, value); }
  const padding = min === max ? Math.max(1, Math.abs(min) * 0.1) : (max - min) * 0.12;
  return [min - padding, max + padding];
}

function graph({ xDomain, yDomain, title, xLabel = 'x', yLabel = 'y', color = TEAL, width = 660, height = 360 }, draw) {
  const pad = { l: 63, r: 20, t: 30, b: 55 }; const clip = `science-plot-${++instance}`;
  const x = (value) => pad.l + (value - xDomain[0]) / (xDomain[1] - xDomain[0]) * (width - pad.l - pad.r);
  const y = (value) => height - pad.b - (value - yDomain[0]) / (yDomain[1] - yDomain[0]) * (height - pad.t - pad.b);
  const line = (a, b, stroke = color, dashed = false) => `<line x1="${x(a[0])}" y1="${y(a[1])}" x2="${x(b[0])}" y2="${y(b[1])}" stroke="${stroke}" stroke-width="${dashed ? 1.5 : 2.5}"${dashed ? ' stroke-dasharray="5 4"' : ''}/>`;
  const dot = (point, radius = 4, fill = color) => `<circle cx="${x(point[0])}" cy="${y(point[1])}" r="${radius}" fill="${fill}" stroke="#fffdf7" stroke-width="1.5"/>`;
  const curve = (fn) => `<path d="${Array.from({ length: 101 }, (_, index) => { const value = xDomain[0] + (xDomain[1] - xDomain[0]) * index / 100; return `${index ? 'L' : 'M'}${x(value)},${y(fn(value))}`; }).join(' ')}" fill="none" stroke="${color}" stroke-width="2.8"/>`;
  let grid = '';
  for (let i = 0; i <= 4; i += 1) {
    const xv = xDomain[0] + (xDomain[1] - xDomain[0]) * i / 4;
    const yv = yDomain[0] + (yDomain[1] - yDomain[0]) * i / 4;
    grid += `<line x1="${x(xv)}" x2="${x(xv)}" y1="${pad.t}" y2="${height - pad.b}" stroke="#dce3db"/><text x="${x(xv)}" y="${height - 30}" text-anchor="middle" fill="#62736b" font-size="14">${number(xv, 2)}</text><line x1="${pad.l}" x2="${width - pad.r}" y1="${y(yv)}" y2="${y(yv)}" stroke="#dce3db"/><text x="${pad.l - 9}" y="${y(yv) + 5}" text-anchor="end" fill="#62736b" font-size="14">${number(yv, 2)}</text>`;
  }
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHTML(title)}" xmlns="http://www.w3.org/2000/svg"><title>${escapeHTML(title)}</title><defs><clipPath id="${clip}"><rect x="${pad.l}" y="${pad.t}" width="${width - pad.l - pad.r}" height="${height - pad.t - pad.b}"/></clipPath></defs>${grid}<path d="M${pad.l} ${pad.t}V${height - pad.b}H${width - pad.r}" fill="none" stroke="#61766b"/><g clip-path="url(#${clip})">${draw({ x, y, line, dot, curve })}</g><text x="${width / 2}" y="${height - 5}" text-anchor="middle" fill="${INK}" font-size="16">${escapeHTML(xLabel)}</text><text x="${pad.l}" y="19" fill="${INK}" font-size="16">${escapeHTML(yLabel)}</text></svg>`;
}

function motionView(parameters) {
  const result = motion({ ...parameters, initialPosition: 0 });
  const timeline = Array.from({ length: 101 }, (_, index) => motion({ ...parameters, initialPosition: 0, time: index / 10 }));
  const positionDomain = domain(timeline.map((point) => point.position), true);
  const speedDomain = domain(timeline.map((point) => point.velocity), true);
  const trackX = (position) => 45 + (position - positionDomain[0]) / (positionDomain[1] - positionDomain[0]) * 570;
  const cart = trackX(result.position);
  const ticks = Array.from({ length: 7 }, (_, index) => {
    const value = positionDomain[0] + (positionDomain[1] - positionDomain[0]) * index / 6;
    return `<path d="M${trackX(value)} 91V101" stroke="#9b8b72"/><text x="${trackX(value)}" y="124" text-anchor="middle" fill="#746752" font-size="14">${number(value, 1)}</text>`;
  }).join('');
  const track = `<svg viewBox="0 0 660 150" role="img" aria-label="小车位置 ${number(result.position)} 米" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="science-bronze" x2="0" y2="1"><stop stop-color="#e9c894"/><stop offset=".45" stop-color="#a77743"/><stop offset=".65" stop-color="#d6ad70"/><stop offset="1" stop-color="#846038"/></linearGradient><radialGradient id="science-sphere" cx="32%" cy="25%"><stop stop-color="#fff0c8"/><stop offset=".4" stop-color="#c6a06b"/><stop offset="1" stop-color="#775338"/></radialGradient></defs><path d="M28 87H632" stroke="#9e9e8e" stroke-width="6"/>${ticks}<g transform="translate(${cart},0)"><rect x="-23" y="57" width="46" height="25" rx="6" fill="url(#science-bronze)" stroke="#906638"/><path d="M-19 61H19" stroke="#f2dbb3" stroke-width="2"/><rect x="-11" y="47" width="23" height="14" rx="3" fill="#cfac7c"/><circle cx="-13" cy="84" r="8" fill="#4f5954" stroke="#b0ada1" stroke-width="2"/><circle cx="13" cy="84" r="8" fill="#4f5954" stroke="#b0ada1" stroke-width="2"/><circle cx="-13" cy="84" r="3" fill="#d9dfd7"/><circle cx="13" cy="84" r="3" fill="#d9dfd7"/></g><text x="630" y="145" text-anchor="end" fill="#746752" font-size="14">位置 x（m）</text></svg>`;
  const positionChart = graph({ xDomain: [0, 10], yDomain: positionDomain, title: '匀加速运动的位置—时间图', xLabel: '时间 t（s）', yLabel: '位置 x（m）', color: COPPER, width: 360, height: 280 }, (g) => g.curve((time) => motion({ ...parameters, time }).position) + g.dot([parameters.time, result.position], 5));
  const speedChart = graph({ xDomain: [0, 10], yDomain: speedDomain, title: '匀加速运动的速度—时间图', xLabel: '时间 t（s）', yLabel: '速度 v（m/s）', color: COPPER, width: 360, height: 280 }, (g) => g.curve((time) => motion({ ...parameters, time }).velocity) + g.dot([parameters.time, result.velocity], 5));
  return { visual: `<div class="science-track">${track}</div><div class="science-chart-pair"><div><h4>位置—时间</h4>${positionChart}</div><div><h4>速度—时间</h4>${speedChart}</div></div>`,
    metrics: metric('当前位置', number(result.position), 'm') + metric('当前速度', number(result.velocity), 'm/s'),
    detail: 'x(t) = v₀t + ½at²　·　v(t) = v₀ + at',
    assumption: '初始位置为 0 m；物体沿一条直线运动，加速度保持恒定。轨道刻度与图像纵轴随参数调整，标记对应当前时间。', result };
}

function pendulumView(parameters) {
  const model = pendulum(parameters);
  const angle = parameters.amplitudeDegrees * Math.cos(2 * Math.PI * parameters.time / model.period);
  const radians = angle * Math.PI / 180; const amplitude = parameters.amplitudeDegrees * Math.PI / 180;
  const pixels = 82 * parameters.length; const pivot = [210, 38];
  const position = [pivot[0] + pixels * Math.sin(radians), pivot[1] + pixels * Math.cos(radians)];
  const left = [pivot[0] - pixels * Math.sin(amplitude), pivot[1] + pixels * Math.cos(amplitude)];
  const right = [pivot[0] + pixels * Math.sin(amplitude), pivot[1] + pixels * Math.cos(amplitude)];
  const swing = `<svg viewBox="0 0 420 300" role="img" aria-label="摆长 ${parameters.length} 米，当前近似摆角 ${number(angle)} 度" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="science-bronze" x2="0" y2="1"><stop stop-color="#e9c894"/><stop offset=".45" stop-color="#a77743"/><stop offset=".65" stop-color="#d6ad70"/><stop offset="1" stop-color="#846038"/></linearGradient><radialGradient id="science-sphere" cx="32%" cy="25%"><stop stop-color="#fff0c8"/><stop offset=".4" stop-color="#c6a06b"/><stop offset="1" stop-color="#775338"/></radialGradient></defs><path d="M145 28H275" stroke="#8c9382" stroke-width="5"/><path d="M210 38V266" stroke="#c9c5b3" stroke-dasharray="5 5"/><path d="M${left.join(' ')}A${pixels} ${pixels} 0 0 0 ${right.join(' ')}" fill="none" stroke="#b89c76" stroke-dasharray="4 5"/><path d="M210 38L${position.join(' ')}" stroke="${COPPER}" stroke-width="3"/><circle cx="210" cy="38" r="5" fill="#586658"/><circle cx="${position[0]}" cy="${position[1]}" r="17" fill="url(#science-sphere)" stroke="#9d7348" stroke-width="2"/><text x="24" y="286" fill="#746752" font-size="16">θ(t) ≈ θ₀ cos(2πt/T)</text><text x="250" y="80" fill="${COPPER}" font-size="18">${number(angle)}°</text></svg>`;
  const angleChart = graph({ xDomain: [0, 10], yDomain: [-Math.max(parameters.amplitudeDegrees * 1.15, 1), Math.max(parameters.amplitudeDegrees * 1.15, 1)], title: '小角度近似摆角随时间变化', xLabel: '时间 t（s）', yLabel: '近似摆角（°）', color: COPPER, width: 480, height: 240 }, (g) => g.curve((time) => parameters.amplitudeDegrees * Math.cos(2 * Math.PI * time / model.period)) + g.dot([parameters.time, angle], 5));
  return { visual: `<div class="science-pendulum">${swing}</div>${angleChart}`,
    metrics: metric('近似周期', number(model.period), 's') + metric('当前近似摆角', number(angle), '°'),
    detail: 'T ≈ 2π√(L/g)　·　g = 9.80665 m/s²',
    assumption: `${model.note} 理想单摆忽略阻力和摆线质量；摆角随时间的动画也采用小角度近似。`,
    result: { ...model, time: parameters.time, angleDegrees: angle, positionMeters: [parameters.length * Math.sin(radians), -parameters.length * Math.cos(radians)] } };
}

function circuitView(parameters) {
  const { resistance1, resistance2, voltage, connection } = parameters;
  const result = circuit({ resistances: [resistance1, resistance2], voltage, connection });
  const resistor = (x, y, index) => `<rect x="${x}" y="${y - 18}" width="124" height="36" rx="5" fill="#efe0c8" stroke="${COPPER}" stroke-width="2"/><text x="${x + 62}" y="${y + 6}" text-anchor="middle" fill="#755134" font-size="17">R${index + 1} = ${result.resistances[index]} Ω</text>`;
  const arrow = (x, y, index) => `<path d="M${x} ${y}h45m-7 -5l7 5l-7 5" fill="none" stroke="#456c9d" stroke-width="2"/><text x="${x + 24}" y="${y - 12}" text-anchor="middle" fill="#456c9d" font-size="16">${number(result.branchCurrents[index])} A</text>`;
  const battery = (x, y) => `<path d="M${x - 18} ${y}h36M${x - 10} ${y + 13}h20" stroke="${COPPER}" stroke-width="3"/><text x="${x + 25}" y="${y + 12}" fill="#755134" font-size="16">${voltage} V</text>`;
  const wires = connection === 'series'
    ? `<path d="M45 134V82H150M274 82H380M504 82H615V225H45V147"/><g>${resistor(150, 82, 0)}${resistor(380, 82, 1)}${arrow(303, 82, 0)}${battery(45, 134)}</g><text x="212" y="124" text-anchor="middle" fill="#755134" font-size="16">电压 ${number(result.voltageDrops[0])} V</text><text x="442" y="124" text-anchor="middle" fill="#755134" font-size="16">电压 ${number(result.voltageDrops[1])} V</text>`
    : `<path d="M125 140V70H270M394 70H545V140M125 140V200H270M394 200H545V140M125 140H45V244M45 257V280H615V140H545"/><g>${resistor(270, 70, 0)}${resistor(270, 200, 1)}${arrow(175, 70, 0)}${arrow(175, 200, 1)}${battery(45, 244)}</g><circle cx="125" cy="140" r="4"/><circle cx="545" cy="140" r="4"/>`;
  const drawing = `<svg viewBox="0 0 660 310" role="img" aria-label="${connection === 'series' ? '串联' : '并联'}电路，等效电阻 ${number(result.equivalentResistance)} 欧姆，总电流 ${number(result.totalCurrent)} 安培" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#7d8c78" stroke-width="2.5">${wires.replaceAll('<text ', '<text stroke="none" ')}</g></svg>`;
  return { visual: drawing,
    metrics: metric('等效电阻', number(result.equivalentResistance), 'Ω') + metric('总电流', number(result.totalCurrent), 'A') + metric('R₁ 电流', number(result.branchCurrents[0]), 'A') + metric('R₂ 电流', number(result.branchCurrents[1]), 'A'),
    detail: `${connection === 'series' ? 'R = R₁ + R₂' : '1/R = 1/R₁ + 1/R₂'}　·　I = U/R　·　总功率 ${number(result.totalPower)} W`,
    assumption: '理想直流电源与线性电阻；忽略导线电阻和温升。电阻必须大于 0。箭头用于指示正电压下的约定电流方向，不表示电子移动速度。', result };
}

const CSV_EXAMPLE = 'x,y\n1,2\n2,3.5\n3,4\n4,5.5\n6,7.5\n7,8\n8,9.5\n9,11';
const SAMPLE_EXAMPLE = '2, 4, 4, 4, 5, 5, 7, 9';

function parsePoints(text) {
  const parsed = parseCSV(text);
  if (parsed.width !== 2) throw new Error('请输入两列 x、y 数据；每一行都应有两列。');
  const hasHeader = parsed.rows[0].every((value, index) => value.trim().toLowerCase() === ['x', 'y'][index]);
  const rows = hasHeader ? parsed.rows.slice(1) : parsed.rows;
  if (rows.length > 200) throw new Error('此实验最多展示 200 个点；更多数据请使用数据分析。');
  return rows.map((row, index) => {
    const checked = numericSummary(row);
    if (checked.numericCount !== 2) throw new Error(`第 ${index + (hasHeader ? 2 : 1)} 条记录必须是两个有限数值，空值不能当作 0。`);
    return { x: checked.numericValues[0], y: checked.numericValues[1] };
  });
}
function parseSamples(text) {
  const tokens = text.trim() ? text.trim().split(/[\s,，;；]+/u).filter(Boolean) : [];
  if (!tokens.length) throw new Error('请至少输入一个观测值。');
  if (tokens.length > 200) throw new Error('此实验最多展示 200 个观测值；更多数据请使用数据分析。');
  const checked = numericSummary(tokens);
  if (checked.nonNumericCount || checked.emptyCount) throw new Error(`第 ${checked.nonNumericIndices[0] + 1} 项不是有限数值，请检查输入。`);
  return checked.numericValues;
}

function regressionView(points) {
  const fit = regression(points); const xDomain = domain(points.map((point) => point.x));
  const predict = (x) => fit.meanY + fit.slope * (x - fit.meanX);
  const yDomain = domain([...points.map((point) => point.y), predict(xDomain[0]), predict(xDomain[1])]);
  const chart = graph({ xDomain, yDomain, title: `最小二乘拟合 ${points.length} 个点，斜率 ${number(fit.slope)}，R² ${number(fit.rSquared)}` }, (g) => points.map((point, index) => g.line([point.x, point.y], [point.x, fit.fittedValues[index]], '#a6c7c4', true)).join('') + g.line([xDomain[0], predict(xDomain[0])], [xDomain[1], predict(xDomain[1])]) + points.map((point) => g.dot([point.x, point.y], 5)).join(''));
  const residualTable = `<details class="science-residuals"><summary>查看 ${points.length} 个点的拟合值与残差</summary><div class="science-table-scroll"><table><thead><tr><th scope="col">x</th><th scope="col">观测 y</th><th scope="col">拟合 ŷ</th><th scope="col">残差 y − ŷ</th></tr></thead><tbody>${points.map((point, index) => `<tr><td>${number(point.x)}</td><td>${number(point.y)}</td><td>${number(fit.fittedValues[index])}</td><td>${number(fit.residuals[index])}</td></tr>`).join('')}</tbody></table></div></details>`;
  return { visual: `<div class="science-legend"><span>● 观测数据</span><span>━ 拟合直线</span><span>┊ 残差（竖直差值）</span></div>${chart}${residualTable}`,
    metrics: metric('斜率', number(fit.slope, 4)) + metric('截距', number(fit.intercept, 4)) + metric('R²', number(fit.rSquared, 4)) + metric('残差平方和', number(fit.sumSquaredError, 4)),
    detail: `ŷ = ${number(fit.slope)}x ${fit.intercept < 0 ? '−' : '+'} ${number(Math.abs(fit.intercept))}`,
    assumption: `用带截距的一元最小二乘拟合直线，使竖直残差的平方和最小。相关关系不等于因果关系。${fit.rSquared === null ? '所有 y 相同，R² 未定义。' : 'R² 描述当前样本的拟合程度，不能代替新数据上的检验。'}`,
    result: { count: fit.count, slope: fit.slope, intercept: fit.intercept, rSquared: fit.rSquared, sumSquaredError: fit.sumSquaredError, meanX: fit.meanX, meanY: fit.meanY } };
}

function samplingView(values) {
  const result = sampling(values); const deviation = result.sampleStdDev ?? 0;
  const yDomain = domain([...values, result.mean - deviation, result.mean + deviation]);
  const chart = graph({ xDomain: [0, values.length + 1], yDomain, title: `样本均值 ${number(result.mean)}，样本标准差 ${number(result.sampleStdDev)}`, xLabel: '观测序号', yLabel: '观测值' }, (g) => g.line([0, result.mean], [values.length + 1, result.mean], '#568b78', true) + values.map((value, index) => g.line([index + 1, result.mean], [index + 1, value], '#bad3c9', true) + g.dot([index + 1, value], 5)).join(''));
  return { visual: `<div class="science-legend"><span>● 样本观测</span><span>┄ 均值</span></div>${chart}`,
    metrics: metric('观测数量', result.count) + metric('样本均值', number(result.mean)) + metric('样本标准差 s', number(result.sampleStdDev)) + metric('总体口径标准差', number(result.populationStdDev)),
    detail: result.count > 1 ? `s² = Σ(xᵢ − x̄)² / (n − 1)，本次分母为 ${result.sampleDenominator}` : '只有一个观测：均值可计算，样本标准差未定义。',
    assumption: '样本方差使用 n − 1 作分母；把这组数视为完整总体时，使用 n 作分母。样本数量增加本身不保证有代表性，应关注抽样方式。', result };
}

const CONFIG = {
  motion: { subject: 'physics', title: '运动小车实验', intro: '调节初速度、加速度和时间，把小车的位置与两张时间图对应起来。', fields: [['initialVelocity', '初速度 v₀', -5, 5, 0.1, 1, 'm/s'], ['acceleration', '加速度 a', -2, 2, 0.1, 0.8, 'm/s²'], ['time', '时间 t', 0, 10, 0.1, 4, 's']], render: motionView },
  pendulum: { subject: 'physics', title: '单摆的周期与摆角', intro: '改变摆长和初始摆角，观察小角度模型中摆动的快慢。', fields: [['length', '摆长 L', 0.25, 2.5, 0.05, 1, 'm'], ['amplitudeDegrees', '初始摆角 θ₀', 0, 20, 0.5, 8, '°'], ['time', '时间 t', 0, 10, 0.1, 0, 's']], render: pendulumView },
  circuit: { subject: 'physics', title: '串联与并联电路', intro: '连接相同的两个电阻，比较串、并联时的等效电阻与电流。', fields: [['resistance1', '电阻 R₁', 1, 100, 1, 10, 'Ω'], ['resistance2', '电阻 R₂', 1, 100, 1, 20, 'Ω'], ['voltage', '电源电压 U', 0, 24, 0.5, 12, 'V']], render: circuitView },
  regression: { subject: 'data', title: '从散点到拟合直线', intro: '编辑两列数据后应用，观察拟合直线、残差和 R² 怎样一起变化。', fields: [], render: regressionView },
  sampling: { subject: 'data', title: '从样本看均值与离散程度', intro: '改变观测值，比较样本的中心位置与分散程度。', fields: [], render: samplingView },
};

/** onSave receives {type,parameters,result}; a false return is a failed save. */
export function mountScience(host, type, { onSave } = {}) {
  if (!host || typeof host.replaceChildren !== 'function') throw new TypeError('host 必须是 DOM 元素');
  if (!Object.hasOwn(CONFIG, type)) throw new RangeError('未知科学实验');
  const config = CONFIG[type]; const id = `science-${++instance}`;
  const root = document.createElement('section'); root.className = `simulation science science--${config.subject}`;
  root.setAttribute('aria-label', config.title); host.replaceChildren(root);
  const q = (selector) => root.querySelector(selector); const listeners = [];
  let timer = null; let disposed = false; let busy = false; let dirty = false; let snapshot = null;
  let applied = type === 'regression' ? parsePoints(CSV_EXAMPLE) : type === 'sampling' ? parseSamples(SAMPLE_EXAMPLE) : null;
  const parameters = Object.fromEntries(config.fields.map(([key, , , , , value]) => [key, value]));
  if (type === 'circuit') parameters.connection = 'series';
  const listen = (name, callback) => { root.addEventListener(name, callback); listeners.push([name, callback]); };
  const stop = () => { if (timer !== null) { clearInterval(timer); timer = null; } };
  const sliderMarkup = config.fields.map(([key, label, min, max, step, value, unit]) => `<div class="science-field"><label for="${id}-${key}">${label}<output data-output="${key}" for="${id}-${key}">${value} ${unit}</output></label><input id="${id}-${key}" data-parameter="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"/><div class="science-range"><span>${min}</span><span>${max} ${unit}</span></div></div>`).join('');
  const numericControls = `${type === 'circuit' ? `<label class="science-connection" for="${id}-connection">连接方式<select id="${id}-connection" data-connection><option value="series">串联</option><option value="parallel">并联</option></select></label>` : ''}${sliderMarkup}`;
  const dataControls = `<label class="science-data-label" for="${id}-dataset">${type === 'regression' ? 'x、y 两列数据（可保留首行 x,y）' : '样本观测值'}</label><textarea id="${id}-dataset" data-dataset rows="${type === 'regression' ? 8 : 4}" spellcheck="false" aria-describedby="${id}-input-note"></textarea><p class="science-input-note" id="${id}-input-note">${type === 'regression' ? '每行一个观测，用逗号或制表符分列。至少两个点，x 不能全部相同。' : '用空格、逗号或换行分隔数字；不把空白解释为 0。'}</p><button type="button" data-action="apply">应用数据</button>`;
  root.innerHTML = `<header class="science-header"><h3>${config.title}</h3><p>${config.intro}</p></header><div class="science-workspace${config.subject === 'data' ? ' science-workspace--data' : ''}"><div class="science-visual"></div><div class="science-controls">${config.subject === 'data' ? dataControls : numericControls}<div class="science-control-actions">${type === 'motion' || type === 'pendulum' ? '<button type="button" data-action="play" aria-pressed="false">播放时间</button>' : ''}<button type="button" data-action="reset">${config.subject === 'data' ? '恢复示例数据' : '重置参数'}</button></div></div></div><p class="science-error" role="alert"></p><p class="science-data-status" role="status" aria-live="polite"></p><div class="science-metrics" aria-live="polite"></div><div class="science-formula"></div><p class="science-assumptions"></p><div class="science-footer"><button type="button" class="science-save" data-action="save">保存实验记录</button>${config.subject === 'data' ? '<a class="science-analysis-link" href="#/analysis">打开数据分析</a>' : ''}<span class="science-save-status" role="status" aria-live="polite"></span></div>`;
  if (config.subject === 'data') q('[data-dataset]').value = type === 'regression' ? CSV_EXAMPLE : SAMPLE_EXAMPLE;
  const refreshSave = () => { q('[data-action="save"]').disabled = busy || dirty || !snapshot; };
  const update = () => {
    const view = config.render(config.subject === 'data' ? applied : parameters);
    q('.science-visual').innerHTML = labScene(type,config.subject === 'data' ? applied : parameters,view.result) ?? view.visual; q('.science-metrics').innerHTML = view.metrics;
    q('.science-formula').textContent = view.detail; q('.science-assumptions').textContent = view.assumption;
    config.fields.forEach(([key, , , , , , unit]) => { q(`[data-output="${key}"]`).textContent = `${number(parameters[key])} ${unit}`; q(`[data-parameter="${key}"]`).value = parameters[key]; });
    const play = q('[data-action="play"]');
    if (play && ['motion', 'pendulum'].includes(type)) { play.textContent = timer === null ? (parameters.time >= 10 ? '从头播放' : '播放时间') : '暂停'; play.setAttribute('aria-pressed', String(timer !== null)); }
    snapshot = { type, parameters: config.subject === 'data' ? { count: applied.length, method: type === 'regression' ? 'least-squares-with-intercept' : 'sample-and-population' } : { ...parameters }, result: view.result };
    if (!busy) q('.science-save-status').textContent = '';
    refreshSave();
  };
  const save = async () => {
    if (busy || dirty || !snapshot) return;
    const status = q('.science-save-status');
    if (typeof onSave !== 'function') { status.textContent = '暂时无法保存记录，请稍后重试。'; return; }
    stop(); update(); busy = true; refreshSave(); status.textContent = '正在保存…';
    try {
      const result = await onSave(numericSnapshot(snapshot));
      if (result === false) throw new Error('Save returned false');
      if (!disposed) status.textContent = '实验记录已保存。';
    } catch { if (!disposed) status.textContent = '实验记录未能保存，请重试。'; }
    finally { busy = false; if (!disposed) refreshSave(); }
  };
  listen('input', (event) => {
    if (event.target.matches('[data-dataset]')) {
      dirty = true; q('.science-data-status').textContent = '修改尚未应用，当前图像与结果仍对应上一次成功应用的数据。';
      q('.science-save-status').textContent = ''; refreshSave(); return;
    }
    const key = event.target.dataset.parameter; const field = config.fields.find(([name]) => key === name);
    if (!field) return;
    const value = Number(event.target.value); if (!Number.isFinite(value)) return;
    stop(); parameters[key] = Math.min(field[3], Math.max(field[2], value)); update();
  });
  listen('change', (event) => {
    if (!event.target.matches('[data-connection]')) return;
    if (!['series', 'parallel'].includes(event.target.value)) return;
    parameters.connection = event.target.value; update();
  });
  listen('click', (event) => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'save') void save();
    if (action === 'apply') {
      try {
        const candidate = type === 'regression' ? parsePoints(q('[data-dataset]').value) : parseSamples(q('[data-dataset]').value);
        config.render(candidate); // Validate before replacing the last successful result.
        applied = candidate; dirty = false; q('.science-error').textContent = '';
        q('.science-data-status').textContent = `已应用 ${candidate.length} 个观测值。`; update();
      } catch (error) { dirty = true; q('.science-error').textContent = error.message || '数据无法应用，请检查输入。'; q('.science-data-status').textContent = '保留上一次成功应用的结果；修正并应用后才能保存。'; refreshSave(); }
    }
    if (action === 'reset') {
      stop(); config.fields.forEach(([key, , , , , value]) => { parameters[key] = value; });
      if (type === 'circuit') { parameters.connection = 'series'; q('[data-connection]').value = 'series'; }
      if (config.subject === 'data') { q('[data-dataset]').value = type === 'regression' ? CSV_EXAMPLE : SAMPLE_EXAMPLE; applied = type === 'regression' ? parsePoints(CSV_EXAMPLE) : parseSamples(SAMPLE_EXAMPLE); }
      dirty = false; q('.science-error').textContent = ''; q('.science-data-status').textContent = ''; update();
    }
    if (action === 'play' && ['motion', 'pendulum'].includes(type)) {
      if (timer !== null) stop();
      else {
        if (parameters.time >= 10) parameters.time = 0;
        timer = setInterval(() => { parameters.time = Math.min(10, Math.round((parameters.time + 0.1) * 10) / 10); if (parameters.time >= 10) stop(); update(); }, 100);
      }
      update();
    }
  });
  update();
  const releaseReading = registerExperimentReading(host, () => {
    if (dirty || !snapshot) return null;
    return applied ? { ...snapshot, parameters: { ...snapshot.parameters, samples: applied } } : snapshot;
  });
  return () => { disposed = true; releaseReading(); stop(); listeners.forEach(([name, callback]) => root.removeEventListener(name, callback)); root.remove(); };
}

export function scienceMiniSVG(type) {
  const physical = ['motion', 'pendulum', 'circuit'].includes(type); const color = physical ? COPPER : TEAL;
  const shapes = {
    motion: '<path d="M14 83H148" stroke="#aaa18c"/><rect x="49" y="52" width="53" height="24" rx="5" fill="#c6a16b"/><circle cx="60" cy="80" r="6" fill="#586658"/><circle cx="91" cy="80" r="6" fill="#586658"/><path d="M25 30Q80 65 137 16"/>',
    pendulum: '<path d="M48 16H110M80 20V94" stroke="#c0b59f" stroke-dasharray="4 4"/><path d="M80 20L112 78"/><circle cx="112" cy="78" r="12" fill="#c6a16b"/>',
    circuit: '<path d="M25 65V32H60M100 32H136V86H25V73"/><rect x="60" y="22" width="40" height="20" rx="4" fill="#e6d7bc"/><path d="M13 65H37M18 73H32"/>',
    regression: '<path d="M23 93H146M23 93V16" stroke="#c0d2cc"/><path d="M32 83L140 25"/><g fill="#218183" stroke="none"><circle cx="44" cy="77" r="4"/><circle cx="66" cy="57" r="4"/><circle cx="89" cy="61" r="4"/><circle cx="112" cy="33" r="4"/><circle cx="132" cy="25" r="4"/></g>',
    sampling: '<path d="M18 55H145" stroke-dasharray="5 4"/><g fill="#218183" stroke="none"><circle cx="30" cy="72" r="5"/><circle cx="53" cy="38" r="5"/><circle cx="78" cy="61" r="5"/><circle cx="103" cy="29" r="5"/><circle cx="129" cy="75" r="5"/></g>',
  };
  return `<svg viewBox="0 0 160 112" role="img" aria-label="${escapeHTML(CONFIG[type]?.title || '科学实验')}" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round">${shapes[type] || shapes.motion}</g></svg>`;
}
