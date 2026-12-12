// 推荐的阅读顺序可以是线性的，概念先修则按本节用到的知识分支。
const conceptRequirements = {
  'n-cs-sequences-1': {
    'k-programming-variables': '用变量保存首地址、下标和元素宽度，区分要读取的元素值与它所在的位置。',
    'k-algorithms-cost': '比较按下标定位与逐项查找的工作量。连续等宽的数组可用一次乘法和一次加法算出地址。',
  },
  'n-cs-sequences-2': {
    'n-cs-sequences-1': '先用首地址和元素宽度找出下一个槽位。容量用尽后，追踪旧元素搬到新数组时地址怎样改变。',
  },
  'n-cs-sequences-3': {
    'k-programming-variables': '区分变量保存的引用和引用指向的节点，才能判断修改局部变量是否改变了前驱的下一跳。',
  },
  'n-cs-sequences-4': {
    'n-cs-sequences-3': '单链表删除中间节点时要重接前驱。增加反向引用后，还要同步修正后继的前驱。',
  },
  'n-cs-sequences-5': {
    'x-cs-algorithms-application': '沿括号配对过程列出尚未闭合的符号，再用栈顶解释为什么最后压入的符号最先弹出。',
  },
  'n-cs-sequences-6': {
    'n-cs-sequences-2': '分清已有元素数与分配的槽位数。环形队列固定容量，写指针绕回时要另行判断是否已满。',
  },
  'n-cs-trees-1': {
    'k-algorithms-graph': '先区分节点、边与可达性，再把连通且无环的无向图识别为树，避免只凭边数判断。',
  },
  'n-cs-trees-4': {
    'n-cs-trees-1': '在完全二叉树上确定父子位置，再判断新加入的键需要沿哪条祖先路径上浮。',
    'n-cs-sequences-2': '先把新元素追加到数组末尾，再由它的下标找到父节点，逐层核对堆序。',
  },
  'n-cs-trees-6': {
    'n-cs-trees-2': '一次搜索沿键值排除不必访问的子树。比较查询节约和维护成本时，还要把插入、删除所需的工作计入。',
    'k-algorithms-cost': '固定查询和更新的次数，用同一操作单位比较扫描、建索引和维护索引的总工作量。',
  },
  'n-cs-architecture-1': {
    'a-digital-instruction': '从译码时要确定的动作和对象出发，把一条指令的位数分给操作码和操作数。',
  },
  'n-cs-memory-1': {
    'k-systems-memory': '先分清进程使用的内存与外部存储，再用字节地址定位进程访问的位置。',
    'n-cs-architecture-2': '程序计数器给出取指地址。把这个地址按页大小拆成虚页号和页内偏移。',
  },
  'n-cs-memory-2': {
    'n-cs-memory-1': '把虚拟地址拆成页号和偏移。查页表时只替换页号，保留原偏移来计算物理地址。',
  },
  'n-cs-memory-3': {
    'n-cs-memory-2': '地址转换未命中快表时还要查页表，检查页面是否驻留并核对权限，才能决定后续处理。',
  },
  'n-cs-memory-6': {
    'n-cs-memory-2': '查到映射后逐项核对读、写和执行权限。两个进程即使使用同一虚拟地址，也要分别检查各自的页表。',
  },
  'n-cs-os-system-calls': {
    'k-systems-process': '先识别正在执行的进程，再跟踪它发起系统调用时用户态与内核态的切换。',
  },
  'n-cs-concurrent-lost-update': {
    'n-cs-os-process-thread-states': '同一进程的线程共享数据。分别写出两条线程的读取、计算和写回，检查切换时哪个结果会被覆盖。',
  },
  'n-cs-file-systems-disk-layout': {
    'n-cs-os-file-buffering': '从程序按字节读写的文件出发，按块大小把偏移换算为逻辑块号和块内位置。',
  },
  'n-cs-network-performance-latency-and-goodput': {
    'a-network-packets': '先把分组长度换成比特并除以链路速率，再把这段发送时间与传播、等待时间分开。',
  },
  'n-cs-address-routing-address-bits': {
    'a-digital-binary': '读出每个八位组的高位和低位，再按前缀长度分出网络位与主机位。',
    'a-network-layers': '在分层模型中定位负责跨网转发的网络层，再看路由器用目的地址的哪些位匹配前缀。',
  },
  'n-cs-parallel-work-and-span': {
    'x-math-discrete-application': '用有向边标出任务的先后约束，沿依赖链累加耗时，找出无法再并行的最长路径。',
  },
  'n-cs-graphics-coordinate-spaces': {
    'k-vector-direction': '用位移表示模型原点和相机在世界中的位置，再将同一顶点改写为相对于相机的坐标。',
  },
  'n-cs-image-processing-pixel-and-intensity': {
    'k-matrix-meaning': '沿矩阵的行、列定位像素，区分像素所在位置和这个位置存储的亮度值。',
    'a-digital-binary': '八位无符号数有 256 种取值，因此灰度编码从 0 到 255，包含两端。',
  },
  'n-cs-research-methods-question': {
    'k-algorithms-cost': '先明确计算成本时统计的操作和输入规模，再提出可以用相同数据比较两种查找方法的主张。',
    'k-testing-cases': '固定输入和应当得到的结果。两种实现都满足要求后，再比较各自的运行代价。',
  },
};

