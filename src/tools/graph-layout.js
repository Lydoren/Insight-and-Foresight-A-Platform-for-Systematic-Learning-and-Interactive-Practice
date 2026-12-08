// Course-first geometry keeps every label inside its own card. All connections
// consume content edges; adjacency in this layout never invents a relationship.
export const courseLabels = {
  'math-numerical':'数值计算与近似','cs-security':'输入与数据保护','physics-optics':'光学与成像','physics-fluids':'流体与压力','data-clustering':'聚类与相似性','data-causality':'因果与干预',
  'math-basics':'基础数学与函数','math-geometry':'几何与向量','math-linear':'线性代数','math-calculus':'微积分','math-probability':'概率与统计','math-discrete':'离散数学与优化','math-modeling':'数学建模',
  'cs-programming':'编程基础','cs-algorithms':'数据结构与算法','cs-data':'数据处理与分析','cs-web':'网页与交互','cs-database':'数据管理','cs-systems':'系统与网络','cs-engineering':'软件测试与工程',
  'physics-motion':'力与运动','physics-waves':'振动与波','physics-circuits':'电路与测量','physics-thermal':'热与能量','physics-control':'系统与控制','physics-engineering':'工程建模与设计',
  'data-quality':'数据定义与质量','data-inference':'统计推断与实验','data-regression':'回归与预测','data-classification':'分类与评价','data-timeseries':'时间序列与变化','data-communication':'数据表达与复现',
};

const labels = {
  'k-number-units':'数量与单位','k-relations-equations':'等式关系','k-function-model':'函数与图像','k-algebra-change':'比值与增长',
  'k-geometry-distance':'坐标与距离','k-vector-direction':'向量与位移','k-vector-dot':'方向与点积','k-geometry-projection':'投影与缩放',
  'k-matrix-meaning':'矩阵与数据','k-matrix-product':'矩阵乘法','k-linear-system':'线性方程组','k-linear-transform':'空间变换',
  'k-calculus-limit':'接近与极限','k-derivative':'导数与变化','k-calculus-extrema':'增减与极值','k-calculus-integral':'积分与累积',
  'k-probability-events':'事件与概率','k-probability-conditional':'条件概率','k-statistics-summary':'统计量','k-statistics-sampling':'样本与偏差',
  'k-logic-sets':'集合与逻辑','k-discrete-counting':'计数与组合','k-discrete-graphs':'图与联系','k-discrete-optimization':'选择与约束',
  'k-model-question':'可检验目标','k-model-assumptions':'变量与假设','k-model-fitting':'拟合与残差','k-model-validation':'模型验证',
  'k-programming-variables':'变量与类型','k-programming-control':'条件与循环','k-programming-functions':'函数与职责','k-programming-errors':'定位与调试',
  'k-algorithms-cost':'组织与工作量','k-binary-search':'二分查找','k-algorithms-sort':'排序与比较','k-algorithms-graph':'图遍历',
  'k-data-structures':'字段与记录','k-data-cleaning':'缺失与异常','k-data-grouping':'分组统计','k-data-reproducibility':'可重做分析',
  'k-web-structure':'结构与语义','k-web-style':'响应式布局','k-web-state':'状态与事件','k-web-accessibility':'键盘与反馈',
  'k-database-keys':'标识与关系','k-database-query':'查询与汇总','k-database-transaction':'事务一致性','k-database-integrity':'约束与备份',
  'k-systems-process':'程序运行','k-systems-memory':'内存与存储','k-systems-network':'连接与传输','k-systems-http':'请求与缓存',
  'k-testing-cases':'行为与测试','k-testing-boundaries':'边界与回归','k-testing-version':'版本与修改','k-testing-reproduction':'问题复现',
  'p-motion-velocity':'位移与速度','p-motion-acceleration':'速度与加速度','p-motion-forces':'受力与运动','p-motion-work':'功与动能',
  'p-waves-period':'周期与频率','p-waves-pendulum':'单摆与近似','p-waves-damping':'阻尼与共振','p-waves-propagation':'波长与波速',
  'p-circuit-current':'电流与电压','p-circuit-ohm':'欧姆关系','p-circuit-connections':'串并联守恒','p-circuit-measurement':'仪表与负载',
  'p-thermal-state':'热量与内能','p-thermal-capacity':'比热与温升','p-thermal-transfer':'热传递','p-thermal-efficiency':'守恒与效率',
  'p-control-response':'输入与响应','p-control-feedback':'反馈与误差','p-control-delay':'延迟与稳定','p-control-sampling':'采样与控制',
  'p-engineering-model':'简化模型','p-engineering-units':'量纲检查','p-engineering-uncertainty':'测量不确定性','p-engineering-tradeoff':'方案与验证',
  'd-observation-unit':'对象与指标','d-data-source':'来源与范围','d-data-missing-mechanism':'缺失原因','d-data-shift':'变化与适用',
  'd-sampling-variation':'抽样波动','d-confidence-interval':'区间估计','d-random-experiment':'随机分组','d-multiple-comparisons':'多重比较',
  'd-regression-fit':'直线拟合','d-residual-pattern':'残差与误差','d-validation-split':'留出验证','d-regularization':'复杂度与泛化',
  'd-decision-threshold':'分数与阈值','d-confusion-matrix':'查准与召回','d-class-imbalance':'类别不均衡','d-probability-calibration':'概率校准',
  'd-time-dependence':'时间依赖','d-trend-seasonality':'趋势与周期','d-time-evaluation':'时序验证','d-change-detection':'变化检测',
  'd-chart-choice':'图表选择','d-uncertainty-expression':'结论与限制','d-reproducible-package':'分析复现','d-analysis-review':'独立复查',
};
export function shortNodeLabel(node) {
  return labels[node.id] || ([...node.label].length > 6 ? [...node.label].slice(0, 5).join('') + '…' : node.label);
}

