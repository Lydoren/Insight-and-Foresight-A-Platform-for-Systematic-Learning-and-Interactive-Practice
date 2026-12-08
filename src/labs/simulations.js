import { registerExperimentReading } from './experiment-evidence.js';
/** Browser-only experiments. No user-supplied Python or JavaScript is evaluated. */
import {labScene} from './scenes.js';
const GREEN = '#356953';
const BLUE = '#456c9d';
const INK = '#233b35';
const BINARY_ARRAY = Object.freeze([3, 8, 12, 17, 23, 31, 42, 56]);
const SORT_ARRAY = Object.freeze([7, 3, 6, 2, 8, 1, 5, 4]);
let instanceNumber = 0;

function finite(value, name = '数值') {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(`${name}必须是有限数字`);
  return value;
}
function pair(value, name) {
  if (!Array.isArray(value) || value.length !== 2) throw new TypeError(`${name}必须包含两个分量`);
  return value.map((n) => finite(n, name));
}
function numbers(array) {
  if (!Array.isArray(array)) throw new TypeError('输入必须是数组');
  return array.map((n) => finite(n));
}

/** Secant slope for f(x)=x². At h=0, returns its continuous limit f'(a)=2a. */
export function derivativeSlope(a, h) {
  finite(a, 'a'); finite(h, 'h');
  return 2 * a + h;
}
export function vectorSum(a, b) {
  const u = pair(a, '向量 a'); const v = pair(b, '向量 b');
  return [u[0] + v[0], u[1] + v[1]];
}
export function transformPoint(matrix, point) {
  if (!Array.isArray(matrix) || matrix.length !== 2) throw new TypeError('矩阵必须有两行');
  const r0 = pair(matrix[0], '矩阵第一行'); const r1 = pair(matrix[1], '矩阵第二行');
  const p = pair(point, '点');
  return [r0[0] * p[0] + r0[1] * p[1], r1[0] * p[0] + r1[1] * p[1]];
}

/** Every snapshot is independent. Bounds describe the range BEFORE that comparison. */
export function binarySearchSteps(array, target) {
  const values = numbers(array); finite(target, '目标');
  if (values.some((n, i) => i > 0 && n < values[i - 1])) throw new RangeError('二分查找要求数组按非递减顺序排列');
  let low = 0; let high = values.length - 1; let comparisons = 0;
  const steps = [];
  const add = (extra) => steps.push({ array: [...values], target, low, high, mid: null, found: false, index: null, done: false, comparisons, comparison: null, ...extra });
  add({ done: values.length === 0, message: values.length ? '先确定搜索区间，点击下一步进行第一次比较。' : '数组为空，没有可查找的元素。' });
  while (low <= high) {
    const mid = Math.floor((low + high) / 2); comparisons += 1;
    if (values[mid] === target) {
      add({ mid, comparison: 'equal', found: true, index: mid, done: true, message: `索引 ${mid} 的值为 ${target}，找到目标。` });
      return steps;
    }
    const right = values[mid] < target;
    add({ mid, comparison: right ? 'less' : 'greater', nextLow: right ? mid + 1 : low, nextHigh: right ? high : mid - 1,
      message: `${values[mid]} ${right ? '<' : '>'} ${target}，下一步将${right ? '左边界移到 ' + (mid + 1) : '右边界移到 ' + (mid - 1)}。` });
    if (right) low = mid + 1; else high = mid - 1;
  }
  add({ done: true, message: 'low > high，搜索区间已空，目标不在数组中。' });
  return steps;
}

