export const astarNodes = ['S', 'A', 'B', 'G'];

const approach = [
  { from: 'S', to: 'A', cost: 3 },
  { from: 'S', to: 'B', cost: 1 },
  { from: 'B', to: 'A', cost: 1 },
];

export const astarCases = {
  campus: { label: '校园巡检', edges: [...approach, { from: 'A', to: 'G', cost: 3 }] },
  blocked: { label: '终点通道关闭', edges: approach },
};

export function readAstarInput(network, estimate) {
  if (typeof network !== 'string' || !Object.hasOwn(astarCases, network)) {
    throw new RangeError('请选择一张校园地图。');
  }
  if (typeof estimate !== 'string' || !/^[0-6]$/.test(estimate)) {
    throw new RangeError('B 点的余程估计应为 0 至 6。');
  }
  return { network, estimate: Number(estimate), input: network, extra: estimate };
}

function heuristics(estimate) {
  return { S: 0, A: 0, B: estimate, G: 0 };
}

export function astarHeuristicAudit({ network, estimate }) {
  const { edges } = astarCases[network];
  const h = heuristics(estimate);
  const remaining = { S: Infinity, A: Infinity, B: Infinity, G: 0 };
  for (let pass = 1; pass < astarNodes.length; pass++) {
    for (const { from, to, cost } of edges) {
      remaining[from] = Math.min(remaining[from], cost + remaining[to]);
    }
  }
  const overestimates = astarNodes.filter(node => h[node] > remaining[node]);
  const violations = edges.filter(({ from, to, cost }) => h[from] > cost + h[to]);
  return { remaining, overestimates, violations, optimum: Number.isFinite(remaining.S) ? remaining.S : null };
}

export function astarTrace({ network, estimate }, allowReopen) {
  const { edges } = astarCases[network];
  const h = heuristics(estimate);
  const routes = { S: { g: 0, path: ['S'] } };
  const opened = new Set(['S']);
  const closed = new Set();
  const history = [];
  const frames = [];
  let reopens = 0;

  function score(node) {
    const g = routes[node].g;
    return { node, g, h: h[node], f: g + h[node] };
  }

  function frontier() {
    return [...opened].map(score).sort((a, b) => a.f - b.f || a.g - b.g || a.node.localeCompare(b.node));
  }

  function emit(message, { active = null, edgeCheck = null, result = null } = {}) {
    frames.push({
      message, active, edgeCheck, result, reopens,
      frontier: frontier(), closed: [...closed], history: history.slice(), h,
      distances: Object.fromEntries(astarNodes.map(node => [node, routes[node]?.g ?? null])),
    });
  }

  emit('起点 S 入队。候选结点按 f = g + h 从小到大排列。');
  while (opened.size) {
    const { node, g, h: estimateLeft, f } = frontier()[0];
    const { path } = routes[node];
    opened.delete(node);
    closed.add(node);
    history.push(node);

    if (node === 'G') {
      emit('终点 G 已出队，沿这条记录的路线返回。', { active: node, result: { path, cost: g } });
      return frames;
    }
    emit(`展开 ${node}，它的 f = ${g} + ${estimateLeft} = ${f}。`, { active: node });

    for (const edge of edges.filter(candidate => candidate.from === node)) {
      const { to, cost } = edge;
      const candidate = g + cost;
      const old = routes[to]?.g ?? null;
      const wasClosed = closed.has(to);
      let decision = 'keep';
      let message = `${to} 已有费用更低或相同的路线，保留原记录。`;
      if (candidate < (old ?? Infinity)) {
        if (wasClosed && !allowReopen) {
          decision = 'locked';
          message = `${to} 已永久关闭，丢弃较低的费用 ${candidate}。`;
        } else {
          routes[to] = { g: candidate, path: [...path, to] };
          opened.add(to);
          if (wasClosed) {
            closed.delete(to);
            reopens++;
            decision = 'reopen';
            message = `${to} 的费用从 ${old} 降为 ${candidate}，重新加入队列。`;
          } else {
            decision = 'update';
            message = `记录到 ${to} 的费用 ${candidate}，按新的 f 值排队。`;
          }
        }
      }
      emit(message, { active: node, edgeCheck: { ...edge, base: g, candidate, old, decision } });
    }
  }

  emit('候选队列已经清空，终点 G 不可达。', { result: { path: [], cost: null } });
  return frames;
}
