const number = value => String(Number(value.toFixed(4)));
const tuple = values => '(' + values.map(number).join(', ') + ')';
const percent = value => number(value * 100) + '%';
const step = (title, explanation, expression, result) => ({ title, explanation, expression, result });

function scenario({ choices, calculate, ...description }) {
  return {
    ...description,
    options: choices.map(({ id, label }) => ({ id, label })),
    build(optionId) {
      const chosen = choices.find(({ id }) => id === optionId);
      if (!chosen) throw new RangeError('Unknown walkthrough option: ' + String(optionId));
      return calculate(chosen.value);
    },
  };
}

const gradient = scenario({
  id: 'gradient',
  title: '二维最小二乘定位',
  intro: '平面定位仪得到一次横坐标 4 m、两次纵坐标 2 m。由原点出发，试着走一步，让三个读数的平方残差之和变小。',
  choices: [
    { id: 'small', label: '步长 1/8', value: 1 / 8 },
    { id: 'medium', label: '步长 1/4', value: 1 / 4 },
    { id: 'large', label: '步长 3/4', value: 3 / 4 },
  ],
  boundary: '两次纵向读数在目标函数中各占一项，所以纵向曲率更大。这里假设坐标轴独立、读数等权。现实定位若误差相关或量纲不同，需要重建残差和权重。',
  courseId: 'math-calculus',
  chapterId: 'derivative',
  calculate(rate) {
    const target = [4, 2];
    const repeats = [1, 2];
    const residual = target.map(value => -value);
    const loss = errors => errors.reduce((sum, error, axis) => sum + repeats[axis] * error ** 2, 0);
    const slope = residual.map((error, axis) => 2 * repeats[axis] * error);
    const position = slope.map(value => -rate * value);
    const before = loss(residual);
    const after = loss(position.map((value, axis) => value - target[axis]));
    return [
      step('写出平方损失', '每个读数贡献一个平方残差。纵向读数有两次，因此对应项乘 2。', 'J(x,y) = (x − 4)² + 2(y − 2)²', '起点损失 ' + number(before) + ' m²'),
      step('沿负梯度移动', '梯度给出两个坐标方向的变化率。把它乘以所选步长，从原坐标中减去。', '∇J(0,0) = ' + tuple(slope) + '；(x₁,y₁) = (0,0) − ' + number(rate) + '∇J', '新坐标 ' + tuple(position) + ' m'),
      step('代回检验', '将新坐标代回同一个目标函数，检查这一步有没有让损失下降。', 'J' + tuple(position) + ' = (' + number(position[0]) + ' − 4)² + 2(' + number(position[1]) + ' − 2)²', '损失 ' + number(after) + ' m²（' + (after < before ? '下降' : '上升') + '）'),
    ];
  },
});

const distribution = scenario({
  id: 'distribution',
  title: '两处驿站的订单流转',
  intro: '两处校园驿站起初各有 80、20 份订单。每轮同时分流，乙转往甲的比例固定为 10%，改变甲转往乙的比例，追踪两轮后的分布。',
  choices: [
    { id: 'low', label: '甲转出 10%', value: 0.10 },
    { id: 'middle', label: '甲转出 25%', value: 0.25 },
    { id: 'high', label: '甲转出 40%', value: 0.40 },
  ],
  boundary: '这里是比例模型，数量允许出现小数。两处之间流转，没有新订单或交付。每轮比例相同，双方都按该轮开始时的数量计算。',
  courseId: 'math-probability',
  chapterId: 'probability-conditional',
  calculate(transferA) {
    const transferB = 0.1;
    const initial = [80, 20];
    const next = ([a, b]) => [a * (1 - transferA) + b * transferB, a * transferA + b * (1 - transferB)];
    const first = next(initial);
    const second = next(first);
    return [
      step('确定一轮分流', '甲的订单有两种去向，留在甲的比例等于 1 减去转出比例。乙也按同样方式分开。', '甲 → 乙 ' + percent(transferA) + '；乙 → 甲 ' + percent(transferB), '起始（甲，乙）' + tuple(initial) + ' 份'),
      step('合并同一目的地', '第一轮结束时，甲接收原本留在甲的订单和来自乙的订单。乙也同样汇总。', '甲₁ = 80 × ' + number(1 - transferA) + ' + 20 × ' + number(transferB), '第一轮 ' + tuple(first) + ' 份'),
      step('用第一轮结果继续', '第二轮使用上一轮结束时的数量。核对两处的份数相加仍是起初的 100 份。', '甲₂ = ' + number(first[0]) + ' × ' + number(1 - transferA) + ' + ' + number(first[1]) + ' × ' + number(transferB), '第二轮 ' + tuple(second) + ' 份'),
    ];
  },
});

