// Six-node routing instrument. All highlighted routes come from the replayed model.
const nodeIds = ['A', 'B', 'C', 'D', 'E', 'F'];
const points = { A: [80, 220], B: [270, 105], C: [270, 335], D: [560, 105], E: [560, 335], F: [750, 220] };
const framesPerAction = 14;

export const coverageCsDefinitions = {
  routingDijkstra: {
    subject: 'cs', label: '非负权最短路径',
    intro: '改变通路耗时，逐步确定距离并观察路线怎样改变。',
    courseId: 'cs-graphs', chapterId: 'cs-graphs-5',
    fields: [
      ['upperCost', '上方通路 B—D', 1, 9, 1, 2, 'min'],
      ['lowerCost', '起点到下方 A—C', 1, 9, 1, 4, 'min'],
      ['crossCost', '斜向通路 B—E', 1, 9, 1, 5, 'min'],
    ],
    select: ['closure', '通行情况', [['none', '全部开放'], ['upper', '关闭 B—D'], ['target', '关闭终点两条通路']], 'none'],
    instrument: true, frameInterval: 50,
    presets: [['上方更短', { upperCost: 2, lowerCost: 4, crossCost: 5, closure: 'none' }], ['改走下方', { upperCost: 8, lowerCost: 4, crossCost: 5, closure: 'none' }], ['斜向捷径', { upperCost: 2, lowerCost: 4, crossCost: 1, closure: 'none' }], ['终点不可达', { closure: 'target' }]],
    formula: 'd[v] ← min(d[v], d[u] + w(u,v))；每次确定尚未确定的最小暂定距离。',
    assumption: '六个节点、无向通路、正整数耗时。其余边固定为 A—B=2、C—D=3、C—E=2、D—F=2、E—F=2 分钟；不按图上长度计费。关闭的边不参与搜索。等距离按 A 至 F 顺序选点，只有严格改善才改前驱。演示在 F 确定或所有可达节点处理完成时结束，不支持负边权。',
    guide: '先预测上方路线总耗时，再播放并比较暂定与已确定距离。把 B—D 增至 8，记录路线改变；关闭终点通路，解释无穷距离与“还没搜索到”的区别。',
    metrics: [['distance', '已确认最短耗时', 'min'], ['settledCount', '已确定节点', '个'], ['relaxations', '已检查候选', '次']],
  },
};

function bounded(value, min, max, fallback) {
  const n = value === '' || value == null ? NaN : Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}
const edgeKey = (a, b) => [a, b].sort().join('-');

function graph(parameters) {
  const upperCost = bounded(parameters.upperCost, 1, 9, 2);
  const lowerCost = bounded(parameters.lowerCost, 1, 9, 4);
  const crossCost = bounded(parameters.crossCost, 1, 9, 5);
  const closure = ['none', 'upper', 'target'].includes(parameters.closure) ? parameters.closure : 'none';
  return [
    ['A', 'B', 2], ['A', 'C', lowerCost], ['B', 'D', upperCost], ['B', 'E', crossCost],
    ['C', 'D', 3], ['C', 'E', 2], ['D', 'F', 2], ['E', 'F', 2],
  ].map(([from, to, weight]) => ({ from, to, weight, id: edgeKey(from, to), open: !((closure === 'upper' && from === 'B' && to === 'D') || (closure === 'target' && to === 'F')) }));
}

function traceSearch(edges) {
  const distances = Object.fromEntries(nodeIds.map(id => [id, id === 'A' ? 0 : Infinity]));
  const previous = Object.fromEntries(nodeIds.map(id => [id, null]));
  const settled = new Set();
  let relaxations = 0;
  const trace = [];
  const record = (kind, current = null, edge = null, details = {}) => trace.push({
    kind, current, edge, ...details, distances: { ...distances }, previous: { ...previous },
    settled: [...settled], settledCount: settled.size, relaxations,
  });
  record('initial');
  while (settled.size < nodeIds.length) {
    const candidates = nodeIds.filter(id => !settled.has(id)).sort((a, b) => distances[a] - distances[b] || a.localeCompare(b));
    const current = candidates[0];
    if (!current || !Number.isFinite(distances[current])) break;
    settled.add(current);
    record('settle', current);
    if (current === 'F') {
      record('complete', current);
      return trace;
    }
    const neighbors = edges.filter(edge => edge.open && (edge.from === current || edge.to === current))
      .map(edge => ({ edge, neighbor: edge.from === current ? edge.to : edge.from })).sort((a, b) => a.neighbor.localeCompare(b.neighbor));
    for (const { edge, neighbor } of neighbors) {
      if (settled.has(neighbor)) continue;
      const before = distances[neighbor];
      const candidate = distances[current] + edge.weight;
      const improved = candidate < before;
      relaxations++;
      if (improved) { distances[neighbor] = candidate; previous[neighbor] = current; }
      record('relax', current, edge.id, { neighbor, candidate, before, improved });
    }
  }
  record('unreachable');
  return trace;
}