export function selectOverviewNodes(nodes, courses, edges, selectedId) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  return courses.flatMap(course => {
    const items = nodes.filter(node => node.courseId === course.id).sort((a, b) => course.chapters.findIndex(ch => ch.id === a.chapterId) - course.chapters.findIndex(ch => ch.id === b.chapterId));
    if (items.length <= 2) return items;
    const first = items[0];
    const score = node => edges.reduce((total, edge) => {
      if (edge.from !== node.id && edge.to !== node.id) return total;
      const other = byId.get(edge.from === node.id ? edge.to : edge.from);
      return total + (edge.type === '应用' ? 4 : edge.type === '前置' ? 2 : 1)
        + (other?.id === first.id ? 5 : 0) + (other && other.subject !== node.subject ? 2 : 0);
    }, 0);
    const selected = items.find(node => node.id === selectedId);
    const second = selected && selected !== first ? selected : items.slice(1).sort((a, b) => score(b) - score(a))[0];
    return [first, second].sort((a, b) => items.indexOf(a) - items.indexOf(b));
  });
}

export function createGraphLayout(nodes, visibleSubjects, courses, { compact = false } = {}) {
  const multi = visibleSubjects.length > 1;
  const width = multi ? (compact ? 900 : 1120) : 820;
  const margin = 15, panelGap = 22, columns = multi ? 2 : 1;
  const panelWidth = (width - margin * 2 - (columns - 1) * panelGap) / columns;
  const points = new Map(), panels = [], groups = [];
  const specs = visibleSubjects.map(subject => {
    const subjectCourses = courses.filter(course => course.subject === subject.id && nodes.some(node => node.courseId === course.id));
    // Keep a bounded column count as the curriculum grows. Putting all
    // remaining courses in the last row makes eight-course labels collide.
    const rowCounts = [];
    for (let offset = 0; offset < subjectCourses.length; offset += 3) rowCounts.push(Math.min(3, subjectCourses.length - offset));
    if (!rowCounts.length) rowCounts.push(1);
    const maxCount = Math.max(2, ...subjectCourses.map(course => nodes.filter(node => node.courseId === course.id).length));
    const cardHeight = 40 + maxCount * 38;
    return { subject, subjectCourses, rowCounts, cardHeight, height: 74 + rowCounts.length * (cardHeight + 18) };
  });
  let rowY = margin;
  for (let rowIndex = 0; rowIndex < Math.ceil(specs.length / columns); rowIndex++) {
    const rowSpecs = specs.slice(rowIndex * columns, (rowIndex + 1) * columns);
    const panelHeight = Math.max(...rowSpecs.map(spec => spec.height));
    rowSpecs.forEach((spec, column) => {
      const x = margin + column * (panelWidth + panelGap), y = rowY;
      const panel = { subject: spec.subject, x, y, width: panelWidth, height: panelHeight, count: nodes.filter(node => node.subject === spec.subject.id).length, courseCount: spec.subjectCourses.length };
      panels.push(panel);
      let courseOffset = 0;
      spec.rowCounts.forEach((count, row) => {
        const cardGap = 12, innerMargin = 17;
        const cardWidth = (panelWidth - innerMargin * 2 - cardGap * (count - 1)) / count;
        spec.subjectCourses.slice(courseOffset, courseOffset + count).forEach((course, cardIndex) => {
          const items = nodes.filter(node => node.courseId === course.id).sort((a,b) => course.chapters.findIndex(ch => ch.id === a.chapterId) - course.chapters.findIndex(ch => ch.id === b.chapterId));
          const group = { course, index: courseOffset + cardIndex + 1, x: x + innerMargin + cardIndex * (cardWidth + cardGap), y: y + 65 + row * (spec.cardHeight + 18), width: cardWidth, height: spec.cardHeight, row, panel };
          groups.push(group);
          items.forEach((node, i) => points.set(node.id, { x: group.x + 19, y: group.y + 48 + i * 38, width: cardWidth - 12, group, panel }));
        });
        courseOffset += count;
      });
    });
    rowY += panelHeight + panelGap;
  }
  return { width, height: rowY - panelGap + margin, points, panels, groups, compact };
}

