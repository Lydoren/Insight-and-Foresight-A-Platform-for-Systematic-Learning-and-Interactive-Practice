import { learningSystems } from './course-system.js';

// The route groups related courses under one entry. Each extension retains its
// existing course ID, chapters, experiments and learning records.
const combinedUnits = {
  'math-optimization': {
    title: '约束优化与模型验证',
    summary: '先建立可行域和目标函数，再用独立证据检验方案。拟合损失小与方案在条件变化后仍可用，需要分开判断。',
    extensions: [
      { courseId: 'math-modeling', focus: '用留出记录检验预测，改变输入和约束，比较模型何时失效。' },
    ],
    checkpoints: [
      '列出变量、单位、目标和约束，用边界点核对一个可行方案。',
      '分开记录建模与验证数据，并说明哪项输入变化会使原方案失效。',
    ],
  },
  'cs-algorithms': {
    title: '查找、排序与线性结构',
    summary: '按访问方式和任务约定选择数组、链表、栈或队列。查找、排序与括号检查各用一组边界输入检验。',
    extensions: [
      { courseId: 'cs-sequences', focus: '比较数组寻址、链表接续和环形队列，解释结构怎样影响操作成本。' },
    ],
    checkpoints: [
      '从空数组、末端命中和重复值三种输入核对查找约定。',
      '手画队列绕回和一次中间插入，说明为什么二者需要不同的表示。',
    ],
  },
  'cs-digital': {
    title: '数字逻辑与指令执行',
    summary: '从真值表和寄存器进入指令周期，用一条可追踪的执行记录连接编码、分支和硬件状态。',
    extensions: [
      { courseId: 'cs-architecture', focus: '追踪程序计数器和流水线，区分延迟、吞吐和分支开销。' },
    ],
    checkpoints: [
      '按时钟逐拍记录指令地址、运算结果与标志位。',
      '比较两种执行计划的总周期，指出气泡和依赖由哪条指令引起。',
    ],
  },
  'cs-systems': {
    title: '系统运行与网络服务',
    summary: '从进程、调度和缓存进入一次网络请求，沿着客户端与服务端的边界定位重复执行或过期结果。',
    extensions: [
      { courseId: 'cs-protocols', focus: '把分层职责、分组、名称解析和重传组织成完整服务交互，检查重试是否重复写入。' },
    ],
    checkpoints: [
      '画出一次请求和异步处理的时间线，分别标明协议响应与业务完成。',
      '模拟丢失响应并重试，检查同一请求标识是否产生重复业务记录。',
    ],
  },
  'cs-data': {
    title: '从数据记录到数据库',
    summary: '统一字段、记录单位和统计口径，再通过键、连接和事务检验数据的完整性。',
    extensions: [
      { courseId: 'cs-database', focus: '将清洗后的记录组织为关联表，验证一对多连接、完整性规则与并发更新。' },
    ],
    checkpoints: [
      '用两张小表计算连接前后行数，说明重复键是否改变统计分母。',
      '设计一次借阅归还事务，检查失败中断后两张表仍能相互核对。',
    ],
  },
  'physics-motion': {
    title: '受力、运动与平衡',
    summary: '用同一套受力图、正方向与动量约定分析加速、平衡和碰撞，再检查每个守恒条件。',
    extensions: [
      { courseId: 'physics-statics', focus: '比较力矩和重心位置，检验杠杆平衡以及两物体碰撞后的速度。' },
    ],
    checkpoints: [
      '分别画运动物体和支架的受力图，标明研究对象、作用点和方向。',
      '检查碰撞时段的外冲量是否可忽略，再选择动量关系。',
    ],
  },
  'physics-thermal': {
    title: '热量收支与介质传输',
    summary: '由能量守恒解释温升与稳态，用热流和热阻表示多层结构的传热。随后比较不同介质中的光传播。',
    extensions: [
      { courseId: 'physics-transport', focus: '前段计算导热和串联热阻，后段检查光学界面的全反射与传播时间。' },
    ],
    checkpoints: [
      '画出各层温度梯度，用相同热流量复核串联系统。',
      '分开列出能量收支与光线转折的适用条件，按模型选择实验。',
    ],
  },
  'data-quality': {
    title: '数据质量与采样设计',
    summary: '先定义一行数据代表的对象，再选抽样框和分层权重。用缺失与非响应记录检验样本代表性。',
    extensions: [
      { courseId: 'data-collection', focus: '明确总体、入样机会和样本规模，形成可追溯的采集协议。' },
    ],
    checkpoints: [
      '列出对象、记录单位、目标总体和缺失标记。',
      '比较样本构成和总体构成，用已知分层比例复算总体指标。',
    ],
  },
};