function routingDijkstra(parameters = {}, frame = 0) {
  const edges = graph(parameters);
  const trace = traceSearch(edges);
  const totalSteps = (trace.length - 1) * framesPerAction;
  const step = bounded(frame, 0, totalSteps, 0);
  const index = Math.floor(step / framesPerAction);
  const current = trace[index];
  const targetSettled = current.settled.includes('F');
  const path = [];
  if (targetSettled) {
    for (let at = 'F'; at; at = current.previous[at]) path.unshift(at);
  }
  // Null is both serializable and distinct from a confirmed zero-minute distance.
  return {
    ...current, distances: Object.fromEntries(nodeIds.map(id => [id, Number.isFinite(current.distances[id]) ? current.distances[id] : null])),
    before: current.before == null || !Number.isFinite(current.before) ? null : current.before,
    step, totalSteps, phase: (step % framesPerAction) / framesPerAction,
    edges, path, pathEdges: path.slice(1).map((id, i) => edgeKey(path[i], id)),
    distance: targetSettled ? current.distances.F : null,
    done: index === trace.length - 1,
    reachable: targetSettled ? true : current.kind === 'unreachable' ? false : null,
    history: trace.slice(0, index + 1).map(item => ({ kind: item.kind, current: item.current, edge: item.edge, candidate: item.candidate ?? null, improved: item.improved ?? null })),
  };
}
export const coverageCsModels = { routingDijkstra };

let instance = 0;
const displayDistance = value => value == null ? '∞' : String(value);
function status(result) {
  if (result.kind === 'initial') return '从 A 出发 · 起点为 0，其余距离尚未发现';
  if (result.kind === 'unreachable') return '可达节点已处理完 · F 不可达';
  if (result.kind === 'complete') return result.path.join(' → ') + ' · 最短耗时 ' + result.distance + ' min';
  if (result.kind === 'settle') return result.current === 'F' ? '确定 F · 最短耗时 ' + result.distance + ' min' : '确定 ' + result.current + ' · 距离 ' + result.distances[result.current] + ' min';
  return result.current + ' → ' + result.neighbor + '：候选 ' + result.candidate + ' min，' + (result.improved ? '改善暂定距离' : '保留原有距离');
}