const hashProbe = scenario({
  id: 'hash-probe',
  title: '追踪哈希冲突',
  intro: '一个 7 槽表用键对 7 取余定位。当前槽 0 存着 14，槽 5 存着 12，槽 6 存着 19。插入一个新键，追踪遇到占用后如何寻找下一槽。',
  choices: [
    { id: 'wrap', label: '插入键 26', value: 26 },
    { id: 'near', label: '插入键 21', value: 21 },
    { id: 'direct', label: '插入键 16', value: 16 },
  ],
  boundary: '本例只有插入，空槽保证存在。真实实现还需处理重复键、满表扩容和删除标记。删除后直接设空可能让后续搜索提前结束。',
  courseId: 'cs-trees',
  chapterId: 'cs-trees-6',
  calculate(key) {
    const capacity = 7;
    const occupied = new Map([[0, 14], [5, 12], [6, 19]]);
    const start = key % capacity;
    const path = [start];
    while (occupied.has(path.at(-1))) path.push((path.at(-1) + 1) % capacity);
    const destination = path.at(-1);
    const status = path.map(slot => slot + (occupied.has(slot) ? '（' + occupied.get(slot) + '）' : '（空）')).join(' → ');
    return [
      step('计算起始槽位', '先取余数得到索引。槽位编号从 0 开始，最大为 6。', key + ' mod ' + capacity + ' = ' + start, '起始槽 ' + start),
      step('按顺序探测', '遇到不同键就检查下一槽，从末端回绕到槽 0。检查起始槽也算一次探测。', status, '探测 ' + path.length + ' 次'),
      step('在空槽写入', '首次遇到空槽即可写入。已有键保持原位。', 'table[' + destination + '] ← ' + key, '写入槽 ' + destination),
    ];
  },
});

const lostUpdate = scenario({
  id: 'lost-update',
  title: '抢订同一批备件',
  intro: '仓库有 5 件备件，两个工位各申请 3 件。比较两边先读库存再写回，与在数据库中一次完成条件扣减，会得到什么结果。',
  choices: [
    { id: 'stale', label: '读取后各自写回', value: { atomic: false, order: ['A', 'B'] } },
    { id: 'atomic-a', label: '原子扣减，A 先到', value: { atomic: true, order: ['A', 'B'] } },
    { id: 'atomic-b', label: '原子扣减，B 先到', value: { atomic: true, order: ['B', 'A'] } },
  ],
  boundary: '模型假设只有两个事务，条件扣减在同一库存行上原子执行。生产系统还要核对更新行数，并让订单写入与扣减属于同一事务，处理回滚和重试。',
  courseId: 'cs-database',
  chapterId: 'database-transaction',
  calculate({ atomic, order }) {
    const initial = 5;
    const quantity = 3;
    const [first, second] = order;
    let stock = initial;
    const decisions = order.map(client => {
      const read = atomic ? stock : initial;
      const accepted = read >= quantity;
      if (accepted) stock = read - quantity;
      return { client, read, accepted, stock };
    });
    const approved = decisions.filter(decision => decision.accepted);
    const committed = approved.length * quantity;
    const attempts = decisions.map(({ client, read, accepted, stock: after }) => client + '：' + read + (accepted ? ' → ' + after : ' < ' + quantity + '，拒绝')).join('；');
    return [
      step('列出两笔请求', '请求的数量相同。先明确库存上限，后面才能对照实际批准量。', first + ' 申请 ' + quantity + ' 件；' + second + ' 申请 ' + quantity + ' 件', '初始库存 ' + initial + ' 件'),
      step('执行库存更新', atomic ? '条件判断与扣减一起执行。第二笔检查第一笔更新后的库存。' : '两边在写入前都已读取同一个库存值。第二次覆盖写入没有扣除第一笔订单。', attempts, '批准 ' + approved.map(({ client }) => client).join('、')),
      step('核对库存与订单', '用批准量加账面剩余量，与初始库存逐项核对。', committed + ' + ' + stock + (committed + stock === initial ? ' = ' : ' ≠ ') + initial, '已批准 ' + committed + ' 件，库存显示 ' + stock + ' 件'),
    ];
  },
});

