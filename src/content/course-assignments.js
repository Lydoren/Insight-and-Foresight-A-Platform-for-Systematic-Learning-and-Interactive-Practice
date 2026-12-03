import { readTraceInput, traceLink } from '../tools/algorithm-workbench.js';

const packingWeights = [2, 3, 4, 6, 7];
const packingCapacity = 11;
const packingTrace = readTraceInput('knapsack', packingWeights.map(weight => weight + ':' + weight).join(', '), String(packingCapacity));

// Original teaching tasks. Their order describes one assignment, not new graph prerequisites.
export const courseAssignments = [
  {
    id: 'heat-record', subject: 'math', title: '为余热记录写出累计量与停止依据',
    intro: '课程作品要说明设备停机后还释放多少热量、需要记录多久。用同一条给定衰减曲线依次处理有限累计、无限尾部和快速近似，最后交付带条件的计算报告。',
    deliverable: '一页报告：累计能量、尚未记录的尾部、停止时间，以及一次快速近似的误差界。',
    sourceNote: '曲线和数值为原创教学输入；计算结果描述给定模型，不是实测设备结论。',
    steps: [
      {
        id: 'substitution', courseId: 'math-calculus', chapterId: 'calculus-integral', title: '换元计算前六分钟的能量',
        goal: '把功率对时间的积分换成可直接计算的形式，并核对单位和上下限。',
        input: ['停机后的热功率 P(t)=60/(1+t/2)² J/min，时间 t 以 min 计，记录区间为0至6 min。', '累计能量 E(T)=∫₀ᵀP(t)dt。时间尺度2的单位是min，括号内的比值无量纲。'],
        formula: '换元 u=1+t/τ 时，dt=τdu，两个积分端点也要同时改变。',
        work: ['写出 u、dt 和换元后的上下限，计算 E(6)。', '把结果推广到任意 T≥0，求导检查是否回到原来的功率。', '说明为何积分结果的单位是J，而不是J/min。'],
        counterexample: '有人换成u后省略dt中的因子2，得到45 J。通过求导或量纲检查说明哪里错了。',
        reference: [
          'u=1+t/2，dt=2du；t=0、6分别对应u=1、4。因此E(6)=120∫₁⁴u⁻²du=120(1−1/4)=90 J。',
          'E(T)=120[1−1/(1+T/2)]=120T/(T+2) J。求导得240/(T+2)² J/min，与60/(1+T/2)²相同。',
          '省略dt中的2会让原函数导数仅为给定功率的一半；J/min乘min才得到J。换元不能只换表达式而保留旧微分。',
        ],
        carry: '带着 E(T)=120T/(T+2) 进入下一步；保留T的单位与T≥0条件。',
        data: { initialPower: 60, timeScale: 2, time: 6, expectedEnergy: 90 },
      },
      {
        id: 'tail', courseId: 'math-real-analysis', chapterId: 'math-real-analysis-riemann-bounds', title: '用极限核对无限尾部',
        goal: '把有限区间积分延伸为明确的极限，判断记录终止后遗漏多少。',
        input: ['沿用E(T)=120T/(T+2) J。希望停止记录时未累计的模型能量不超过5 J。', '本步在有限积分基础上引入反常积分：∫₀∞P(t)dt定义为lim(B→∞)∫₀ᴮP(t)dt，不是将∞作为普通数代入。'],
        formula: '尾部 R(T)=lim(B→∞)[E(B)−E(T)]；先证明该极限有限，再讨论遗漏量。',
        work: ['求模型从0到无限远的总能量，并计算6 min后的尾部。', '解R(T)≤5 J，给出允许停止的最早时间。', '区分“已经累计90 J”和“总量只有90 J”两种说法。'],
        counterexample: '另一曲线Q(t)=60/(1+t/2) J/min同样趋于0。它的无限累计是否一定有限？写出有限B上的积分作判断。',
        reference: [
          'lim(B→∞)120B/(B+2)=120 J。尾部R(T)=120−120T/(T+2)=240/(T+2) J，因此R(6)=30 J。',
          '240/(T+2)≤5且T≥0，得到T≥46 min；T=46时尾部恰为5 J。该停止依据依赖给定衰减模型长期仍适用。',
          '对于Q，有限累计为120ln(1+B/2) J，随B增大无界。函数趋于0并不足以保证反常积分收敛；不能把0乘无穷当作答案。',
        ],
        carry: '保留总量120 J与尾部公式。下一步只近似有限T的E(T)，不要把近似误差和未记录尾部混为一谈。',
        data: { totalEnergy: 120, timeScale: 2, recordedTime: 6, tailLimit: 5, expectedTail: 30, earliestStop: 46 },
      },
      {
        id: 'remainder', courseId: 'math-local-approximation', chapterId: 'math-local-approximation-remainder-bound', title: '为快速更新附上余项界',
        goal: '在记录时刻小幅变化时，给出一阶更新与可验证的误差上限。',
        input: ['累计模型仍为E(T)=120T/(T+2) J。已知中心T₀=6 min，更新到T=6.2 min。', '一阶近似使用E(T₀)+E′(T₀)h；要在[6,6.2]全区间控制二阶导数，而不是只看目标点。'],
        formula: '|R₁|≤M h²/2，其中 M≥sup|E″(T)|，区间覆盖中心与目标点。',
        work: ['求E′、E″，计算h=0.2 min的一阶近似。', '在[6,6.2]上取合法M，算误差界，并用精确值复核。', '分别报告数值近似误差与该时刻尚未累计的尾部；二者意义不同。'],
        counterexample: '若改为T=5.8，仍沿用[6,6.2]上的M=0.9375，得到的0.01875 J误差界还成立吗？',
        reference: [
          'E′(T)=240/(T+2)²，E″(T)=−480/(T+2)³。E(6)=90，E′(6)=3.75，线性更新为90+3.75×0.2=90.75 J。',
          '在[6,6.2]上，|E″|最大为480/8³=0.9375。余项界为0.9375×0.2²/2=0.01875 J。精确值为90.731707… J，实际差约0.018293 J，落在界内。尾部仍约29.268293 J，不是0.018293 J。',
          'T=5.8时线性值89.25 J，精确值89.230769… J，差约0.019231 J，已超过旧界。新连接区间是[5.8,6]，需将M改为480/7.8³；中心导数不自动控制另一侧区间。',
        ],
        carry: '交付报告时附上函数、单位、区间、停止阈值及近似的适用范围，不能只交一个能量数字。',
        data: { scale: 120, offset: 2, center: 6, increment: .2, oppositeIncrement: -.2, expectedLinear: 90.75, bound: .01875 },
      },
    ],
  },
  {
    id: 'offline-package', subject: 'cs', title: '整理作品附件并生成限容离线包',
    intro: '个人作品站准备提供离线附件。先按可信文件ID排除重复提交，再维护附件数组，最后在11 MB内选择一次性附件组合。三个步骤处理同一批数据，任何一步误删或重复使用都会改变最终打包结果。',
    deliverable: '去重后的附件清单、数组操作成本记录，以及可以复核的0/1选取结果与正确性说明。',
    sourceNote: '文件ID与大小为原创教学数据。题目约定相同ID代表同一版本；哈希桶编号不代表内容一致。',
    steps: [
      {
        id: 'collision', courseId: 'cs-algorithms', chapterId: 'algorithms-cost', title: '冲突时比较完整标识',
        goal: '区分哈希桶相同与文件ID相同，并明确比较次数的计数规则。',
        input: ['按顺序到达的ID为5、9、5、13、2、6。ID对应大小为：5→2 MB，9→3 MB，13→4 MB，2→6 MB，6→7 MB。', '采用4个桶，h(id)=id mod 4。每个桶保存一个链，按插入顺序比较完整ID；找到相同ID即停止，否则比较到底后追加。'],
        formula: '桶号用于缩小候选范围；是否重复仍由完整ID相等判断。',
        work: ['列出处理后的每个非空桶和接受ID的顺序。', '仅把一次完整ID相等判断计为一次比较；逐次统计6条到达记录的比较数。', '说明为何哈希平均查找快仍不能无条件保证每次最坏O(1)。'],
        counterexample: '若只保留每个桶的第一条记录，会留下哪些ID、误删哪些不同附件？',
        reference: [
          '桶1依次保存[5,9,13]，桶2保存[2,6]；接受顺序为[5,9,13,2,6]。第二次出现5才是重复记录，9与13并不重复。',
          '每次比较次数为[0,1,1,2,0,1]，合计5。这里不把哈希运算、插入和分配内存混入ID比较数。',
          '只按桶去重会仅留下5、2，误删9、13、6。一个桶可能积累许多不同键，查找仍需扫描其链；平均性能需要说明分布和负载，不能由桶数直接保证。',
        ],
        carry: '将[5,9,13,2,6]这五个接受ID按原顺序交给下一步；不要把碰撞当成重复附件。',
        data: { arrivals: [5, 9, 5, 13, 2, 6], bucketCount: 4, sizes: { 5: 2, 9: 3, 13: 4, 2: 6, 6: 7 }, accepted: [5, 9, 13, 2, 6], comparisons: [0, 1, 1, 2, 0, 1] },
      },
      {
        id: 'amortized', courseId: 'cs-sequences', chapterId: 'cs-sequences-2', title: '区分扩容峰值与整段成本',
        goal: '给同一附件清单的存储过程做摊还分析，而不是用平均次数掩盖单次停顿。',
        input: ['把接受ID[5,9,13,2,6]依次追加到初始容量1的空数组。容量满时翻倍，并复制所有已有元素。', '一次已有元素复制或新值写入各记1次操作；不计内存申请的固定开销，也不计上一步哈希比较。'],
        formula: '总成本=所有旧元素复制次数+所有新值写入次数。',
        work: ['写出每次追加后的长度、容量和当次复制量。', '计算总写入量、每次平均成本和最贵的一次追加。', '由几何和说明为什么连续n次倍增追加的复制总量小于2n；指出这不是概率平均。'],
        counterexample: '若容量每次只增加1，追加同样五项的复制量是多少？“每次都只扩一点”为什么不保证整段更省？',
        reference: [
          '五次追加后容量为[1,2,4,4,8]，当次复制量为[0,1,2,0,4]。最后长度5、容量8，空余3槽。',
          '旧项共复制7次，新值写入5次，总计12，平均每次2.4。第五次需4次复制和1次写入，共5次；摊还常数不等于每次最坏常数。',
          '扩容复制为1+2+4+…+2ᵏ=2ᵏ⁺¹−1，最后一次触发复制时2ᵏ<n，所以总复制小于2n，新写入n次，总成本小于3n。若每次加1，同样五项复制0+1+2+3+4=10次，加新写入共15次，继续增长时会出现二次总量。',
        ],
        carry: '附件仍是同一份五项清单；容量8只表示存储槽位，不表示已经装入8个附件。',
        data: { accepted: [5, 9, 13, 2, 6], initialCapacity: 1, expectedCapacities: [1, 2, 4, 4, 8], expectedCopies: [0, 1, 2, 0, 4], expectedCost: 12 },
      },
      {
        id: 'subset', courseId: 'cs-complexity', chapterId: 'cs-complexity-polynomial-in-bits', title: '证明每个附件最多选一次',
        goal: '用清楚的状态含义核对动态规划，解释更新顺序为什么影响结果。',
        input: ['五个附件依接受顺序为ID5/9/13/2/6，大小依次2、3、4、6、7 MB。容量上限11 MB，每个附件最多选一次，不允许拆分。', 'reach[s]表示“已经处理的附件中，能否选出总大小恰为s的子集”。初始只有reach[0]为真。'],
        formula: '处理大小a时，按s从11降到a：reach[s] ← reach[s] 或 reach[s−a]。',
        work: ['逐项写出0至11范围内可达的总大小，找出一组恰好11 MB的附件ID。', '用“选当前附件／不选当前附件”说明递推覆盖所有合法情况，解释为何逆序读取的是上一轮状态。', '说明 O(nT) 依赖容量的数值 T，并将其与二进制输入位数区分。', '在背包工作台输入 2:2、3:3、4:4、6:6、7:7，容量设为 11。用同一输入运行限重代码题，检查最大填充值是否恰好等于 11。'],
        counterexample: '只剩一个2 MB附件、容量4 MB时，若s从小到大更新，会怎样错误地把4 MB标成可达？',
        resources: [['用原附件清单打开背包工作台', traceLink('knapsack', packingTrace, 0)]],
        reference: [
          '前两项可达集合分别为{0,2}、{0,2,3,5}；加入4后为{0,2,3,4,5,6,7,9}；加入6后补8、10、11；加入7后0至11内除1外都可达。可选ID13与6，大小4+7=11 MB；也可选ID5、9、2，大小2+3+6=11 MB。',
          '归纳假设是处理前i−1项时reach准确。第i项大小a的解要么不选它，沿用reach旧[s]；要么选它，剩余由旧项组成s−a。逆序时s−a还未在本轮改写，因此不会重复使用当前项。',
          '单项2若正序更新，先令reach[2]=真，接着reach[4]读到本轮刚写入的reach[2]，相当于用了同一附件两次。逆序时先查reach旧[2]=假，因此4不可达。O(nT)是伪多项式界；输入位数约为log₂T，位数增加1时T可能近乎翻倍。',
          '每件价值设为其大小后，最大价值就是容量限制下的最大填充量。本例等于 11，证明至少有一组恰好填满的附件。再试容量 1，最优值为 0，说明此时没有大小和恰好为 1 的组合。',
        ],
        carry: '交付时同时保留附件 ID、大小和一次性约束。附上工作台输入、最大填充量与实际附件清单，逐项验证大小合计。',
        data: { ids: [5, 9, 13, 2, 6], weights: packingWeights, capacity: packingCapacity, expectedReachable: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], exampleIds: [13, 6] },
      },
    ],
  },
  {
    id: 'length-report', subject: 'physics', title: '交付一份可复查的长度测量记录',
    intro: '课程作品中的传感器要测量一个稳定试件的长度。先保留重复示值，再由参考件修正刻度，最后说明报告中的不确定度来自哪里；重复得很一致不代表已经消除零点或比例偏差。',
    deliverable: '原始读数表、标定反函数、独立参考点残差，以及注明类型和单位的测量结果。',
    sourceNote: '读数、参考件与不确定度分量为原创教学数据，不用于真实工程合格判定。',
    steps: [
      {
        id: 'repeat', courseId: 'physics-measurement', chapterId: 'physics-measurement-repeated-observations', title: '从重复示值分开估计中心与波动',
        goal: '区分单次读数的标准差和均值的标准不确定度。',
        input: ['同一稳定试件四次示值z为10.0、10.2、9.8、10.0 mm。先假定读数相互独立且测量条件稳定。', '本步尚未修正传感器刻度，z是仪器示值，不直接称为试件的真实长度。'],
        formula: 'z̄=Σzᵢ/n；s²=Σ(zᵢ−z̄)²/(n−1)；u重复(z̄)=s/√n。',
        work: ['计算均值、偏差平方和、样本标准差和均值标准不确定度。', '说明为何样本方差分母用n−1，以及s与s/√n分别描述哪个对象。', '指出还缺少哪些信息才能把示值变成长度报告。'],
        counterexample: '若仪器给所有四条读数共同加上0.5 mm，s和s/√n会变化吗？这能否说明平均已消除偏差？',
        reference: [
          '均值为10.0 mm，偏差平方和0.08 mm²。s²=0.08/3 mm²，s≈0.163299 mm，u重复≈0.081650 mm。',
          '以样本均值估计未知中心后，偏差有一项线性约束，方差估计使用n−1。s描述单次读数散布，s/√n描述这些独立读数均值的统计波动。',
          '共同加0.5 mm后均值变10.5 mm，但各偏差不变，所以两项波动指标均不变。这不能排除固定偏差；还需标定、分辨力、条件稳定性与相关性证据。',
        ],
        carry: '保存均值10.0 mm与u重复≈0.081650 mm，并保留四条原始示值供下一步标定。',
        data: { readings: [10, 10.2, 9.8, 10], commonOffset: .5, expectedMean: 10, squaredDeviations: .08 },
      },
      {
        id: 'calibrate', courseId: 'physics-measurement', chapterId: 'physics-measurement-calibration', title: '修正零点和比例并用独立点检查',
        goal: '区分示值模型和测量反函数，避免用拟合点本身证明标定准确。',
        input: ['标称参考长度L=0、20 mm时，仪器示值z分别为0.2、20.6 mm。采用量程内线性模型z=aL+b。', '上一阶段均值示值为10.0 mm。未参与拟合的第三参考件长度10.0 mm，本次示值10.5 mm。'],
        formula: 'a=(z₁−z₀)/(L₁−L₀)，b=z₀−aL₀；测量反函数 L=(z−b)/a。',
        work: ['计算a、b，将均值示值反算为长度，并核对它在标定范围内。', '反算第三参考件的长度，报告“修正结果−参考值”的残差。', '说明为什么两个拟合点残差为零不能证明整个量程线性。'],
        counterexample: '若两个不同参考长度的示值相同，能否继续用同一反函数？若示值超出0.2至20.6 mm，原标定能否无条件保证结果？',
        reference: [
          'a=(20.6−0.2)/20=1.02，b=0.2 mm。均值对应L=(10.0−0.2)/1.02≈9.607843 mm，位于0至20 mm标定范围内。',
          '第三参考点修正结果为(10.5−0.2)/1.02≈10.098039 mm，残差约+0.098039 mm；应保留它作为独立核查信息，不能为了让残差为零偷偷重新拟合后仍称独立验证。',
          '两端示值相同时a=0，反函数不可用。量程外属于外推，需新证据。参考件本身与拟合系数也有不确定度；本步只计算名义修正，下一步再给出其不确定度贡献。',
        ],
        carry: '将L≈9.607843 mm、灵敏度dL/dz=1/1.02与独立残差一并带入报告。',
        data: { referenceLengths: [0, 20], calibrationReadings: [.2, 20.6], meanReading: 10, checkReference: 10, checkReading: 10.5 },
      },
      {
        id: 'uncertainty', courseId: 'physics-engineering', chapterId: 'engineering-uncertainty', title: '合成标准不确定度并说明范围',
        goal: '把重复分量换到修正后的长度单位，加入不会随重复次数消失的校准贡献。',
        input: ['沿用四次读数的s≈0.163299 mm、n=4及L=(z−0.2)/1.02。', '给定本工作点的校准标准不确定度贡献u校准(L)=0.040 mm，已包含参考件及拟合参数传播。题目假设它与重复分量不相关，不再重复加入同一来源。'],
        formula: 'u重复(L)=s/(1.02√n)；u合(L)=√[u重复²(L)+u校准²(L)]。',
        work: ['计算两个输出分量与合成标准不确定度，以合适位数报告长度。', '若独立重复增加到16次而单次s保持不变，重算u合，说明哪项没有减少。', '写清标准不确定度不等于已知真实误差，也不自动等于95%覆盖区间。'],
        counterexample: '有人把整项u合按重复次数从4到16再除以2，得到约0.0447 mm。为何这不是本题给定模型的结果？',
        reference: [
          'u重复(L)=√(0.08/3)/(1.02×2)≈0.080049 mm，u合≈√(0.080049²+0.040²)=0.089486 mm。可报告L=9.61 mm，合成标准不确定度u合=0.09 mm，并附上上述假设和独立点残差。',
          'n=16时重复分量减为约0.040024 mm，校准分量仍为0.040 mm，合成后约0.056586 mm。只有独立随机重复分量按√n减少；不能把校准分量一起减半。',
          '本计算没有给出扩展因子或分布覆盖依据，不能将9.61±0.09 mm直接标成95%区间。若重复与校准相关，需计协方差；若分辨力另需计入，应先核查是否已经包含，避免重复合成。',
        ],
        carry: '最终记录同时保留原值、修正、残差、分量来源和相关性假设，不能只写“误差0.09 mm”。',
        data: { sampleVariance: .08 / 3, slope: 1.02, count: 4, extraCount: 16, calibrationContribution: .04 },
      },
    ],
  },
  {
    id: 'service-interval', subject: 'data', title: '为新借用点发布办理用时区间',
    intro: '校园服务报告希望预测未来新借用点的办理用时。先审计掉线记录是否改变结论，再划分重复地点与时间，最后检查现有校准样本能支持怎样的区间。交付重点是可复查的范围，而不是让模型分数看起来更好。',
    deliverable: '缺失审计、带记录ID的数据划分，以及注明样本量和适用条件的区间报告。',
    sourceNote: '记录及残差均为原创教学数据，不含真实个人资料；小表用于检查分析规则。',
    steps: [
      {
        id: 'missingness', courseId: 'data-missing-inference', chapterId: 'data-missing-inference-missingness-mechanism', title: '缺失者也属于目标总体',
        goal: '计算可见结果与合理范围，说明观察数据不能独自确定缺失机制。',
        input: ['目标为8条已登记工单的平均办理时长，单位min。普通时段4条记录为4、6、缺失、缺失；高峰时段4条为10、缺失、缺失、缺失。', '业务协议给出的可能范围为0至20 min；缺失表示结果未回传，不能当作0。只在“每个时段内已观察者可代表全部登记者”的假设下讨论分组估计。'],
        formula: '未知值在[L,U]时，总均值范围为[(S+mL)/N,(S+mU)/N]。',
        work: ['计算可见记录的均值和普通／高峰各自的均值。', '按两时段各占一半计算有条件的分组估计，再给出不使用组内代表性假设的范围。', '列出需要补查的掉线日志；说明“高峰更容易缺失”为什么还不足以证明组内缺失与真实耗时无关。'],
        counterexample: '构造两套完整数据，保持所有已见数值不变，却给出不同总体均值。由此判断能否仅凭已见表确定缺失者的真实平均。',
        reference: [
          '已见3条，总和20，均值20/3≈6.6667 min；普通时段均值5，高峰均值10。有组内代表性假设时，按完整名册份额汇总为0.5×5+0.5×10=7.5 min。',
          '共有5个缺失，按0至20的范围得到[20/8,(20+5×20)/8]=[2.5,15] min。它表达给定范围下的不确定性，不是置信区间。',
          '若普通缺失为5、5，高峰缺失为10、10、10，完整均值7.5；若五个缺失都为20，均值15。两者与已见表相容。仅看表不能排除“耗时越高越容易掉线”，需要日志、补采或敏感性分析。',
        ],
        carry: '保留原缺失标记及登记分母8。不要把分组估计或填补后的数值冒充已经观测到的真实耗时。',
        data: { groups: [[4, 6, null, null], [10, null, null, null]], range: [0, 20], expectedBounds: [2.5, 15], conditionalEstimate: 7.5 },
      },
      {
        id: 'split', courseId: 'data-validation', chapterId: 'validation-folds', title: '同时守住未来时间与新地点边界',
        goal: '为“第4天以后、此前未见的地点”划分资料，不让同地点记录或未来输入参与拟合。',
        input: ['记录格式为ID：地点／第几天／排队数／真实用时。R1：A／1／2／4；R2：A／2／4／6；R3：B／2／9／缺失；R4：B／5／10／缺失。', 'R5：C／1／6／10；R6：C／3／缺失／缺失；R7：D／4／12／缺失；R8：D／5／14／缺失。A、B属于普通时段，C、D属于高峰时段。', '预先留出地点B、D，并以第3天结束为训练截止。排队数是输入特征；用时是目标标签，二者缺失时不能按同一规则处理。'],
        formula: '训练候选同时满足：日期≤3且地点不在{B,D}。预处理规则仅用训练候选拟合。',
        work: ['列出训练候选、未来验证候选，以及不能放回训练的历史留出记录。', '只用训练候选的已见排队数拟合中位数填补器，比较混入全表后的中位数。', '说明R6、R4、R7、R8的真实用时缺失会怎样限制监督训练与误差计算，并解释D的两条记录是否独立地点。'],
        counterexample: '若先把全表排队数做中位数填补，再随机按记录划分；即使没有用到验证用时，流程仍可能泄漏什么？',
        reference: [
          '训练候选为R1、R2、R5、R6。未来验证候选为R4、R7、R8。R3虽然早于截止，却来自预先留出的B地点，应留作隔离历史，不能偷偷用于拟合。',
          '训练排队数为[2,4,6,缺失]，中位数4；应用到R6时填4并保留缺失标记。全表已见排队数排序为[2,4,6,9,10,12,14]，中位数9，已受留出地点与未来信息影响。',
          '训练候选不是全都能参与有监督拟合：R6的用时未见，不能把填补用时当真标签。未来候选也要补回可靠标签后才能算误差。R7、R8属于同一D地点，不能当两个独立新地点；应按任务聚合或采用分组方法。随机拆行与全表拟合会越过地点或时间边界，即使没有直接用验证标签。',
        ],
        carry: '保存划分ID和填补值4。下一步另给冻结模型的独立校准残差；不把这张缺失小表当作已有模型效果证据。',
        data: {
          cutoff: 3, heldOut: ['B', 'D'],
          records: [
            { id: 'R1', site: 'A', day: 1, queue: 2, outcome: 4 }, { id: 'R2', site: 'A', day: 2, queue: 4, outcome: 6 },
            { id: 'R3', site: 'B', day: 2, queue: 9, outcome: null }, { id: 'R4', site: 'B', day: 5, queue: 10, outcome: null },
            { id: 'R5', site: 'C', day: 1, queue: 6, outcome: 10 }, { id: 'R6', site: 'C', day: 3, queue: null, outcome: null },
            { id: 'R7', site: 'D', day: 4, queue: 12, outcome: null }, { id: 'R8', site: 'D', day: 5, queue: 14, outcome: null },
          ],
          expectedTraining: ['R1', 'R2', 'R5', 'R6'], expectedValidation: ['R4', 'R7', 'R8'], expectedQuarantine: ['R3'], trainingMedian: 4, leakedMedian: 9,
        },
      },
      {
        id: 'calibration-size', courseId: 'data-prediction-intervals', chapterId: 'data-prediction-intervals-finite-calibration', title: '校准样本不够时不硬报覆盖率',
        goal: '由有限样本秩决定区间半宽，并核对独立单位和分布条件。',
        input: ['点预测模型与预处理已冻结。另从9个独立借用点各取一条可靠校准记录，绝对残差为0.2、0.4、0.5、0.8、1.0、1.2、1.5、2.0、2.4 min。', '新工单点预测为8 min。先以校准记录与新记录可交换为条件，分别检查90%与95%的边际覆盖目标。按时间留出本身不证明可交换。'],
        formula: '给定覆盖目标c：k=⌈(n+1)c⌉；k≤n时q取第k个有序残差，区间为[预测−q,预测+q]。',
        work: ['计算90%目标的秩、半宽和新区间。', '检查95%目标是否可由这9条提供有限半宽；解出95%目标下有限秩所需的最少独立校准数。', '说明为什么重复复制已有残差不等于补充独立校准对象，时间漂移或地点依赖会影响什么。'],
        counterexample: '流程改变后，新工单绝对误差稳定为3 min，而旧半宽仍为2.4 min。仅按时间留出能否保证这些未来记录被覆盖？',
        reference: [
          '90%时k=⌈10×0.9⌉=9，q=2.4 min，区间为[5.6,10.4] min。这是明确条件下的边际覆盖结论，不承诺每个地点、每条工单都被覆盖。',
          '95%时k=⌈10×0.95⌉=10>9，标准构造给无穷半宽，不能把现有最大残差硬当95%阈值。要有有限秩，需⌈(n+1)×0.95⌉≤n，最小整数n=19；因此需要至少10个额外独立校准单位，而不是复制10行。',
          '若流程改变使未来误差固定为3，旧2.4半宽不能覆盖；时间排序不能自动排除分布变化。需复核可交换性、收集新流程校准资料并独立验收。有限样本条件下的保证也不等于一次小测试必然精确达到目标比例。',
        ],
        carry: '最终报告同时列出校准对象数、模型冻结点、覆盖目标、秩、半宽与适用条件；样本不足或条件不满足时要如实说明。',
        data: { scores: [.2, .4, .5, .8, 1, 1.2, 1.5, 2, 2.4], prediction: 8, targets: [.9, .95], expectedInterval: [5.6, 10.4], minimumFor95: 19, shiftedError: 3 },
      },
    ],
  },
];

