export const dependencyOrderExerciseId = 'project-dependency-order';
export const dependencyOrderMaxTasks = 8;

const buildEdges = [[0,2],[1,2],[2,3],[2,4],[3,5],[4,5]];
export const dependencyOrderPresets = [
  { id:'build', label:'正常构建', input:{ count:6, edges:buildEdges } },
  { id:'cycle', label:'循环依赖', input:{ count:6, edges:[...buildEdges,[4,2]] } },
  { id:'independent', label:'独立任务', input:{ count:7, edges:buildEdges } },
];

export function normalizeDependencyOrder(input) {
  const { count, edges } = input ?? {};
  if (!Number.isInteger(count) || count < 1 || count > dependencyOrderMaxTasks ||
      !Array.isArray(edges) || edges.length > count * count) return null;
  const rows = Array(count).fill(0);
  const validTask = task => Number.isInteger(task) && task >= 0 && task < count;
  for (const edge of edges) {
    if (!Array.isArray(edge) || edge.length !== 2 || !validTask(edge[0]) || !validTask(edge[1])) return null;
    const [from, to] = edge;
    const bit = 1 << to;
    if (rows[from] & bit) return null;
    rows[from] |= bit;
  }
  return { count, rows };
}

function adjacency(rows) {
  const ids = rows.map((_, index) => index);
  return rows.map(row => ids.filter(id => row & (1 << id)));
}

function cycleWitness(neighbors, pending) {
  const allowed = new Set(pending);
  const explored = new Set();
  const trail = [];

  function visit(task) {
    const ancestorIndex = trail.indexOf(task);
    if (ancestorIndex >= 0) return [...trail.slice(ancestorIndex), task];
    if (explored.has(task)) return [];
    explored.add(task);
    trail.push(task);
    for (const next of neighbors[task]) {
      if (!allowed.has(next)) continue;
      const cycle = visit(next);
      if (cycle.length) return cycle;
    }
    trail.pop();
    return [];
  }

  for (const task of pending) {
    const cycle = visit(task);
    if (cycle.length) return cycle;
  }
  return [];
}

export function dependencyOrderFrames(input) {
  const graph = normalizeDependencyOrder(input);
  if (!graph) return [];
  const neighbors = adjacency(graph.rows);
  const indegrees = Array(graph.count).fill(0);
  for (const outgoing of neighbors) {
    for (const next of outgoing) indegrees[next]++;
  }
  let pending = neighbors.map((_, index) => index);
  const order = [];
  const frames = [];
  let current = null;

  while (true) {
    const ready = pending.filter(task => indegrees[task] === 0);
    frames.push({
      current, order:[...order], ready, pending, indegrees:[...indegrees],
      cycle:ready.length || pending.length === 0 ? [] : cycleWitness(neighbors, pending),
    });
    if (ready.length === 0) return frames;
    current = ready[0];
    pending = pending.filter(task => task !== current);
    order.push(current);
    for (const next of neighbors[current]) indegrees[next]--;
  }
}

export function dependencyOrderResult(input) {
  const last = dependencyOrderFrames(input).at(-1);
  return last ? { order:last.order, blocked:last.pending, cycle:last.cycle } : null;
}

function replayToken(input, step) {
  const graph = normalizeDependencyOrder(input);
  if (!graph || !Number.isInteger(step) || step < 0 || step >= dependencyOrderFrames(input).length) return null;
  return 'v1.' + graph.count + '.' + graph.rows.map(row => row.toString(16).padStart(2,'0')).join('') + '.' + step;
}

export function dependencyOrderReplayHref(input, step) {
  const token = replayToken(input, step);
  return token ? '#/experiments/dependencyOrder/replay/' + token : null;
}

export function dependencyOrderCodingHref(input, step) {
  const token = replayToken(input, step);
  return token ? '#/code/' + dependencyOrderExerciseId + '/trace/' + token : null;
}

export function readDependencyOrderReplay(token) {
  const match = typeof token === 'string' && /^v1\.([1-8])\.([0-9a-f]{2,16})\.([0-8])$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const count = Number(match[1]);
  if (match[2].length !== count * 2) return null;
  const rows = match[2].match(/../gu).map(row => Number.parseInt(row,16));
  if (rows.some(row => row >= (1 << count))) return null;
  const edges = adjacency(rows).flatMap((outgoing, from) => outgoing.map(to => [from,to]));
  const input = { count, edges };
  const step = Number(match[3]);
  return step < dependencyOrderFrames(input).length ? { parameters:{ input }, step } : null;
}

export function dependencyOrderCodingCase(token) {
  const replay = readDependencyOrderReplay(token);
  if (!replay) return null;
  const { input } = replay.parameters;
  return {
    label:'当前项目的依赖图',
    input,
    expected:dependencyOrderResult(input),
    replay:{ href:dependencyOrderReplayHref(input,replay.step), label:'回依赖图查看原来的步骤' },
    note:'代码复算整张图的完成顺序、未完成任务和一条环。返回实验时会保留你刚才看到的步骤。',
  };
}
