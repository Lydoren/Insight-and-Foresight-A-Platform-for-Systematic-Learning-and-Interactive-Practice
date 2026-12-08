const question = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint });
const material = (label, href) => ({ label, href });

const validationDemo = `const zTrain = [-1, 1];
const yTrain = [-1, 1];
const validation = [[0, 6], [4, 14]];
const slopes = [0.05, 0.2, 0.6].map(rate => {
  const gradient = zTrain.reduce((sum, z, i) => sum - z * yTrain[i], 0) / zTrain.length;
  const slope = -rate * gradient;
  const trainingLoss = zTrain.reduce((sum, z, i) => sum + (slope * z - yTrain[i]) ** 2, 0) / (2 * zTrain.length);
  const predictions = validation.map(([x]) => 10 + 2 * slope * (x - 2));
  const validationMae = predictions.reduce((sum, p, i) => sum + Math.abs(p - validation[i][1]), 0) / validation.length;
  return { rate, slope, trainingLoss, predictions, validationMae };
});
console.log(slopes);`;

export const trainingReproductionCourse = {
  id: 'data-training-reproduction', subject: 'data', level: '进阶', title: '从训练到独立验证',
  summary: '保留训练时拟合的变换、学习率比较及独立留出，按原单位复算预测与误差。',
  focus: '从可复算的小型回归出发，固定样本、初值和训练预算，在验证后冻结方案并交付结果。',
  outcome: '交付数据清单、变换参数、候选记录、冻结模型与原单位误差，让同伴可以独立重放。',
  materials: [
    { title: 'scikit-learn · 划分数据与避免预处理泄漏', url: 'https://scikit-learn.org/stable/common_pitfalls.html#data-leakage' },
    { title: 'scikit-learn · 还原目标单位', url: 'https://scikit-learn.org/stable/modules/compose.html#transforming-target-in-regression' },
    { title: 'scikit-learn · 平均绝对误差', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.metrics.mean_absolute_error.html' },
  ],
  chapters: [
    {
      slug: 'fit-transform', title: '先划分样本，再拟合训练变换',
      prerequisites: ['n-data-model-training-objective-gradient', 'n-data-features-missing', 'a-validation-folds'],
      body: [
        '先确定哪些样本用于训练、哪些用于验证、哪些留到最后复查。保存稳定的记录编号与分组或日期约定，再用训练样本拟合均值、缺失填补和尺度。对验证与留出应用冻结后的变换，另外标记超出训练范围的输入。训练集填补实验能演示同一原则，先计算训练列的统计值，再把它用于验证列。',
        '特征和目标分别保存均值及尺度，课内用总体标准差。预测项目的输入字段是 split、items、minutes。任务项数和耗时的零值有效，空字段按项目规则排除。训练特征或目标尺度为零时，项目会提示标准化模型不可估。变换后的目标用于优化，以分钟报告误差前先还原预测。',
      ],
      simulation: 'trainingImputer',
      formula: 'zₓ=(x−μₓ)/σₓ，zᵧ=(y−μᵧ)/σᵧ。预测还原为 ŷ=μᵧ+σᵧ·ẑᵧ。',
      scenario: '训练记录 T1、T2 的 (任务项数 x, 耗时 y) 分别为 (1,8) 和 (3,12)。验证输入包含 x=4。',
      steps: [
        '训练 x 的均值为 2、标准差为 1。训练 y 的均值为 10 分钟、标准差为 2 分钟。',
        '使用两组参数，将训练记录变成 (−1,−1) 和 (1,1)。冻结这四个量，再把验证输入 4 映射到 zₓ=2。',
        '若标准化的预测为 0.5，先还原为 10+2×0.5=11 分钟，再和原耗时比较。',
      ],
      mistake: '把验证行加入均值或尺度拟合，会改变训练输入的坐标，也让评估数据参与配方。',
      transfer: '把验证输入改成 9，保持训练 x 的参数。写出 zₓ，并说明超出训练范围对预测的影响。',
      questions: [
        question('训练 x 为 1 和 3，均值 2，标准差 1。验证 x=4 应转换成什么？', ['1','2','3','4'], 1,
          '使用冻结的训练参数计算 (4−2)/1=2。', '验证输入只进行转换。'),
        question('模型给出标准化预测 0.5，目标训练均值为 10 分钟，标准差为 2 分钟。还原后的耗时是多少？',
          ['0.5 分钟','5 分钟','10.5 分钟','11 分钟'], 3, '用 10+2×0.5 得到 11 分钟。', '先乘尺度，再加均值。'),
      ],
    },
    {
      slug: 'compare-rates', title: '用相同训练预算比较学习率',
      prerequisites: ['n-data-training-reproduction-fit-transform', 'n-math-gradient-methods-backtracking'],
      body: [
        '要比较学习率，需要固定训练样本、预处理参数、模型、初值、迭代预算和验证指标。训练目标使用标准化空间的半均方误差。验证读数使用还原后的原单位 MAE，记录候选是否振荡、达到了多少步、用了几次目标评估。',
        '回溯实验用目标函数判断一次更新是否达到充分下降。比较不同训练配方时，再用验证集上预先选定的指标评估预测表现。',
      ],
      code: validationDemo,
      formula: 'L(a)=Σ(a·zₓ−zᵧ)²/(2n)，梯度为 Σ(a·zₓ−zᵧ)zₓ/n。验证 MAE=Σ|还原预测−原耗时|/n。',
      scenario: '用上一节的标准化样本拟合斜率 a。从斜率和截距皆为 0 开始，仅做一步，比较学习率 0.05、0.2、0.6。验证记录为 (0,6)、(4,14)。',
      steps: [
        '起点损失为 0.5，斜率梯度为 −1，截距梯度为 0。一步后的斜率分别是 0.05、0.2 和 0.6。',
        '训练损失分别为 0.45125、0.32 和 0.08。每列读数都对应同一个初值、同一组训练样本和一步预算。',
        '还原为原耗时后，验证预测依次为 (9.8,10.2)、(9.2,10.8) 和 (7.6,12.4)。验证 MAE 分别为 3.8、3.2 和 1.6 分钟，选择学习率 0.6。若遇到同分，先选较小的步长。',
      ],
      mistake: '让每种学习率使用不同的初值或训练次数，结果变动就包含多种因素。',
      transfer: '把学习率 2.5 单独作为数值反例，复算一步后训练目标为何升至 1.125。再把正式候选统一改为两步，记录逐步读数。',
      materials: [
        material('逐次观察回溯接受条件', '#/experiments/gradientBacktrack/from/n-math-gradient-methods-backtracking'),
        material('编程复算一次回溯更新', '#/code/gradient-backtrack-step'),
      ],
      questions: [
        question('初值为 0，梯度为 −1，学习率为 0.6。一步之后斜率是多少？',
          ['−0.6','0','0.6','1'], 2, '用 a−ηg，得到 0−0.6×(−1)=0.6。', '核对沿负梯度更新的符号。'),
        question('验证的原耗时为 (6,14)，候选预测为 (7.6,12.4)。MAE 是多少？',
          ['0 分钟','1.6 分钟','3.2 分钟','6.4 分钟'], 1, '两条误差绝对值均为 1.6 分钟，平均为 1.6 分钟。', '给每条误差取绝对值，再按记录数平均。'),
      ],
    },
    {
      slug: 'locked-holdout', title: '冻结方案并复算独立留出',
      prerequisites: ['n-data-training-reproduction-compare-rates', 'n-data-model-training-model-selection', 'a-validation-nested', 'n-data-pipeline-reproducible-release'],
      body: [
        '在验证结束时记录输入版本、训练变换、模型参数、候选学习率、选择规则和停止原因。然后只用该方案打开留出结果。逐条保留编号、实际值、还原预测与原单位误差。若后来根据这些结果改了模型，需要新的一批独立样本评价新方案。',
        '若同一设备或工位多次测量，按用途划分组，避免相同对象同时跨入不该共享的部分。最后报告样本数、远离训练范围的输入和指标的适用范围。两条留出记录可以验证这次的计算和流程，扩大对生产样本的主张还需要更多独立证据。',
      ],
      simulation: 'groupedValidation',
      formula: '冻结记录 = 数据版本 + 分配清单 + 特征和目标变换 + 模型参数 + 选择规则。留出误差按原单位逐条复算。',
      scenario: '冻结上一节选定的学习率 0.6、斜率 0.6 和零截距。两条留出记录为 (输入 5,实际 14 分钟) 与 (输入 6,实际 16 分钟)。',
      steps: [
        '用训练时冻结的均值和尺度。x=5、6 分别变成 3 和 4，模型输出 1.8 和 2.4，原耗时预测为 13.6 和 14.8 分钟。',
        '两项绝对误差为 0.4 和 1.2 分钟，留出 MAE 为 0.8 分钟。训练均值基线均预测 10 分钟，对应 MAE 为 5 分钟。两条输入都在训练范围外。',
        '打开预测项目，用它自己的默认数据重跑。三种学习率各练 24 轮，0.2 的验证 MAE 约为 0.767 分钟，优于 0.6 的约 0.771。冻结 0.2 后，三条留出约为 0.764 分钟，均值基线为 10.833 分钟。交付划分、候选表和冻结方案。',
      ],
      mistake: '看完留出结果后换成在该批数据上误差更低的候选，并把这批数据继续写作独立测试。',
      transfer: '假设后来换用另一个训练配方。列出哪些记录已经影响选择，再设计全新的留出范围。',
      materials: [
        material('打开能运行的预测项目', '#/computer-studio/project/prediction'),
        material('复习按组划分的可用边界', '#/learn/data-validation/validation-folds'),
      ],
      questions: [
        question('两条独立留出的绝对误差为 0.4 与 1.2 分钟，MAE 是多少？', ['0.4 分钟','0.8 分钟','1.2 分钟','1.6 分钟'], 1,
          '在同一单位下计算 (0.4+1.2)/2，得到 0.8 分钟。', '总绝对误差为 1.6 分钟，再除以实际样本数。'),
        question('看到最终留出的误差后改变了学习率，应怎样评价新设置？',
          ['用同一批结果继续声称独立','锁定新设置后使用新的独立留出','把两个训练损失平均','只保留最佳记录'], 1,
          '旧留出已经影响了选择，新的评估应使用还未参与该选择的数据。', '检查评估结果是否反过来参与了配方挑选。'),
      ],
    },
  ],
};