// In a full atlas, distant links are revealed only for the focused concept.
// Course-internal prerequisites stay visible so reading order remains legible.
export function selectVisibleEdges(edges, nodes, { full = false, selectedId, relation = 'all' } = {}) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const candidates = edges.filter(edge => (relation === 'all' || edge.type === relation)
    && byId.has(edge.from) && byId.has(edge.to));
  const visible = candidates.filter(edge => !full || byId.get(edge.from).courseId === byId.get(edge.to).courseId || edge.from === selectedId || edge.to === selectedId);
  return { visible, hidden: candidates.length - visible.length, candidates };
}

export function graphEdgePath(from, to) {
  const start = { x: from.x, y: from.y }, end = { x: to.x, y: to.y };
  if (from.group === to.group) {
    if (Math.abs(to.y - from.y) < 40) return `M${start.x},${start.y + 10} L${end.x},${end.y - 12}`;
    const lane = from.group.x + 3;
    return `M${start.x - 9},${start.y} C${lane},${start.y} ${lane},${end.y} ${end.x - 10},${end.y}`;
  }
  // Leave via the left port, then use card and panel gutters. No link crosses
  // a concept's text rectangle (all text begins to the right of its dot).
  const a = from.group.x - 5, b = to.group.x - 5;
  if (from.panel === to.panel && from.group.row === to.group.row) {
    const lane = from.group.y + from.group.height + 8;
    return `M${start.x - 10},${start.y} H${a} V${lane} H${b} V${end.y} H${end.x - 11}`;
  }
  const aLane = from.group.y + from.group.height + 8;
  const bLane = to.group.y + to.group.height + 8;
  if (from.panel === to.panel) {
    const side = from.panel.x + 7;
    return `M${start.x - 10},${start.y} H${a} V${aLane} H${side} V${bLane} H${b} V${end.y} H${end.x - 11}`;
  }
  const panelBottomA = from.panel.y + from.panel.height + 7;
  const panelBottomB = to.panel.y + to.panel.height + 7;
  const sideA = from.panel.x + 7, sideB = to.panel.x + 7;
  const middle = from.panel.x === to.panel.x ? from.panel.x - 7 : Math.min(from.panel.x + from.panel.width, to.panel.x + to.panel.width) + 11;
  return `M${start.x - 10},${start.y} H${a} V${aLane} H${sideA} V${panelBottomA} H${middle} V${panelBottomB} H${sideB} V${bLane} H${b} V${end.y} H${end.x - 11}`;
}