const rcCharge = scenario({
  id: 'rc-charge',
  title: '电容充电的三个时刻',
  intro: '将未充电的 1000 μF 电容通过 2 kΩ 电阻接到 10 V 直流电源。选择一个观测时刻，计算电容电压和已经储存的能量。',
  choices: [
    { id: '1s', label: '接通后 1 s', value: 1 },
    { id: '2s', label: '接通后 2 s', value: 2 },
    { id: '6s', label: '接通后 6 s', value: 6 },
  ],
  boundary: '假设电源、电容与电阻为理想元件，初始电压为零。储能仅指电容中储存的能量，不含电阻发热，也不等于电源累计供能。',
  courseId: 'physics-circuits',
  chapterId: 'physics-circuits-transfer',
  calculate(time) {
    const resistance = 2000;
    const capacity = 1000e-6;
    const supply = 10;
    const tau = resistance * capacity;
    const voltage = supply * (1 - Math.exp(-time / tau));
    const energy = 0.5 * capacity * voltage ** 2;
    return [
      step('统一单位', '把 kΩ 换成 Ω、把 μF 换成 F。电阻乘电容得到充电的时间常数。', 'τ = RC = 2000 Ω × 0.001 F', 'τ = ' + number(tau) + ' s'),
      step('计算电容电压', '电容两端电压起初为零，逐渐接近电源电压。时间常数出现在指数的分母中。', 'U = 10 × (1 − exp(−' + time + '/' + number(tau) + '))', 'U = ' + number(voltage) + ' V'),
      step('换算储存能量', '把电压的未舍入值代入储能公式。先得到焦耳，再乘 1000 转为毫焦。', 'E = ½CU² ≈ ½ × 0.001 × ' + number(voltage) + '² J', 'E = ' + number(energy * 1000) + ' mJ'),
    ];
  },
});

const braking = scenario({
  id: 'braking',
  title: '算清停车需要多远',
  intro: '物流小车以 6 m/s 行驶。收到停止信号后，控制器经过 0.5 s 才开始刹车，随后保持恒定减速度直至停稳。',
  choices: [
    { id: 'gentle', label: '减速度 2 m/s²', value: 2 },
    { id: 'medium', label: '减速度 3 m/s²', value: 3 },
    { id: 'strong', label: '减速度 4 m/s²', value: 4 },
  ],
  boundary: '本例只计算恒速反应段和匀减速刹车段。实际停车距离还受路面、载重和控制延迟影响，设备安全距离需要实测和安全余量。',
  courseId: 'physics-engineering',
  chapterId: 'engineering-tradeoff',
  calculate(deceleration) {
    const speed = 6;
    const delay = 0.5;
    const reaction = speed * delay;
    const duration = speed / deceleration;
    const brakingDistance = speed * duration / 2;
    return [
      step('先算反应段', '收到信号后制动尚未启动，这半秒内速度仍是原来的 6 m/s。', 's₁ = vt = 6 × 0.5', '反应距离 ' + number(reaction) + ' m'),
      step('再算刹车段', '速度均匀降到零，平均速度为初速的一半。用平均速度乘刹车时间。', 't₂ = 6/' + deceleration + ' = ' + number(duration) + ' s；s₂ = (6 + 0)/2 × ' + number(duration), '刹车距离 ' + number(brakingDistance) + ' m'),
      step('合并停车距离', '速度—时间图上的矩形和三角形分别对应反应段、刹车段位移。两段不重叠，可以相加。', 's = s₁ + s₂ = ' + number(reaction) + ' + ' + number(brakingDistance), '总距离 ' + number(reaction + brakingDistance) + ' m'),
    ];
  },
});