const stageGoals = {
  quantity: '用证明核对数量关系，用特征方向和投影解释矩阵变换。',
  change: '用方向导数与通量描述变化，再比较傅里叶重构的误差与跳跃点。',
  discrete: '用同余复算设备同步时刻，再用等价关系和常见分布解释离散结构与长期状态。',
  models: '用度量描述收敛，复算线性方程残差与反演偏差，用网格检验连续模型，再以网络流检验容量分配。',
  software: '从函数契约追到语法树和执行结果，区分静态类型错误、运行期异常和算法不变量。',
  structures: '比较数组、树和图，明确求解与证书验证的成本，检查归约的方向。',
  hardware: '追踪调度、采样与拥塞反馈，分别复算等待时间和并行关键路径。',
  applications: '比较查询执行计划、文件系统恢复和副本确认过程，处理图像卷积与边界，交付小应用并核对交互、权限和回归。',
  motion: '从带单位和不确定度的测量出发，用受力、动量和力矩核对平动与转动。',
  waves: '用拍频和观测窗解释相近音调的测量差异，在交流扫频中测出谐振与带宽，再用环流及通量核对电磁规律。',
  transport: '用微观占据解释热现象，再用边界、守恒与差分检验扩散模型。',
  systems: '比较两个参考系的事件读数，用反馈检验工程测量，再用光电阈值和能带解释器件响应。',
  collection: '提交可复算的数据流程，说明缺失、重复及特征在预测时点的可用条件。',
  comparison: '复算先验与后验，说明缺失如何影响估计，再按随机单位、样本量和风险集组织统计比较。',
  prediction: '区分计数与单位观测量的事件率，用滚动回测检验季节预测，并用独立数据复核回归、降维和排序。',
  evaluation: '从独立验证走到运行核对，明确输入契约、标签回流与回退条件。',
};

const extensionCourseIds = new Set(
  Object.values(combinedUnits).flatMap(unit => unit.extensions.map(extension => extension.courseId)),
);

export const coursePaths = Object.fromEntries(
  Object.entries(learningSystems).map(([subject, system]) => [subject, {
    intro: system.description,
    stages: system.stages.map(stage => ({
      id: stage.id,
      title: stage.title,
      goal: stageGoals[stage.id],
      units: stage.courseIds.filter(courseId => !extensionCourseIds.has(courseId)).map(courseId => ({
        id: courseId,
        courseId,
        extensions: [],
        checkpoints: [],
        ...combinedUnits[courseId],
      })),
    })),
  }]),
);

