const question = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint });
const material = (label, href) => ({ label, href });

const calibrationCode = `function fitCalibration(inputs, readings) {
  if (inputs.length < 2 || inputs.length !== readings.length ||
      !inputs.every(Number.isFinite) || !readings.every(Number.isFinite)) {
    throw new RangeError('需要等长的有限数值记录，至少两行');
  }
  const count = inputs.length;
  const rootCount = Math.sqrt(count);
  const mean = values => values.reduce((sum, value) => sum + value, 0) / count;
  const center = mean(inputs);
  const centered = inputs.map(value => value - center);
  const norm = values => values.reduce((length, value) => Math.hypot(length, value), 0);
  const r22 = norm(centered);
  if (!Number.isFinite(r22) || r22 <= 1e-12 * Math.max(rootCount, norm(inputs))) {
    return { status: 'rank-uncertain' };
  }
  const q2 = centered.map(value => value / r22);
  const slope = q2.reduce((sum, value, index) => sum + value * readings[index], 0) / r22;
  const offset = mean(readings) - center * slope;
  const residuals = readings.map((value, index) => value - offset - slope * inputs[index]);
  return { status: 'fit', offset, slope, residuals };
}

console.log(fitCalibration([0, 1, 2], [1, 2, 2]));
console.log(fitCalibration([1, 1, 1], [1, 2, 2]));`;

const descentCode = `function gradientStep([x, y]) {
  const objective = (a, b) => (a * a + 8 * b * b) / 2;
  const gradient = [x, 8 * y];
  const before = objective(x, y);
  const squaredNorm = gradient[0] ** 2 + gradient[1] ** 2;
  if (!Number.isFinite(before) || !Number.isFinite(squaredNorm)) {
    return { status: 'invalid' };
  }
  if (squaredNorm === 0) return { status: 'stationary' };

  const attempts = [];
  for (let attempt = 0, step = 1; attempt < 24; attempt++, step /= 2) {
    const point = [x - step * gradient[0], y - step * gradient[1]];
    const loss = objective(...point);
    const limit = before - 0.25 * step * squaredNorm;
    const accepted = loss <= limit;
    attempts.push({ step, loss, limit, accepted });
    if (accepted) return { status: 'accepted', point, attempts };
  }
  return { status: 'no-step', attempts };
}

console.log(gradientStep([0, 1]));
console.log(gradientStep([0, 0]));`;

