const clamp = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const atStep = (value, max) => Math.round(clamp(value, 0, max, 0));
const check = (label, actual, expected, tolerance = 1e-10) => ({ label, actual, expected, pass: Math.abs(actual - expected) <= tolerance });
const definition = (subject, label, courseId, chapterId, settings) => ({ subject, label, courseId, chapterId, instrument: true, frameInterval: 650, ...settings });

export const teachingMathCsDefinitions = {
  objectiveSweep: definition('math', '目标方向与最优解变化', 'math-optimization', 'math-optimization-6', {
    fields: [['cx', 'x 的目标系数', -2, 3, .25, 1, ''], ['cy', 'y 的目标系数', -2, 3, .25, 1.5, '']],
    metrics: [['evaluated', '已核对顶点', '个'], ['bestValue', '当前最大目标值', ''], ['bestCount', '当前并列顶点', '个']],
    presets: [['等值线平行斜边', { cx: 1, cy: 1 }], ['只看 x', { cx: 1, cy: 0 }], ['零目标', { cx: 0, cy: 0 }]],
    intro: '保持资源约束不变，逐顶点核算目标值，观察系数变化怎样改变最优点或最优边。',
    formula: '最大化 z=cₓx+cᵧy；0≤x≤4，0≤y≤3，x+y≤5。顶点依次为(0,0)、(4,0)、(4,1)、(2,3)、(0,3)。',
    assumption: '这是固定有界凸多边形上的连续线性优化，未加入整数或随机约束。逐顶点比较给出全域最大值；相邻顶点并列时整条边最优。两系数均为0时整个可行域最优。输入按实际 Number 计算，不用宽松容差将接近但不同的目标值当成并列。',
    guide: '先以(1,1.5)完成五次核算，再把两系数都设为1，观察斜边上的无穷多个最优解。最后令两系数为0，区分五个并列顶点与整个区域最优。',
  }),
  dfsTimeline: definition('cs', '深度搜索的进入、退出与回边', 'cs-graphs', 'cs-graphs-3', {
    fields: [['start', '起点编号 A=0 至 F=5', 0, 5, 1, 0, ''], ['backEdge', '加入 D→B 边', 0, 1, 1, 0, '']],
    select: ['order', '邻居访问顺序', [['forward', '按字母正序'], ['reverse', '按字母逆序']], 'forward'],
    metrics: [['clock', '进入与退出时钟', ''], ['discovered', '已发现节点', '个'], ['finished', '已退出节点', '个']],
    presets: [['加入 D→B', { backEdge: 1 }], ['从 C 开始', { start: 2 }]],
    intro: '逐事件跟踪调用栈，用进入和退出时刻区分树边、回边与交叉边。',
    formula: '首次进入u：d[u]=++t；全部出边处理后退出u：f[u]=++t。树边指向未发现节点，回边指向仍在调用栈内的祖先。',
    assumption: '六个节点的有向图，固定边A→B、A→C、B→D、B→E、C→E、E→F，可额外加入D→B。只从所选起点搜索可达节点，不自动补搜其他分量。每个进入、查边、退出事件各占一帧；查边不增加时钟。顺序影响搜索树和时间，不改变从同一起点的可达集合。',
    guide: '从A正序逐步走到C→E，解释为何它不是回边。加入D→B后，观察它指向尚未退出的B。换成从C开始，核对A、B、D为何仍未访问；“没有发现回边”只描述搜索到的部分。',
  }),
};

const polygon = [[0, 0], [4, 0], [4, 1], [2, 3], [0, 3]].map(([x, y], index) => ({ id: 'P' + index, x, y }));

