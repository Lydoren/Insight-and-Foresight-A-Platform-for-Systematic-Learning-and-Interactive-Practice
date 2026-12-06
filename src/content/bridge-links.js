import { graphCoverageBridges, graphChapterTransitions } from './graph-coverage-bridges.js';

export function connectCurriculumBridges(state) {
  const courseById = new Map(state.courses.map(course => [course.id, course]));
  const nodeById = new Map(state.knowledge.map(node => [node.id, node]));
  const concept = (id, index) => courseById.get(id).chapters.at(index).concepts[0];

  const links = [
    ...graphCoverageBridges,
    ['n-cs-computer-use-browser-check', 'k-programming-variables', '先学习以纯文本和浏览器操作核对文件，再把用户操作和观察到的值写成程序变量。'],
    ['n-cs-computer-use-terminal', 'n-cs-cli-project-run-module', '会从项目目录找到脚本和输入文件之后，再用终端运行程序。'],
    ['n-cs-computer-use-editor', 'n-cs-cli-project-read-json', '先理解文本与字节的关系，再按 UTF-8 读取 JSON 文件。'],
    ['n-cs-computer-use-editor', 'a-digital-binary', '先把字符与实际字节分开观察，再追踪不同位的权重怎样表示数值。'],
    ['n-math-random-variables-expectation-variance', 'n-cs-research-methods-measurement', '从重复结果的离散程度过渡到计时波动，区分测量噪声和方法差异。'],
    ['k-calculus-integral', 'a-math-calculus-transfer', '先把积分解释为带符号累积，再用连续变化率与初始值核对累积函数和实际状态。'],
    ['k-algorithms-graph', 'n-cs-trees-1', '先区分节点、边与可达性，再把连通且无环的无向图识别为树，避免只凭边数判断。'],
    ['p-motion-forces', 'n-physics-statics-1', '把牛顿定律按同一对象与方向列式，再结合静摩擦范围判断所需摩擦是否能实现平衡。'],
    ['a-math-linear-transfer', 'n-data-features-categories', '用独立约束和列依赖说明截距与全类别指示列为何不能自动确定唯一系数。'],
    ['n-data-statistical-models-maximum-likelihood', 'n-data-logistic-loss', '先从独立观测构造似然，再把伯努利概率的乘积取负对数，得到可相加的分类概率损失。'],
    [concept('math-multivariable', 1), concept('math-complex-analysis', 1), '先区分对实部和虚部的偏导，再检查柯西—黎曼方程及连续偏导的适用条件。'],
    [concept('math-random-variables', 2), concept('cs-information-coding', 1), '先按概率加权计算期望，再分别求信息量的平均值和给定码表的平均码长。'],
    [concept('math-multivariable', 1), concept('physics-analytical-mechanics', 1), '把坐标和速度视为独立变量求偏导，再对速度偏导沿运动过程求时间导数。'],
    [concept('math-local-approximation', 1), concept('physics-analytical-mechanics', 4), '用平衡点附近的二阶近似保留势能曲率，再从恢复力的一阶项计算小振动频率。'],
    [concept('math-spectral', 1), concept('physics-vibration-modes', 2), '把两个独立振型作为坐标基，先求初始位移在各方向的系数，再分别演化并叠加。'],
    [concept('data-regression', 0), concept('data-measurement-error', 3), '先区分观测、斜率与残差，再在明确的测量误差假设下推导观测斜率的衰减。'],
    [concept('math-real-analysis', 3), concept('math-fixed-points', 1), '用中值定理把导数的统一上界转换成两点距离的压缩比例。'],
    [concept('cs-digital', 0), concept('cs-address-routing', 0), '把二进制低位和高位解释为不同权重，再分出地址的网络位和主机位。'],
    [concept('physics-analytical-mechanics', 4), concept('physics-vibration-modes', 1), '由小位移线性模型进入对称双质量系统的独立振动模式。'],
    [concept('data-inference', 0), concept('data-monte-carlo', 2), '先区分模拟结果的随机波动与模型偏差，再估计重复抽样带来的误差量级。'],
    [concept('math-discrete', 1), concept('math-combinatorics', 0), '先分清计数对象是否区分顺序，再检查分类能否覆盖全部方案。'],
    [concept('math-proof', 4), concept('math-combinatorics', 2), '先写明递推的初值，再说明按最后一次选择拆开的情况互斥且穷尽。'],
    [concept('cs-graphs', 4), concept('cs-graph-algorithms', 1), '先用非负权最短路理解松弛，再比较负边下距离不能提前固定的原因。'],
    [concept('physics-waves', 5), concept('physics-wave-optics', 0), '先看相位差如何改变叠加强度，再区分两束光能否形成稳定条纹。'],
    [concept('physics-optics', 3), concept('physics-wave-optics', 2), '先区分探测器的采样间距，再判断有限孔径衍射带来的光学限制。'],
    [concept('data-collection', 1), concept('data-survey-estimation', 0), '先说明每个调查单位的入样机会，再将它的倒数换成调查权重。'],
    ['k-vector-direction', concept('math-curves', 2), '先用向量表示方向，才能从参数速度向量归一化得到单位切线。'],
    ['n-cs-trees-5', concept('cs-information-coding', 3), '用最小优先队列保留尚未合并的树，再反复选出权重最小的两棵。'],
    ['n-physics-light-measurement-photoelectric-threshold', concept('physics-atomic-spectra', 1), '沿用单光子能量与频率关系，再把能级差换算为发射谱线波长。'],
    ['a-validation-nested', concept('data-prediction-intervals', 1), '先理解拟合、选参和独立核验，再区分训练、校准及最终测试的职责。'],
    ['n-math-spectral-orthogonal-fit', concept('math-function-spaces', 3), '把矩阵列空间的垂直残差迁移到函数内积，检验近似误差最小。'],
    ['k-database-transaction', concept('cs-software-design', 2), '让藏书状态、持有人和操作回执在同一个提交边界满足约束。'],
    [concept('cs-software-design', 4), 'k-testing-cases', '把允许与拒绝的事件轨迹写成用例，逐步对照状态和预期回执。'],
    ['n-physics-ac-circuits-series-impedance', concept('physics-transmission-lines', 2), '先区分阻抗与单独的电阻，再比较负载阻抗和线路特性阻抗。'],
    ['k-geometry-distance', concept('data-spatial-modeling', 0), '用平面坐标和单位一致的距离描述校园测点关系。'],
    [concept('math-number-theory', 0), concept('math-algebraic-structures', 1), '从同余类的等价关系入手，核对剩余类上的运算何时给出一致结果。'],
    [concept('cs-language-types', 1), concept('cs-computability', 0), '先把表达式的机器求值写成明确步骤，再区分可执行过程与可判定问题。'],
    [concept('physics-special-relativity', 1), concept('physics-modern', 0), '用光钟的两个参考系对应同一发射和返回事件，再解释时间与距离的测量口径。'],
    ['n-math-random-variables-sample-mean-case', concept('data-bayesian-inference', 1), '先区分单次结果与样本计数，再按观察过程写出二元检测的似然。'],
    ['n-math-spectral-eigenbasis', concept('math-inverse-problems', 0), '先区分稳定方向，再检查观测在不同方向上能保留多少信息。'],
    [concept('data-missing-inference', -1), concept('data-validation', 0), '复核输入记录覆盖后，再用独立数据验证结论。'],
    ['n-cs-graphs-1', concept('math-network-flow', 0), '用图的邻接关系表示容量网络，逐步核对每条边的方向与流量。'],
    ['n-math-spectral-orthogonal-fit', 'n-cs-image-processing-convolution-window', '回顾逐项乘积求和，再将权重应用到像素窗口。'],
    [concept('physics-light-measurement', -1), concept('physics-electronic-materials', -1), '将光子能量、阈值和读数条件用于解释器件响应。'],
    ['n-data-statistical-models-resampling-units', concept('data-time-to-event', 0), '按对象整理随访日、事件与结束原因，保持观测单位一致。'],
    [concept('math-numerical-linear', -1), 'n-physics-continuum-finite-difference', '用线性方程的残差检查差分方程，再用网格细化比较离散误差。'],
    ['n-cs-file-systems-journal-replay', 'n-cs-distributed-quorum-replication', '先理解单盘崩溃恢复，再区分副本确认与跨节点提交。'],
    ['k-linear-system', concept('math-numerical-linear', 0), '先回顾方程组解的含义，再分开计算残差和解误差。'],
    ['n-cs-os-file-buffering', concept('cs-file-systems', 0), '先区分进程可读与已持久化，再检查文件系统如何记录结构变化。'],
    ['p-circuit-current', concept('physics-ac-circuits', 0), '从电压与电流的观测方法过渡到交流的有效值。'],
    [concept('data-timeseries', -1), 'n-data-seasonal-forecasting-rolling-origin', '让季节性预测沿用按原点截断历史的规则。'],
    [concept('math-fourier', -1), concept('math-pde', 0), '从周期分解进入分离变量，理解每个模态怎样随时间变化。'],
    [concept('cs-db-internals', -1), 'k-testing-cases', '把执行计划的成本假设写成可复算的验收条件。'],
    ['n-math-pde-cooling-grid-case', 'n-physics-continuum-finite-difference', '把数学中的差分更新用到固定边界试条，核对量纲与时间步。'],
    [concept('data-experiment-design', -1), concept('data-causality', 0), '结合随机单位、效应与可检出范围，再判断干预结论。'],
    ['n-math-spectral-orthogonal-fit', concept('data-dimension', 0), '先回顾正交方向与投影，再按样本协方差选择压缩方向。'],
    ['n-math-multivariable-chain-rule', 'n-data-neural-backpropagation', '用多级变量的链式法则求出网络权重的梯度。'],
    ['k-linear-transform', concept('cs-graphics', 0), '回顾坐标与线性变换，再将模型送入视图与投影空间。'],
    ['n-math-random-variables-sample-mean-case', concept('physics-statistical', 0), '用随机变量与平均值区分单个微观状态和整体观测量。'],
    ['n-physics-measurement-calibration', concept('cs-embedded', 0), '从标定和测量单位过渡到传感器的数字记录。'],
    [concept('data-dimension', -1), 'x-clustering-distance', '先核对降维与缩放保留了哪些差异，再选择距离。'],
    [concept('math-pde', -1), 'k-model-validation', '利用网格和边界条件的复算证据检查连续模型。'],
    ['n-math-proof-quantifiers', 'k-logic-sets', '用已学的量词、反例与归纳法检查集合与离散关系。'],
    ['n-math-spectral-eigenbasis', concept('math-markov', 0), '用矩阵的重复作用理解转移矩阵与多步状态分布。'],
    ['n-cs-db-internals-wal-and-recovery', concept('cs-distributed', 0), '区分日志已持久化与业务状态已应用，再扩展到多个副本。'],
    ['n-physics-measurement-calibration', concept('physics-signal-measurement', 0), '把测量标定与单位检查用到麦克风记录和参考声压。'],
    ['n-data-statistical-models-maximum-likelihood', 'n-data-count-rates-log-offset', '从事件率的似然估计过渡到解释变量与固定观测量偏移。'],
    [concept('math-spectral', -1), 'n-math-optimization-1', '先回顾矩阵与投影，后续用这些工具检验约束和最小二乘模型。'],
    [concept('math-fourier', 1), 'n-physics-signal-measurement-spectral-resolution', '先复习频率分量，再用观测窗比较物理测量的频率分辨率。'],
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
  for (const [from, to, type, explanation] of graphChapterTransitions) {
    const node = nodeById.get(to);
    if (!nodeById.has(from) || !node) throw new Error('Unknown chapter transition: ' + from + ' → ' + to);
    if (type === '前置') prerequisites.set(to, [...(prerequisites.get(to) || []), from]);
    edges.push({ from, to, type, explanation });
  }
  const applications = [
    ['n-cs-machine-numbers-carry-and-overflow', 'n-cs-architecture-3', '用四位加法区分 C 与 V，再看算术逻辑单元如何写回指定字长的结果。'],
    ['n-cs-machine-numbers-fixed-point', 'n-cs-floating-point-finite-representation', '对照定点的固定间隔和浮点随尺度变化的间隔，用相同的中点规则核对两种舍入。'],
    ['n-cs-machine-numbers-sensor-record-case', 'n-cs-embedded-adc-and-sampling', '先确定采样记录的字长、单位和符号解释，再分别比较模拟输入量化与记录存储。'],
    ['n-cs-algorithm-design-greedy-exchange', 'n-cs-graph-algorithms-minimum-spanning-tree', '先用预约选择体会交换为何保持可行和最优。再按生成树的边交换条件证明 Kruskal 的选择。'],
    ['n-cs-algorithm-design-rolling-capacity', 'n-cs-complexity-polynomial-in-bits', '从 O(nW) 的容量表区分数值大小与二进制输入长度。'],
    ['n-cs-algorithm-design-verify-and-report', 'n-cs-research-methods-baseline', '先用独立穷举给小样例建立预期，再比较候选实现的输出与操作次数。'],
    ['k-logic-sets', 'n-cs-graphics-evaluation-coverage-audit', '把覆盖位置看作集合。用交集和并集汇总掩码一致度，另记同一格有多个归属的次数。'],
    ['n-cs-research-methods-measurement', 'n-cs-graphics-evaluation-paired-cost', '将配对运行方案迁移到图形算子，分别核对计时边界、运行次序和覆盖输出。'],
    ['n-cs-research-methods-reproduction', 'n-cs-graphics-evaluation-reproducible-report', '用可重跑的实验包保存几何、采样规则、原始覆盖与计时记录。'],
    ['k-database-query','n-cs-db-internals-index-selectivity','先用固定查询核对结果行，再观察添加索引前后 SQLite 执行计划的访问路径。'],
    ['k-database-query','k-data-grouping','把连接后的行和业务实体分开计数，用分组汇总核对每个对象的匹配数。'],
    ['k-database-query','n-data-pipeline-reproducible-release','保存查询文件、输入版本和明确的排序条件，让同伴复跑并逐行复核报表。'],
    ['n-cs-db-internals-read-snapshots','n-data-pipeline-reproducible-release','为复算记录明确读到的提交版本，避免同一次管道运行中前后读取到不同批次。'],
    ['n-cs-db-internals-write-skew','x-cs-engineering-application','把两笔事务各自通过、合并状态违反跨行约束的事件顺序写成回归用例。'],
    ['n-cs-local-networks-local-delivery-case','n-cs-address-routing-forwarding-hop','先在局域网核对帧去往的接口，再将这个地址理解用于复核路由选出的下一跳。'],
    ['n-cs-local-networks-medium-access','n-cs-network-performance-fifo-capacity','用共享出口的有限服务能力解释全双工交换网络里仍会出现队列。'],
    ['n-cs-sequences-1', 'k-binary-search', '二分查找需要按下标定位中间项。元素连续等宽时，可用基址、下标和宽度算出它的位置。'],
    ['n-cs-computer-use-terminal', 'k-programming-control', '从终端找到学习记录后，把同一组分钟数交给循环，逐步核对累计值。'],
    ['n-cs-cli-project-read-json', 'k-data-structures', '从 JSON 数组的字段约定出发，比较对象记录与按列保存的数据表。'],
    ['n-cs-cli-project-regression', 'k-testing-cases', '把命令行工具的阈值边界转成独立测试，之后迁移到同样有输入条件的网页功能。'],
    [concept('math-real-analysis', 5), concept('math-fourier', 2), '用逐点与一致收敛的区别复核方波重构：跳点附近的超调不能由平均误差下降直接排除。'],
    [concept('physics-statistical', 4), concept('physics-continuum', 0), '比较微观能量涨落与宏观平均的观察尺度；当前连续方程采用已知材料参数，不要求先由配分函数推导它们。'],
    [concept('cs-hci', 2), concept('cs-graphics', 5), '把选中可见表面的结果表达为明确反馈，并分别核验几何命中和键盘操作能否完成同一选择任务。'],
    [concept('math-measure', -1), concept('data-statistical-models', 2), '用密度积分总量为一核查连续先验的归一化；离散二元试验的似然仍可直接按概率质量计算。'],
    [concept('math-local-approximation', 2), concept('math-numerical', 0), '把局部近似的余项界用于选择计算步长，区分截断误差与有限精度舍入。'],
    [concept('math-local-approximation', 4), concept('data-measurement-error', 1), '用线性组合的方差公式解释重复平均，同时保留独立误差与共同偏差的区别。'],
    [concept('cs-floating-point', 3), concept('cs-parallel', 3), '并行归约会改变加法顺序；用独立参考和容差核查有限精度结果，不能直接套用实数结合律。'],
    [concept('cs-floating-point', 5), concept('data-communication', 0), '将内部非零小量正确表达为有意义的有效位，检查图表、报告和导出中的数值一致性。'],
    [concept('physics-similarity', 1), concept('physics-continuum', 0), '用量纲与无量纲组合整理连续介质模型的参数，明确特征长度与所忽略的物理作用。'],
    [concept('physics-similarity', 5), concept('physics-engineering', 5), '把缩尺方案的已匹配条件与未匹配条件写入工程验收，不能由比例计算代替实物检验。'],
    [concept('data-measurement-error', 3), concept('data-regression', 0), '在经典加性输入误差条件下检查回归斜率衰减，并说明额外校准证据的必要性。'],
    [concept('data-measurement-error', 4), concept('data-classification', 1), '从测量标签的误分类追溯混淆计数，区分观测标签与真实类别，防止把错误标签当作可靠参照。'],
    [concept('math-fixed-points', 2), concept('math-numerical-linear', 1), '都要分开比较残差、误差与停止阈值，在可用的假设下建立误差界。'],
    [concept('math-random-variables', 3), concept('data-monte-carlo', 2), '用独立命中次数的二项方差推导面积估计的标准误。'],
    [concept('physics-vibration-modes', 4), concept('data-timeseries', 1), '依据采样频率和观测时长讨论测得周期与真实振动模态的区别。'],
    [concept('cs-address-routing', 2), concept('cs-graph-algorithms', 1), '区分按目的地址选择转发表项与根据边费用计算路径，各用独立输入核对。'],
    [concept('math-combinatorics', 2), concept('cs-computability', 0), '从记录有限的末尾信息出发，比较递推状态与自动机状态的职责。'],
    [concept('math-combinatorics', 3), concept('cs-image-processing', 1), '按目标索引把有限项逐个配对求和，区分多项式系数卷积与图像窗口的索引约定。'],
    [concept('physics-wave-optics', 3), concept('physics-atomic-spectra', 3), '先用光栅分开不同波长，再用分辨本领和线宽判断相邻光谱线能否区分。'],
    [concept('data-survey-estimation', 2), concept('data-experiment-design', 0), '以群组抽样中的相关性说明为何分配单位和观测单位需要分别记录。'],
    [concept('math-curves', 3), 'p-motion-acceleration', '在曲线路径上用曲率解释速度方向变化，区分法向加速度与切向加速度。'],
    [concept('cs-information-coding', 1), concept('data-communication', 0), '用编码的期望长度解释分布差异，再用图表表达各类符号的比例。'],
    [concept('physics-atomic-spectra', 3), concept('physics-signal-measurement', 2), '对照波长和频率两种测量，检验分辨率如何限制相邻峰的辨认。'],
    [concept('data-prediction-intervals', 4), concept('data-operations', 0), '当上线环境改变时，用分组的经验覆盖触发重新校准和独立验收。'],
    [concept('math-function-spaces', 3), concept('data-dimension', 0), '比较函数逼近和有限维数据压缩，二者都可用正交投影拆分保留量与残差。'],
    [concept('math-function-spaces', 4), concept('physics-signal-measurement', 1), '用不同范数解释同一次重构的能量误差与单点最大误差。'],
    [concept('cs-software-design', 3), concept('data-operations', 0), '用稳定的处理标识与回执约束重复任务，对照上线后的记录完整性。'],
    [concept('physics-transmission-lines', 3), concept('cs-network-performance', 0), '把物理传播时间从排队等待和串行发送时间中分开核对。'],
    [concept('data-spatial-modeling', 3), 'a-validation-folds', '整片留出是用位置形成验证分组的例子，用它检查未布点区域的外推。'],
  ];
  for (const [from, to, explanation] of applications) edges.push({ from, to, type: '应用', explanation });
  const knowledge = state.knowledge.map(node => prerequisites.has(node.id)
    ? { ...node, prerequisites: [...prerequisites.get(node.id), ...node.prerequisites] }
    : node);
  return { ...state, knowledge, edges };
}
