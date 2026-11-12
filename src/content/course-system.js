// Recommended course order is separate from concept-level prerequisites.
const stage = (id, title, description, courseIds) => ({ id, title, description, courseIds });
export const learningSystems = {
  math: { title: '从数量关系到变化模型', description: '先学会表达数量和空间，再理解变化与不确定性，最后检验模型是否适用。', entry: ['能进行四则运算并统一单位', '愿意画图、列式并检查计算'], outcome: '交付一个包含变量、推导、误差与适用范围的模型说明。', stages: [
    stage('quantity','数量与空间','用数量和证明表达关系，再用向量和矩阵描述空间变换。',['math-basics', 'math-proof', 'math-geometry', 'math-linear', 'math-spectral']),
    stage('change','连续变化与多变量','先理解周期与单变量微积分，再研究多变量变化、区域积分与场的通量。',['math-trigonometry', 'math-complex', 'math-calculus', 'math-multivariable', 'math-vector-calculus']),
    stage('discrete','离散结构与随机','从计数、关系和等价出发，研究代数结构，并用分布描述随机量。',['math-discrete', 'math-algebraic-structures', 'math-probability', 'math-random-variables']),
    stage('models','分析与建模','先建立极限、误差与收敛的依据，再进入数值方法、微分方程和建模。',['math-real-analysis', 'math-numerical', 'math-differential', 'math-optimization', 'math-modeling']),

  ] },
  cs: { title: '从可执行步骤到可靠系统', description: '先写出可检查的程序，再理解数据、运行与通信，最后实现可以测试和维护的应用。', entry: ['能够使用浏览器与文本编辑器', '能把一个任务拆成清楚的步骤'], outcome: '完成一个有输入约定、数据结构、异常处理和回归用例的小应用。', stages: [
    stage('software','软件基础','从可检查的小程序进入数据抽象、模块和递归，再看源码怎样转换成可执行过程。',['cs-programming', 'cs-program-design', 'cs-compilers']),
    stage('structures','数据结构与算法','按线性结构、树堆与图组织计算，再研究规则的表达和可判定边界。',['cs-algorithms', 'cs-sequences', 'cs-trees', 'cs-graphs', 'cs-computability']),
    stage('hardware','硬件与运行','从数字逻辑、指令和内存走向操作系统、网络与并发协作。',['cs-digital', 'cs-architecture', 'cs-memory', 'cs-systems', 'cs-protocols', 'cs-os', 'cs-concurrent']),
    stage('applications','应用开发','结合数据存储、界面、可用性、安全和智能决策，做出可验证的应用。',['cs-data', 'cs-database', 'cs-web', 'cs-hci', 'cs-security', 'cs-ai-foundations', 'cs-engineering']),

  ] },
  physics: { title: '从测量现象到解释系统', description: '先用力、能量和守恒分析对象，再认识不同物理过程，最后讨论控制和工程边界。', entry: ['理解基本单位和比例', '会读坐标图并表示向量方向'], outcome: '完成一次说明假设、计算、测量偏差与验证方法的工程分析。', stages: [
    stage('motion','运动与守恒','先学单位与测量误差，再分析平动、平衡和刚体转动。',['physics-measurement', 'physics-motion', 'physics-statics', 'physics-rotation']),
    stage('waves','波与场','从电路和波的观测出发，用场、环流与通量表达电磁规律。',['physics-circuits', 'physics-waves', 'physics-optics', 'physics-fields', 'physics-electromagnetism']),
    stage('transport','材料与传输','从传热和气体状态出发，研究能量方向、流体与材料的限制。',['physics-thermal', 'physics-transport', 'physics-thermodynamics', 'physics-fluids', 'physics-materials']),
    stage('systems','工程与近代物理','用反馈与测量验证工程模型，再从近代物理证据进入波函数与量子测量。',['physics-control', 'physics-engineering', 'physics-modern', 'physics-quantum']),

  ] },
  data: { title: '从可信记录到可复查结论', description: '先确定数据代表谁，再组织采集与比较，之后开展预测、解释并持续检验。', entry: ['会计算均值、比例和简单误差', '能区分记录、对象与指标'], outcome: '交付一份保留采集规则、评价过程、结论范围与复现步骤的分析报告。', stages: [
    stage('collection','采集与整理','明确记录对象与采集方法，建立可复算的数据流程，再把原始字段变成可用特征。',['data-quality', 'data-collection', 'data-exploration', 'data-pipeline', 'data-features']),
    stage('comparison','统计与比较','从抽样、概率模型和统计估计走向比较，区分干预与相关。',['data-inference', 'data-statistical-models', 'data-causality']),
    stage('prediction','模型与预测','先用回归预测数值，再训练分类概率，并比较泛化、时序预测和聚类结果。',['data-regression', 'data-logistic', 'data-classification', 'data-model-training', 'data-timeseries', 'data-clustering']),
    stage('evaluation','评价与表达','依次检查决策阈值、独立验证和分组误差，再把证据写进报告。',['data-evaluation', 'data-validation', 'data-model-explanation', 'data-communication']),

  ] },
};

