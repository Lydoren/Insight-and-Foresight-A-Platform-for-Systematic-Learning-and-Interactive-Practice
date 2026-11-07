const allocationCases = [
  { id:'normal-shift', title:'正常班次', hours:24, materials:14, minimum:8 },
  { id:'setup-delay', title:'换线少两小时', hours:22, materials:14, minimum:8 },
  { id:'material-shortage', title:'原料到货不足', hours:24, materials:12, minimum:8 },
  { id:'combined-disruption', title:'工时与原料同时下降', hours:21, materials:13, minimum:8 },
  { id:'rush-order', title:'加急订单', hours:24, materials:14, minimum:9 },
];

const searchCases = [
  { id:'empty-input', title:'空数组', values:[], target:3, first:-1 },
  { id:'last-item', title:'目标在末端', values:[2, 5, 7, 12, 18], target:18, first:4 },
  { id:'duplicate-target', title:'连续重复值', values:[1, 4, 4, 4, 9], target:4, first:1 },
  { id:'missing-target', title:'目标缺失', values:[1, 3, 8, 12], target:5, first:-1 },
  { id:'unsorted-input', title:'错误的输入顺序', values:[1, 9, 4, 12], target:4, first:null },
];

const sensorCases = [
  { id:'center', title:'常温核对', reference:20, reading:2119 },
  { id:'low-range', title:'低温核对', reference:10, reading:1112 },
  { id:'hot-drift', title:'高温漂移', reference:35, reading:3722 },
  { id:'perturbation', title:'受扰读数', reference:28, reading:3100 },
  { id:'extrapolation', title:'超出标定区间', reference:45, reading:4695 },
];

const groups = {
  a:{ positives:[88, 76, 68, 62], negatives:[56, 50, 42, 30] },
  b:{ positives:[81, 63, 58, 53], negatives:[65, 60, 47, 34] },
};
const decisionCases = [
  { id:'group-a', title:'甲组 · 常规批次', ...groups.a },
  { id:'group-b', title:'乙组 · 分数重叠', ...groups.b },
  {
    id:'pooled', title:'甲乙两组合计',
    positives:[...groups.a.positives, ...groups.b.positives],
    negatives:[...groups.a.negatives, ...groups.b.negatives],
  },
  {
    id:'score-shift', title:'乙组 · 整体降分',
    positives:[73, 55, 50, 45], negatives:[57, 52, 39, 26],
  },
  {
    id:'rare-positives', title:'异常少的批次',
    positives:[90, 55], negatives:[64, 63, 57, 54, 50, 49, 45, 41],
  },
];

export const validationSuites = {
  math:{
    title:'排产方案的余量',
    intro:'同一份排产计划遇到工时缩短、原料不足或订单增加，还能兑现吗？先按预留工时求出整数方案，再把它带入不同场景检验。',
    parameter:{label:'预留工时',min:0,max:6,step:1,initial:2,unit:'小时'},
    evidence:'每件甲品用 3 小时和 1 份原料，收益 8。每件乙品用 2 小时和 2 份原料，收益 7。从 24 小时中扣除预留工时，原料上限仍为 14 份。枚举约束内收益最高的组合。',
    boundary:'每个场景都使用同一批次的计划，不在工时或需求变化后重新排产。验收同时检查工时、原料和交付件数。收益相同时优先使用更少工时。',
    study:'constrained-choice',
    course:'math-optimization',
    caseCount:allocationCases.length,
    cases:allocationCases,
  },
  cs:{
    title:'二分查找的输入约定',
    intro:'一个查找函数能命中普通数组，还要能处理重复值、空数组和无效输入。切换实现策略，看看哪些问题会被常规样例漏掉。',
    parameter:{
      label:'查找实现',min:0,max:2,step:1,initial:0,unit:'',
      options:[
        {value:0,label:'直接二分'},
        {value:1,label:'查找首项'},
        {value:2,label:'校验后查找首项'},
      ],
    },
    evidence:'输入约定是非递减整数数组。查到时返回第一个匹配项的零基下标，缺失时返回 −1，逆序输入应当被拒绝。逐项记录检查顺序的次数和二分探查次数。',
    boundary:'扫描输入顺序要花 O(n) 时间，二分探查是 O(log n)。若数组已经在入口验证且之后保持不变，可以复用校验结果。此处的少量样例用来发现反例，不能单独证明实现总是正确。',
    study:'structure-cost',
    course:'cs-algorithms',
    caseCount:searchCases.length,
    cases:searchCases,
  },
  physics:{
    title:'传感器标定后的残差',
    intro:'在两个参考点标定传感器，再用未参与标定的读数检查误差。调整允许误差，分辨读数不够准和超出适用范围这两种问题。',
    parameter:{label:'允许绝对误差',min:0.1,max:2,step:0.1,initial:0.5,unit:'°C'},
    evidence:'标定点为参考 0.00 °C、读数 0.60 °C，以及参考 40.00 °C、读数 41.80 °C。拟合读数 = 1.03 × 参考温度 + 0.60，再用逆式校正独立读数。',
    boundary:'仅在 0–40 °C 的参考温度范围内验收，且校正值与参考值之差的绝对值必须满足容差。这里采用合成读数，忽略参考温度不确定度和长期漂移。',
    study:'force-design',
    course:'physics-engineering',
    caseCount:sensorCases.length,
    cases:sensorCases,
  },
  data:{
    title:'同一阈值的分组表现',
    intro:'用同一阈值判断质检异常，逐批检查漏报、误报和平均代价。对照各组和合计结果，看看通过的总体指标能否掩盖单组失效。',
    parameter:{label:'统一判定阈值',min:40,max:85,step:1,initial:60,unit:'分'},
    evidence:'分数达到阈值即发出警报。每次漏报代价 4，每次误报代价 1。批次要求每件平均代价不高于 1，且正常品的误报率不高于 50%。',
    boundary:'每行是带真实标签的合成测试批次，合计行只合并甲乙两组。所有批次使用同一阈值，小样本结果只适用于这些给定记录。',
    study:'trust-prediction',
    course:'data-evaluation',
    caseCount:decisionCases.length,
    cases:decisionCases,
  },
};

export function isValidationValue(subject, value) {
  if (!Object.hasOwn(validationSuites, subject) || !Number.isFinite(value)) return false;
  const { min, max, step } = validationSuites[subject].parameter;
  if (value < min || value > max) return false;
  return Number.isInteger(value * (1 / step));
}
