import { check, example, links, withNativeStarters } from './coding-exercise-definition.js';

const id = 'astar-reopen';
const campus = estimate => ({ network: 'campus', estimate });
const blocked = estimate => ({ network: 'blocked', estimate });
const result = (lockedCost, reopenCost, reopens) => ({ lockedCost, reopenCost, reopens });

export const astarReopen = {
  id,
  title: '重开结点会改变 A* 的路线代价吗？',
  level: 'algorithms',
  summary: '在校园巡检图上运行两次 A*，比较永久关闭与允许重开的代价，记录重开次数。',
  task: '巡检车从 S 出发寻找 G。校园地图只有四条有向边，S→A 代价 3，S→B 代价 1，B→A 代价 1，A→G 代价 3。终点通道关闭时删去 A→G。分别运行永久关闭和允许重开两种策略，核对各自实际返回的代价。',
  input: 'network 是 campus（完整地图）或 blocked（终点通道关闭）。estimate 是 B 的余程估计 h(B)，取 0 到 6 的整数。S、A、G 的 h 都为 0。',
  output: '返回对象 { lockedCost, reopenCost, reopens }。前两项依次为永久关闭、允许重开时 G 出队的代价。不可达时相应代价为 null（Python 用 None）。reopens 是第二次搜索重新打开已关闭结点的总次数，不可达时也要计数。',
  constraints: [
    '初始只有 S 在候选队列，g(S) = 0。每次按 f = g + h 最小、再按 g 最小、最后按结点名字母顺序取出一个结点并关闭。',
    '只接受严格更小的 g。永久关闭时忽略指向已关闭结点的改进。允许重开时，遇到这种改进就更新 g、移出关闭集合并重新入队，重开次数加一。',
    '降低队列中已有结点的 g 不算重开。取出 G 立即停止。队列耗尽仍未取出 G 时返回不可达。',
  ],
  pseudocode: [
    '每种策略都从新的距离表、候选集合和关闭集合开始。用四个结点逐一比较就能找到下一个候选。',
    '取出代价排序最靠前的结点。若是 G 就返回当前 g，否则检查每一条出边。',
    '新代价更低时，先看终点是否已关闭，再按策略决定是否改写距离、重新入队和计数。',
    '合并两次运行的代价和第二次运行的重开次数。',
  ],
  hints: [
    '先把 A 以 3 的代价取出后，经 B 到 A 的代价变成 2。允许重开时，A 的出边也要重新检查。',
    '当 h(B) = 2 时，A 和 B 的 f 相同，B 的 g 更小。先取 B 时，A 仍在队列中，降低它的代价不会产生重开。',
    '当 h(B) = 6 时，B 可能比 G 更晚出队。题目要你报告搜索真正返回的代价，即使它高于最短路代价。',
  ],
  links: links('cs-ai-foundations', 'cs-ai-foundations-heuristic-search', 'n-cs-ai-foundations-heuristic-search', {
    lab: '#/algorithm-workbench/astar',
  }),
  starters: withNativeStarters(id, 'const { network, estimate } = input;',
    'network, estimate = input["network"], input["estimate"]'),
  cases: [
    example('重新展开 A 后改进路线', campus(4), result(6, 5, 1)),
    example('A 还在队列中，只需降低代价', campus(2), result(5, 5, 0)),
    example('终点不可达，仍有一次重开', blocked(4), result(null, null, 1)),
    check('零估价按实际代价取点', campus(0), result(5, 5, 0)),
    check('估计与 B 到 A 的边权相同', campus(1), result(5, 5, 0)),
    check('先关闭 A，再从 B 改进', campus(3), result(6, 5, 1)),
    check('B 与 G 同分，较小的 g 优先', campus(5), result(6, 5, 1)),
    check('估计过高，G 先于 B 出队', campus(6), result(6, 6, 0)),
    check('关闭通道，零估价', blocked(0), result(null, null, 0)),
    check('关闭通道，B 优先', blocked(1), result(null, null, 0)),
    check('关闭通道，A 与 B 同分', blocked(2), result(null, null, 0)),
    check('关闭通道，先取 A', blocked(3), result(null, null, 1)),
    check('关闭通道，估计为 5', blocked(5), result(null, null, 1)),
    check('关闭通道，队列必须耗尽', blocked(6), result(null, null, 1)),
  ],
};