export function objectiveSweep(parameters = {}, progress = 0) {
  const cx = clamp(parameters.cx, -2, 3, 1), cy = clamp(parameters.cy, -2, 3, 1.5);
  const totalSteps = polygon.length, step = atStep(progress, totalSteps);
  const vertices = polygon.map(point => {
    const value = cx * point.x + cy * point.y;
    return { ...point, value: value === 0 ? 0 : value };
  });
  const evaluated = step, evaluatedVertices = vertices.slice(0, step);
  const bestValue = step ? Math.max(...evaluatedVertices.map(point => point.value)) : null;
  const bestVertices = evaluatedVertices.filter(point => point.value === bestValue);
  const complete = step === totalSteps, zeroObjective = cx === 0 && cy === 0;
  const optimalEdges = complete ? vertices.flatMap((point, i) => {
    const next = vertices[(i + 1) % vertices.length];
    return point.value === bestValue && next.value === bestValue ? [{ from: point.id, to: next.id }] : [];
  }) : [];
  const optimumDimension = complete ? zeroObjective ? 2 : optimalEdges.length ? 1 : 0 : null;
  const last = step ? evaluatedVertices.at(-1) : null;
  const checks = [check('所有顶点符合资源约束', Number(vertices.every(p => p.x >= 0 && p.x <= 4 && p.y >= 0 && p.y <= 3 && p.x + p.y <= 5)), 1)];
  if (step) checks.push(check('已核对顶点均不超过当前最大值', Number(evaluatedVertices.every(p => p.value <= bestValue)), 1));
  if (complete) {
    checks.push(check('全部顶点已核对', evaluated, vertices.length));
    if (zeroObjective) checks.push(check('零目标在每个顶点均为零', Number(vertices.every(p => p.value === 0)), 1));
    if (optimalEdges.length && !zeroObjective) checks.push(check('最优边中点具有相同目标值', Number(optimalEdges.every(edge => {
      const a = vertices.find(p => p.id === edge.from), b = vertices.find(p => p.id === edge.to);
      return Math.abs(cx * (a.x + b.x) / 2 + cy * (a.y + b.y) / 2 - bestValue) < 1e-10;
    })), 1));
  }
  const conclusion = !complete ? '全部五个顶点检查完毕后，才能确认全域最大值。'
    : zeroObjective ? '两个目标系数均为零：整个可行域都最优，不只是五个顶点。'
      : optimalEdges.length ? '相邻顶点并列：连接它们的整条可行边都最优。'
        : '最大值只由一个顶点取得；改变目标系数可能改变最优位置。';
  return { cx, cy, step, totalSteps, vertices, evaluatedVertices, evaluated, bestValue, bestVertices,
    bestCount: bestVertices.length, complete, zeroObjective, optimalEdges, optimumDimension, last, checks,
    explanation: last ? `检查${last.id}=(${last.x},${last.y})，目标值${format(last.value)}；当前最大值${format(bestValue)}。` + conclusion
      : '先读清可行域；尚未核对任何顶点，不能把空读数当作最大值0。' };
}

const nodeIds = ['A', 'B', 'C', 'D', 'E', 'F'];
const baseEdges = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'E'], ['E', 'F']];
const classLabels = { tree: '树边', back: '回边', forward: '前向边', cross: '交叉边' };

