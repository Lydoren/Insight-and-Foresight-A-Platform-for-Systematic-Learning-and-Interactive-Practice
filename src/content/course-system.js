// Recommended course order is separate from concept-level prerequisites.
const stage = (id, title, description, courseIds) => ({ id, title, description, courseIds });
export const learningSystems = {
  math: { title: '从数量关系到变化模型', description: '先学会表达数量和空间，再理解变化与不确定性，最后检验模型是否适用。', entry: ['能进行四则运算并统一单位', '愿意画图、列式并检查计算'], outcome: '交付一个包含变量、推导、误差与适用范围的模型说明。', stages: [
    stage('quantity','数量与空间','用数量和证明表达关系，再用向量和矩阵描述空间变换。',['math-basics', 'math-proof', 'math-geometry', 'math-linear', 'math-spectral']),
    stage('change','连续变化与多变量','从周期和单变量变化进入多变量、曲率和向量场，再学习复积分与信号分解。',['math-trigonometry', 'math-complex', 'math-calculus', 'math-multivariable', 'math-local-approximation', 'math-vector-calculus', 'math-curves', 'math-complex-analysis', 'math-fourier']),
    stage('discrete','离散结构与随机','从计数、递推和生成函数进入离散结构，再从单次随机变量走向状态预测。',['math-discrete', 'math-number-theory', 'math-combinatorics', 'math-algebraic-structures', 'math-probability', 'math-random-variables', 'math-markov']),
    stage('models','分析与建模','从收敛与积分进入函数空间和最佳逼近，再用数值求解、微分方程及反演检验模型。',['math-real-analysis', 'math-metric-topology', 'math-measure', 'math-function-spaces', 'math-numerical', 'math-fixed-points', 'math-numerical-linear', 'math-differential', 'math-pde', 'math-optimization', 'math-modeling', 'math-inverse-problems', 'math-network-flow']),

  ] },
  cs: { title: '从可执行步骤到可靠系统', description: '先写出可检查的程序，再理解数据、运行与通信，最后实现可以测试和维护的应用。', entry: ['能够使用浏览器与文本编辑器', '能把一个任务拆成清楚的步骤'], outcome: '完成一个有输入约定、数据结构、异常处理和回归用例的小应用。', stages: [
    stage('software','软件基础','从小程序进入数据抽象和递归，再追踪源码转换、类型检查与实际运行。',['cs-programming', 'cs-program-design', 'cs-compilers', 'cs-language-types']),
    stage('structures','数据结构与算法','从线性结构、树堆进入图的遍历与路径，再区分可判定性、求解难度和验证成本。',['cs-algorithms', 'cs-sequences', 'cs-trees', 'cs-graphs', 'cs-graph-algorithms', 'cs-computability', 'cs-complexity']),
    stage('hardware','硬件与运行','从数字表示和编码进入指令与操作系统，再核对网络拥塞、嵌入式采样与并行计算的成本。',['cs-digital', 'cs-architecture', 'cs-floating-point', 'cs-information-coding', 'cs-memory', 'cs-systems', 'cs-protocols', 'cs-address-routing', 'cs-network-performance', 'cs-os', 'cs-embedded', 'cs-concurrent', 'cs-parallel']),
    stage('applications','应用开发','从存储、恢复和交互出发，用状态与契约写明操作条件，再验证应用行为。',['cs-data', 'cs-database', 'cs-db-internals', 'cs-file-systems', 'cs-distributed', 'cs-web', 'cs-hci', 'cs-graphics', 'cs-image-processing', 'cs-security', 'cs-ai-foundations', 'cs-software-design', 'cs-engineering']),

  ] },
  physics: { title: '从测量现象到解释系统', description: '先用力、能量和守恒分析对象，再认识不同物理过程，最后讨论控制和工程边界。', entry: ['理解基本单位和比例', '会读坐标图并表示向量方向'], outcome: '完成一次说明假设、计算、测量偏差与验证方法的工程分析。', stages: [
    stage('motion','运动与守恒','先学单位与测量误差，再分析平动、平衡和刚体转动。',['physics-measurement', 'physics-motion', 'physics-statics', 'physics-rotation']),
    stage('waves','波与场','从电路和波的观测出发，用声学和波动光学检验叠加、干涉与测量，再由感应和交流进入电磁规律，分析信号在长线上传播与反射。',['physics-circuits', 'physics-waves', 'physics-signal-measurement', 'physics-optics', 'physics-wave-optics', 'physics-fields', 'physics-ac-circuits', 'physics-electromagnetism', 'physics-transmission-lines']),
    stage('transport','材料与传输','从传热和热力学进入微观统计，再用连续介质模型检验流体输运、材料受力和热扩散。',['physics-thermal', 'physics-transport', 'physics-thermodynamics', 'physics-statistical', 'physics-fluids', 'physics-similarity', 'physics-materials', 'physics-continuum']),
    stage('systems','工程与近代物理','从分析力学过渡到相对论计时，用反馈对照检验控制器，再从量子态判读原子光谱，并用晶体与能带解释器件。',['physics-analytical-mechanics', 'physics-vibration-modes', 'physics-special-relativity', 'physics-control', 'physics-feedback-design', 'physics-engineering', 'physics-modern', 'physics-light-measurement', 'physics-quantum', 'physics-atomic-spectra', 'physics-solid-state', 'physics-electronic-materials']),

  ] },
  data: { title: '从可信记录到可复查结论', description: '先确定数据代表谁，再组织采集与比较，之后开展预测、解释并持续检验。', entry: ['会计算均值、比例和简单误差', '能区分记录、对象与指标'], outcome: '交付一份保留采集规则、评价过程、结论范围与复现步骤的分析报告。', stages: [
    stage('collection','采集与整理','明确记录对象与采集方法，建立可复算的数据流程，再把原始字段变成可用特征。',['data-quality', 'data-collection', 'data-exploration', 'data-pipeline', 'data-features']),
    stage('comparison','统计与比较','从抽样、估计与调查权重出发，再用新证据更新概率，分析缺失并设计可检验的比较。',['data-inference', 'data-statistical-models', 'data-monte-carlo', 'data-survey-estimation', 'data-bayesian-inference', 'data-missing-inference', 'data-experiment-design', 'data-causality', 'data-time-to-event']),
    stage('prediction','模型与预测','先比较连续值、事件计数与分类的回归目标，再学习模型泛化、降维、神经网络、时空预测与排序。',['data-regression', 'data-measurement-error', 'data-count-rates', 'data-logistic', 'data-classification', 'data-model-training', 'data-dimension', 'data-neural', 'data-timeseries', 'data-seasonal-forecasting', 'data-spatial-modeling', 'data-clustering', 'data-recommendation']),
    stage('evaluation','评价与表达','从独立验证和误差走到预测区间，再核对覆盖率、上线监测与回退条件。',['data-evaluation', 'data-validation', 'data-prediction-intervals', 'data-model-explanation', 'data-communication', 'data-operations']),

  ] },
};

