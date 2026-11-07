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
  'data-classification': {
    title: '分类判断与指标评价',
    summary: '用一张混淆矩阵统一精确率、召回率与误判代价，再比较阈值和阳性基础比例改变时的表现。',
    extensions: [
      { courseId: 'data-evaluation', focus: '由同一张计数表推导 ROC 坐标，检查决策代价、阈值选择与基准率变化。' },
    ],
    checkpoints: [
      '以同一组预测分数构建两个阈值下的混淆矩阵，核对指标分母。',
      '保留独立验证数据，并报告总体通过而某组失效的情形。',
    ],
  },
};

const stageGoals = {
  quantity: '把同一组数量关系写成等式、图像和矩阵，说明单位、坐标与解的限制。',
  change: '先用周期和相位描述信号，再用导数与积分解释局部变化和累积量。',
  discrete: '枚举有限选择，写出条件事件，并用一个反例检查独立性或贪心假设。',
  models: '在不同网格与约束下复算方案，交付误差、停止条件和失效场景。',
  software: '把一个需求写成可检查函数，逐步解释它如何从源码转为可执行过程。',
  structures: '针对同一输入比较数组、树与图的表示，并用反例检查算法约定。',
  hardware: '追踪一段程序从指令、内存到网络请求的状态变化，定位一次延迟或重复操作。',
  applications: '交付带数据约束、可操作界面、权限检查和回归用例的小应用。',
  motion: '选择研究对象和正方向，用图与数字分别核对平衡、加速和碰撞。',
  waves: '比较振动、电路、光路与场的测量量，指出各自模型的边界条件。',
  transport: '按系统边界画出热流、流量或载荷，复核守恒关系及材料限制。',
  systems: '改变输入或测量条件，记录响应、误差与风险，写出可复验的工程判断。',
  collection: '提交一份采集规则与缺失记录，复算一个分层指标并解释可推广范围。',
  comparison: '区分抽样误差和混杂，比较组内、总体与调整后的效应。',
  prediction: '按任务挑选模型与指标，用预留数据比较预测误差、阈值与稳定性。',
  evaluation: '把模型选择、最终检验和发布后监测分开，保留可重做的报告。',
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