const weightedSample = scenario({
  id: 'weighted-sample',
  title: '谁更容易被抽到',
  intro: '宿舍意见调查收回东区 20 份（16 份赞成），西区 10 份（3 份赞成）。西区住户入样概率为 25%。把同一组答卷放在三种可能的抽样设计下，核对如何估计全体赞成比例。',
  choices: [
    { id: 'equal', label: '东区入样 25%', value: 0.25 },
    { id: 'more', label: '东区入样 50%', value: 0.5 },
    { id: 'all', label: '东区入样 100%', value: 1 },
  ],
  boundary: '假设同一区内等概率抽样且全部作答。不同选项代表不同抽样设计，入样概率由抽样方案提供，不能用答卷结果倒推。入样概率为零的住户无法由加权补回。',
  courseId: 'data-collection',
  chapterId: 'collection-random',
  calculate(eastProbability) {
    const rows = [
      { sample: 20, positive: 16, probability: eastProbability },
      { sample: 10, positive: 3, probability: 0.25 },
    ];
    const weights = rows.map(({ probability }) => 1 / probability);
    const totals = rows.map(({ sample }, index) => sample * weights[index]);
    const positives = rows.map(({ positive }, index) => positive * weights[index]);
    const total = totals[0] + totals[1];
    const approved = positives[0] + positives[1];
    return [
      step('换算样本权重', '同一地区里，每份答卷代表的人数取入样概率的倒数。抽得更少的地区，每份答卷代表更多人。', '东区 1/' + number(eastProbability) + '；西区 1/0.25', '权重（东，西）' + tuple(weights)),
      step('分别汇总人数', '按权重分别计算全部答卷与赞成答卷。比例的分子和分母使用同一套权重。', '总人数 ' + totals.join(' + ') + '；赞成人数 ' + positives.join(' + '), '赞成 ' + number(approved) + ' 人，总计 ' + number(total) + ' 人'),
      step('检查比例变化', '用加权赞成人数除以加权总人数，再与直接按答卷计算的 19/30 对照。', number(approved) + '/' + number(total) + ' 对照 19/30', '加权赞成比例 ' + percent(approved / total)),
    ];
  },
});

const probabilityScore = scenario({
  id: 'probability-score',
  title: '同样分对，概率也一样好吗',
  intro: '四个观察对象的真实结果依次为 1、1、0、0。三组概率在 0.5 阈值下都能分对。用概率的平方误差比较它们还能提供什么信息。',
  choices: [
    { id: 'balanced', label: '概率 0.80、0.70、0.20、0.30', value: [0.8, 0.7, 0.2, 0.3] },
    { id: 'low', label: '概率 0.60、0.55、0.40、0.45', value: [0.6, 0.55, 0.4, 0.45] },
    { id: 'mixed', label: '概率 0.99、0.51、0.01、0.49', value: [0.99, 0.51, 0.01, 0.49] },
  ],
  boundary: '本例为二分类，分数是 (p−y)² 的均值，越低越好。四个样本只用于手算演示。单次平均分不能证明概率已校准，真实评估需用足够的独立样本。',
  courseId: 'data-validation',
  chapterId: 'validation-metrics',
  calculate(probabilities) {
    const truth = [1, 1, 0, 0];
    const predictions = probabilities.map(probability => Number(probability >= 0.5));
    const correct = predictions.filter((prediction, index) => prediction === truth[index]).length;
    const errors = probabilities.map((probability, index) => (probability - truth[index]) ** 2);
    const sum = errors.reduce((total, error) => total + error, 0);
    return [
      step('先看阈值决定', '概率大于或等于 0.5 时预测为 1，否则为 0。阈值决定只保留类别。', '预测 ' + tuple(predictions) + '；实际 ' + tuple(truth), '正确 ' + correct + '/' + truth.length + ' 项'),
      step('逐项算平方误差', '对每个对象，用预测概率减去实际的 0 或 1，再平方。这样预测偏高和偏低都会计入。', '(p − y)² = ' + tuple(errors), '平方误差合计 ' + number(sum)),
      step('比较概率分数', '取四项平方误差的均值。即使类别都分对，概率接近阈值和接近真实结果仍会得到不同的分数。', 'Brier = ' + number(sum) + '/' + truth.length, 'Brier = ' + number(sum / truth.length)),
    ];
  },
});

export const walkthroughs = {
  math: [gradient, distribution],
  cs: [hashProbe, lostUpdate],
  physics: [rcCharge, braking],
  data: [weightedSample, probabilityScore],
};