function routingVisual(_parameters, result) {
  const id = 'routing-scene-' + ++instance;
  const finalEdges = new Set(result.pathEdges);
  const predecessorEdges = new Set(Object.entries(result.previous).filter(([, parent]) => parent).map(([node, parent]) => edgeKey(node, parent)));
  const text = (x, y, label, size = 16, attributes = '') => `<text x="${x}" y="${y}" fill="#29465f" font-size="${size}" text-anchor="middle" ${attributes}>${label}</text>`;
  const edgeDrawing = result.edges.map(edge => {
    const [x1, y1] = points[edge.from], [x2, y2] = points[edge.to];
    const final = finalEdges.has(edge.id), active = result.edge === edge.id && result.kind === 'relax';
    const tentative = predecessorEdges.has(edge.id) && !final;
    const stroke = !edge.open ? '#b7b7ae' : final || active ? '#1687e1' : tentative ? '#679cc0' : '#91a3af';
    const width = final ? 7 : active ? 5 : 2.2;
    const t = edge.id === 'B-E' ? 0.32 : edge.id === 'C-D' ? 0.32 : 0.5;
    const lx = x1 + (x2 - x1) * t, ly = y1 + (y2 - y1) * t;
    let pulse = '';
    if (active && edge.open) {
      const [sx, sy] = points[result.current], [ex, ey] = points[result.neighbor];
      const px = sx + (ex - sx) * result.phase, py = sy + (ey - sy) * result.phase;
      pulse = `<circle cx="${px}" cy="${py}" r="14" fill="#67ccff" opacity=".4" filter="url(#${id}-glow)"/><circle cx="${px}" cy="${py}" r="6" fill="#fff" stroke="#56c9ff" stroke-width="2"/>`;
    }
    return `${final || active ? `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#68cfff" stroke-width="12" opacity=".28" fill="none" filter="url(#${id}-glow)"/>` : ''}
      <path d="M${x1} ${y1}L${x2} ${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${!edge.open ? 'stroke-dasharray="4 8"' : tentative && !active ? 'stroke-dasharray="7 5"' : ''}/>
      <rect x="${lx - 19}" y="${ly - 12}" width="38" height="24" rx="12" fill="#f5f3ed" opacity=".96"/>
      ${text(lx, ly + 5, edge.open ? edge.weight : '关闭', edge.open ? 16 : 12)}${pulse}`;
  }).join('');
  const nodes = nodeIds.map(node => {
    const [x, y] = points[node];
    const settled = result.settled.includes(node), discovered = result.distances[node] != null;
    const current = node === result.current;
    const dy = y < 200 ? -37 : 48;
    return `${current ? `<circle cx="${x}" cy="${y}" r="32" fill="none" stroke="#7ab8e0" stroke-width="2" opacity=".65"/>` : ''}
      <ellipse cx="${x + 2}" cy="${y + 23}" rx="23" ry="5" fill="#37546a" opacity=".1"/>
      <circle cx="${x}" cy="${y}" r="25" fill="url(#${id}-${settled ? 'settled' : discovered ? 'found' : 'idle'})" stroke="${settled ? '#1c4970' : '#7d9eb8'}" stroke-width="2"/>
      ${text(x, y + 6, node, 19, `font-weight="700" style="fill:${settled ? '#fff' : '#284d6c'}"`)}
      ${text(x, y + dy, 'd=' + displayDistance(result.distances[node]), 17, 'font-family="JetBrains Mono,monospace"')}
      ${node === 'A' || node === 'F' ? text(x, y - 39, node === 'A' ? '起点' : '终点', 14) : ''}`;
  }).join('');
  return `<svg class="advanced-svg expansion-lab-plot lab-scene cs-scene" viewBox="0 0 840 460" role="img" aria-label="非负权图。${status(result)}" style="font-family:NotoSC,sans-serif">
    <defs>
      <pattern id="${id}-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#b9cad3" stroke-width=".65" opacity=".5"/></pattern>
      <radialGradient id="${id}-wash"><stop stop-color="#d9ecf7" stop-opacity=".55"/><stop offset="1" stop-color="#f5f3ed" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}-idle" cx=".32" cy=".22" r=".85"><stop stop-color="#e6edf1"/><stop offset=".5" stop-color="#b9cbd6"/><stop offset="1" stop-color="#6f899f"/></radialGradient>
      <radialGradient id="${id}-found" cx=".32" cy=".2" r=".85"><stop stop-color="#f3fcff"/><stop offset=".44" stop-color="#c1e4ff"/><stop offset="1" stop-color="#6da7d3"/></radialGradient>
      <radialGradient id="${id}-settled" cx=".3" cy=".2" r=".85"><stop stop-color="#a9c6db"/><stop offset=".45" stop-color="#557e9f"/><stop offset="1" stop-color="#173c5d"/></radialGradient>
      <filter id="${id}-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
    </defs>
    <rect x="18" y="48" width="804" height="362" fill="url(#${id}-wash)"/>
    <rect x="18" y="48" width="804" height="362" fill="url(#${id}-grid)"/>
    ${text(420, 28, status(result), 17, 'font-weight="600"')}
    ${edgeDrawing}${nodes}
    <line x1="42" y1="437" x2="68" y2="437" stroke="#1687e1" stroke-width="5"/>
    ${text(148, 442, '检查中 / 已确认路线', 13)}
    <line x1="238" y1="437" x2="264" y2="437" stroke="#679cc0" stroke-width="2" stroke-dasharray="7 5"/>
    ${text(330, 442, '当前前驱', 13)}
    ${text(655, 442, '数字为通路耗时 · 单位 min', 13)}
  </svg>`;
}
export const coverageCsVisuals = { routingDijkstra: routingVisual };