export const courseDependencies = {
  'math-local-approximation': ['math-calculus', 'math-multivariable'],
  'cs-floating-point': ['cs-programming', 'cs-digital'],
  'physics-similarity': ['physics-measurement', 'physics-fluids'],
  'data-measurement-error': ['data-inference', 'data-statistical-models', 'data-regression'],
  'math-fixed-points': ['math-real-analysis','math-numerical'],
  'cs-address-routing': ['cs-protocols','cs-digital'],
  'physics-vibration-modes': ['physics-analytical-mechanics','physics-materials','physics-waves'],
  'data-monte-carlo': ['data-statistical-models','data-inference'],
  'math-combinatorics': ['math-discrete', 'math-proof'],
  'cs-graph-algorithms': ['cs-graphs'],
  'physics-wave-optics': ['physics-waves', 'physics-optics'],
  'data-survey-estimation': ['data-collection', 'data-inference'],
  'math-curves': ['math-geometry', 'math-multivariable'],
  'cs-information-coding': ['cs-trees', 'cs-digital'],
  'physics-atomic-spectra': ['physics-quantum', 'physics-light-measurement'],
  'data-prediction-intervals': ['data-regression', 'data-validation'],
  'math-function-spaces': ['math-measure', 'math-spectral'],
  'cs-software-design': ['cs-program-design', 'cs-database'],
  'physics-transmission-lines': ['physics-electromagnetism', 'physics-ac-circuits'],
  'data-spatial-modeling': ['data-regression', 'data-model-training'],
  'math-number-theory': ['math-discrete'],
  'cs-language-types': ['cs-program-design', 'cs-compilers'],
  'physics-special-relativity': ['physics-motion', 'physics-waves'],
  'data-bayesian-inference': ['data-statistical-models'],
  'math-inverse-problems': ['math-numerical-linear', 'math-optimization'],
  'cs-network-performance': ['cs-protocols'],
  'physics-feedback-design': ['physics-control'],
  'data-missing-inference': ['data-statistical-models', 'data-collection'],
  'math-network-flow': ['math-discrete', 'math-optimization'],
  'cs-image-processing': ['cs-graphics', 'cs-parallel'],
  'physics-light-measurement': ['physics-modern', 'physics-measurement'],
  'data-time-to-event': ['data-inference', 'data-statistical-models'],
  'math-numerical-linear': ['math-numerical', 'math-spectral'],
  'cs-file-systems': ['cs-os', 'cs-db-internals'],
  'physics-ac-circuits': ['physics-circuits', 'physics-waves', 'physics-fields'],
  'data-seasonal-forecasting': ['data-timeseries', 'data-statistical-models'],
  'math-markov': ['math-random-variables', 'math-spectral'],
  'cs-distributed': ['cs-concurrent', 'cs-db-internals'],
  'physics-signal-measurement': ['physics-waves', 'physics-measurement'],
  'data-count-rates': ['data-regression', 'data-statistical-models'],
  'math-fourier': ['math-trigonometry', 'math-calculus', 'math-multivariable'],
  'math-measure': ['math-real-analysis', 'math-metric-topology'],
  'cs-db-internals': ['cs-database'],
  'cs-parallel': ['cs-concurrent', 'cs-architecture'],
  'physics-continuum': ['physics-fluids', 'physics-materials', 'physics-transport'],
  'physics-electronic-materials': ['physics-solid-state'],
  'data-experiment-design': ['data-inference', 'data-statistical-models'],
  'data-recommendation': ['data-model-training', 'data-classification'],
  'math-complex-analysis': ['math-complex', 'math-calculus', 'math-multivariable'],
  'math-metric-topology': ['math-proof', 'math-real-analysis'],
  'math-pde': ['math-differential', 'math-vector-calculus', 'math-fourier'],
  'cs-complexity': ['cs-computability', 'cs-graphs'],
  'cs-embedded': ['cs-architecture', 'cs-os'],
  'cs-graphics': ['cs-web'],
  'physics-analytical-mechanics': ['physics-rotation', 'physics-waves'],
  'physics-statistical': ['physics-thermodynamics'],
  'physics-solid-state': ['physics-quantum', 'physics-statistical', 'physics-materials'],
  'data-dimension': ['data-features', 'data-model-training'],
  'data-neural': ['data-logistic', 'data-model-training'],
  'data-operations': ['data-validation', 'data-communication'],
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
  'math-algebraic-structures': ['math-discrete', 'math-proof', 'math-linear', 'math-number-theory'],
  'math-real-analysis': ['math-calculus', 'math-proof'],
  'cs-computability': ['cs-compilers', 'cs-graphs', 'cs-language-types'],
  'cs-concurrent': ['cs-os', 'cs-protocols'],
  'cs-ai-foundations': ['cs-algorithms', 'cs-graphs', 'cs-data'],
  'physics-rotation': ['physics-motion', 'physics-statics'],
  'physics-thermodynamics': ['physics-thermal', 'physics-transport'],
  'physics-modern': ['physics-waves', 'physics-optics', 'physics-electromagnetism', 'physics-special-relativity'],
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
  'cs-engineering':['cs-hci','cs-algorithms','cs-concurrent','cs-db-internals','cs-software-design'],
  'physics-motion':['physics-measurement'], 'physics-thermal':['physics-motion'], 'physics-circuits':['physics-measurement'],
  'physics-waves':['physics-motion'], 'physics-optics':['physics-waves'], 'physics-fluids':['physics-motion'],
  'physics-fields':['physics-circuits','physics-motion'], 'physics-materials':['physics-motion','physics-thermal'],
  'physics-control':['physics-circuits','physics-waves'], 'physics-engineering':['physics-control','physics-materials'],
  'data-quality':[], 'data-collection':['data-quality'], 'data-inference':['data-collection'],
  'data-regression':['data-inference','data-features'], 'data-classification':['data-logistic'], 'data-timeseries':['data-regression'],
  'data-clustering':['data-quality','data-dimension'], 'data-causality':['data-experiment-design'], 'data-validation':['data-regression','data-classification','data-model-training'],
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
  return ordered.map(id => byId.get(id)).filter(Boolean).concat(courses.filter(course => !ordered.includes(course.id)))
    .map(course => ({ ...course, prerequisiteCourseIds: courseDependencies[course.id] ?? course.prerequisiteCourseIds }));
}
