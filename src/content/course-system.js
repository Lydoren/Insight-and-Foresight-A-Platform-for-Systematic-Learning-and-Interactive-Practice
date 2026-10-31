// Recommended course order is separate from concept-level prerequisites.
const stage = (id, title, description, courseIds) => ({ id, title, description, courseIds });
export const learningSystems = {
  math: { title: '从数量关系到变化模型', description: '先学会表达数量和空间，再理解变化与不确定性，最后检验模型是否适用。', entry: ['能进行四则运算并统一单位', '愿意画图、列式并检查计算'], outcome: '交付一个包含变量、推导、误差与适用范围的模型说明。', stages: [
    stage('expression', '基础表达', '建立数量、空间与周期的表达工具。', ['math-basics','math-geometry','math-trigonometry']),
    stage('methods', '核心方法', '分别处理线性关系、连续变化、随机现象和有限选择。', ['math-linear','math-calculus','math-probability','math-discrete']),
    stage('models', '综合建模', '用近似计算和变化方程建立模型，再通过观测校验。', ['math-numerical','math-differential','math-modeling']),
  ] },
  cs: { title: '从可执行步骤到可靠系统', description: '先写出可检查的程序，再理解数据、运行与通信，最后实现可以测试和维护的应用。', entry: ['能够使用浏览器与文本编辑器', '能把一个任务拆成清楚的步骤'], outcome: '完成一个有输入约定、数据结构、异常处理和回归用例的小应用。', stages: [
    stage('basics', '程序与表示', '连接程序步骤、二进制表示与数据结构。', ['cs-programming','cs-digital','cs-algorithms']),
    stage('systems', '数据与运行', '理解记录的组织、可靠保存以及进程与网络如何协作。', ['cs-data','cs-database','cs-systems','cs-protocols']),
    stage('delivery', '应用与验证', '把状态呈现给用户，保护输入与数据，用证据验证改动。', ['cs-web','cs-security','cs-engineering']),
  ] },
  physics: { title: '从测量现象到解释系统', description: '先用力、能量和守恒分析对象，再认识不同物理过程，最后讨论控制和工程边界。', entry: ['理解基本单位和比例', '会读坐标图并表示向量方向'], outcome: '完成一次说明假设、计算、测量偏差与验证方法的工程分析。', stages: [
    stage('principles', '运动与守恒', '以运动、热量和电路建立可测量的物理量及守恒关系。', ['physics-motion','physics-thermal','physics-circuits']),
    stage('processes', '波、场与介质', '比较周期、传播、成像、流动和电磁转换的共同结构。', ['physics-waves','physics-optics','physics-fluids','physics-fields']),
    stage('engineering', '结构与系统', '把材料限制、反馈及测量不确定性纳入实际方案。', ['physics-materials','physics-control','physics-engineering']),
  ] },
  data: { title: '从可信记录到可复查结论', description: '先确定数据代表谁，再组织采集与比较，之后开展预测、解释并持续检验。', entry: ['会计算均值、比例和简单误差', '能区分记录、对象与指标'], outcome: '交付一份保留采集规则、评价过程、结论范围与复现步骤的分析报告。', stages: [
    stage('evidence', '定义与取证', '在计算之前明确指标、总体、抽样和实验设计。', ['data-quality','data-collection','data-inference']),
    stage('patterns', '模式与预测', '根据任务分别选择数值预测、分类、时间分析或探索性分组。', ['data-regression','data-classification','data-timeseries','data-clustering']),
    stage('review', '解释与检验', '区分干预与相关，独立验证模型，并把限制写入报告。', ['data-causality','data-validation','data-communication']),
  ] },
};

export const courseDependencies = {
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