/** Comparison, swap, and completion are separate display steps, not elapsed time. */
export function sortSteps(array, algorithm = 'bubble') {
  const values = numbers(array);
  if (!['bubble', 'selection'].includes(algorithm)) throw new RangeError('仅支持 bubble 或 selection');
  let comparisons = 0; let swaps = 0;
  const steps = [];
  const add = (extra) => steps.push({ array: [...values], algorithm, comparisons, swaps, done: false, action: 'start', ...extra, active: [...(extra.active || [])], sortedIndices: [...(extra.sortedIndices || [])] });
  add({ done: values.length < 2, message: values.length < 2 ? '少于两个元素，已经有序。' : '这是初始数组；每一步会展示一次比较或交换。' });
  if (values.length < 2) return steps;
  if (algorithm === 'bubble') {
    for (let end = values.length - 1; end > 0; end -= 1) {
      let changed = false;
      const sortedIndices = Array.from({ length: values.length - end - 1 }, (_, i) => end + i + 1);
      for (let j = 0; j < end; j += 1) {
        comparisons += 1;
        add({ active: [j, j + 1], sortedIndices, action: 'compare', message: `比较相邻的 ${values[j]} 和 ${values[j + 1]}。` });
        if (values[j] > values[j + 1]) {
          [values[j], values[j + 1]] = [values[j + 1], values[j]];
          swaps += 1; changed = true;
          add({ active: [j, j + 1], sortedIndices, action: 'swap', message: '左边更大，交换这两个元素。' });
        }
      }
      if (!changed) break;
    }
  } else {
    for (let i = 0; i < values.length - 1; i += 1) {
      let min = i;
      const sortedIndices = Array.from({ length: i }, (_, k) => k);
      for (let j = i + 1; j < values.length; j += 1) {
        comparisons += 1;
        const previousMin = min;
        if (values[j] < values[min]) min = j;
        add({ active: [previousMin, j], min, sortedIndices, action: 'compare', message: `检查 ${values[j]}，当前未排序部分的最小值为 ${values[min]}。` });
      }
      if (min !== i) {
        [values[i], values[min]] = [values[min], values[i]];
        swaps += 1;
        add({ active: [i, min], sortedIndices, action: 'swap', message: `把本轮最小值放到索引 ${i}。` });
      }
    }
  }
  add({ sortedIndices: values.map((_, i) => i), done: true, action: 'complete', message: `排序完成：共比较 ${comparisons} 次，交换 ${swaps} 次。` });
  return steps;
}

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (value, digits = 3) => Number(value.toFixed(digits)).toString();
const pointText = (point) => `(${point.map((n) => fmt(n)).join(', ')})`;

function plot(xMin, xMax, yMin, yMax, id, title, equalUnits = false) {
  const W = equalUnits ? 430 : 660; const H = 390; const pad = { l: 48, r: 24, t: 24, b: 40 };
  if (equalUnits) {
    const scale = Math.min((W - pad.l - pad.r) / (xMax - xMin), (H - pad.t - pad.b) / (yMax - yMin));
    const extraX = (W - pad.l - pad.r - scale * (xMax - xMin)) / 2;
    const extraY = (H - pad.t - pad.b - scale * (yMax - yMin)) / 2;
    pad.l += extraX; pad.r += extraX; pad.t += extraY; pad.b += extraY;
  }
  const x = (v) => pad.l + (v - xMin) * (W - pad.l - pad.r) / (xMax - xMin);
  const y = (v) => H - pad.b - (v - yMin) * (H - pad.t - pad.b) / (yMax - yMin);
  const coord = (p) => `${fmt(x(p[0]))},${fmt(y(p[1]))}`;
  const line = (p, q, color = GREEN, extra = '') => `<line x1="${x(p[0])}" y1="${y(p[1])}" x2="${x(q[0])}" y2="${y(q[1])}" stroke="${color}" ${extra.includes('stroke-width') ? '' : 'stroke-width="3"'} ${extra}/>`;
  const dot = (p, color = GREEN) => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="5.5" fill="${color}" stroke="#fff" stroke-width="2"/>`;
  const label = (p, text, color = INK, dy = -12) => {
    const atRight = p[0] > xMin + (xMax - xMin) * 0.72;
    return `<text x="${x(p[0]) + (atRight ? -8 : 8)}" y="${y(p[1]) + dy}" text-anchor="${atRight ? 'end' : 'start'}" fill="${color}" font-size="17">${esc(text)}</text>`;
  };
  const path = (fn, color = GREEN, extra = '') => {
    const points = Array.from({ length: 181 }, (_, i) => { const v = xMin + (xMax - xMin) * i / 180; return `${i ? 'L' : 'M'}${coord([v, fn(v)])}`; }).join(' ');
    return `<path d="${points}" fill="none" stroke="${color}" stroke-width="3" ${extra}/>`;
  };
  let grid = '';
  const xStep = Math.max(1, Math.ceil((xMax - xMin) / 12));
  const yStep = Math.max(1, Math.ceil((yMax - yMin) / 10));
  for (let i = Math.ceil(xMin / xStep) * xStep; i <= xMax; i += xStep) {
    grid += `<line x1="${x(i)}" y1="${pad.t}" x2="${x(i)}" y2="${H - pad.b}" stroke="#d6dfd3"/><text x="${x(i)}" y="${H - 14}" text-anchor="middle" font-size="14" fill="#60706a">${fmt(i)}</text>`;
  }
  for (let i = Math.ceil(yMin / yStep) * yStep; i <= yMax; i += yStep) {
    grid += `<line x1="${pad.l}" y1="${y(i)}" x2="${W - pad.r}" y2="${y(i)}" stroke="#d6dfd3"/><text x="${pad.l - 10}" y="${y(i) + 5}" text-anchor="end" font-size="14" fill="#60706a">${fmt(i)}</text>`;
  }
  const axes = `${line([xMin, 0], [xMax, 0], '#9aada2', 'stroke-width="1"')}${line([0, yMin], [0, yMax], '#9aada2', 'stroke-width="1"')}`;
  return { x, y, coord, line, dot, label, path,
    wrap: (content) => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title)}</title><defs><clipPath id="${id}-clip"><rect x="${pad.l}" y="${pad.t}" width="${W - pad.l - pad.r}" height="${H - pad.t - pad.b}"/></clipPath><marker id="${id}-green" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L7,3 z" fill="${GREEN}"/></marker><marker id="${id}-blue" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L7,3 z" fill="${BLUE}"/></marker></defs>${grid}<g clip-path="url(#${id}-clip)">${axes}${content}</g><text x="${W - 15}" y="${y(0) - 10}" font-size="15" fill="${INK}">x</text><text x="${x(0) + 10}" y="17" font-size="15" fill="${INK}">y</text></svg>` };
}

