// The rows are original teaching fixtures. Reference functions receive these
// supplied rows, and never receive the student's file or executable code.

function eulerResult([row]) {
  const { a11, a12, a21, a22, step_s: h, steps, x0, y0 } = row;
  const midpoint = (a11 + a22) / 2;
  const discriminant = midpoint ** 2 - (a11 * a22 - a12 * a21);
  const scaledCenter = 1 + h * midpoint;
  const radius = discriminant < 0
    ? Math.hypot(scaledCenter, h * Math.sqrt(-discriminant))
    : Math.max(Math.abs(scaledCenter + h * Math.sqrt(discriminant)),
      Math.abs(scaledCenter - h * Math.sqrt(discriminant)));
  let x = x0;
  let y = y0;
  for (let i = 0; i < steps; i++) {
    const dx = a11 * x + a12 * y;
    const dy = a21 * x + a22 * y;
    x += h * dx;
    y += h * dy;
  }
  return { spectral_radius: radius, final_x: x, final_norm: Math.hypot(x, y) };
}

function joinResult(rows) {
  const memberships = new Map();
  for (const row of rows) {
    if (row.table !== 'members' || row.member_key === null) continue;
    const key = row.member_key;
    memberships.set(key, (memberships.get(key) || 0) + 1);
  }
  let joined = 0;
  let unmatched = 0;
  let minutes = 0;
  for (const row of rows) {
    if (row.table !== 'loans') continue;
    const hits = memberships.get(row.member_key) || 0;
    const copies = Math.max(hits, 1);
    joined += copies;
    unmatched += Number(hits === 0);
    minutes += copies * row.minutes;
  }
  return { joined_rows: joined, unmatched_loans: unmatched, joined_minutes: minutes };
}

function rlcResult([row]) {
  const omega = 2 * Math.PI * row.frequency_hz;
  const reactance = omega * row.inductance_h - 1 / (omega * row.capacitance_f);
  const impedance = Math.hypot(row.resistance_ohm, reactance);
  const amps = row.voltage_rms_v / impedance;
  return {
    current_ma: 1000 * amps,
    phase_deg: Math.atan2(reactance, row.resistance_ohm) * 180 / Math.PI,
    power_mw: 1000 * amps ** 2 * row.resistance_ohm,
  };
}

function auditResult(rows) {
  const fitSites = new Set(rows.filter(row => row.used_for_fit === 1).map(row => row.site));
  const bySite = new Map();
  let totalError = 0;
  let sampleCount = 0;
  for (const row of rows) {
    if (row.day <= row.lock_day || fitSites.has(row.site)) continue;
    const error = Math.abs(row.prediction_min - row.observed_min);
    const group = bySite.get(row.site) || { sum: 0, count: 0 };
    group.sum += error;
    group.count++;
    bySite.set(row.site, group);
    totalError += error;
    sampleCount++;
  }
  const sumOfSiteMeans = [...bySite.values()].reduce((total, group) => total + group.sum / group.count, 0);
  return { eligible_rows: sampleCount, record_mae: totalError / sampleCount, site_mae: sumOfSiteMeans / bySite.size };
}

const controller = { a11: -1, a12: -2, a21: 2, a22: -1, x0: 2, y0: -1 };
const circuit = { voltage_rms_v: 5, resistance_ohm: 12, inductance_h: .08, capacitance_f: .0002 };
const condition = (id, label, rows) => ({ id, label, rows });

const loan = (record_id, member_key, minutes) => ({ table: 'loans', record_id, member_key, minutes });
const member = (record_id, member_key) => ({ table: 'members', record_id, member_key, minutes: null });
const workshop = [
  loan('L1','001',18), loan('L2','001',24), loan('L3','007',20),
  loan('L4','0',6), loan('L5','1',12),
  member('M1','001'), member('M2','007'), member('M3','0'),
];

const station = (record_id, site, day, observed_min, prediction_min, used_for_fit = 0) =>
  ({ record_id, site, day, lock_day:10, used_for_fit, observed_min, prediction_min });
const audit = [
  station('R1','A',8,10,10,1), station('R2','B',10,9,9,1),
  station('R3','A',12,10,10), station('R4','B',11,10,11),
  station('R5','C',10,9,9), station('R6','C',11,8,10), station('R7','C',12,9,10),
  station('R8','C',13,10,13), station('R9','D',12,7,11),
];