export function dfsTimeline(parameters = {}, progress = 0) {
  const start = Math.round(clamp(parameters.start, 0, 5, 0));
  const backEdge = Math.round(clamp(parameters.backEdge, 0, 1, 0));
  const order = parameters.order === 'reverse' ? 'reverse' : 'forward';
  const graphEdges = [...baseEdges, ...(backEdge ? [['D', 'B']] : [])].map(([from, to]) => ({ from, to, id: from + to }));
  const adjacency = new Map(nodeIds.map(id => [id, graphEdges.filter(edge => edge.from === id).map(edge => edge.to).sort()]));
  if (order === 'reverse') for (const neighbors of adjacency.values()) neighbors.reverse();
  const state = Object.fromEntries(nodeIds.map(id => [id, { id, color: 'white', discover: null, finish: null, parent: null }]));
  const stack = [], classified = [], trace = []; let clock = 0;
  const snapshot = event => trace.push({ clock, nodes: nodeIds.map(id => ({ ...state[id] })), stack: [...stack], classified: classified.map(edge => ({ ...edge })), event });
  snapshot({ kind: 'ready', explanation: '尚未进入起点' + nodeIds[start] + '。时钟0不表示任何节点的进入时刻。' });
  function visit(id) {
    const node = state[id]; node.color = 'gray'; node.discover = ++clock; stack.push(id);
    snapshot({ kind: 'enter', node: id, explanation: `进入${id}，d[${id}]=${clock}；它在调用栈中，尚未完成。` });
    for (const to of adjacency.get(id)) {
      const target = state[to];
      const classification = target.color === 'white' ? 'tree' : target.color === 'gray' ? 'back' : node.discover < target.discover ? 'forward' : 'cross';
      const edge = { id: id + to, from: id, to, classification };
      classified.push(edge);
      if (classification === 'tree') target.parent = id;
      snapshot({ kind: 'edge', ...edge, explanation: `检查${id}→${to}：${classLabels[classification]}。` + (classification === 'tree' ? '目标尚未发现，下一步进入目标。' : classification === 'back' ? '目标仍在调用栈内，形成可达部分中的有向环。' : '目标已退出；不能因它已访问就把这条边判作回边。') });
      if (classification === 'tree') visit(to);
    }
    node.color = 'black'; node.finish = ++clock; stack.pop();
    snapshot({ kind: 'exit', node: id, explanation: `退出${id}，f[${id}]=${clock}；全部出边已经处理，返回上一层调用。` });
  }
  visit(nodeIds[start]);
  const totalSteps = trace.length - 1, step = atStep(progress, totalSteps), current = trace[step];
  const discovered = current.nodes.filter(node => node.discover !== null).length;
  const finished = current.nodes.filter(node => node.finish !== null).length;
  const backEdges = current.classified.filter(edge => edge.classification === 'back').length;
  const complete = step === totalSteps, reachable = current.nodes.filter(node => node.discover !== null).map(node => node.id);
  const nodeById = new Map(current.nodes.map(node => [node.id, node]));
  const checks = [
    check('时钟等于进入次数加退出次数', current.clock, discovered + finished),
    check('调用栈与未退出节点一致', Number(current.stack.length === discovered - finished && current.stack.every(id => nodeById.get(id).color === 'gray')), 1),
    check('已经退出的节点先进入后退出', Number(current.nodes.every(node => node.finish === null || node.finish > node.discover)), 1),
  ];
  if (complete) {
    checks.push(check('可达节点的出边恰好各检查一次', current.classified.length, graphEdges.filter(edge => reachable.includes(edge.from)).length));
    checks.push(check('树边的时间区间严格嵌套', Number(current.classified.filter(edge => edge.classification === 'tree').every(edge => {
      const from = nodeById.get(edge.from), to = nodeById.get(edge.to);
      return from.discover < to.discover && to.finish < from.finish;
    })), 1));
  }
  return { start, startId: nodeIds[start], backEdge, order, graphEdges, step, totalSteps, clock: current.clock,
    nodes: current.nodes, stack: current.stack, classified: current.classified, last: current.event,
    events: trace.slice(1, step + 1).map(item => ({ ...item.event, clock: item.clock })), discovered, finished, backEdges, complete,
    hasCycle: backEdges > 0 ? true : complete ? false : null, reachable, checks,
    explanation: current.event.explanation + (complete ? ` 从${nodeIds[start]}共访问${discovered}个节点。` + (backEdges ? '已发现有向环。' : '可达部分没有回边；此结论不覆盖未访问的节点。') : '') };
}

function format(value) {
  if (value === null) return '—';
  return value !== 0 && Math.abs(value) < 1e-7 ? value.toExponential(4) : Number(value.toFixed(7)).toString();
}

export const teachingMathCsModels = { objectiveSweep, dfsTimeline };

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const text = (x, y, value, attributes = '') => `<text x="${x}" y="${y}" ${attributes}>${escape(value)}</text>`;
const line = (x1, y1, x2, y2, attributes = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attributes}/>`;
const rect = (x, y, width, height, attributes = '') => `<rect x="${x}" y="${y}" width="${width}" height="${height}" ${attributes}/>`;
const circle = (x, y, radius, attributes = '') => `<circle cx="${x}" cy="${y}" r="${radius}" ${attributes}/>`;
let serial = 0;
function scene(subject, label, draw) {
  const id = 'teaching-' + ++serial, color = subject === 'math' ? '#33764b' : '#3376a7', soft = subject === 'math' ? '#e2efdc' : '#e3edf6';
  const markers = [['axis', color], ['tree', '#3376a7'], ['back', '#b9652f'], ['cross', '#8773a1'], ['forward', '#61895c'], ['waiting', '#b7c1c6']]
    .map(([name, ink]) => `<marker id="${id}-${name}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="${ink}"/></marker>`).join('');
  return `<svg class="advanced-svg expansion-lab-plot learning-path-scene" viewBox="0 0 800 460" role="img" aria-label="${escape(label)}"><defs><linearGradient id="${id}-fill" x2="0" y2="1"><stop stop-color="${soft}"/><stop offset="1" stop-color="#f6f9f0"/></linearGradient>${markers}</defs><g font-family="NotoSC,sans-serif" font-size="17" fill="#28423b">${draw({ id, color, soft })}</g></svg>`;
}