export function chapterConceptPrerequisites(id, previous, priorCourseIds, byId) {
  if (conceptRequirements[id]) return Object.keys(conceptRequirements[id]);
  if (previous) return previous.concepts;
  return [...new Set(priorCourseIds.flatMap(prior => byId.get(prior).chapters.at(-1).concepts))];
}

export function prerequisiteEdge(from, to, fallback) {
  return { from, to, type: '前置', explanation: conceptRequirements[to]?.[from] ?? fallback };
}

export const graphChapterTransitions = [
  ['k-discrete-graphs', 'n-cs-trees-1', '关联', '先约定无向图的点与边各自表示什么，再检查任意两点之间是否恰有一条简单路径。'],
  ['n-cs-sequences-2', 'n-cs-sequences-3', '关联', '删除中间元素时，对比数组移动后续元素与链表修改前驱引用各自要做的工作。'],
  ['n-cs-sequences-2', 'n-cs-sequences-5', '应用', '把数组末端作为栈顶，用追加和删除末项实现压栈与弹栈。'],
  ['n-cs-sequences-5', 'n-cs-sequences-6', '关联', '依次放入相同的三个值，比较栈和队列第一次取出的是哪一个。'],
  ['n-cs-memory-3', 'n-cs-memory-6', '关联', '比较合法但暂未驻留的页和已经驻留却只读的页，核对一次写入失败究竟需要哪种处理。'],
  ['k-testing-boundaries', 'k-binary-search', '应用', '把边界测试用在有序表上，分别查找首项、末项和不存在的值，并核对返回位置。'],
  ['x-cs-engineering-application', 'n-cs-concurrent-lost-update', '应用', '固定两条线程的交错顺序，先复现两次加一只写回一次，再对照串行预期验证修复。'],
  ['n-cs-file-systems-disk-layout', 'n-cs-db-internals-pages-and-io', '应用', '给定数据页和文件块的字节数，列出一次读页跨越的文件块，分开统计页与块。'],
  ['n-cs-parallel-partition-and-overhead', 'n-cs-image-processing-convolution-window', '应用', '按行切分输出图像，再用窗口半径核对每个任务还要读取哪些相邻输入行。'],
  ["k-matrix-product","k-linear-system","前置","理解逐行乘积如何给出方程左边的值，才能把所有方程写成 Ax=b 并代回验证。"],
  ["n-math-numerical-linear-pivoted-elimination","n-math-numerical-linear-temperature-model-verification","应用","将稳态温度的约束写成方程组，先用直接消元给出独立参照，再把迭代近似代回原方程验收。"],
  ["k-discrete-counting","k-discrete-optimization","应用","先算候选组合的规模，再判断逐一比较是否足够快，并从中筛掉违反约束的集合。"],
  ["k-probability-conditional","k-statistics-summary","关联","按条件分组后记录的对象范围改变。汇总均值或比例时先确认自己正在比较哪一组。"],
  ["x-numerical-error","x-bisection-method","前置","把希望达到的坐标误差换成区间半宽，按误差尺度设定二分求根的停止条件。"],
  ["x-numerical-error","x-fixed-iteration","前置","区分更新步长和误差尺度，检查迭代是否真的逼近目标，再决定何时停下。"],
  ["k-algorithms-cost","x-cs-algorithms-application","应用","按已扫描字符计算检查器的工作量，并用仍未配对的括号数估计栈空间。"],
  ["n-cs-sequences-6","n-cs-graphs-2","应用","按先进先出的规则扩展候选站点。首次入队时就标记，让同一个站点只排队一次。"],
  ["n-cs-sequences-5","n-cs-graphs-3","应用","递归栈保留当前分支和回退位置。遇到走不通的分支时，从最近的调用开始回退。"],
  ["x-math-discrete-application","n-cs-graphs-4","前置","先把每条依赖画成从前置任务指向后续任务的有向边，再用剩余入度判断哪项可以执行。"],
  ["n-cs-graphs-2","n-cs-graphs-5","应用","沿用邻接关系和前驱记录。道路耗时不同后，改按累计代价选择暂定距离最小的候选。"],
  ["a-digital-binary","a-digital-logic","前置","先认识二进制比特的两种取值，再用每组输入列出逻辑门的输出。"],
  ["n-cs-architecture-5","n-cs-memory-4","应用","流水线实验固定访存一拍。再观察缓存行命中和替换，说明访存耗时改变后哪条指令要重新计算转发时点。"],
  ["a-network-layers","a-network-packets","前置","先区分应用数据与链路传送的单位，再根据包长和链路速率算串行传输时间。"],
  ["a-network-layers","a-network-dns","应用","把名称查询放回分层路径，区分名称解析、建立连接和随后发出的应用请求。"],
  ["a-network-dns","a-network-http","应用","访问域名时先取得可连接的地址。DNS 缓存与 HTTP 响应缓存各有独立的有效期。"],
  ["a-network-dns-cutover","n-cs-api-delivery-release","应用","站点换址时，按解析器保留变更前后的记录，再单独核对应用版本与响应，形成发布和回退证据。"],
  ["n-cs-file-systems-cache-and-flush","n-cs-embedded-greenhouse-logger-case","应用","在温室采样交付中分别核对报告内容和目录名称，记录何时可以向调用方确认新文件已保存。"],
  ["n-cs-concurrent-bounded-buffer","n-cs-network-performance-fifo-capacity","关联","两种场景都按成功入队与出队复算有限队长。共享内存线程可等待空位，网络瓶颈模型会按既定规则丢弃超过容量的到达。"],
  ["k-testing-reproduction","n-cs-api-delivery-verification","应用","用同一组学习记录和请求复跑筛选验收，同时核对响应顺序、分钟合计和查询前后的数据文件。"],
  ["n-cs-distributed-read-guarantees","n-cs-distributed-failure-replay","应用","在落后和离线的日志回放中保存会话读下限，检查切换副本或恢复可用后返回的版本。"],
  ["n-cs-graphics-near-clipping","n-cs-graphics-evaluation-sampling-contract","应用","保存相机空间顶点和近面深度。用同一份裁剪后面片及采样位置比较像素覆盖，便于复算。"],
  ["n-cs-graphics-exhibit-visibility-case","n-cs-graphics-evaluation-reference-scenes","应用","用重叠图元构造独立参照，逐格记录覆盖位置与可见面。交叉深度能让相同覆盖的像素选中不同图元。"],
  ["k-vector-dot","n-cs-graphics-diffuse-lighting","前置","把向量归一化后，用对应分量的点积求出法线与光向量的夹角余弦。"],
  ["n-cs-graphics-diffuse-lighting","n-cs-image-processing-pixel-and-intensity","应用","漫反射先给出线性 RGB。在线性分量上加权可计算相对亮度，最后才按显示格式编码。"],
  ["n-physics-measurement-calibration","n-cs-embedded-greenhouse-logger-case","应用","用两个电压参考把记录的原始 ADC 码换算为估计电压。保留原始码，标记超出标定区间的结果。"],
  ["n-physics-transmission-lines-sensor-cable-check","n-cs-embedded-signals-and-gpio","应用","用电缆的远端峰值核对接收器门槛，并单独记录反射。判定 GPIO 是否收到有效信号还要核对脉冲持续时间。"],
  ["x-security-input","x-security-identity","关联","校验对象编号的格式之后，还要核对当前身份是否有权访问实际对象。"],
  ["x-security-identity","x-security-storage","应用","先确认哪些用户和操作应接触记录，再选择保存在本机的数据及允许导出的范围。"],
  ["x-optics-lens","x-optics-imaging","应用","比较调焦和物距对成像放大率的影响，再用独立标定的物方视场计算像素覆盖尺度。"],
  ["a-fields-electric","a-fields-magnetic","关联","电场和磁场都需说明测量位置与方向，带电粒子的响应还取决于它是否运动。"],
  ["x-fluids-pressure","x-fluids-continuity","关联","压力差可推动流动，连续关系则约束已发生流动时通过两处截面的流量。"],
  ["a-collection-population","a-collection-random","前置","只有先确定总体和抽样框，才能判断对象是否有入样机会并计算其概率。"],
  ["d-sampling-variation","d-random-experiment","关联","抽样波动描述换一批对象会怎样。随机分配描述同一批对象进入不同方案的规则。"],
  ["a-validation-baseline","a-validation-folds","应用","对基线和候选模型使用同一组验证折，才能把结果差异归因到可比较的评估设计。"],
  ["n-math-spectral-pca-calibration","n-data-dimension-reconstruction","应用","把校准样本拟合的均值和主方向冻结，用它们重建未参与拟合的读数，分别报告训练误差和探针误差。"],
  ["a-validation-baseline","a-validation-metrics","应用","保持基线和候选模型的对象、时间范围一致，再按应用代价比较两者的评价指标。"],
  ["n-data-evaluation-5","a-validation-nested","关联","用验证集选好分类阈值并锁定代价后，再用留出的独立测试集估计错误与成本。"],
  ["n-data-evaluation-5","a-validation-release","应用","发布记录保留阈值选择规则、冻结的代价和分组混淆计数，供同伴复算。"],
  ["d-chart-choice","d-uncertainty-expression","应用","图上的分组与刻度确定可直接比较的量，文字结论还需说明样本范围和不确定性。"],
  ["d-uncertainty-expression","d-reproducible-package","应用","将结论里的对象、时间窗和估计方法保存到分析记录，让复查者可以重算同一范围。"]
];