const NUMERIC = {
  derivative: { title: '从割线走近切线', intro: '固定 f(x) = x²、a = 1，改变两点的间距 h，观察平均变化率。', fields: [['h', '两点间距 h', -1.5, 1.5, 0.05, 1]] },
  vector: { title: '两个向量怎样合成', intro: '分别改变两个向量的水平和竖直分量，观察平行四边形与合向量。', fields: [['ux', 'u 的水平分量', -4, 4, 0.5, 2], ['uy', 'u 的竖直分量', -4, 4, 0.5, 1], ['vx', 'v 的水平分量', -4, 4, 0.5, 1], ['vy', 'v 的竖直分量', -4, 4, 0.5, 2]] },
  function: { title: '让二次函数动起来', intro: '调整 f(x) = ax² + bx + c，比较开口、顶点和纵轴交点。', fields: [['a', '二次项系数 a', -3, 3, 0.25, 1], ['b', '一次项系数 b', -4, 4, 0.25, 0], ['c', '常数项 c', -4, 4, 0.25, 0]] },
  matrix: { title: '用矩阵改变一个正方形', intro: '原图形是单位正方形。修改矩阵的四个元素，观察四个顶点如何移动。', fields: [['a', '第一行 · a', -2, 2, 0.25, 1], ['b', '第一行 · b', -2, 2, 0.25, 0.5], ['c', '第二行 · c', -2, 2, 0.25, 0], ['d', '第二行 · d', -2, 2, 0.25, 1]] },
};

