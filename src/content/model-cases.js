function observations(rows, prefix) {
  return rows.map(([x,y], index) => ({ id:prefix + (index+1), x, y }));
}

function round(label, fit, holdout, interpretation, constants = {}) {
  return { label, fit:observations(fit,'fit-'), holdout:observations(holdout,'holdout-'), interpretation, constants };
}

export const modelCases = {
  math: {
    id:'math', title:'水箱水位与体积', xLabel:'加水体积（L）', yLabel:'总水位（cm）', unit:'cm',
    description:'水位读数能否用一条经过原点的直线表示？',
    courseId:'math-modeling', chapterId:'model-fitting', conceptId:'k-model-fitting', labId:'leastSquares',
    models:['origin','affine'], range:[0,8],
    rounds:[
      round('水箱甲', [[1,13.5],[2,15],[3,16.5],[4,18]], [[0,12],[5,19.5],[8,24]],
        '加水量为零时仍有 12 cm 水位。要求直线经过原点，会让斜率补偿这段初始水位，较大加水量时随之高估。'),
      round('水箱乙', [[1,2.1],[2,3.42],[3,4.91],[4,6.18]], [[0,0],[5,8],[8,12.8]],
        '水箱乙的零点已对齐，拟合小样本里的微小测量波动不足以说明存在初始水位。留出结果可用来核对增加截距是否有帮助。'),
    ],
    boundary:'水箱截面积发生变化时，需要在变化位置附近补测。线性结论适用于所检验的容积范围。',
  },
  cs: {
    id:'cs', title:'输入增大后要做多少次比较', xLabel:'输入记录数', yLabel:'比较次数', unit:'次',
    description:'只看小批输入，容易把两两比较和固定范围检查混为一谈。',
    courseId:'cs-complexity', chapterId:'cs-complexity-input-growth', conceptId:'n-cs-complexity-input-growth', labId:'sort',
    models:['linearCount','pairs'], range:[0,48],
    rounds:[
      round('程序甲', [[4,6],[6,15],[8,28],[10,45]], [[16,120],[32,496],[48,1128]],
        '程序甲遍历每一对不同记录，因此比较数为 n(n−1)/2。输入到 32 条时，按小批次拟合出的线性关系会明显低估。'),
      round('程序乙', [[4,8],[6,12],[8,16],[10,20]], [[16,32],[32,64],[48,96]],
        '程序乙对每条记录执行固定两次检查，因此比较数随输入线性增长。相同的输入规模，实际增长由操作结构决定。'),
    ],
    boundary:'这里只统计比较次数。运行时间还取决于输入、内存访问以及执行环境。',
  },
  physics: {
    id:'physics', title:'保温杯冷却曲线', xLabel:'经过时间（min）', yLabel:'杯内温度（°C）', unit:'°C',
    description:'给下一次测温做预测。每分钟降同样多，还是温差越小、降温越慢？',
    courseId:'physics-thermal', chapterId:'physics-thermal-application', conceptId:'x-physics-thermal-application', labId:'cooling',
    models:['coolingLine','newton'], range:[0,16],
    rounds:[
      round('自然散热', [[1,71],[2,63.4],[3,56.8],[4,51.3]], [[7,39.2],[12,28.5],[16,24.5]],
        '在这个教学记录中，等时长的温差约按同一比例减少。较晚时刻仍采用固定降温速率，可能把温度预测到室温以下。',
        {initial:80,ambient:20}),
      round('控速降温', [[1,77],[2,74],[3,71],[4,68]], [[7,59],[12,44],[16,32]],
        '装置在观察区间内按约 3 °C/min 主动降温。固定速率可描述这段控制过程。超出规定区间时需要检查控温装置是否仍按同一策略运行。',
        {initial:80,ambient:20}),
    ],
    boundary:'需记录室温、初温与装置状态。自然冷却和主动控温各自依赖不同条件。',
  },
  data: {
    id:'data', title:'按窗口预测办理用时', xLabel:'服务窗口', yLabel:'办理用时（min）', unit:'min', categories:['A 窗口','B 窗口'],
    description:'大厅统一给出等待时间，还是按窗口分别估计？',
    courseId:'data-validation', chapterId:'validation-folds', conceptId:'a-validation-folds', labId:'split',
    models:['pooled','grouped'], range:[-0.4,1.4],
    rounds:[
      round('正常办理日', [[0,4],[1,14],[0,6],[1,16],[0,5],[1,15]], [[0,5],[1,16],[0,6],[1,14]],
        '这组记录中两个窗口用时分开，合并平均会系统性高估 A 窗口、低估 B 窗口。分组后这批留出记录的误差更小。'),
      round('业务重新调配', [[0,4],[1,14],[0,6],[1,16],[0,5],[1,15]], [[0,9],[1,10],[0,12],[1,9]],
        '两组拟合数据完全相同，变化发生在新的业务分配下。旧组均值对新记录的分组结论已不适用，改动业务后应重新采样。'),
    ],
    boundary:'这组记录只覆盖 A、B 两个窗口。涉及班次变化或新窗口时，需独立收集观测。',
  },
};
