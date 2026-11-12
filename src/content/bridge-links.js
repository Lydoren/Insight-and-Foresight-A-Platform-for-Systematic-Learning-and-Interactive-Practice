export function connectCurriculumBridges(state) {
  const courseById = new Map(state.courses.map(course => [course.id, course]));
  const nodeById = new Map(state.knowledge.map(node => [node.id, node]));
  const concept = (id, index) => courseById.get(id).chapters.at(index).concepts[0];

  const links = [
    ['n-math-proof-quantifiers', 'k-logic-sets', '用已学的量词、反例与归纳法检查集合与离散关系。'],
    ['n-math-spectral-orthogonal-fit', 'n-math-optimization-5', '回顾正交投影与残差，理解最小二乘解。'],
    [concept('cs-program-design', -1), 'n-cs-compilers-1', '先约定输入与模块职责，再跟踪源代码被转换的过程。'],
    [concept('cs-program-design', -1), 'k-algorithms-cost', '用函数契约明确算法的输入范围、结果和不变量。'],
    [concept('cs-hci', -1), 'k-testing-cases', '把有观察证据的交互问题写成可重复的验收行为。'],
    [concept('physics-measurement', -1), 'p-motion-velocity', '用测量单位和不确定度检查位移、时间与速度的报告。'],
    ['n-physics-measurement-resolution-and-rounding', 'p-circuit-measurement', '沿用分辨率与重复测量的区分，再核对仪表负载。'],
    ['n-math-vector-calculus-surface-flux', concept('physics-electromagnetism', 0), '向量分析给出曲面方向与通量的计算方法。'],
    ['n-math-complex-2', concept('physics-quantum', 0), '回顾复数与相位，理解量子态振幅与概率的区别。'],
    [concept('math-random-variables', -1), 'd-sampling-variation', '随机变量与样本均值为抽样分布和波动提供数学依据。'],
    [concept('data-features', -1), 'd-regression-fit', '先确认预测时点和特征处理规则，再拟合回归模型。'],
    [concept('data-logistic', -1), 'd-decision-threshold', '把已训练模型给出的分数和概率用于分类决策。'],
    [concept('data-model-explanation', -1), 'd-analysis-review', '用分组误差、模型解释与证据范围复核报告中的主张。'],
  ];

  const prerequisites = new Map();
  const edges = [...state.edges];
  for (const [from, to, explanation] of links) {
    const node = nodeById.get(to);
    if (!nodeById.has(from) || !node) throw new Error('Unknown curriculum bridge: ' + from + ' → ' + to);
    if (node.prerequisites.includes(from)) continue;
    prerequisites.set(to, [...(prerequisites.get(to) || []), from]);
    edges.push({ from, to, type: '前置', explanation });
  }
  const knowledge = state.knowledge.map(node => prerequisites.has(node.id)
    ? { ...node, prerequisites: [...prerequisites.get(node.id), ...node.prerequisites] }
    : node);
  return { ...state, knowledge, edges };
}
