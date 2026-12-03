import { algorithmTraces, readTraceInput } from '../tools/algorithm-workbench.js';

export const traversalNodes = ['A', 'B', 'C', 'D', 'E', 'F'];

const scenarios = [
  {
    id: 'shorter', label: '两条走法', start: 'A', target: 'F',
    edges: ['AB', 'AC', 'BD', 'CE', 'CF', 'DE', 'EF'],
    question: '同样从 A 找 F，哪种算法最终给出的路线边数更少？',
    answers: ['广度优先', '深度优先', '两条路线一样长'], correct: 0,
    explanation: '广度优先按边数一层层扩展。深度优先沿分支深入，在这个图上会先走到更长的路线。',
  },
  {
    id: 'tie', label: '等长路线', start: 'A', target: 'F',
    edges: ['AB', 'AC', 'BD', 'CE', 'DF', 'EF'],
    question: '两条最短路线各有三条边。邻居按字母排序时，广度优先找到的路线先走向哪里？',
    answers: ['C', 'B', '两条路线同时入选'], correct: 1,
    explanation: 'B 在 C 前入队，所以经 B 扩展到的父节点先发现 F。交换邻居顺序可能换一条等长最短路线。',
  },
  {
    id: 'unreachable', label: '终点断开', start: 'A', target: 'F',
    edges: ['AB', 'AC', 'BD', 'CE', 'DE'],
    question: '如果 F 和其他点没有连边，两种算法什么时候停下？',
    answers: ['栈或队列取空时', '访问完所有六个节点时', '只需访问起点就能停下'], correct: 0,
    explanation: '两种算法会处理所有从 A 可达的节点。候选项用完仍没到 F，就能确定 F 不可达。',
  },
  {
    id: 'cycle', label: '环与重复候选', start: 'A', target: 'F',
    edges: ['AB', 'AC', 'BC', 'BD', 'CE', 'DF', 'EF'],
    question: 'A、B、C 构成一个环。C 会在访问顺序中出现两次吗？',
    answers: ['只会访问一次', '广度优先会访问两次', '深度优先会访问两次'], correct: 0,
    explanation: '广度优先保留 C 已经在队列里的位置。深度优先可以把 C 提到栈顶，但会移除它原来的候选项。两边都只访问 C 一次。',
  },
];

function traversalFrames({ edges, start, target }, depthFirst) {
  const neighbors = new Map(traversalNodes.map(node => [node, []]));
  for (const [a, b] of edges) {
    neighbors.get(a).push(b);
    neighbors.get(b).push(a);
  }
  for (const adjacent of neighbors.values()) adjacent.sort();

  let pending = [start];
  const visited = new Set();
  const parent = new Map();
  const frames = [];
  const snapshot = (current = null, path = []) => frames.push({
    current, via: parent.get(current) ?? null, pending: pending.slice(), visited: [...visited], path,
    done: current === target || pending.length === 0,
  });
  snapshot();

  while (pending.length) {
    const current = pending.shift();
    visited.add(current);
    if (current === target) {
      const path = [current];
      while (parent.has(path[0])) path.unshift(parent.get(path[0]));
      snapshot(current, path);
      break;
    }

    const next = neighbors.get(current).filter(node => !visited.has(node));
    if (depthFirst) {
      // Recently reached neighbors become the next stack entries, in alphabetic order.
      for (const node of next) parent.set(node, current);
      pending = [...next, ...pending.filter(node => !next.includes(node))];
    } else {
      for (const node of next) {
        if (parent.has(node)) continue;
        parent.set(node, current);
        pending.push(node);
      }
    }
    snapshot(current);
  }
  return frames;
}

export const traversalScenarios = scenarios.map(scenario => {
  const breadth = traversalFrames(scenario, false);
  const depth = traversalFrames(scenario, true);
  return { ...scenario, breadth, depth, last: Math.max(breadth.length, depth.length) - 1 };
});

export const weightedTraversalId = 'weighted';
export const defaultTraversalWeight = 9;

export function weightedTraversalScenario(weight = defaultTraversalWeight) {
  const approach = Number.isFinite(weight) ? Math.min(9, Math.max(0, Math.round(weight))) : defaultTraversalWeight;
  const input = readTraceInput('path', 'A-B:' + approach + ', B-E:6, A-C:2, C-D:2, D-E:3');
  const [breadthTrace, weightedTrace] = algorithmTraces('path', input);
  function frames(trace, byCost) {
    return trace.map(frame => {
      const pending = frame.frontier.slice();
      if (byCost) pending.sort((a, b) => frame.distances[a] - frame.distances[b] || a.localeCompare(b));
      return {
        current: frame.active,
        edge: frame.edge ? frame.edge.a + frame.edge.b : null,
        pending,
        distances: frame.distances,
        visited: frame.settled,
        path: frame.path,
        done: frame.result !== null,
        message: frame.result ?? frame.message,
      };
    });
  }
  const weights = Object.fromEntries(input.edges.map(edge => [edge.a + edge.b, edge.weight]));
  const upper = weights.AB + weights.BE;
  const lower = weights.AC + weights.CD + weights.DE;
  const breadth = frames(breadthTrace, false);
  const weighted = frames(weightedTrace, true);
  const correct = upper === lower ? 2 : upper < lower ? 0 : 1;
  const outcome = ['上方路线用时更短。', '下方路线用时更短。', '两条路线的总用时相同。'][correct];
  return {
    id: weightedTraversalId, label: '加权最短路', start: 'A', target: 'E',
    nodes: ['A', 'B', 'C', 'D', 'E'],
    edges: Object.keys(weights), weights,
    question: '当前边权下，哪条路线的总耗时更短？',
    answers: ['经 B 的上方路线', '经 C、D 的下方路线', '两条路线一样快'], correct,
    explanation: '上方 ' + approach + ' + ' + weights.BE + ' = ' + upper + ' 分钟，下方 '
      + weights.AC + ' + ' + weights.CD + ' + ' + weights.DE + ' = ' + lower + ' 分钟。' + outcome,
    breadth, weighted, last: Math.max(breadth.length, weighted.length) - 1,
    input,
  };
}