// Shared explanations have one reading destination. The original lesson is
// still a stable application entry with its own exercise and record key.
export const chapterConsolidations = {
  'physics-modern/physics-modern-relativity': {
    canonical: { courseId: 'physics-special-relativity', chapterId: 'physics-special-relativity-light-clock' },
    focus: '完成光钟推导后，给匀速测试器明确起止事件。用地面系的速度与时间间隔核对其航程。',
  },
  'physics-light-measurement/physics-light-measurement-stopping-potential': {
    canonical: { courseId: 'physics-modern', chapterId: 'physics-modern-photoelectric' },
    focus: '用 3.10 eV 和 2.20 eV 复算遏止电压，再说明为什么测仪器偏置需先记录暗电流。',
  },
  'cs-sequences/cs-sequences-5': {
    canonical: { courseId: 'cs-algorithms', chapterId: 'cs-algorithms-application' },
    focus: '逐次记录压入 2、5 再弹出后的栈内容，并用 ([)] 验证仅统计括号数量为何会漏判。',
  },
  'cs-algorithms/cs-algorithms-transfer': {
    canonical: { courseId: 'cs-graphs', chapterId: 'cs-graphs-2' },
    focus: '对 A—B、A—C、B—D、C—D 记录两种遍历顺序，再给一条边增加成本，比较最少边数与最低总代价。',
  },
  'cs-systems/systems-http': {
    canonical: { courseId: 'cs-protocols', chapterId: 'network-http' },
    focus: '检查报名页面的响应状态和业务结果。给同一响应加上缓存时间，说明页面何时应该请求新结果。',
  },
  'cs-systems/cs-systems-transfer': {
    canonical: { courseId: 'cs-memory', chapterId: 'cs-memory-5' },
    focus: '从缓存访问序列读出命中率，再分别用未命中总时间和额外罚时计算平均值，核对两个口径。',
  },
  'physics-statics/physics-statics-1': {
    canonical: { courseId: 'physics-motion', chapterId: 'motion-forces' },
    focus: '为水平桌面上的 2 kg 物体画出重力和支持力。分别把物体和桌面作为研究对象，判断作用反作用画在哪张图。',
  },
  'physics-statics/physics-statics-5': {
    canonical: { courseId: 'physics-motion', chapterId: 'physics-motion-transfer' },
    focus: '以同一方向为正，比较 2 kg 物体从 1 m/s 变到 4 m/s 或 −2 m/s 时的冲量，说明符号差异。',
  },
  'physics-transport/physics-transport-4': {
    canonical: { courseId: 'physics-optics', chapterId: 'optics-refraction' },
    focus: '在折射实验中把相对界面的角换成相对法线的角，再改变介质折射率，验证光线向哪一侧偏转。',
  },
  'data-evaluation/data-evaluation-1': {
    canonical: { courseId: 'data-classification', chapterId: 'confusion-matrix' },
    focus: '先用 TP=8、FP=2 标出预测阳性这一列。增加三个漏报，再核对实际阳性与预测阳性的数量变化。',
  },
  'data-evaluation/data-evaluation-2': {
    canonical: { courseId: 'data-classification', chapterId: 'confusion-matrix' },
    focus: '保持 TP=8，将 FP 从 2 调到 8，计算两个精确率并说明人工复核负担怎样变化。',
  },
  'data-evaluation/data-evaluation-3': {
    canonical: { courseId: 'data-classification', chapterId: 'confusion-matrix' },
    focus: '在 10 个真实阳性中把检出数从 6 提到 8，复算召回率，并指出还需要哪些数据才能计算误报率。',
  },
  'data-evaluation/data-evaluation-5': {
    canonical: { courseId: 'data-classification', chapterId: 'data-classification-application' },
    focus: '分别核算 FP=3、FN=2 与 FP=8、FN=1 的代价。比较两方案，再写出选择阈值和最终检验分别使用哪部分数据。',
  },
};

export function stageCourseIds(stage) {
  return stage.units.flatMap(unit => [unit.courseId, ...unit.extensions.map(branch => branch.courseId)]);
}

const courseEntries = new Map();
for (const [subject, path] of Object.entries(coursePaths)) {
  for (const stage of path.stages) {
    for (const unit of stage.units) {
      const entry = { subject, stage, unit };
      courseEntries.set(unit.courseId, entry);
      for (const branch of unit.extensions) courseEntries.set(branch.courseId, entry);
    }
  }
}

export const courseRouteEntry = id => courseEntries.get(id);