function objectiveFormula(cx, cy) {
  const terms = [[cx, 'x'], [cy, 'y']].filter(([coefficient]) => coefficient !== 0);
  if (!terms.length) return 'z = 0';
  return 'z = ' + terms.map(([coefficient, variable], index) => (coefficient < 0 ? index ? '− ' : '−' : index ? '+ ' : '') + (Math.abs(coefficient) === 1 ? '' : format(Math.abs(coefficient))) + variable).join(' ');
}

function levelSegment(cx, cy, value) {
  if (value === null || cx === 0 && cy === 0) return [];
  const candidates = [];
  if (cy !== 0) candidates.push([0, value / cy], [4.5, (value - cx * 4.5) / cy]);
  if (cx !== 0) candidates.push([value / cx, 0], [(value - cy * 3.35) / cx, 3.35]);
  return candidates.filter(([x, y], i, all) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 4.5 && y >= 0 && y <= 3.35
    && !all.slice(0, i).some(([a, b]) => Math.abs(a - x) < 1e-10 && Math.abs(b - y) < 1e-10)).slice(0, 2);
}

function objectiveScene(_parameters, r) {
  return scene('math', `目标${objectiveFormula(r.cx, r.cy)}；已核对${r.evaluated}个顶点，当前最大值${format(r.bestValue)}；${r.complete ? r.optimumDimension === 2 ? '整个可行域最优' : r.optimumDimension === 1 ? '整条边最优' : '唯一顶点最优' : '尚未确认全域最优'}`, ({ id, color, soft }) => {
    const X = x => 72 + 80 * x, Y = y => 344 - 80 * y;
    const grid = [0, 1, 2, 3, 4].map(x => line(X(x), Y(0), X(x), Y(3.2), 'stroke="#e2e8dd"') + text(X(x), 368, x, 'font-size="14" text-anchor="middle"')).join('')
      + [0, 1, 2, 3].map(y => line(X(0), Y(y), X(4.4), Y(y), 'stroke="#e2e8dd"') + text(57, Y(y) + 5, y, 'font-size="14" text-anchor="end"')).join('');
    const shape = `<polygon data-lp-region="true" points="${r.vertices.map(p => X(p.x) + ',' + Y(p.y)).join(' ')}" fill="url(#${id}-fill)" stroke="${color}" stroke-width="2.5"/>`;
    const segment = levelSegment(r.cx, r.cy, r.bestValue);
    const level = segment.length === 2 ? line(X(segment[0][0]), Y(segment[0][1]), X(segment[1][0]), Y(segment[1][1]), 'data-objective-level="true" stroke="#6f8963" stroke-width="2" stroke-dasharray="7 5"') : '';
    const bestEdges = r.optimalEdges.map(edge => {
      const a = r.vertices.find(p => p.id === edge.from), b = r.vertices.find(p => p.id === edge.to);
      return line(X(a.x), Y(a.y), X(b.x), Y(b.y), 'stroke="#b45535" stroke-width="5"');
    }).join('');
    const labelOffsets = [[12, -14], [-7, -14], [11, -2], [12, -12], [10, -12]];
    const points = r.vertices.map((point, index) => {
      const evaluated = index < r.step, best = evaluated && r.bestVertices.some(p => p.id === point.id), current = r.last?.id === point.id;
      const fill = best ? '#b45535' : evaluated ? color : '#fffdf7';
      return (current ? circle(X(point.x), Y(point.y), 11, 'fill="none" stroke="#cfac78" stroke-width="2"') : '')
        + circle(X(point.x), Y(point.y), 5.5, `fill="${fill}" stroke="${evaluated ? fill : color}" stroke-width="2"`)
        + text(X(point.x) + labelOffsets[index][0], Y(point.y) + labelOffsets[index][1], `(${point.x},${point.y})`, `font-size="14"${index === 1 ? ' text-anchor="end"' : ''} fill="${best ? '#a94a2f' : '#3d5344'}"`);
    }).join('');
    const norm = Math.hypot(r.cx, r.cy), startX = 2.1, startY = 1.5;
    const direction = norm ? line(X(startX), Y(startY), X(startX + r.cx / norm * .7), Y(startY + r.cy / norm * .7), `stroke="${color}" stroke-width="2.5" marker-end="url(#${id}-axis)"`)
      + text(X(startX) - 38, Y(startY) + 27, '目标增大方向', `font-size="13" fill="${color}"`)
      : text(122, 220, '零目标：没有增大方向', 'font-size="15" fill="#4c7650"');
    const rows = r.vertices.map((point, i) => {
      const known = i < r.step, best = known && r.bestVertices.some(p => p.id === point.id), y = 200 + i * 30;
      return (best ? rect(506, y - 20, 242, 28, `rx="4" fill="${soft}"`) : '')
        + text(518, y, `${point.id} (${point.x},${point.y})`, 'font-size="16"')
        + text(734, y, known ? format(point.value) : '待核对', `text-anchor="end" font-size="16" fill="${best ? '#a94a2f' : '#5e6f62'}"`);
    }).join('');
    const conclusion = !r.complete ? `已核对 ${r.step} / 5 个顶点；当前候选${r.bestVertices.length ? ' ' + r.bestVertices.map(p => p.id).join('、') : '尚未产生'}。`
      : r.zeroObjective ? '零目标：整个可行区域都最优，不只是五个顶点。'
        : r.optimumDimension === 1 ? '并列最优顶点之间的整条边都最优。'
          : `唯一最优顶点 ${r.bestVertices[0].id}=(${r.bestVertices[0].x},${r.bestVertices[0].y})；最大值 ${format(r.bestValue)}。`;
    return text(38, 32, '可行域与逐顶点核对', 'font-size="23" font-weight="650"')
      + text(762, 32, '第 ' + r.step + ' / 5 步', 'font-size="16" text-anchor="end"')
      + grid + shape + level + bestEdges
      + line(72, 344, 451, 344, `stroke="${color}" stroke-width="1.7" marker-end="url(#${id}-axis)"`)
      + line(72, 344, 72, 70, `stroke="${color}" stroke-width="1.7" marker-end="url(#${id}-axis)"`)
      + text(454, 369, 'x', 'font-size="17"') + text(83, 73, 'y', 'font-size="17"') + direction + points
      + rect(495, 74, 264, 279, 'rx="8" fill="#f7faf2" stroke="#bdcdb3"')
      + text(511, 101, '目标函数', 'font-size="16" font-weight="650"')
      + text(511, 132, objectiveFormula(r.cx, r.cy), 'font-size="21" font-weight="650"')
      + line(509, 147, 746, 147, 'stroke="#cedac4"')
      + text(518, 171, '可行顶点', 'font-size="14" fill="#71816a"') + text(734, 171, '目标值', 'text-anchor="end" font-size="14" fill="#71816a"') + rows
      + line(38, 386, 762, 386, 'stroke="#d8e2d2"')
      + text(38, 414, conclusion, 'font-size="18" font-weight="650"')
      + text(38, 444, '约束固定：0 ≤ x ≤ 4；0 ≤ y ≤ 3；x + y ≤ 5。虚线表示当前候选等值线。', 'font-size="14" fill="#66785e"');
  });
}

