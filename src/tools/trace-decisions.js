// A decision predicts exactly one transition on one side of the workbench.
// It never advances the trace, mutates a frame, or looks beyond the next frame.
function decision(kind, prompt, choices, answer, explanation) {
  const options = choices.map(([id, label]) => ({ id, label }));
  return { kind, prompt, options, answer, explanation };
}

const interval = (low, high) => '[' + low + ', ' + high + ')';

function predictSearch(frame, next) {
  const { values, target, strategy, low, high } = frame;
  if (next.phase === 'finish') {
    if (strategy === 'binary') {
      const check = next.read;
      return decision('search-result', '边界在 ' + low + ' 重合，还要再读一次吗？', [
        ['check', '核验下标 ' + low], ['skip', '不再读取'],
      ], check ? 'check' : 'skip', check
        ? '下标 ' + low + ' 小于长度 ' + values.length + '。再读一次得到 ' + check.value + '，'
          + (next.answer === -1 ? '与目标 ' + target + ' 不等，返回 −1。' : '确认首个匹配位置为 ' + next.answer + '。')
        : '左界等于数组长度 ' + values.length + '，读取会越界。无需再比较，返回 −1。');
    }
    const index = next.answer < 0 ? 0 : next.answer;
    return decision('search-result', '顺序查找应该返回什么？', [
      ['found', '下标 ' + index], ['missing', '未找到'],
    ], next.answer < 0 ? 'missing' : 'found', next.answer < 0
      ? (values.length ? '已经逐项比较，没有相等的元素。' : '数组为空，没有合法下标。') + '返回 −1。'
      : '第一次读到 ' + target + ' 就停下，直接返回下标 ' + index + '，不用重复读取。');
  }

  const { index, value, relation } = next.read;
  const probe = '下标 ' + index + ' 读到 ' + value + '，目标为 ' + target + '。';
  if (strategy === 'linear') {
    const match = relation === 'eq';
    const end = index + 1 === values.length;
    return decision('linear-read', probe + '接下来怎么做？', [
      ['found', '命中并停止'], ['advance', '读下一项'], ['exhausted', '已读完未命中'],
    ], match ? 'found' : end ? 'exhausted' : 'advance', match
      ? '顺序查找从左向右，第一次相等就是答案，记下下标 ' + index + '。'
      : end ? '这次也不相等，已经读完最后一项，不能继续向右读取。'
        : '这次不相等。这里逐项比较是否相等，下一次检查下标 ' + (index + 1) + '。');
  }

  const reason = relation === 'lt' ? '中间值偏小，它和左侧元素都可以排除。'
    : relation === 'gt' ? '中间值偏大，它和右侧元素都可以排除。'
      : '相等时先暂存下标 ' + index + '，还要排查左侧是否有更早的相等元素。';
  return decision('binary-window', probe + '下一段待查区间是？', [
    ['left', interval(low, index)], ['right', interval(index + 1, high)], ['stay', interval(low, high)],
  ], relation === 'lt' ? 'right' : 'left', reason + '区间缩为 ' + interval(next.low, next.high) + '。');
}

function predictExpansion(frame, next) {
  const { frontier, strategy, distances } = frame;
  const priority = strategy === 'dijkstra';
  const node = next.active;
  const tie = priority && frontier.length > 1 && distances[frontier[1]] === distances[node];
  const options = frontier.slice(0, 3).sort().map(name => [name, '节点 ' + name]);
  if (options.length === 1) options.push(['stop', '停止搜索']);
  const reason = priority
    ? '当前最小总权重为 ' + distances[node] + '。' + (tie ? '同权时按字母顺序，' : '') + '取出 ' + node + '。'
    : '广度优先按入队顺序展开，队首是 ' + node + '，不按边权重新排序。';
  return decision('expand', '下一步会取出哪个节点？', options, node, reason);
}

function predictEdge(next) {
  const { next: node, base, stepCost, candidate, oldDistance } = next.edgeCheck;
  const weighted = next.strategy === 'dijkstra';
  const formula = (weighted ? '累加边权' : '每条边只计一步') + '，' + base + ' + ' + stepCost + ' = ' + candidate + '。';
  const update = {
    discover: '此前没有到达 ' + node + ' 的记录，首次入队，前驱记为 ' + next.active + '。',
    decrease: '低于原来的 ' + oldDistance + '，更新前驱为 ' + next.active + '，重新排序，不重复入队。',
    tie: '与原值相同，保留先前的前驱 ' + next.previous[node] + '，队列不变。',
    settled: node + ' 已经展开，保留原来的 ' + oldDistance + '，无需重新入队。',
    worse: '比原来的 ' + oldDistance + ' 更大，保留原路线。',
  }[next.change];
  const options = [['discover', '首次入队'], ['keep', '保持不变']];
  if (weighted) options.splice(1, 0, ['decrease', '更新队中记录']);
  const answer = next.edgeCheck.improved ? next.change : 'keep';
  return decision('edge', '检查 ' + next.active + ' → ' + node + ' 后，' + node + ' 的记录怎样变化？',
    options, answer, formula + update);
}

function predictPathResult(next) {
  const weighted = next.strategy === 'dijkstra';
  const metric = weighted ? '最小总权重' : '最少边数';
  const reachable = next.path.length > 0;
  const value = next.distances[next.target];
  const other = weighted ? next.path.length - 1 : next.cost;
  const alternatives = reachable
    ? [value, other === value ? value + 1 : other].sort((a, b) => a - b)
    : [0, 1];
  const options = alternatives.map(n => [String(n), String(n)]);
  options.push(['unreachable', '不可达']);
  return decision('path-result', next.source + ' 到 ' + next.target + ' 的' + metric + '是多少？',
    options, reachable ? String(value) : 'unreachable', reachable
      ? next.path.join(' → ') + ' 经过 ' + (next.path.length - 1) + ' 条边，总权重为 ' + next.cost + '。这里比较' + metric + '。'
      : '队列已经用尽，目标仍未到达。不可达与零代价是两种情况。');
}

export function traceDecision(frames, step) {
  if (!Array.isArray(frames) || !Number.isInteger(step) || step < 0 || step + 1 >= frames.length) return null;
  const frame = frames[step], next = frames[step + 1];
  if (!frame || !next || frame.strategy !== next.strategy) return null;
  if (frame.strategy === 'linear' || frame.strategy === 'binary') return predictSearch(frame, next);
  if (frame.strategy !== 'bfs' && frame.strategy !== 'dijkstra') return null;
  if (next.phase === 'expand') return predictExpansion(frame, next);
  if (next.phase === 'edge') return predictEdge(next);
  if (next.phase === 'finish') return predictPathResult(next);
  return null;
}

export function checkTraceDecision(question, choiceId) {
  if (!question?.options?.some(option => option.id === choiceId)) return null;
  const expected = question.options.find(option => option.id === question.answer);
  if (!expected) return null;
  const correct = question.answer === choiceId;
  const feedback = (correct ? '判断正确。' : '这一步应选“' + expected.label + '”。') + question.explanation;
  return { correct, feedback, answer: question.answer };
}