export const graphCoverageBridges = [
  ['k-linear-transform', 'n-cs-graphics-homogeneous-transforms', '把线性矩阵作用到方向，再用齐次分量区分点和方向受到的平移。'],
  ['a-trig-circle', 'k-calculus-limit', '先用单位圆解释正弦值怎样随角度改变，再讨论角度逼近零时的极限。'],
  ['k-linear-system', 'a-math-numerical-transfer', '先核对方程组是否有唯一解，再分开判断解对数据扰动的敏感性与计算舍入误差。'],
  ['n-math-real-analysis-riemann-bounds', 'x-numerical-integral', '先用上下和建立积分极限，再比较梯形公式在不同网格上的误差。'],
  ['x-numerical-case', 'k-model-validation', '交付近似解时记录允许误差，再用独立数据与误差阈值核查模型。'],
  ['n-math-random-variables-sample-mean-case', 'x-math-modeling-application', '区分样本均值的波动与费用模型的预测偏差，保留留出样本逐项核对。'],
  ['a-cs-programming-transfer', 'k-data-grouping', '先用循环不变量核对已经处理的条数和总和，再按组维护这两项统计量。'],
  ['a-cs-data-transfer', 'k-database-query', '先检查连接键是否唯一以及匹配会扩展多少行，再编写查询与汇总。'],
  ['a-digital-instruction', 'k-systems-process', '先理解指令的取指、译码与执行，再区分处理器状态和操作系统管理的进程。'],
  ['a-digital-overflow', 'n-cs-architecture-3', '运算结果写回前要按指定位数截断。先算出进位，再核对算术逻辑单元实际保留的低位。'],
  ['a-cs-systems-transfer', 'n-cs-memory-5', '先写出命中与未命中各自的总代价，再区分未命中总时间和额外罚时。'],
  ['a-network-idempotency', 'n-cs-concurrent-retry-idempotency', '请求超时后，先判断重复执行是否会改变结果，再用幂等键识别同一次操作。'],
  ['n-cs-architecture-6', 'n-cs-parallel-speedup-limits', '统一指令执行时间的度量单位和工作量，再用单处理器耗时除以并行耗时计算加速比。'],
  ['n-cs-concurrent-lost-update', 'n-cs-parallel-partition-and-overhead', '先排除多个任务覆盖同一结果的交错，再决定各自写入的范围和最后合并的时机。'],
  ['n-cs-memory-4', 'n-cs-parallel-locality-and-benchmark', '用空间局部性解释连续读与跨步读的缓存命中差异，比较时保持线程数与输入规模一致。'],
  ['k-web-state', 'n-cs-graphics-exhibit-visibility-case', '把网页点击事件的位置换成画面坐标，用深度判断命中的展品，再更新选中状态。'],
  ['p-motion-work', 'p-thermal-state', '先区分功与动能变化，再把机械功纳入系统的能量收支。'],
  ['p-motion-acceleration', 'p-waves-pendulum', '先区分速度与加速度，再用回复加速度解释摆球在平衡点两侧的周期运动。'],
  ['p-waves-propagation', 'x-optics-refraction', '先理解波速随介质改变，再联系折射率与光线的转折方向。'],
  ['a-physics-circuits-transfer', 'p-control-response', '把电容电压作为系统状态，用 RC 时间常数理解输入阶跃后的响应。'],
  ['p-waves-damping', 'p-control-delay', '先观察振荡和阻尼如何影响回到平衡的过程，再辨认反馈带来的过冲与稳定性变化。'],
  ['p-control-response', 'p-engineering-model', '先为对象定义可测状态与输入，再决定辨识、比较和验证模型时保留哪些变量。'],
  ['a-materials-safety', 'p-engineering-tradeoff', '先核对材料与载荷的适用范围，再把安全余量作为多方案比较的约束。'],
  ['a-collection-random', 'd-sampling-variation', '先明确随机机制如何决定哪些对象进入样本，再分析重复抽样产生的统计量波动。'],
  ['n-data-model-training-model-selection', 'a-validation-nested', '先区分模型挑选数据与最后检验数据，再分开设计内层挑选和外层评估。'],
  ['x-causal-question', 'd-uncertainty-expression', '在报告中分别表达观察关联和对干预的判断，并写清后者依赖的比较条件。'],
];