const positions = { A: [65, 210], B: [185, 130], C: [185, 285], D: [325, 130], E: [325, 285], F: [455, 285] };
const edgeColors = { tree: '#3376a7', back: '#b9652f', cross: '#8773a1', forward: '#61895c', waiting: '#b7c1c6' };

function dfsScene(_parameters, r) {
  return scene('cs', `从${r.startId}开始的深度搜索，第${r.step}步，进入退出时钟${r.clock}，调用栈${r.stack.join('、') || '为空'}，已发现${r.discovered}个节点、退出${r.finished}个节点`, ({ id, color }) => {
    const byEdge = new Map(r.classified.map(edge => [edge.id, edge]));
    const graph = r.graphEdges.map(edge => {
      const classification = byEdge.get(edge.id)?.classification || 'waiting', ink = edgeColors[classification];
      const active = r.last.kind === 'edge' && r.last.id === edge.id;
      const attributes = `data-dfs-edge="${edge.id}" stroke="${ink}" stroke-width="${active ? 3.8 : 2}"${classification === 'cross' || classification === 'waiting' ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#${id}-${classification})"`;
      if (edge.id === 'DB') return `<path d="M308 111 Q255 53 202 111" fill="none" ${attributes}/>`
        + text(255, 78, 'D→B · ' + (classLabels[classification] || '待检查'), `text-anchor="middle" font-size="14" fill="${ink}"`);
      const a = positions[edge.from], b = positions[edge.to], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
      return line(a[0] + dx / length * 25, a[1] + dy / length * 25, b[0] - dx / length * 27, b[1] - dy / length * 27, attributes);
    }).join('');
    const nodes = r.nodes.map(node => {
      const [x, y] = positions[node.id], active = node.color === 'gray', done = node.color === 'black';
      return (r.last.node === node.id ? circle(x, y, 29, 'fill="none" stroke="#d1ad7f" stroke-width="2"') : '')
        + circle(x, y, 23, `data-dfs-node="${node.id}" fill="${active ? '#d9eaf7' : done ? '#edf3ef' : '#fffdf7'}" stroke="${active ? color : done ? '#719481' : '#bdc8cb'}" stroke-width="2"`)
        + text(x, y + 7, node.id, 'text-anchor="middle" font-size="23" font-weight="650"')
        + text(x, y + 42, `${node.discover ?? '—'} / ${node.finish ?? '—'}`, 'text-anchor="middle" font-size="13" fill="#63757d"');
    }).join('');
    const rows = r.nodes.map((node, i) => {
      const y = 128 + i * 29;
      return (node.color === 'gray' ? rect(535, y - 20, 226, 28, 'rx="3" fill="#e1edf7"') : '')
        + text(557, y, node.id, 'font-size="16" font-weight="650"')
        + text(639, y, node.discover ?? '—', 'text-anchor="middle" font-size="16"')
        + text(724, y, node.finish ?? '—', 'text-anchor="middle" font-size="16"');
    }).join('');
    const stack = r.stack.length ? r.stack.map((node, i) => rect(36 + i * 49, 365, 43, 36, `rx="4" fill="${i === r.stack.length - 1 ? '#c9e1f3' : '#edf4f9'}" stroke="#729dbd"`)
      + text(57 + i * 49, 389, node, 'text-anchor="middle" font-size="19" font-weight="650"')).join('') : text(36, 389, r.step ? '已清空' : '尚未进入', 'font-size="17" fill="#7b8a92"');
    const current = r.last.kind === 'edge' ? `${classLabels[r.last.classification]} ${r.last.from}→${r.last.to}`
      : r.last.kind === 'enter' ? '进入 ' + r.last.node : r.last.kind === 'exit' ? '退出 ' + r.last.node : '等待进入 ' + r.startId;
    return text(35, 31, '深度搜索的当前调用', 'font-size="23" font-weight="650"')
      + text(765, 31, '事件 ' + r.step + ' / ' + r.totalSteps, 'text-anchor="end" font-size="16"')
      + text(35, 64, '节点下方：进入 / 退出时刻', 'font-size="14" fill="#70848b"')
      + graph + nodes
      + rect(526, 75, 244, 226, 'rx="7" fill="#f6f9fc" stroke="#c5d7e5"')
      + text(553, 99, '节点', 'font-size="14"') + text(639, 99, '进入 d', 'text-anchor="middle" font-size="14"') + text(724, 99, '退出 f', 'text-anchor="middle" font-size="14"')
      + rows + text(536, 327, '起点 ' + r.startId + ' · 时钟 ' + r.clock, 'font-size="19" font-weight="650"')
      + text(536, 352, r.order === 'forward' ? '邻居按字母正序' : '邻居按字母逆序', 'font-size="14" fill="#6c808a"')
      + text(35, 350, '调用栈 · 栈底 → 栈顶', 'font-size="15"') + stack
      + text(383, 385, '当前：' + current, `font-size="20" font-weight="650" fill="${r.last.classification === 'back' ? '#b9652f' : color}"`)
      + line(35, 415, 765, 415, 'stroke="#d4e0e8"')
      + line(35, 439, 61, 439, `stroke="${edgeColors.tree}" stroke-width="2.5"`) + text(68, 444, '树边', 'font-size="14"')
      + line(145, 439, 171, 439, `stroke="${edgeColors.back}" stroke-width="2.5"`) + text(178, 444, '回边', 'font-size="14"')
      + line(255, 439, 281, 439, `stroke="${edgeColors.cross}" stroke-width="2" stroke-dasharray="5 4"`) + text(288, 444, '交叉边', 'font-size="14"')
      + text(410, 444, '浅灰边尚未检查；只搜索起点可达部分。', 'font-size="14" fill="#6b808b"');
  });
}

export const teachingMathCsVisuals = { objectiveSweep: objectiveScene, dfsTimeline: dfsScene };