export const openAssignments = [
  {
    id:'cooling-controller', subject:'math', title:'给双变量冷却模型选步长',
    courseId:'math-differential', chapterId:'ode-euler', labId:'phasePortrait',
    intro:'机房值班台准备在低功耗设备上实时更新两路归一化温度偏差。给定的线性模型会把偏差衰减到零，但前向欧拉用较大的步长时可能制造持续振荡或放大偏差。比较相同的 4 秒观察窗口，给出用于原型的步长建议。',
    deliverable:'提交三组条件的放大因子、终点第一分量与终态距离。另写一段选择依据，说明为什么数值稳定还需要检查精度。',
    prompts:[
      '按 x′=a11·x+a12·y、y′=a21·x+a22·y 建模。每行给定共同初值、步长 h 与步数 n。从 (x0,y0) 出发，用同一步的旧 x、y 计算两项变化率，再同时更新。终态距离取 √(xₙ²+yₙ²)。',
      '求欧拉更新矩阵 I+hA 的谱半径，即两个特征值模的最大值。表内三组共用同一个连续系统，比较模小于、等于和大于 1 时的轨迹。',
      '向值班台建议一个步长。除 4 秒结果外，提出一个精度验收方法，并写清本模型用什么观测或假设来支持连续系统稳定。',
    ],
    rubric:[
      '从 A 的特征值解释连续系统衰减，再用 I+hA 的谱半径解释三种离散现象。',
      '三个方案均走到第 4 秒。计算两个分量时使用同一时刻的旧状态，避免混用本拍与上一拍。',
      '把步长减半后按同一终点核对全程误差，或用本模型的解析解作为参考。说明比较的阈值及理由。',
    ],
    fixtureColumns:[
      {id:'a11',label:'矩阵第 1 行第 1 列',unit:'s⁻¹'}, {id:'a12',label:'矩阵第 1 行第 2 列',unit:'s⁻¹'},
      {id:'a21',label:'矩阵第 2 行第 1 列',unit:'s⁻¹'}, {id:'a22',label:'矩阵第 2 行第 2 列',unit:'s⁻¹'},
      {id:'x0',label:'第一分量初值'}, {id:'y0',label:'第二分量初值'},
      {id:'step_s',label:'步长',unit:'s'}, {id:'steps',label:'步数'},
    ],
    metrics:[
      {id:'spectral_radius',label:'最大放大因子',unit:'',tolerance:.00005},
      {id:'final_x',label:'终点第一分量',unit:'',tolerance:.00005},
      {id:'final_norm',label:'终态距离',unit:'',tolerance:.00005},
    ],
    conditions:[
      condition('short-step','每 0.2 秒更新',[{...controller,step_s:.2,steps:20}]),
      condition('border-step','每 0.4 秒更新',[{...controller,step_s:.4,steps:10}]),
      condition('long-step','每 0.5 秒更新',[{...controller,step_s:.5,steps:8}]),
    ],
    reference:eulerResult,
  },
  {
    id:'workshop-loans', subject:'cs', title:'检查工坊借用周报的连接结果',
    courseId:'cs-database', chapterId:'database-query', labId:'hash',
    intro:'工坊要发布借用时长周报，借用表记录实际时长，会员表提供归属。三次表快照分别包含普通记录、重复会员键或缺失键。逐一复算左连接，并交付能在下一次发布前复用的核对规则。',
    deliverable:'提交每次快照的连接行数、未匹配借用数、连接后的时长总计。附 SQL 或算法说明，并提出处理重复与缺失的发布规则。',
    prompts:[
      '对每组拆出 loans 与 members 两张表，以借用表为左表。按 member_key 的原始文本完全相等做 LEFT JOIN。空字段代表 NULL，NULL 与任何键都不匹配。用电子表格导入时，把 member_key 列设为文本以保留前导零。',
      '连接行数包括每一对匹配及每条未匹配借用生成的补空行。按原借用记录计数未匹配数。时长按连接结果累加，每个连接输出行加一次该借用时长。',
      '判断哪些快照会令总时长失真。说明重复出现在借用表和会员表各有什么含义，并提出发布前可自动检查的规则。',
    ],
    rubric:[
      '交代 LEFT JOIN 的未匹配行处理，以及为什么 NULL、文本 0 和文本 001 都应按各自含义对待。',
      '指出一条借用记录在会员键重复时如何产生多行。区分借用记录重复和同一人多次借用。',
      '给出一条可执行的键约束或异常计数。说明无法确认重复行是否有效时，怎样在报表中保留待核查记录。',
    ],
    fixtureColumns:[
      {id:'table',label:'表名'}, {id:'record_id',label:'记录编号'}, {id:'member_key',label:'会员键（文本）'},
      {id:'minutes',label:'借用时长',unit:'min'},
    ],
    metrics:[
      {id:'joined_rows',label:'连接行数',unit:'行',tolerance:0},
      {id:'unmatched_loans',label:'未匹配借用',unit:'条',tolerance:0},
      {id:'joined_minutes',label:'连接后总时长',unit:'min',tolerance:0},
    ],
    conditions:[
      condition('baseline','普通快照',workshop),
      condition('duplicate-key','会员键重复',[...workshop,member('M4','001')]),
      condition('missing-key','两侧均有空键',[...workshop,loan('L6',null,9),member('M5',null),member('M6',null)]),
    ],
    reference:joinResult,
  },
  {
    id:'filter-sweep', subject:'physics', title:'用扫频资料验收串联 RLC',
    courseId:'physics-ac-circuits', chapterId:'physics-ac-circuits-series-resonance', labId:'rlcSweep',
    intro:'教学台要用串联 RLC 回路比较三段频率下的电流，并评估线圈额外损耗。你负责在接线前完成模型预验收，说明哪些实测变化能用给定电路参数解释。',
    deliverable:'提交四组电流有效值、阻抗相位角和平均有功功率。列出最接近共振的测试点，以及验证实际峰位的扫频安排。',
    prompts:[
      '以表中 H、F、Ω、Hz 和有效值 V 为输入，令 ω=2πf、X=ωL−1/(ωC)，由阻抗 R+jX 求电流有效值和平均有功功率。换算到 mA、mW 后再填表。相位填阻抗角，正号代表电流滞后电压，负号代表电流超前。',
      '用复数表达或分量计算解释三种频率下的相位符号，并用 f₀=1/(2π√LC) 区分理论峰位与测试点。',
      '比较同频率下的额外电阻方案。若实测曲线与理想曲线不同，请写出至少一种可测的原因，以及下一轮如何区分该原因。',
    ],
    rubric:[
      '用有效值核对 P=I²R，并保持相位的角度制和符号约定一致。',
      '辨认电容性到电感性过渡，说明相位过零、电流峰值与采样精度之间的联系。',
      '提出可复做的扫频区间、频率步幅和观察量。说明未知的元件实际参数会怎样影响预测。',
    ],
    fixtureColumns:[
      {id:'frequency_hz',label:'电源频率',unit:'Hz'}, {id:'voltage_rms_v',label:'电压有效值',unit:'V'},
      {id:'resistance_ohm',label:'总串联电阻',unit:'Ω'}, {id:'inductance_h',label:'线圈电感',unit:'H'},
      {id:'capacitance_f',label:'电容',unit:'F'},
    ],
    metrics:[
      {id:'current_ma',label:'电流有效值',unit:'mA',tolerance:.005},
      {id:'phase_deg',label:'阻抗相位角',unit:'°',tolerance:.005},
      {id:'power_mw',label:'平均有功功率',unit:'mW',tolerance:.005},
    ],
    conditions:[
      condition('low-frequency','20 Hz',[{...circuit,frequency_hz:20}]),
      condition('near-peak','40 Hz',[{...circuit,frequency_hz:40}]),
      condition('high-frequency','80 Hz',[{...circuit,frequency_hz:80}]),
      condition('extra-resistance','40 Hz，附加串联电阻',[{...circuit,frequency_hz:40,resistance_ohm:24}]),
    ],
    reference:rlcResult,
  },
  {
    id:'station-audit', subject:'data', title:'复核新站点的等待时间预测',
    courseId:'data-validation', chapterId:'validation-folds', labId:'split',
    intro:'校园维修台计划把等待时间预测器用到新站点。每条记录包含站点、日期和一组真实值与预测值。团队希望衡量未来且从未参与拟合的站点表现，特别担心样本密集的站点掩盖其他站点的误差。',
    deliverable:'提交三份快照的合格记录数、按记录平均的 MAE 和按站点平均的 MAE。写明两种平均各能回答什么问题，并附上线评估意见。',
    prompts:[
      '逐组建立参与拟合的站点集合。used_for_fit=1 说明该行参与过拟合。仅保留 day 严格大于 lock_day 且站点从未用于拟合的记录。给定预测值视为冻结输出，不按评估资料重新训练。',
      '用绝对误差 |预测−真实|，先算每条记录同权的均值。然后算每个合格站点自己的均值，再将这些站点均值等权平均。只计至少有一条合格记录的站点。',
      '解释后来新增的密集站点记录和高误差站点分别改变了哪些指标。选择一个用于跟踪新站点的指标，并解释何时更关注单次请求的平均损失。',
    ],
    rubric:[
      '列出至少一个因日期被排除的记录编号和一个因重复站点被排除的记录编号。',
      '显示参与评估的记录计数与站点计数，解释二者权重的区别，并核对记录较多的站点确实拥有更高的记录权重。',
      '说明数据来自给定教学快照。报告结论适用的站点范围、日期及需要补采的证据。',
    ],
    fixtureColumns:[
      {id:'record_id',label:'记录编号'}, {id:'site',label:'站点'}, {id:'day',label:'日期编号'},
      {id:'lock_day',label:'冻结日编号'}, {id:'used_for_fit',label:'是否参与拟合（1/0）'},
      {id:'observed_min',label:'实测时长',unit:'min'}, {id:'prediction_min',label:'预测时长',unit:'min'},
    ],
    metrics:[
      {id:'eligible_rows',label:'合格记录数',unit:'条',tolerance:0},
      {id:'record_mae',label:'按记录平均误差',unit:'min',tolerance:.0005},
      {id:'site_mae',label:'按站点平均误差',unit:'min',tolerance:.0005},
    ],
    conditions:[
      condition('original-sample','原评估快照',audit),
      condition('same-station','站点 C 新增三条记录',[
        ...audit,station('R10','C',14,8,8),station('R11','C',15,9,9),station('R12','C',16,10,10),
      ]),
      condition('new-station','新增一个高误差站点',[
        ...audit,station('R13','E',9,12,12),station('R14','E',15,7,15),
      ]),
    ],
    reference:auditResult,
  },
];