function numericView(type, p, id) {
  if (type === 'derivative') {
    const a = 1; const h = p.h; const slope = derivativeSlope(a, h); const q = [a + h, (a + h) ** 2];
    const g = plot(-1, 3, -1, 9, id, `x² 曲线，h 为 ${fmt(h)}，${h === 0 ? '切线斜率' : '割线斜率'}为 ${fmt(slope)}`);
    return { svg: g.wrap(g.path((x) => x * x) + g.path((x) => 2 * (x - 1) + 1, '#7f8973', 'stroke-dasharray="7 6"') + (h === 0 ? '' : g.path((x) => slope * (x - 1) + 1, BLUE)) + g.dot([1, 1]) + g.dot(q, BLUE) + g.label([1, 1], 'A (1, 1)', INK, 25) + (h === 0 ? '' : g.label(q, `B ${pointText(q)}`, BLUE))),
      result: { a, h, secantSlope: h === 0 ? null : slope, tangentSlope: 2, slopeError: Math.abs(slope - 2), isLimit: h === 0 },
      html: `<div class="simulation-formula">${h === 0 ? 'h = 0：显示切线极限，斜率 = 2' : `(f(1+h) − f(1)) / h = 2 + h = ${fmt(slope)}`}</div><p>${h === 0 ? '差商在 h = 0 时不能直接相除；这里显示 h 趋近 0 时的极限。' : `与切线斜率 2 相差 ${fmt(Math.abs(h))}。试试从正、负两个方向逐步靠近 0。`}</p>`,
      legend: '<span>绿色曲线：x²</span><span class="simulation-blue">蓝色：割线</span><span>虚线：切线</span>' };
  }
  if (type === 'vector') {
    const u = [p.ux, p.uy]; const v = [p.vx, p.vy]; const sum = vectorSum(u, v);
    const g = plot(-9, 9, -9, 9, id, `向量 u ${pointText(u)} 加 v ${pointText(v)} 等于 ${pointText(sum)}`, true);
    const arrow = (a, b, color, marker) => a[0] === b[0] && a[1] === b[1] ? g.dot(b, color) : g.line(a, b, color, `marker-end="url(#${id}-${marker})"`);
    return { svg: g.wrap(g.line(u, sum, BLUE, 'stroke-dasharray="6 5"') + g.line(v, sum, GREEN, 'stroke-dasharray="6 5"') + arrow([0, 0], u, GREEN, 'green') + arrow([0, 0], v, BLUE, 'blue') + arrow([0, 0], sum, GREEN, 'green') + g.label(u, 'u', GREEN) + g.label(v, 'v', BLUE) + g.label(sum, 'u + v', INK, 24)),
      result: { u, v, sum, magnitude: Math.hypot(...sum) }, html: `<div class="simulation-formula">${pointText(u)} + ${pointText(v)} = ${pointText(sum)}</div><p>合向量长度：${fmt(Math.hypot(...sum))}。水平、竖直分量分别相加；虚线表示平移后的向量。</p>`, legend: '<span>绿色：u 与合向量</span><span class="simulation-blue">蓝色：v</span>' };
  }
  if (type === 'function') {
    const { a, b, c } = p; const f = (x) => a * x * x + b * x + c;
    const vertex = a === 0 ? null : [-b / (2 * a), f(-b / (2 * a))];
    const g = plot(-4, 4, -12, 12, id, `函数 f(x) = ${a}x² + ${b}x + ${c}`);
    const kind = a === 0 ? (b === 0 ? '常数函数' : '一次函数') : '二次函数';
    return { svg: g.wrap(g.path(f) + g.dot([0, c], BLUE) + g.label([0, c], `纵轴交点 (0, ${fmt(c)})`, BLUE) + (vertex ? g.dot(vertex) + g.label(vertex, '顶点', INK, 24) : '')),
      result: { kind, coefficients: [a, b, c], vertex, yIntercept: c, values: [-2, -1, 0, 1, 2].map((x) => ({ x, y: f(x) })) },
      html: `<div class="simulation-formula">f(x) = (${fmt(a)})x² + (${fmt(b)})x + (${fmt(c)})</div><p>${vertex ? `顶点 ${pointText(vertex)}；${a > 0 ? '开口向上' : '开口向下'}。` : `a = 0，此时是${kind}，不再有抛物线顶点。`} 视窗固定为 x ∈ [−4, 4]、y ∈ [−12, 12]，超出部分被裁切。</p>`, legend: '<span>绿色：函数图像</span><span class="simulation-blue">蓝点：纵轴交点</span>' };
  }
  const matrix = [[p.a, p.b], [p.c, p.d]];
  const original = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const transformed = original.map((point) => transformPoint(matrix, point));
  const determinant = p.a * p.d - p.b * p.c;
  const g = plot(-4.5, 4.5, -4.5, 4.5, id, `矩阵变换单位正方形，行列式 ${fmt(determinant)}`, true);
  return { svg: g.wrap(`<polygon points="${original.map(g.coord).join(' ')}" fill="${BLUE}" fill-opacity=".08" stroke="${BLUE}" stroke-width="2" stroke-dasharray="5 4"/><polygon points="${transformed.map(g.coord).join(' ')}" fill="${GREEN}" fill-opacity=".18" stroke="${GREEN}" stroke-width="3"/>` + transformed.map((point, i) => g.dot(point) + g.label(point, `P${i}`, INK, i === 0 ? 25 : -12)).join('')),
    result: { matrix, original, transformed, determinant, area: Math.abs(determinant) }, html: `<div class="simulation-formula">[x′, y′] = [${fmt(p.a)}x + ${fmt(p.b)}y, ${fmt(p.c)}x + ${fmt(p.d)}y]</div><p>行列式 = ${fmt(determinant)}；变换后面积 = ${fmt(Math.abs(determinant))}。${determinant === 0 ? '图形压缩为线段或点，变换不可逆。' : determinant < 0 ? '方向发生翻转。' : '方向保持不变。'}</p><p class="simulation-detail">${transformed.map((point, i) => `P${i} ${pointText(point)}`).join(' · ')}</p>`, legend: '<span class="simulation-blue">蓝色虚线：原正方形</span><span>绿色：变换后图形</span>' };
}