export const numericalComputingCourses = [
  {
    id: 'math-qr-calibration', subject: 'math', level: '进阶', title: 'QR 分解与数值标定',
    summary: '把超定标定写成矩阵，用正交投影、回代和独立探针核对系数与误差。',
    outcome: '实现一列输入的线性标定，交付设计矩阵、QR 残差、近相关告警和独立验证读数。',
    focus: '由线代投影进入实际求解，用原始矩阵复查模型拟合与参数可辨识性。',
    materials: [{ title: 'MIT 18.335J 数值方法 · QR 与最小二乘', url: 'https://ocw.mit.edu/courses/18-335j-introduction-to-numerical-methods-spring-2019/pages/week-4/' }],
    chapters: [
      {
        slug: 'design-and-residual', title: '从标定表写出超定方程',
        prerequisites: ['n-math-spectral-orthogonal-fit', 'n-math-numerical-linear-equations-and-residuals', 'n-math-optimization-5'],
        body: [
          '设探针读数为 t，参考值为 b。用 a+ct 表达零点和比例，设计矩阵 A 的每一行是 [1,t]。记录多于两个且有误差时，方程通常无法逐行严格成立。最小二乘寻找使残差平方和最小的系数。',
          '拟合后用原始行重新计算残差 r=b−Ax。最优残差和 A 的列正交。残差总量衡量对已有记录的拟合，新测点误差要用未进入拟合的数据单独核对。',
        ],
        formula: 'r=b−Ax。最小二乘满足 Aᵀr=0。若 A 的列独立，系数解唯一。',
        scenario: '三笔探针输入 0、1、2 对应参考 1、2、2。比较不同的零点和比例。',
        steps: [
          '写下矩阵三行 [1,0]、[1,1]、[1,2]，分别核对每行的常数项和输入读数。',
          '试用 a=1、c=0.5，预测值为 1、1.5、2，残差为 0、0.5、0。',
          '残差和常数列的点积是 0.5，仍可调整截距。打开拟合实验观察变动单个观测对残差的影响。',
        ],
        mistake: '用同一批训练点计算误差后，直接承诺新的探针读数也达到同样误差。',
        transfer: '另给 t=3 留出一笔参考值 2.8。先保留三笔原标定输入，记录预测 2.5 与留出差值。',
        materials: [material('观察拟合线与样本残差', '#/experiments/leastSquares/from/n-math-qr-calibration-design-and-residual')],
        questions: [
          question('用 a=1、c=0.5 预测 t=1 时参考值为 2 的记录，r=b−Ax 是多少？', ['−0.5','0','0.5','1.5'], 2, '参考值减去预测值，即 2−1.5。', '先代入 t 计算预测值。'),
          question('假如每笔探针输入都等于 1，哪些参数可由这些记录唯一确定？', ['可分别求出 a 与 c','只能确定预测和 a+c','只能确定 c','一定得到 a=c=1'], 1, '两列相同，所有方程只给出这两个系数之和。', '逐行写开预测式。'),
        ],
      },
      {
        slug: 'orthogonalize-and-solve', title: '用正交分解与回代求参数',
        body: [
          '把 A 写成 QR，其中 Q 的列长为一且彼此正交，R 是上三角矩阵。对两列可以先归一化第一列，再从第二列减去它在第一列方向的投影，归一化剩余方向。保存投影量和两个范数，就得到 R 的三项。',
          'Qᵀb 给出参考向量在模型空间里的坐标。解 Rx=Qᵀb 后，用 A 乘系数核对原问题并检查点积。若 r₂₂ 很小，第二列方向所带的信息不足，直接除会放大读数误差。',
        ],
        formula: 'r₁₁=‖A₁‖₂，q₁=A₁/r₁₁，r₁₂=q₁ᵀA₂，u₂=A₂−q₁r₁₂，r₂₂=‖u₂‖₂。再解 Rx=Qᵀb。',
        scenario: '仍用 t=(0,1,2) 与 b=(1,2,2)，手算正交的第二列和标定系数。',
        steps: [
          '第一列归一化得 (1,1,1)/√3，第二列减去均值 1 得 (−1,0,1)，因此 r₂₂=√2。',
          'q₂ᵀb=1/√2，最后一行回代得斜率 c=1/2。第一行得到 a=5/3−1/2=7/6。',
          '预测 7/6、5/3、13/6，残差 −1/6、1/3、−1/6。它对常数列和输入列的点积均为零。',
        ],
        code: calibrationCode,
        mistake: '把 Qᵀb 直接当作待求系数，漏掉由 R 表示的长度和投影。',
        transfer: '将训练参考改为 1、2、3。运行代码并复核两项系数和每笔残差。',
        questions: [
          question('对这三行减去 t 的均值，第二列剩余向量是什么？', ['(1,1,1)','(0,1,2)','(−1,0,1)','(−1,1,3)'], 2, '均值为 1，从三个 t 值各减一次。', '保留每笔数据相对平均输入的差。'),
          question('计算出 R 和 Qᵀb 后，怎样得到最小二乘的系数？', ['求解三角系统 Rx=Qᵀb','逐项除以样本量','只取 Q 最后一列','直接把 Qᵀb 交出去'], 0, '正交坐标需经过上三角系统转回原先的参数。', '区分正交基坐标和原始矩阵的系数。'),
        ],
      },
      {
        slug: 'rank-and-held-out-check', title: '验收秩、单位和独立测点',
        body: [
          '列接近相关时，正规的方程 AᵀAx=Aᵀb 虽可在精确算术中表示同一最优性条件，但 A 满列秩时 AᵀA 的 2-范数条件数是 A 的平方。先做 QR 可避开这一步。非常接近秩亏时，可结合带列主元的 QR 或奇异值分解与测量精度分析。',
          '教学实现对两列的范数采用相对阈值 10⁻¹²，只用来标记本例中无法分辨的第二个方向。实际标定先确认输入的单位和有效分辨率，再用独立探针与误差限检验用途。阈值与应用的精度要求需要同时留档。',
        ],
        formula: '满列秩时 κ₂(AᵀA)=κ₂(A)²。留出误差 = 独立参考读数 − 标定预测。',
        scenario: '用前三个测点拟合斜率与偏移，把 t=3 参考值 2.8 留作验证，规定绝对误差上限 0.10。',
        steps: [
          '仅用训练行求 a=7/6、c=1/2。输入 t=3 时，预测是 7/6+3/2=8/3，留出差值是 2/15。',
          '确认 2/15≈0.133 超过 0.10。即使 Aᵀr 在舍入容差内为零，该次独立检验仍未达到要求。',
          '把训练 t 改成 1、1、1，复查实现报告无法确定斜率。给同伴保留两组输入、原始单位和失败依据。',
        ],
        mistake: '确认 Aᵀr 接近零就忽略输入的秩、测量分辨率以及独立样本的误差。',
        transfer: '用 t=4 的独立探针再核对一次。说明该点超出训练输入范围后，需要怎样解释预测。',
        questions: [
          question('若 A 满列秩且 κ₂(A)=100，AᵀA 的条件数是多少？', ['10','100','200','10000'], 3, '特征值对应 A 的奇异值平方，因此奇异值的最大最小比值也平方。', '将原比例平方。'),
          question('t=3 的留出绝对误差约为 0.133，上限 0.10。应给出怎样的结论？', ['本次验收未通过，保留独立输入','训练越精确越可直接发布','把留出点改为训练点后当作独立验证','已低于上限'], 0, '0.133 大于 0.10。可调查模型和测量条件，后续改动需另外验证。', '比较使用前已约定的阈值。'),
        ],
      },
    ],
  },
  {
    id: 'math-gradient-methods', subject: 'math', level: '进阶', title: '梯度、步长与收敛检查',
    summary: '用多元微分和曲率解释方向与步长，给优化器加入回溯、停止和失败证据。',
    outcome: '输出可复跑的二维优化轨迹，逐次说明步长取舍、梯度误差、停止条件及目标量变化。',
    focus: '先从梯度与固定步长走进回溯，再用独立差分和最优点验收优化实现。',
    materials: [{ title: 'Stanford EE364A · 无约束优化与回溯线搜索', url: 'https://see.stanford.edu/materials/lsocoee364a/10UnconstrainedMin.pdf' }],
    chapters: [
      {
        slug: 'curvature-and-step', title: '用曲率解释同一步长何时越界',
        prerequisites: ['n-math-multivariable-gradient-direction', 'n-math-local-approximation-joint-increments', 'n-math-optimization-4', 'x-fixed-iteration'],
        body: [
          '负梯度给出局部欧氏最陡下降方向，步长决定实际移动距离。沿正定二次函数的任一特征方向，误差在一次更新中乘以 1−ηλ，其中 λ 是该方向的二阶曲率。',
          '如果某方向曲率大，同一步长可能越过最低处并来回振荡。对这里的正定二次函数，要使所有分量都衰减，就要求 0<η<2/λmax。学习实验先看一维抛物线，再在纸上同时复算两个方向。',
        ],
        formula: 'f(x,y)=(x²+8y²)/2；∇f=(x,8y)，更新 x←(1−η)x、y←(1−8η)y。',
        scenario: '从 (1,1) 做一步梯度下降。比较 η=1/8、1/4 和 3/8。',
        steps: [
          '观察等高线实验中梯度与方向导数的关系，再画出本例沿 x、y 轴的不同曲率。',
          '取 η=1/8，下一点 (7/8,0)。取 η=1/4，下一点 (3/4,−1)，y 的幅度保持不变。',
          '取 η=3/8，y 乘 −2，每步绝对值翻倍。分别记录两个分量的变化，避免把其中一个方向收敛当成已通过。',
        ],
        mistake: '看到某个坐标值在缩小，就忽略另一个方向可能振荡或发散。',
        transfer: '将 y 方向的曲率由 8 改为 16，再找两个上例步长的边界和第一次更新结果。',
        materials: [material('从等高线上读取方向变化率', '#/experiments/surfaceGradient/from/n-math-gradient-methods-curvature-and-step'),
          material('回看一维固定步长实验', '#/experiments/descent/from/x-fixed-iteration'),
          material('用回溯比较候选步长', '#/experiments/gradientBacktrack/from/n-math-gradient-methods-backtracking')],
        questions: [
          question('本例取 η=1/4 且 y=1，一步后的 y 是多少？', ['0.75','0','−1','−2'], 2, '1−8×1/4=−1，是反向振荡的边界。', '代入 y 方向的更新系数。'),
          question('若两个曲率为 1 与 16，哪个步长保证两个分量都衰减？', ['1/4','1/8','1/16','1'], 2, '要求步长严格小于 2/16=1/8。', '检查最大曲率给出的限制。'),
        ],
      },
      {
        slug: 'backtracking', title: '比较候选步长并在降幅不足时回退',
        simulation: 'gradientBacktrack',
        body: [
          '在当前点沿负梯度尝试移动。用当前方向导数估计一阶降幅，并要求真实目标下降达到预设的一小部分。拒绝候选时按固定比例缩小步长，再测一次目标值。尝试时保持原来的点和梯度。',
          '这里用 0.25 作为下降比例，步长每次减半，允许尝试 24 次。回溯只选本次可接受的点。实际程序还需区分梯度容差、无效输入和搜索预算耗尽，逐项写入运行记录。',
        ],
        formula: '尝试 t，若 f(p−t·g)≤f(p)−0.25t‖g‖² 就接受，否则 t←t/2。',
        scenario: '在 p=(0,1) 为函数 (x²+8y²)/2 选择步长，从 t=1 开始。',
        steps: [
          '当前位置目标值为 4，梯度 (0,8)。候选 t=1、1/2、1/4 的新目标分别是 196、36、4。',
          '三个值都超过各自的最大允许值 −12、−4、0，继续减半而且保留原始点。',
          't=1/8 时新点为 (0,0)，损失 0，不超过 2，接受。将尝试轨迹与实验预设、代码输出逐项对齐。',
        ],
        code: descentCode,
        materials: [material('编写一次回溯更新', '#/code/gradient-backtrack-step')],
        mistake: '已拒绝的候选仍覆盖当前坐标，导致下一次试探从另一个点开始。',
        transfer: '把回溯因子改为四分之一，先预测会拒绝哪些步长，再比较总尝试次数与接受点。',
        questions: [
          question('在 (0,1) 用 t=1/4 之后目标值仍为 4。为什么拒绝？', ['实际降幅达不到要求','新点恰是最优点','梯度为零','回溯不使用目标值'], 0, '允许上限为 4−0.25×0.25×64=0，目标没有下降。', '按接受条件比较两个具体数值。'),
          question('回溯缩小步长期间，应重新选择当前迭代点吗？', ['每拒绝一个候选就更新','只在 t<1 时更新','接受后才把候选设为下一点','按坐标随机选择'], 2, '回溯枚举的是同一点沿同一个方向的试探。', '区分试探状态与已接受状态。'),
        ],
      },
      {
        slug: 'gradient-and-stop-audit', title: '独立核对梯度并说明终止原因',
        body: [
          '先在若干点用中央差分核对手写梯度。对坐标 i，每次只沿单位方向 eᵢ 移动同样的小距离，比较正负两个目标函数值。h 太大或太小时会出现截断或消去误差，应试几个量级。',
          '轨迹需要区分已达梯度容差、达到迭代上限、回溯失败与输入失效。步子小也可能只是步长被反复压低。对教学二次函数可用已知最优点 (0,0) 额外验收，真实任务则核对模型条件与部署样本。',
        ],
        formula: 'gᵢ≈[f(p+h·eᵢ)−f(p−h·eᵢ)]/(2h)。终止同时记录目标、梯度范数和原因。',
        scenario: '程序把 y 梯度误写为 4y。用 (0,1) 和 h=0.01 做独立检查。',
        steps: [
          '计算 y=1.01 和 0.99 的目标值 4.0804 与 3.9204，差值 0.16 除以 0.02 得 8。',
          '数值检查与正确梯度 8 一致，并检出误写的 4。若代码已有轨迹，将首个不合预期的梯度写入报告。',
          '从 (0,1) 复跑正确代码并检查到达 (0,0)。另用最大迭代为零构造停止反例，报告本次未做更新。',
        ],
        mistake: '发现移动量小就标记收敛，遗漏可能仍有大梯度或搜索失败。',
        transfer: '用非零横向初值试算两个坐标的差分，再报告固定步长与回溯的实际目标评估次数。',
        materials: [
          material('在固定起点检查接受与停止', '#/experiments/gradientBacktrack/from/n-math-gradient-methods-backtracking'),
          material('测试零梯度与搜索预算耗尽', '#/code/gradient-backtrack-step'),
        ],
        questions: [
          question('两个探针目标值之差为 0.16，h=0.01，中央差分估计是多少？', ['4','8','16','80'], 1, '两个探针相距 2h=0.02，因此估计为 8。', '用整个探针区间作分母。'),
          question('程序因为迭代次数用完停止，梯度范数仍高于容差，状态应如何写？', ['达到上限，检查尚未通过','已收敛，因为已经停止','无法保留任何结果','默认最优'], 0, '达到次数约束与满足收敛检查属于不同停止条件。', '读出哪项条件真正被触发。'),
        ],
      },
    ],
  },
];
