import { labDefinitions } from '../labs/index.js';
import { courses, edges, knowledge, subjects } from './index.js';

// 课程领域参考 ACM/IEEE-CS/AAAI CS2023，硬件线路参考 Nand to Tetris。
// 实操主线与完整课程入口分别安排，初学者可以先交付自己的第一个小应用。
export const computerCurriculumSources = [
  { title: 'ACM/IEEE-CS/AAAI CS2023 知识领域', url: 'https://csed.acm.org/knowledge-areas/' },
  { title: 'Nand to Tetris 计算机硬件与软件项目', url: 'https://www.nand2tetris.org/course' },
  { title: 'Arm 加法进位与有符号溢出标志', url: 'https://support.arm.com/documentation/den0042/0100/Unified-Assembly-Language-Instructions/Instruction-set-basics/Status-flags-and-condition-codes?lang=en' },
  { title: 'CMSIS-DSP 定点数类型与饱和运算', url: 'https://arm-software.github.io/CMSIS-DSP/main/group__FIXED.html' },
  { title: 'CS2023 计算机科学核心中的算法策略', url: 'https://csed.acm.org/al-cs-core/' },
  { title: 'MDN 文件系统与命令行', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Environment_setup/Command_line' },
  { title: 'Git 暂存区与工作区', url: 'https://git-scm.com/docs/git-status' },
  { title: 'IEEE 802.3 以太网标准', url: 'https://standards.ieee.org/ieee/802.3/10422/' },
  { title: 'IETF 以太网承载 IPv4（RFC 894）', url: 'https://www.rfc-editor.org/info/rfc894/' },
  { title: 'Direct3D 三角形光栅化规则', url: 'https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules#triangle-rasterization-rules-without-multisampling' },
];

const start = (courseId, chapterId) => ({ courseId, chapterId });
const support = (courseId, chapterId, reason, labId) => ({ courseId, chapterId, reason, ...(labId ? { labId } : {}) });
const bridge = (id, title, concept, explain, task, choices, answer, reveal, target=null) =>
  ({ id, title, concept, explain, task, choices, answer, reveal, target });

const onboarding = [
  bridge('file-extensions', '认出文件与扩展名', '文件名、内容与用途',
    '项目是保存在目录里的文件。把文件连同实际后缀看清，再判断浏览器会怎样打开它。文件浏览器有时会隐藏已知扩展名。',
    '一个文件的完整名字是 index.html.txt。要让浏览器把它当作页面使用，哪一步最合适？',
    ['只刷新浏览器', '检查文件内容是 HTML，再保存为 index.html', '把包含它的目录改名为 html'], 1,
    '最后一个扩展名仍是 .txt。保存时要核对完整文件名，避免编辑器自动补上 .txt。只改后缀不会把其他格式的内容转换为 HTML。'),
  bridge('relative-paths', '在目录里找文件', '当前目录与相对路径',
    '相对路径从当前目录开始。命令行执行前，可以先看当前目录和文件列表。网页中的相对链接则从包含该链接的文件位置解析。',
    '当前在 project/src，数据文件位于 project/data/tasks.json。向上一层再进入 data，应输入哪个相对路径？',
    ['data/tasks.json', '../data/tasks.json', '../src/data/tasks.json'], 1,
    '../ 回到 project，再进入 data。PowerShell 可以先用 Get-Location 确认当前位置，再用 Get-ChildItem 查看目录。不同系统的同类工具名字可能不同。',
    start('cs-computer-use','cs-computer-use-paths')),
];

export const computerModules = [
  {
    id:'foundations', title:'计算机基础', category:'入门', goal:'熟悉键盘、文件和目录，能从正确的位置找到自己的代码。',
    prerequisites:[], courseIds:['cs-computer-use','math-basics'], start:start('cs-computer-use','cs-computer-use-keyboard'), startHref:'#/computer-studio/typing', labId:'terminalFiles', projectId:null,
    bridges:onboarding, support:[],
  },
  {
    id:'discrete', title:'离散数学', category:'数学支撑', goal:'用逻辑、集合、计数和图描述程序必须满足的条件。',
    prerequisites:['foundations'], courseIds:['math-proof','math-discrete','math-combinatorics','math-number-theory'],
    start:start('math-proof','math-proof-implications'), labId:'countingProducts', projectId:null, bridges:[],
    support:[support('math-discrete','discrete-graphs','图的顶点和边将用于可达性、依赖和路线算法。')],
  },
  {
    id:'linear-algebra', title:'线性代数', category:'数学支撑', goal:'用向量和矩阵表达变换与观测关系，求解方程组并代回核对结果。',
    prerequisites:['foundations'], courseIds:['math-geometry','math-linear','math-spectral'],
    start:start('math-geometry','geometry-distance'), labId:'matrix', projectId:null,
    bridges:[bridge('matrix-coordinate', '用矩阵移动图形的比例', '矩阵向量积',
      '用列向量表示坐标时，矩阵第一列描述横轴单位向量如何变换，第二列描述纵轴单位向量如何变换。对角矩阵可以分别缩放两个方向。',
      '矩阵的两个对角元素是 2 和 3，另外两项都是 0。点 (2, 1) 变换后坐标是多少？',
      ['(4, 3)','(4, 2)','(2, 3)'], 0, '第一行计算 2×2+0×1=4，第二行计算 0×2+3×1=3。把这个点放进矩阵实验，能看到横向和纵向独立伸缩。',
      start('math-linear','linear-transform'))],
    support:[
      support('math-basics','relations-equations','计算矩阵乘积或解方程前，可补一元等式。'),
      support('math-linear','linear-system','先辨认唯一解、多解和无解，再观察有限精度下的消元与残差。','gaussianElimination'),
    ],
  },
  {
    id:'calculus', title:'微积分', category:'数学支撑', goal:'用变化率解释更新方向，用累积量解释数值计算和采样。',
    prerequisites:['foundations','linear-algebra'], courseIds:['math-trigonometry','math-calculus','math-multivariable','math-local-approximation'],
    start:start('math-trigonometry','trig-angle'), labId:'derivative', projectId:null,
    bridges:[bridge('local-slope', '从采样值看变化率', '割线与局部变化率',
      '两次读数之间的平均变化率是读数之差除以时间之差。要估计某一时刻的瞬时变化，可以比较它附近更加密集的读数。',
      '缓存占用从第 2 秒的 4 MB 增至第 5 秒的 10 MB。这一段平均每秒增加多少？',
      ['6 MB/s','3 MB/s','2 MB/s'], 2, '用 (10−4)÷(5−2)=2 MB/s。若采样频密，还能发现中间曾有回落，而这段平均值不变。',
      start('math-calculus','derivative'))],
    support:[
      support('math-basics','function-model','读极限和斜率前，可先理解函数输入、输出和图像。','function'),
      support('math-local-approximation','math-local-approximation-quadratic-correction','比较切线与二阶近似，看取点距离如何改变误差。','taylor'),
      support('math-gradient-methods','math-gradient-methods-backtracking','比较固定步长和回溯的实际更新，再用代码复算接受条件。','gradientBacktrack'),
    ],
  },
  {
    id:'probability', title:'概率与统计', category:'数学支撑', goal:'用随机变量、分布和重复试验解释模型预测的不确定性。',
    prerequisites:['calculus'], courseIds:['math-probability','math-random-variables','math-markov'],
    start:start('math-probability','probability-events'), labId:'onlineVariance', projectId:null, bridges:[], support:[],
  },
  {
    id:'programming', title:'编程基础', category:'软件开发', goal:'把规则拆成变量、分支、循环和函数，在命令行读取数据并用测试核对结果。',
    prerequisites:['foundations'], courseIds:['cs-programming','cs-first-records','cs-cli-project','cs-program-design'],
    start:start('cs-programming','programming-variables'), labId:'studyMinutes', projectId:null,
    bridges:[bridge('explicit-conversion', '把输入框读数变成数字', '变量、类型与输入条件',
      '输入框里的 value 是字符串。先验证并转换输入，再做计算。对整数数量要同时约束是否为空、数值范围和整数性质。',
      '数量输入框含文本 3，已有数量变量是数字 2。哪项会得到合计的数字 5？',
      ['直接写 value + 2','检查输入后写 Number(value) + 2','把变量 2 写成字符串再相加'], 1,
      '原表达式会拼出字符串 32。验证并转换后的数字 3 才能与 2 求和。空白不能凭 Number 的结果当成 0 接受。',
      start('cs-programming','programming-variables'))], support:[],
  },
  {
    id:'algorithms', title:'数据结构与算法', category:'软件开发', goal:'跟踪数组、栈、树、哈希索引和图怎样改变状态，比较不同解法的代价。',
    prerequisites:['programming','discrete'], courseIds:['cs-algorithms','cs-sequences','cs-trees','cs-amortized-structures','cs-graphs','cs-graph-algorithms','cs-algorithm-design','cs-structure-verification'],
    start:start('cs-algorithms','algorithms-cost'), labId:'binary', projectId:'schedule',
    bridges:[bridge('queue-or-stack', '按到达顺序处理请求', '队列和栈',
      '队列按先来先服务取出元素。栈先取最后放入的元素。选择时先写清谁该先被处理，再决定怎样存放。',
      '依次收到打印任务 A、B、C。A 完成后 D 才进入，B 尚未开始。下一次应取哪项？',
      ['D','C','B'], 2, 'B 是最早仍在等待的任务。此时队列是 B、C、D。若误用栈，刚到的 D 会被提前。',
      start('cs-sequences','cs-sequences-6')),
      bridge('priority-with-arrival-order', '同优先级按到达顺序排队', '优先队列',
        '每次从等待的任务中取优先级数字最小的一项。数字相同就让先到的任务先出队。',
        'A、B、C 依次到达，优先级数字分别为 3、1、1。没有新任务加入时，出队顺序是什么？',
        ['A、B、C','B、C、A','C、B、A'], 1, 'B 和 C 的优先级数字都为 1，比 A 的 3 小。B 比 C 先到，所以先处理 B。',
        start('cs-trees','cs-trees-5'))],
    support:[support('math-discrete','discrete-graphs','图是树结构、依赖图和路径搜索的共同表示。')],
  },
  {
    id:'hardware', title:'数字电路与计算机组成', category:'硬件与系统', goal:'从二进制、门电路到寄存器和指令，观察软件怎样变成处理器动作。',
    prerequisites:['programming'], courseIds:['cs-digital','cs-machine-numbers','cs-architecture'],
    start:start('cs-digital','digital-binary'), labId:'gates', projectId:null,
    bridges:[bridge('one-bit-carry', '看见一位相加如何产生进位', '半加器',
      '两位输入相加时，和位表示结果的低位，进位表示结果的高位。输入不同时和位为 1，两位都为 1 时才产生进位。',
      '输入 A=1、B=1 时，和位 S 与进位 C 分别是什么？',
      ['S=0，C=1','S=1，C=1','S=1，C=0'], 0, '1+1=10₂。把两位输出按 C、S 的顺序读，就得到 10₂。多位相加还要接收低位传来的进位。',
      start('cs-digital','digital-adder'))],
    support:[
      support('physics-circuits','circuit-ohm','先看电阻改变时的电流，再理解门输入和电气量。','circuit'),
      support('physics-circuits','circuit-measurement','理解仪表接入带来的读数变化，用来观察数字电路前端。'),
    ],
  },
  {
    id:'systems', title:'操作系统与内存', category:'硬件与系统', goal:'追踪程序运行时的调用、任务调度、地址转换与缺页处理。',
    prerequisites:['hardware'], courseIds:['cs-systems','cs-memory','cs-os','cs-io-systems'],
    start:start('cs-systems','systems-process'), labId:'virtualMemoryTrace', projectId:null, bridges:[],
    support:[
      support('cs-os','cs-os-cpu-scheduling','按事件回放课堂例题，核对首次响应、就绪等待和周转时间。','scheduler'),
      support('cs-os','cs-os-process-thread-states','回放线程请求设备、阻塞、唤醒和重新获得 CPU 的过程。','scheduler'),
      support('cs-io-systems','cs-io-systems-dma-and-durable-completion','区分设备完成、缓存写入与数据持久化，再检查中断恢复。','reportSave'),
    ],
  },
  {
    id:'networks', title:'计算机网络', category:'硬件与系统', goal:'从一跳的成帧和交换追踪到端到端寻址、重传与拥塞。',
    prerequisites:['systems'], courseIds:['cs-protocols','cs-local-networks','cs-address-routing','cs-network-performance','cs-packet-delivery'],
    start:start('cs-protocols','network-layers'), labId:'switchLearning', projectId:null, bridges:[],
    support:[
      support('cs-protocols','network-dns-cutover','比较直接切换与提前降 TTL，找两台解析器首次取得新地址的时刻。','dnsCache'),
      support('cs-packet-delivery','cs-packet-delivery-hop-by-hop','逐跳对照目的地址、最长前缀和剩余 TTL，再解释断链或无路由。','packetRoute'),
      support('physics-ac-circuits','physics-ac-circuits-series-impedance','先理解电路阻抗如何随频率变化，再将阻抗与线路负载联系起来。','lineReflection'),
      support('physics-transmission-lines','physics-transmission-lines-reflection-and-load','硬件通信方向选读。用电缆反射解释传感器信号失真。','lineReflection'),
      support('physics-transmission-lines','physics-transmission-lines-pulse-timing','物理层选读。比较远端首次到达与近端首个回波的时间。','cableEcho'),
    ],
  },
  {
    id:'embedded', title:'嵌入式与传感器', category:'硬件与系统', goal:'把真实电压读数变成有采样频率、单位和存储规则的观测记录。',
    prerequisites:['hardware','systems'], courseIds:['cs-embedded','cs-embedded-interfaces'],
    start:start('cs-embedded','cs-embedded-signals-and-gpio'), labId:'embeddedSampling', projectId:null, bridges:[],
    support:[
      support('physics-measurement','physics-measurement-dimensions-and-units','读传感器前先明确物理单位。'),
      support('physics-measurement','physics-measurement-resolution-and-rounding','区分显示位数和可分辨变化。'),
      support('physics-measurement','physics-measurement-calibration','用两个已知参照修正传感器的比例和偏移。','twoPointCalibration'),
      support('physics-circuits','physics-circuits-transfer','从电容充电曲线理解采样前端的延迟与滤波。','rc'),
      support('math-differential','ode-separation','把输入强度设为 0，比较不同衰减系数下电容电压降到初值一半需要多久。','integratingFactor'),
      support('physics-transmission-lines','physics-transmission-lines-matching-and-power','接收前端选读。比较端接的反射、可用电压和功率。','quarterWaveMatch'),
      support('physics-transmission-lines','physics-transmission-lines-sensor-cable-check','采集前端选读。分别验收源端回波和远端可检测的电压。','cableEcho'),
    ],
  },
  {
    id:'data', title:'数据库与数据处理', category:'软件开发', goal:'为记录选好标识和校验约定，再用查询、事务和版本追踪维护业务约束。',
    prerequisites:['programming'], courseIds:['cs-data','cs-database','cs-db-internals','cs-db-batch-delivery'],
    start:start('cs-data','data-structures'), labId:'transactionReplay', projectId:'dashboard', bridges:[],
    support:[
      support('cs-database','database-query','直接运行 SQLite 查询，逐行核对筛选、左连接和分组的结果。','sqlWorkbench'),
      support('cs-db-internals','cs-db-internals-index-selectivity','用读页模型比较索引与扫描的估算成本，再核对返回记录是否一致。','queryPlan'),
      support('cs-db-batch-delivery','cs-db-batch-delivery-savepoint','用真实 SQLite 比较保留通过项和整批回滚，再核对库存与回执。','batchSavepoint'),
    ],
  },
  {
    id:'development', title:'网页、接口与应用开发', category:'软件开发', goal:'从静态页面、事件和状态接到请求接口，完成一项真正可用的功能。',
    prerequisites:['programming','data'], courseIds:['cs-web','cs-hci','cs-hci-evaluation','cs-software-design'],
    start:start('cs-web','web-structure'), labId:'stateWorkflow', projectId:'learning-web',
    bridges:[
      bridge('html-css-js', '把网页的三部分分清', '语义、样式和状态',
        'HTML 描述标题、列表和按钮，CSS 处理布局与反馈样式，JavaScript 在操作后更新数据与界面。',
        '点一下任务的复选框，完成数应从 2 变成 3。哪部分负责计算并更新显示？',
        ['CSS 的颜色规则','HTML 的标题层级','JavaScript 的事件处理函数'], 2,
        '复选框本身能显示选中状态，但汇总值需要从任务数据计算。把数据更新和统一渲染分开，能减少漏更新。',
        start('cs-web','web-state')),
      bridge('compact-primary-task', '让小屏也能完成播放任务', '响应式布局与任务验收',
        '小屏布局应让输入和关键操作可直接触达。宽布局中的多栏可改为纵向顺序，成功条件仍然是找到输入、运行和读取反馈。缩到很小的字体会增加阅读和触控困难。',
        '一个宽 320 像素的窗口中，播放器超出屏幕并遮住暂停按钮。应先修哪一处？',
        ['将所有正文缩小到 9 像素','使控件换行并验证可以触屏或键盘暂停','隐藏暂停和步骤读数'], 1,
        '让关键动作稳定可达比维持一行更重要。缩放后用手机宽度、触屏和键盘重新走一遍播放与暂停。',
        start('cs-hci','cs-hci-readable-layout')),
      bridge('input-consistency', '让触屏和键盘改变同一状态', '语义控件与事件',
        '同一个播放功能可以有多种输入方式，但应落到同一个状态更新。原生按钮支持触屏点击、鼠标点击和键盘激活，可以共用一个事件流程。状态变化后，要能用文字读出正在播放或已暂停。',
        '播放器会响应鼠标点击，键盘按 Tab 却定位不到播放控件。哪项修正最直接？',
        ['把播放功能迁移到语义按钮并验证焦点和激活','仅加鼠标悬停变色','去掉所有播放提示'], 0,
        '按钮有明确可访问名称，也能自然进入焦点顺序。修正后用键盘走完整流程并确认播放状态有反馈。',
        start('cs-hci','cs-hci-keyboard-semantics')),
      bridge('http-contract', '让界面读懂接口结果', '异步、请求和状态码',
        '页面发送请求后应提供等待、成功与失败反馈。HTTP 成功或失败的状态与业务字段各自有含义，接口约定会说明两者。',
        '当用户保存任务时，服务返回 400 并说明标题为空，界面应怎样做？',
        ['保留输入，标明标题需填写，允许再次保存','把任务标成保存成功','清空表单，继续等待服务器'], 0,
        '400 表示请求有问题。保留输入能让用户只修正错误字段。成功反馈应在接口确认后才出现。',
        start('cs-protocols','network-http')),
    ],
    support:[support('cs-protocols','network-http','入门项目可只补请求、响应和常见状态码，再回到接口实现。')],
  },
  {
    id:'deployment', title:'后端接口与应用部署', category:'工程实践', goal:'实现请求、持久化和测试闭环，将可验证的应用发布给真实使用者。',
    prerequisites:['development'], courseIds:['cs-api-delivery','cs-progressive-apps'],
    start:start('cs-api-delivery','cs-api-delivery-contract'), labId:'retry', projectId:'learning-web', bridges:[],
    support:[support('cs-protocols','network-http','认识常用方法与响应状态后，再定义服务的接口。')],
  },
  {
    id:'engineering', title:'测试、Git 与工程交付', category:'工程实践', goal:'把需求、回归证据和发布流程留给下一个能接手的人。',
    prerequisites:['development'], advancedPrerequisites:['algorithms','systems-advanced'], courseIds:['cs-engineering'],
    start:start('cs-engineering','testing-cases'), labId:'gitMerge', projectId:'learning-web',
    bridges:[
      bridge('stage-and-review', '看清这次提交会包含什么', '工作区、暂存区与提交',
        '先用 git status 看变更，再核对暂存区。普通 git commit 记录已暂存的文件版本。测试通过后，将同一组意图完整提交。',
        'main.js 修改后已暂存，README.md 修改后尚未暂存。这时执行普通 git commit 会包含哪项？',
        ['两者都包含','只包含 main.js 已暂存的版本','只包含 README.md'], 1,
        '提交来自暂存区。可用 git diff --cached 核对下一次要提交的具体改动。若暂存后又改了一次文件，需要再次核对是否要暂存新版本。',
        start('cs-engineering','testing-version')),
      bridge('release-from-scratch', '从新目录走一遍发布验收', '可复现交付',
        '先写 README 的启动和检查步骤，再检查正常输入、边界输入和失败反馈。静态网页应在发布地址或等效本地子路径下走一遍。',
        '电脑上用文件资源管理器打开正常，项目发布后却找不到图片。哪个检查最有帮助？',
        ['核对线上请求地址、相对路径、文件名大小写与已提交文件','增大图片宽度','把说明书放到图片目录'], 0,
        '不同发布环境的地址和文件名约定可能不同。先从浏览器查看实际请求，再核对发布目录里是否存在对应文件。',
        start('cs-engineering','testing-reproduction')),
    ], support:[
      support('cs-engineering','testing-branch-merge','沿提交图找到共同祖先，处理同一文件的分歧。','gitMerge'),
      support('cs-engineering','testing-merge-verification','比较每个分支通过与合并配置通过的条件，保留可复核的发布证据。'),
    ],
  },
  {
    id:'graphics', title:'计算机图形学', category:'进阶方向', goal:'从点和矩阵走进投影与像素，把几何运算接到可见画面。',
    prerequisites:['linear-algebra','development'], advancedPrerequisites:['systems-advanced'], courseIds:['cs-graphics','cs-image-processing','cs-texture-mapping','cs-graphics-evaluation','cs-image-verification'],
    start:start('cs-graphics','cs-graphics-coordinate-spaces'), labId:'affine2D', projectId:'image-tool',
    bridges:[bridge('sampling-and-drawing','分清数据时间与绘制帧','采样时间与画面更新',
      '采样设备提供带时刻的读数。浏览器绘制帧数取决于页面刷新和负载，不能把每次重绘当成收到一条数据。逐帧演示可以按读数的时刻推进，并在再次绘制时显示同一读数。',
      '传感器每秒产生 20 条读数，浏览器每秒重绘 60 帧。一秒内新增了多少条测量记录？',
      ['60 条','80 条','20 条'], 2,
      '测量数量由采样频率决定。浏览器可把已有读数显示多次，但重画不增加测量记录。保存数据时保留实际采样时间。',
      start('cs-embedded','cs-embedded-timer-period'))],
    support:[
      support('math-linear','linear-transform','补矩阵如何作用于坐标，再追踪顶点的变换。','matrix'),
      support('cs-graphics','cs-graphics-near-clipping','在相机空间求出近面的交点，再把保留的面片投到屏幕。','nearClipping'),
      support('cs-graphics','cs-graphics-depth-and-color','从二维覆盖进到逐像素比较深度，核对两张三角面怎样遮挡。','depthBuffer'),
      support('cs-texture-mapping','cs-texture-mapping-perspective-interpolation','固定屏幕探针，用顶点的裁剪空间 w 复算透视纹理坐标。','perspectiveUv'),
      support('cs-graphics','cs-graphics-diffuse-lighting','转动平面和光源，用点积解释像素颜色并下载离线实作。','diffuseLighting'),
      support('cs-image-verification','cs-image-verification-separable-border','从真实窗口读数核对权重与复制边界，再用代码复验图框与内部。','imageConvolution'),
    ],
  },
  {
    id:'systems-advanced', title:'并发、存储与分布式', category:'进阶方向', goal:'核对并发等待与并行任务的性能变化，复现冲突、断电或重试时的一致性处理。',
    prerequisites:['systems','networks','data'], courseIds:['cs-file-systems','cs-durable-storage','cs-concurrent','cs-parallel','cs-distributed'],
    start:start('cs-file-systems','cs-file-systems-disk-layout'), labId:'reportSave', projectId:null, bridges:[],
    support:[
      support('cs-file-systems','cs-file-systems-cache-and-flush','比较覆盖与临时文件替换，逐步核对采集报告在中断后的可恢复版本。','reportSave'),
      support('cs-durable-storage','cs-durable-storage-valid-prefix','逐步核对应用日志的提交、截断和同编号重试，再用代码复算已恢复状态。','journalCommit'),
      support('cs-concurrent','cs-concurrent-bounded-buffer','复核线程在唤醒并重新持锁后，怎样检查缓冲区中的数据与空位。','boundedBuffer'),
      support('cs-parallel','cs-parallel-worker-utilization','沿归约树核对数值，再比较同一输入在不同工人数下的空闲槽。','parallelReduction'),
      support('cs-distributed','cs-distributed-read-guarantees','对照两台副本的应用进度，比较读己之写和单调读。','replicaRead'),
    ],
  },
  {
    id:'theory', title:'程序语言、编译与计算理论', category:'进阶方向', goal:'逐步把源码转成指令，再从程序语义走到语言表达能力、可判定性和复杂度。',
    prerequisites:['algorithms','hardware'], courseIds:['cs-compilers','cs-language-types','cs-computability','cs-complexity','cs-information-coding'],
    start:start('cs-compilers','cs-compilers-1'), labId:'compilerTrace', projectId:null, bridges:[],
    support:[
      support('math-discrete','discrete-graphs','把状态、转移和可达性放到同一张图上。'),
      support('cs-language-types','cs-language-types-type-and-runtime-errors','沿语法树复核静态规则、运行分支和除零诊断。','expressionTrace'),
      support('cs-computability','cs-computability-finite-state','用余数自动机观察每次读入如何改变状态。','remainderMachine'),
    ],
  },
  {
    id:'scientific-computing', title:'数值计算与科学计算', category:'进阶方向', goal:'用浮点、正交分解、步长选择和独立证据检验数值计算。',
    prerequisites:['calculus','discrete','hardware'], courseIds:['math-real-analysis','math-numerical','math-numerical-linear','math-optimization','math-qr-calibration','math-gradient-methods','cs-floating-point'],
    start:start('math-real-analysis','math-real-analysis-real-completeness'), labId:'floatRounding', projectId:null, bridges:[],
    support:[
      support('math-multivariable','math-multivariable-gradient-direction','计算优化方向时先理解某点梯度。','surfaceGradient'),
      support('math-numerical','math-numerical-transfer','用不同节点和取样范围复查数值误差。','nodeInterpolation'),
      support('math-numerical-linear','math-numerical-linear-pivoted-elimination','比较同组方程的两种主元策略，用原方程的残差核对有限精度结果。','gaussianElimination'),
      support('math-qr-calibration','math-qr-calibration-design-and-residual','从实际标定记录构建设计矩阵，观察拟合残差并保留独立测点。','leastSquares'),
      support('math-gradient-methods','math-gradient-methods-curvature-and-step','从等高线认识下降方向，再用两方向曲率复算步长。','surfaceGradient'),
      support('math-gradient-methods','math-gradient-methods-backtracking','固定起点比较预期降幅、实际目标和被拒步长。','gradientBacktrack'),
    ],
  },
  {
    id:'data-engineering', title:'数据工程与可复现管道', category:'进阶方向', goal:'从采集和质量记录进入清洗、特征转换与可复现管道。',
    prerequisites:['data','probability'],
    courseIds:['data-quality','data-collection','data-exploration','data-pipeline','data-cohort-metrics','data-features'],
    start:start('data-quality','observation-unit'), labId:null, projectId:'dashboard', bridges:[],
    support:[
      support('cs-db-internals','cs-db-internals-read-snapshots','同一批数据要按可复查的提交版本读取，再保存输入和转换规则。','transactionReplay'),
      support('data-cohort-metrics','data-cohort-metrics-membership-grain','用 SQLite 核对重复标签、未分组和按人计量的报表。','sqlWorkbench'),
    ],
  },
  {
    id:'ai', title:'人工智能与机器学习', category:'进阶方向', goal:'用搜索、规则或学习模型求解问题，复查上线前的预测与上线后的误差。',
    prerequisites:['algorithms','data-engineering'],
    courseIds:['cs-ai-foundations','cs-knowledge-reasoning','data-inference','data-statistical-models','data-regression',
      'data-logistic','data-classification','data-model-training','data-dimension','data-neural','data-evaluation',
      'data-validation','data-training-reproduction','data-clustering','data-prediction-intervals','data-model-explanation','data-model-monitoring'],
    start:start('cs-ai-foundations','cs-ai-foundations-state-space'), labId:'ruleInference', projectId:null, bridges:[],
    support:[
      support('math-proof','math-proof-implications','用蕴含与反例核对规则的方向。'),
      support('math-probability','probability-conditional','比较预测概率和分组表现时，先区分两种条件事件。'),
      support('data-bayesian-inference','data-bayesian-inference-hypotheses-and-odds','用贝叶斯更新说明证据的强弱，再比较概率判断和规则判定。'),
      support('data-missing-inference','data-missing-inference-missingness-mechanism','比较设备漏报前后的均值，检验按设备分组能否减小估计偏差。','missingMechanism'),
      support('data-missing-inference','data-missing-inference-missingness-audit','先比较缺失记录的来源，再判断独立验证是否真的覆盖上线对象。'),
      support('data-model-monitoring','data-model-monitoring-visible-labels','固定第几步，查看已到标签、待到标签和当前可解释的误差。','residualMonitor'),
      support('data-training-reproduction','data-training-reproduction-locked-holdout','锁定验证选出的学习率和变换，复算分组留出的原单位误差。','groupedValidation'),
    ],
  },
  {
    id:'security', title:'安全、隐私与专业实践', category:'工程实践', goal:'设计输入验证、数据许可与可访问性检查，评估应用对使用者的影响。',
    prerequisites:['development'], courseIds:['cs-security','cs-professional-practice'],
    start:start('cs-security','security-input'), labId:null, projectId:null, bridges:[], support:[],
  },
  {
    id:'research', title:'研究设计与实验复现', category:'进阶方向', goal:'提出可检验的技术主张，交付有基线、对照、原始数据与复现说明的实验。',
    prerequisites:['algorithms','engineering','probability'], courseIds:['cs-research-methods'],
    start:start('cs-research-methods','cs-research-methods-question'), labId:'searchBenchmark', projectId:null, bridges:[], support:[],
  },
];

export const computerModuleById = new Map(computerModules.map(module => [module.id, module]));
export const moduleById = computerModuleById;
export const computerPrimaryPath = ['foundations','programming','data','development','deployment','engineering'];
export const computerCourseIds = new Set(computerModules.flatMap(module => module.courseIds).filter(id => id.startsWith('cs-')));
export const computerSupportCourseIds = new Set(computerModules.flatMap(module => [
  ...module.courseIds.filter(id => !computerCourseIds.has(id)),
  ...module.support.map(entry => entry.courseId).filter(id => !computerCourseIds.has(id)),
]));
export { computerProjectIds } from './computer-project-ids.js';

function requiredKnowledgeIds() {
  const moduleCourseIds = new Set(computerModules.flatMap(module => module.courseIds));
  const visibleChapterIds = new Set(computerModules.flatMap(module => module.support.map(entry => entry.chapterId)));
  for (const course of courses) {
    if (!moduleCourseIds.has(course.id)) continue;
    for (const chapter of course.chapters) visibleChapterIds.add(chapter.id);
  }
  const byId = new Map(knowledge.map(node => [node.id, node]));
  const pending = knowledge.filter(node => visibleChapterIds.has(node.chapterId));
  const result = new Set();
  while (pending.length) {
    const node = pending.pop();
    if (result.has(node.id)) continue;
    result.add(node.id);
    for (const id of node.prerequisites || []) {
      const prior = byId.get(id);
      if (!prior || result.has(id)) continue;
      if (node.subject === 'physics' && prior.subject === 'physics' && !computerSupportCourseIds.has(prior.courseId)) continue;
      pending.push(prior);
    }
  }
  return result;
}

// The computer graph retains declared hardware foundations and their relevant prerequisites.
export const computerKnowledgeIds = requiredKnowledgeIds();
export const computerGraphNodes = knowledge.filter(node => computerKnowledgeIds.has(node.id));
export const computerChapterIds = new Set(computerGraphNodes.map(node => node.chapterId));
export const computerCurriculumCourseIds = new Set(computerGraphNodes.map(node => node.courseId));
export const computerGraphEdges = edges.filter(edge => computerKnowledgeIds.has(edge.from) && computerKnowledgeIds.has(edge.to));
export const computerGraphCourses = courses.filter(course => computerCurriculumCourseIds.has(course.id))
  .map(course => ({ ...course, chapters: course.chapters.filter(chapter => computerChapterIds.has(chapter.id)) }));
const scopeTitles = { cs: '计算机课程', math: '数学基础', physics: '电路与测量', data: '数据与模型' };
export const computerGraphSubjects = subjects.filter(subject => computerGraphNodes.some(node => node.subject === subject.id))
  .map(subject => ({ ...subject, title: scopeTitles[subject.id] }));

const courseById = new Map(courses.map(course => [course.id, course]));
export const computerLabIds = new Set([
  ...Object.entries(labDefinitions).filter(([, definition]) => definition.subject === 'cs').map(([id]) => id),
  ...computerModules.flatMap(module => module.courseIds).flatMap(id => courseById.get(id).chapters.map(chapter => chapter.simulation)).filter(Boolean),
  ...computerModules.flatMap(module => [module.labId, ...module.support.map(entry => entry.labId)]).filter(Boolean),
  // Extensions tied to scoped chapters, beyond the primary simulation for each lesson.
  'projection', 'functionProjection', 'selection', 'abtest', 'sequentialLooks', 'bayesianUpdate',
]);