function binarySVG(step) {
  const width = 660; const box = 65; const gap = 13; const left = 24;
  const cells = step.array.map((value, i) => {
    const active = i >= step.low && i <= step.high;
    const fill = step.found && i === step.mid ? GREEN : i === step.mid ? BLUE : active ? '#edf2e8' : '#f1f1ed';
    const textColor = i === step.mid ? '#fff' : active ? INK : '#90988f';
    const tags = [i === step.low ? 'low' : '', i === step.mid ? 'mid' : '', i === step.high ? 'high' : ''].filter(Boolean);
    return `<g><text x="${left + i * (box + gap) + box / 2}" y="38" text-anchor="middle" fill="#68786f" font-size="16">索引 ${i}</text><rect x="${left + i * (box + gap)}" y="58" width="${box}" height="70" rx="13" fill="${fill}" stroke="${i === step.mid ? fill : '#bdcbbb'}"/><text x="${left + i * (box + gap) + box / 2}" y="102" text-anchor="middle" fill="${textColor}" font-size="25">${value}</text><text x="${left + i * (box + gap) + box / 2}" y="158" text-anchor="middle" fill="${INK}" font-size="16">${tags.join('/')}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} 190" role="img" aria-label="${esc(`二分查找：low=${step.low}，mid=${step.mid ?? '未比较'}，high=${step.high}。${step.message}`)}" xmlns="http://www.w3.org/2000/svg">${cells}</svg>`;
}
function sortingSVG(step) {
  const max = Math.max(1, ...step.array.map(Math.abs));
  return `<svg viewBox="0 0 660 280" role="img" aria-label="${esc(`排序数组 ${step.array.join(', ')}。${step.message}`)}" xmlns="http://www.w3.org/2000/svg">${step.array.map((value, i) => {
    const h = 35 + Math.abs(value) / max * 150; const fill = step.active.includes(i) ? BLUE : step.sortedIndices.includes(i) ? GREEN : '#9bb49a';
    return `<rect x="${28 + i * 78}" y="${222 - h}" width="58" height="${h}" rx="9" fill="${fill}"/><text x="${57 + i * 78}" y="${211 - h}" text-anchor="middle" font-size="21" fill="${INK}">${value}</text><text x="${57 + i * 78}" y="251" text-anchor="middle" font-size="15" fill="#65796b">${i}</text>`;
  }).join('')}</svg>`;
}

const PYTHON = `def binary_search(items, target):
    low, high = 0, len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return None`;

/** Mount one experiment; caller must invoke cleanup when leaving its page. */
export function mountSimulation(host, type, { onSave } = {}) {
  if (!host || typeof host.replaceChildren !== 'function') throw new TypeError('host 必须是 DOM 元素');
  const id = `simulation-${++instanceNumber}`;
  const root = document.createElement('section'); root.className = 'simulation';
  root.setAttribute('aria-label', '交互实验');
  host.replaceChildren(root);
  let timer = null; let disposed = false; let busy = false; let snapshot = null;
  const listeners = [];
  const listen = (event, fn) => { root.addEventListener(event, fn); listeners.push([event, fn]); };
  const stop = () => { if (timer !== null) { clearInterval(timer); timer = null; } };
  const q = (selector) => root.querySelector(selector);
  const saveFooter = `<div class="simulation-footer"><button type="button" class="simulation-save" data-action="save">保存实验记录</button><span class="simulation-save-status" role="status" aria-live="polite"></span></div>`;
  const clearSavedMessage = () => { const status = q('.simulation-save-status'); if (status && !busy) status.textContent = ''; };
  const save = async () => {
    if (busy || !snapshot) return;
    const status = q('.simulation-save-status');
    if (typeof onSave !== 'function') { status.textContent = '当前页面未连接记录保存；实验仍可使用。'; return; }
    busy = true; const button = q('[data-action="save"]'); button.disabled = true;
    status.textContent = '正在提交记录…';
    try {
      const result = await onSave(JSON.parse(JSON.stringify(snapshot)));
      if (result === false) throw new Error('Record storage returned false');
      if (!disposed) status.textContent = '实验记录已保存。';
    } catch {
      if (!disposed) status.textContent = '记录未能保存，请重试或检查浏览器存储空间。';
    } finally { busy = false; if (!disposed) button.disabled = false; }
  };

  if (NUMERIC[type]) {
    const config = NUMERIC[type]; const parameters = Object.fromEntries(config.fields.map(([key, , , , , value]) => [key, value]));
    root.innerHTML = `<header class="simulation-header"><p class="simulation-eyebrow">交互实验</p><h3>${config.title}</h3><p>${config.intro}</p></header><div class="simulation-layout"><div class="simulation-visual"><div class="simulation-canvas"></div><div class="simulation-legend"></div></div><div class="simulation-controls">${config.fields.map(([key, label, min, max, step, value]) => `<div class="simulation-field"><label for="${id}-${key}">${label}<output data-output="${key}" for="${id}-${key}">${value}</output></label><input id="${id}-${key}" data-parameter="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"/><div class="simulation-range"><span>${min}</span><span>${max}</span></div></div>`).join('')}<button type="button" class="simulation-reset" data-action="reset">恢复初始参数</button></div></div><div class="simulation-result" role="status" aria-live="polite"></div>${saveFooter}`;
    const update = () => {
      const view = numericView(type, parameters, id);
      q('.simulation-canvas').innerHTML = labScene(type,parameters,view.result) ?? view.svg; q('.simulation-legend').innerHTML = view.legend;
      const rows=type==='derivative'?[['割线斜率',view.result.secantSlope===null?'—':fmt(view.result.secantSlope)],['切线斜率','2'],['斜率差',fmt(view.result.slopeError)]]:type==='matrix'?[['行列式',fmt(view.result.determinant)],['变换后面积',fmt(view.result.area)],['方向',view.result.determinant===0?'退化':view.result.determinant>0?'保持':'翻转']]:type==='function'?[['顶点',view.result.vertex?pointText(view.result.vertex):'—'],['纵轴交点',fmt(view.result.yIntercept)],['类型',view.result.kind]]:[];
      q('.simulation-result').innerHTML = (rows.length?'<div class="advanced-metrics">'+rows.map(([name,value])=>'<div><span>'+name+'</span><strong>'+value+'</strong></div>').join('')+'</div>':'')+view.html;
      config.fields.forEach(([key]) => { q(`[data-output="${key}"]`).textContent = fmt(parameters[key]); });
      snapshot = { type, parameters: { ...parameters, ...(type === 'derivative' ? { a: 1 } : {}) }, result: view.result };
      clearSavedMessage();
    };
    listen('input', (event) => {
      const key = event.target.dataset.parameter;
      if (!Object.hasOwn(parameters, key)) return;
      const field = config.fields.find(([name]) => name === key); const value = Number(event.target.value);
      if (!Number.isFinite(value)) return;
      parameters[key] = Math.min(field[3], Math.max(field[2], value)); update();
    });
    listen('click', (event) => {
      const action = event.target.closest('button')?.dataset.action;
      if (action === 'save') void save();
      if (action === 'reset') { config.fields.forEach(([key, , , , , value]) => { parameters[key] = value; q(`[data-parameter="${key}"]`).value = value; }); update(); }
    });
    update();
  } else if (type === 'binary' || type === 'sort') {
    const isBinary = type === 'binary'; let target = 23; let algorithm = 'bubble'; let index = 0;
    let steps = isBinary ? binarySearchSteps(BINARY_ARRAY, target) : sortSteps(SORT_ARRAY, algorithm);
    const form = isBinary ? `<form class="simulation-target-form"><label for="${id}-target">查找目标</label><input id="${id}-target" name="target" type="number" step="1" value="23" required/><button type="submit">应用目标</button></form>` : `<div class="simulation-sort-choice"><label for="${id}-algorithm">选择排序方法</label><select id="${id}-algorithm" data-algorithm><option value="bubble">冒泡排序</option><option value="selection">选择排序</option></select></div>`;
    root.innerHTML = `<header class="simulation-header"><p class="simulation-eyebrow">交互实验</p><h3>${isBinary ? '二分查找：每次排除一半' : '同一组数据，两种排序方式'}</h3><p>${isBinary ? '有序数组固定，目标可以修改。蓝色是当前比较位置，灰色是已排除区间。' : '蓝色表示本步比较或交换的元素，深绿色表示已确定位置的元素。'}</p></header><div class="simulation-layout"><div class="simulation-visual"><div class="simulation-canvas simulation-algorithm-canvas"></div></div><div class="simulation-controls">${form}<p class="simulation-input-error" role="alert"></p></div></div><div class="simulation-playback"><button type="button" data-action="prev" aria-label="返回上一步">← 上一步</button><button type="button" data-action="play" aria-pressed="false">自动播放</button><button type="button" data-action="next" aria-label="进入下一步">下一步 →</button><button type="button" data-action="reset">重置</button></div><div class="simulation-metrics" aria-live="polite"></div><p class="simulation-step-message" role="status" aria-live="polite"></p>${isBinary ? `<details class="simulation-code"><summary>查看 Python 对照示例</summary><p>Python 示例仅供阅读对照。</p><pre><code>${esc(PYTHON)}</code></pre></details>` : '<div class="simulation-comparison"></div>'}${saveFooter}`;
    const update = () => {
      const step = steps[index];
      q('.simulation-canvas').innerHTML = labScene(type,isBinary?{target}:{algorithm},step) ?? (isBinary ? binarySVG(step) : sortingSVG(step));
      q('.simulation-metrics').innerHTML = `<span>演示步骤 <strong>${index} / ${steps.length - 1}</strong></span><span>比较 <strong>${step.comparisons}</strong> 次</span>${isBinary ? `<span>当前目标 <strong>${target}</strong></span><span>low <strong>${step.low}</strong> · mid <strong>${step.mid ?? '—'}</strong> · high <strong>${step.high}</strong></span>` : `<span>交换 <strong>${step.swaps}</strong> 次</span><span class="simulation-array-readout">当前数组：${step.array.join(' · ')}</span>`}`;
      q('.simulation-step-message').textContent = step.message;
      q('[data-action="prev"]').disabled = index === 0;
      q('[data-action="next"]').disabled = index === steps.length - 1;
      const play = q('[data-action="play"]'); play.textContent = timer === null ? '自动播放' : '暂停'; play.setAttribute('aria-pressed', String(timer !== null)); play.disabled = index === steps.length - 1;
      if (!isBinary) {
        q('.simulation-comparison').innerHTML = `<table><caption>完整运行对照 · 相同初始数组</caption><thead><tr><th scope="col">方法</th><th scope="col">比较次数</th><th scope="col">交换次数</th><th scope="col">演示步数</th></tr></thead><tbody>${[['bubble', '冒泡'], ['selection', '选择']].map(([key, name]) => { const all = sortSteps(SORT_ARRAY, key); const final = all.at(-1); return `<tr${key === algorithm ? ' class="simulation-selected"' : ''}><th scope="row">${name}</th><td>${final.comparisons}</td><td>${final.swaps}</td><td>${all.length - 1}</td></tr>`; }).join('')}</tbody></table><p>演示把比较、交换和结束分别计为一步；这不是运行耗时，也不能仅凭这一组数据判断哪种算法总是更快。</p>`;
      }
      snapshot = { type, parameters: isBinary ? { array: [...BINARY_ARRAY], target } : { array: [...SORT_ARRAY], algorithm }, result: { ...step, step: index, totalSteps: steps.length - 1, completed: step.done } };
      clearSavedMessage();
    };
    const next = () => { if (index < steps.length - 1) index += 1; if (index === steps.length - 1) stop(); update(); };
    const reset = () => { stop(); index = 0; steps = isBinary ? binarySearchSteps(BINARY_ARRAY, target) : sortSteps(SORT_ARRAY, algorithm); update(); };
    listen('click', (event) => {
      const action = event.target.closest('button')?.dataset.action;
      if (action === 'save') void save();
      if (action === 'next') { stop(); next(); }
      if (action === 'prev') { stop(); index = Math.max(0, index - 1); update(); }
      if (action === 'reset') reset();
      if (action === 'play') { if (timer !== null) stop(); else if (index < steps.length - 1) timer = setInterval(next, 900); update(); }
    });
    listen('submit', (event) => {
      event.preventDefault(); const input = q('input[name="target"]'); const value = Number(input.value);
      if (!input.value.trim() || !Number.isFinite(value) || !Number.isInteger(value)) { q('.simulation-input-error').textContent = '请输入有限整数作为目标。'; return; }
      target = value; q('.simulation-input-error').textContent = ''; reset();
    });
    listen('change', (event) => { if (event.target.matches('[data-algorithm]')) { algorithm = event.target.value; reset(); } });
    update();
  } else {
    root.innerHTML = '<p>该实验暂未提供。请选择函数、导数、向量、矩阵、二分查找或排序实验。</p>';
  }
  const releaseReading = registerExperimentReading(host, () => snapshot);
  return () => { disposed = true; releaseReading(); stop(); listeners.forEach(([event, fn]) => root.removeEventListener(event, fn)); root.remove(); };
}

/** Small self-contained SVG for course cards; it does not mount any listeners. */
export function miniSVG(type) {
  const shapes = {
    derivative: '<path d="M15 69 Q72 105 145 18"/><path d="M58 83 L146 28" stroke="#456c9d"/><circle cx="91" cy="62" r="4" fill="#356953"/>',
    function: '<path d="M18 20 Q80 150 142 20"/><path d="M10 65 H150 M80 10 V105" stroke="#a7b9a4" stroke-width="1"/>',
    vector: '<path d="M35 86 L99 86 L132 30 Z" fill="#356953" fill-opacity=".1"/><path d="M35 86 L99 86 M93 81 L99 86 L93 91"/><path d="M35 86 L68 30 M61 34 L68 30 L69 38" stroke="#456c9d"/><path d="M35 86 L132 30 M124 31 L132 30 L129 38"/>',
    matrix: '<path d="M36 83 V35 H85 V83 Z" stroke="#456c9d" stroke-dasharray="4 3"/><path d="M36 83 L66 25 L127 25 L97 83 Z" fill="#356953" fill-opacity=".12"/>',
    binary: '<path d="M12 35 H148 M80 35 V66 M45 66 H115 M80 66 V88"/><rect x="58" y="16" width="44" height="28" rx="6" fill="#e6ece2"/><text x="80" y="36" text-anchor="middle" font-size="16" fill="#233b35" stroke="none">mid</text>',
    sort: '<path d="M28 88 V58 M55 88 V28 M82 88 V44 M109 88 V18 M136 88 V68" stroke-width="14"/><path d="M40 20 H69 M62 14 L69 20 L62 26" stroke="#456c9d" stroke-width="2"/>',
  };
  const name = { derivative: '割线与切线', function: '函数曲线', vector: '向量合成', matrix: '矩阵变换', binary: '二分查找', sort: '排序步骤' }[type] || '实验';
  return `<svg viewBox="0 0 160 112" role="img" aria-label="${name}" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="${GREEN}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${shapes[type] || shapes.function}</g></svg>`;
}