const numeric = (id, label, expected, tolerance = 1e-7, unit = '') => ({
  id, label, kind: unit ? 'quantity' : 'number', expected, tolerance, unit,
  help: unit ? ({ mm: '填写数值和单位：支持mm、cm、m、μm（um）及对应中文单位。', J: '填写数值和单位：支持J、kJ、mJ及焦耳、千焦、毫焦。', min: '填写数值和单位：支持min、s、h及分钟、秒、小时。' })[unit] : '填写有限数值，可以使用小数或科学记数法。',
  retry: '重新列出本步的计算关系，核对给定条件、运算与单位。',
});
const sequence = (id, label, expected, ordered = true) => ({
  id, label, kind: 'list', expected, ordered,
  help: ordered ? '按要求的顺序填写，以逗号、空格或换行分隔。' : '填写全部ID或数值，顺序不限；请勿重复。以逗号、空格或换行分隔。',
  retry: ordered ? '按处理顺序逐项追踪，检查是否遗漏、重复或提前更新。' : '逐项对照纳入条件，检查是否遗漏、重复或混入不属于本组的记录。',
});
const choice = (id, label, expected, options, retry) => ({ id, label, kind: 'choice', expected, options, retry });
const sampleS = Math.sqrt(.08 / 3), repeatU = sampleS / 2 / 1.02;
const workbookFields = {
  'heat-record/substitution': [
    numeric('lower', '换元后的下限', 1), numeric('upper', '换元后的上限', 4),
    numeric('factor', 'dt相对于du的系数（min）', 2), numeric('energy', '前六分钟累计能量', 90, .005, 'J'),
  ],
  'heat-record/tail': [
    numeric('total', '模型的无限累计能量', 120, .005, 'J'), numeric('tail', '第六分钟后的尾部能量', 30, .005, 'J'),
    numeric('stop', '达到遗漏阈值的最早时间', 46, .0001, 'min'),
    choice('counter', '反例曲线Q的无限累计', 'diverges', [{ value: 'finite', label: '收敛到有限量' }, { value: 'diverges', label: '无界增长' }], '先写有限上限B的原函数，再观察B增大时的变化；趋于零不是充分条件。'),
  ],
  'heat-record/remainder': [
    numeric('linear', 'T=6.2 min时的一阶更新', 90.75, .0005, 'J'),
    { ...numeric('curvature', '在连接区间上选用的二阶导数绝对值上界M（J/min²）', .9375), minimum: .9375, retry: '检查整个连接区间上的二阶导数绝对值；所选M需要覆盖最大值，不必恰好取最小界。' },
    { ...numeric('bound', '根据你选用的M计算的余项界', .01875, .000005, 'J'), derivedFrom: { field: 'curvature', scale: .02 }, retry: '将你填写的M与给定增量代入同一余项公式，并核对平方和单位。' },
    numeric('exact', 'T=6.2 min时的精确累计（至少4位小数）', 120 * 6.2 / 8.2, .00005, 'J'),
    numeric('tail', 'T=6.2 min时未记录的尾部（至少4位小数）', 240 / 8.2, .00005, 'J'),
    choice('interval', '更新到5.8 min时，旧区间的M能否直接沿用？', 'recheck', [{ value: 'reuse', label: '直接沿用' }, { value: 'recheck', label: '重新检查连接区间的导数界' }], '检查中心与新目标之间是否仍完全落在原来的区间内。'),
  ],
  'offline-package/collision': [
    sequence('accepted', '接受ID的先后顺序', ['5', '9', '13', '2', '6']),
    sequence('comparisons', '六次到达的完整ID比较次数', ['0', '1', '1', '2', '0', '1']),
    sequence('bucket1', '桶1中的ID顺序', ['5', '9', '13']), sequence('bucket2', '桶2中的ID顺序', ['2', '6']),
  ],
  'offline-package/amortized': [
    sequence('capacities', '五次追加后的容量', ['1', '2', '4', '4', '8']),
    sequence('copies', '五次追加各自复制的旧元素数', ['0', '1', '2', '0', '4']),
    numeric('total', '复制与新值写入的总操作数', 12), numeric('average', '每次追加的平均操作数', 2.4), numeric('peak', '最贵一次追加的操作数', 5),
  ],
  'offline-package/subset': [
    { id: 'selection', label: '一组恰好11 MB的附件ID', kind: 'subset', weights: { '5': 2, '9': 3, '13': 4, '2': 6, '6': 7 }, target: 11, help: '任意合法组合都可，ID顺序不限；每个附件最多一次。以逗号或空格分隔。', retry: '检查ID来自给定清单、没有重复选择，并逐项相加检查容量目标。' },
    sequence('reachable', '五项处理完后，0至11范围内全部可达总大小', ['0', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'], false),
    choice('direction', '一维reach数组的本轮更新方向', 'descending', [{ value: 'ascending', label: '容量由小到大' }, { value: 'descending', label: '容量由大到小' }], '用只有一个附件的反例，检查读到的状态是否已被本轮改写。'),
  ],
  'length-report/repeat': [
    numeric('mean', '示值均值（保留到0.01 mm或更精细）', 10, .005, 'mm'),
    numeric('s', '单次示值的样本标准差（保留到0.001 mm或更精细）', sampleS, .0005, 'mm'),
    numeric('meanU', '示值均值的标准不确定度（保留到0.001 mm或更精细）', sampleS / 2, .0005, 'mm'),
    choice('offset', '四条示值共同加上同一零偏后，上面两项波动指标', 'unchanged', [{ value: 'increase', label: '都增加同一个零偏' }, { value: 'unchanged', label: '都保持不变' }, { value: 'zero', label: '都变成零' }], '将每条读数减去新的均值，检查偏差本身是否变化。'),
  ],
  'length-report/calibrate': [
    numeric('slope', '示值模型z=aL+b中的a', 1.02), numeric('offset', '示值模型中的b', .2, .0005, 'mm'),
    numeric('length', '均值修正后的长度（保留到0.001 mm或更精细）', 9.8 / 1.02, .0005, 'mm'),
    numeric('residual', '独立点残差：修正长度−参考长度（保留到0.001 mm或更精细）', 10.3 / 1.02 - 10, .0005, 'mm'),
  ],
  'length-report/uncertainty': [
    numeric('repeatU', '修正后长度的重复标准不确定度（保留到0.001 mm或更精细）', repeatU, .0005, 'mm'),
    numeric('combined', 'n=4的合成标准不确定度（计算值或约1–2位有效数字）', Math.hypot(repeatU, .04), .0006, 'mm'),
    numeric('reportedLength', '最终报告中的长度（保留到0.01 mm或更精细）', 9.8 / 1.02, .005, 'mm'),
    numeric('combined16', 'n=16的合成标准不确定度（保留到0.001 mm或更精细）', Math.hypot(repeatU / 2, .04), .0005, 'mm'),
    choice('meaning', '本题合成量可直接称为什么？', 'standard', [{ value: 'error', label: '已经知道的真实误差' }, { value: 'standard', label: '给定假设下的标准不确定度' }, { value: 'coverage', label: '已经确认的95%覆盖半宽' }], '区分标准不确定度、真实误差和覆盖区间需要的附加条件。'),
  ],
  'service-interval/missingness': [
    numeric('observedMean', '仅已见用时的均值（至少3位小数）', 20 / 3, .0005, 'min'),
    numeric('groupEstimate', '按名册组份额汇总的条件估计', 7.5, .0001, 'min'),
    numeric('lower', '按给定耗时范围得到的完整均值下界', 2.5, .0001, 'min'), numeric('upper', '对应上界', 15, .0001, 'min'),
  ],
  'service-interval/split': [
    sequence('training', '训练候选记录ID', ['R1', 'R2', 'R5', 'R6'], false),
    sequence('validation', '未来验证候选记录ID', ['R4', 'R7', 'R8'], false),
    sequence('quarantine', '隔离的历史留出记录ID', ['R3'], false),
    numeric('median', '只用训练候选拟合的排队数中位数', 4), numeric('leakedMedian', '若错误混入全表，得到的排队数中位数', 9),
  ],
  'service-interval/calibration-size': [
    numeric('rank90', '90%目标的秩k', 9), numeric('width90', '90%目标的半宽', 2.4, .0001, 'min'),
    numeric('lower90', '90%区间下端', 5.6, .0001, 'min'), numeric('upper90', '90%区间上端', 10.4, .0001, 'min'),
    choice('finite95', '现有样本下，95%目标的标准构造', 'unbounded', [{ value: 'maximum', label: '直接使用当前最大残差作有限阈值' }, { value: 'unbounded', label: '秩超过样本数，不能给出有限阈值' }], '先计算有限样本秩，再检查这个位置是否存在。'),
    numeric('minimum95', '95%目标允许有限秩的最少独立校准对象数', 19),
  ],
};

for (const assignment of courseAssignments) {
  for (const step of assignment.steps) {
    step.workbook = {
      fields: workbookFields[assignment.id + '/' + step.id],
      evidencePrompt: '写下你的计算、推理、反例检查和适用条件。可以保留公式或伪代码；这部分只记录，不由程序判分。',
    };
  }
}

export function assignmentsForLesson(key) {
  return courseAssignments.flatMap(assignment => assignment.steps.flatMap((step, index) =>
    step.courseId + '/' + step.chapterId === key ? [{ assignment, step, index }] : []));
}

export const assignmentStepHref = step => '#/learn/' + encodeURIComponent(step.courseId) + '/' + encodeURIComponent(step.chapterId);
