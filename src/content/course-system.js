// Recommended course order is separate from concept-level prerequisites.
const stage = (id, title, description, courseIds) => ({ id, title, description, courseIds });
export const learningSystems = {
  math: { title: '从数量关系到变化模型', description: '先学会表达数量和空间，再理解变化与不确定性，最后检验模型是否适用。', entry: ['能进行四则运算并统一单位', '愿意画图、列式并检查计算'], outcome: '交付一个包含变量、推导、误差与适用范围的模型说明。', stages: [
    stage('quantity','数量与空间','以数、几何与线性关系表达对象。',['math-basics', 'math-geometry', 'math-linear']),
    stage('change','连续变化','从周期和复数走向微积分与变化方程。',['math-trigonometry', 'math-complex', 'math-calculus']),
    stage('discrete','离散与随机','用组合和概率处理有限选择与不确定性。',['math-discrete', 'math-probability']),
    stage('models','模型与计算','用数值方法、约束与验证组织模型。',['math-numerical', 'math-differential', 'math-optimization', 'math-modeling']),

  ] },
  cs: { title: '从可执行步骤到可靠系统', description: '先写出可检查的程序，再理解数据、运行与通信，最后实现可以测试和维护的应用。', entry: ['能够使用浏览器与文本编辑器', '能把一个任务拆成清楚的步骤'], outcome: '完成一个有输入约定、数据结构、异常处理和回归用例的小应用。', stages: [
    stage('software','软件基础','把源码、语法结构与可执行过程联系起来。',['cs-programming', 'cs-compilers']),
    stage('structures','数据结构与算法','按线性结构、树堆与图建立完整的数据组织链。',['cs-algorithms', 'cs-sequences', 'cs-trees', 'cs-graphs']),
    stage('hardware','硬件与运行','从数字逻辑、指令与分页理解运行及通信。',['cs-digital', 'cs-architecture', 'cs-memory', 'cs-systems', 'cs-protocols']),
    stage('applications','应用开发','将数据组织、存储、界面、安全和验证整合为应用。',['cs-data', 'cs-database', 'cs-web', 'cs-security', 'cs-engineering']),

  ] },
  physics: { title: '从测量现象到解释系统', description: '先用力、能量和守恒分析对象，再认识不同物理过程，最后讨论控制和工程边界。', entry: ['理解基本单位和比例', '会读坐标图并表示向量方向'], outcome: '完成一次说明假设、计算、测量偏差与验证方法的工程分析。', stages: [
    stage('motion','运动与守恒','用测量、受力与动量研究对象。',['physics-motion', 'physics-statics']),
    stage('waves','波与场','连接周期传播、电路与电磁过程。',['physics-circuits', 'physics-waves', 'physics-optics', 'physics-fields']),
    stage('transport','材料与传输','考察热、流体与材料性质限制。',['physics-thermal', 'physics-transport', 'physics-fluids', 'physics-materials']),
    stage('systems','工程系统','利用反馈与工程验证整合各类过程。',['physics-control', 'physics-engineering']),

  ] },
  data: { title: '从可信记录到可复查结论', description: '先确定数据代表谁，再组织采集与比较，之后开展预测、解释并持续检验。', entry: ['会计算均值、比例和简单误差', '能区分记录、对象与指标'], outcome: '交付一份保留采集规则、评价过程、结论范围与复现步骤的分析报告。', stages: [
    stage('collection','采集与整理','明确记录对象、质量与分布。',['data-quality', 'data-collection', 'data-exploration']),
    stage('comparison','统计与比较','使用抽样推断并区分干预与相关。',['data-inference', 'data-causality']),
    stage('prediction','模型与预测','按回归、分类、时间与聚类任务选择模型。',['data-regression', 'data-classification', 'data-timeseries', 'data-clustering']),
    stage('evaluation','评价与表达','选择阈值，独立验证并报告限制。',['data-evaluation', 'data-validation', 'data-communication']),

  ] },
};

export const courseDependencies = {
'math-complex':['math-trigonometry'],
'math-optimization':['math-linear','math-calculus'],
'cs-sequences':['cs-algorithms'],
'cs-trees':['cs-sequences'],
'cs-graphs':['cs-trees'],
'cs-architecture':['cs-digital'],
'cs-memory':['cs-architecture'],
'cs-compilers':['cs-programming'],
'physics-statics':['physics-motion'],
'physics-transport':['physics-thermal'],
'data-exploration':['data-quality'],
'data-evaluation':['data-classification'],

  'math-basics': [], 'math-geometry':['math-basics'], 'math-trigonometry':['math-geometry'],
  'math-linear':['math-basics','math-geometry'], 'math-calculus':['math-basics','math-trigonometry'],
  'math-probability':['math-basics'], 'math-discrete':['math-basics'], 'math-numerical':['math-calculus','math-linear'],
  'math-differential':['math-calculus','math-numerical'], 'math-modeling':['math-numerical','math-probability'],
  'cs-programming':[], 'cs-digital':['cs-programming'], 'cs-algorithms':['cs-programming'],
  'cs-data':['cs-programming'], 'cs-database':['cs-data'], 'cs-systems':['cs-digital'],
  'cs-protocols':['cs-systems'], 'cs-web':['cs-programming'], 'cs-security':['cs-web','cs-database'],
  'cs-engineering':['cs-web','cs-algorithms'],
  'physics-motion':[], 'physics-thermal':['physics-motion'], 'physics-circuits':[],
  'physics-waves':['physics-motion'], 'physics-optics':['physics-waves'], 'physics-fluids':['physics-motion'],
  'physics-fields':['physics-circuits','physics-motion'], 'physics-materials':['physics-motion','physics-thermal'],
  'physics-control':['physics-circuits','physics-waves'], 'physics-engineering':['physics-control','physics-materials'],
  'data-quality':[], 'data-collection':['data-quality'], 'data-inference':['data-collection'],
  'data-regression':['data-inference'], 'data-classification':['data-inference'], 'data-timeseries':['data-regression'],
  'data-clustering':['data-quality'], 'data-causality':['data-inference'], 'data-validation':['data-regression','data-classification'],
  'data-communication':['data-validation','data-causality'],
};

export function coursePosition(courseId) {
  for (const [subject, system] of Object.entries(learningSystems)) {
    for (const [stageIndex, item] of system.stages.entries()) {
      if (item.courseIds.includes(courseId)) return { subject, stage: item, stageIndex, system };
    }
  }
  return null;
}

export function orderCourses(courses) {
  const byId = new Map(courses.map(course => [course.id,course]));
  const ordered = Object.values(learningSystems).flatMap(system => system.stages.flatMap(item => item.courseIds));
  return ordered.map(id => byId.get(id)).filter(Boolean).concat(courses.filter(course => !ordered.includes(course.id)));
}