export const courseDependencies = {
  'math-proof': ['math-basics'],
  'math-spectral': ['math-linear'],
  'math-vector-calculus': ['math-multivariable'],
  'math-random-variables': ['math-probability', 'math-calculus'],
  'cs-program-design': ['cs-programming'],
  'cs-os': ['cs-memory', 'cs-systems'],
  'cs-hci': ['cs-web'],
  'physics-measurement': [],
  'physics-electromagnetism': ['physics-fields'],
  'physics-quantum': ['physics-modern'],
  'data-features': ['data-pipeline'],
  'data-logistic': ['data-regression', 'data-features'],
  'data-model-explanation': ['data-validation'],
'math-complex':['math-trigonometry'],
'math-optimization':['math-spectral','math-calculus'],
'cs-sequences':['cs-algorithms'],
'cs-trees':['cs-sequences'],
'cs-graphs':['cs-trees'],
'cs-architecture':['cs-digital'],
'cs-memory':['cs-architecture'],
'cs-compilers':['cs-program-design'],
'physics-statics':['physics-motion'],
'physics-transport':['physics-thermal'],
'data-exploration':['data-quality'],
'data-evaluation':['data-classification'],

  'math-multivariable': ['math-calculus', 'math-linear'],
  'math-algebraic-structures': ['math-discrete', 'math-proof', 'math-linear'],
  'math-real-analysis': ['math-calculus', 'math-proof', 'math-multivariable'],
  'cs-computability': ['cs-compilers', 'cs-graphs'],
  'cs-concurrent': ['cs-os', 'cs-protocols'],
  'cs-ai-foundations': ['cs-algorithms', 'cs-graphs', 'cs-data'],
  'physics-rotation': ['physics-motion', 'physics-statics'],
  'physics-thermodynamics': ['physics-thermal', 'physics-transport'],
  'physics-modern': ['physics-waves', 'physics-optics', 'physics-electromagnetism'],
  'data-pipeline': ['data-quality', 'data-exploration'],
  'data-statistical-models': ['data-inference'],
  'data-model-training': ['data-regression', 'data-classification', 'data-statistical-models'],

  'math-basics': [], 'math-geometry':['math-basics'], 'math-trigonometry':['math-geometry'],
  'math-linear':['math-basics','math-geometry'], 'math-calculus':['math-basics','math-trigonometry'],
  'math-probability':['math-basics'], 'math-discrete':['math-proof'], 'math-numerical':['math-calculus','math-linear','math-real-analysis'],
  'math-differential':['math-calculus','math-numerical'], 'math-modeling':['math-numerical','math-random-variables'],
  'cs-programming':[], 'cs-digital':['cs-programming'], 'cs-algorithms':['cs-program-design'],
  'cs-data':['cs-programming'], 'cs-database':['cs-data'], 'cs-systems':['cs-digital'],
  'cs-protocols':['cs-systems'], 'cs-web':['cs-programming'], 'cs-security':['cs-web','cs-database'],
  'cs-engineering':['cs-hci','cs-algorithms','cs-concurrent'],
  'physics-motion':['physics-measurement'], 'physics-thermal':['physics-motion'], 'physics-circuits':['physics-measurement'],
  'physics-waves':['physics-motion'], 'physics-optics':['physics-waves'], 'physics-fluids':['physics-motion'],
  'physics-fields':['physics-circuits','physics-motion'], 'physics-materials':['physics-motion','physics-thermal'],
  'physics-control':['physics-circuits','physics-waves'], 'physics-engineering':['physics-control','physics-materials'],
  'data-quality':[], 'data-collection':['data-quality'], 'data-inference':['data-collection'],
  'data-regression':['data-inference','data-features'], 'data-classification':['data-logistic'], 'data-timeseries':['data-regression'],
  'data-clustering':['data-quality'], 'data-causality':['data-inference'], 'data-validation':['data-regression','data-classification','data-model-training'],
  'data-communication':['data-model-explanation','data-causality'],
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
