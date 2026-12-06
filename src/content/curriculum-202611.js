import { questionContexts } from './curriculum-nov-contexts.js';
import { chapterEnrichment } from './curriculum-nov-depth.js';
import { transferPairs } from './curriculum-nov-transfers.js';
const definitions = [
  {
    "id": "math-complex",
    "subject": "math",
    "title": "复数与级数",
    "pre": "math-trigonometry",
    "topics": [
      [
        "复数坐标",
        "复数实部与虚部是两个独立坐标",
        "z=a+bi",
        "3+4i的模",
        "5",
        "模由勾股定理得到，不是实虚部之和"
      ],
      [
        "复数乘法",
        "乘法同时改变模与方向",
        "i²=−1",
        "计算(1+i)(1−i)",
        "2",
        "展开后交叉项抵消，−i²=1"
      ],
      [
        "共轭除法",
        "分母乘共轭可化为实数",
        "z共轭=a−bi",
        "计算1/(1+i)的实部",
        "0.5",
        "分子分母同乘1−i，再除以2"
      ],
      [
        "几何级数",
        "部分和能通过错位相减推出",
        "Sₙ=(1−rⁿ)/(1−r)",
        "1+1/2+1/4的和",
        "1.75",
        "有限求和不能直接用无限和2"
      ],
      [
        "收敛边界",
        "项趋零是收敛必要条件而非充分条件",
        "|r|<1时Σrⁿ=1/(1−r)；项趋零不是充分条件",
        "级数Σ1/2ⁿ从n=0开始的和",
        "2",
        "公比绝对值小于1才可使用无限几何和"
      ],
      [
        "截断误差",
        "正项几何尾和给出近似误差",
        "Rₙ=rⁿ/(1−r)",
        "保留1与1/2后距离无限和2的差",
        "0.5",
        "误差来自遗漏的全部项，不只是第一遗漏项"
      ]
    ]
  },
  {
    "id": "math-optimization",
    "subject": "math",
    "title": "优化与约束建模",
    "pre": "math-linear",
    "topics": [
      [
        "目标与变量",
        "优化前须写明决策量与单位",
        "max cᵀx",
        "每件利润3元生产4件的利润",
        "12",
        "利润系数乘数量，成本约束另列"
      ],
      [
        "可行区域",
        "所有约束必须同时满足",
        "x+y≤10",
        "x=4时y最大非负值",
        "6",
        "可行解是半平面的交集"
      ],
      [
        "顶点比较",
        "线性目标在有界多边形上可在顶点取最优",
        "max 2x+y",
        "约束x+y≤6且x≤4时最大2x+y",
        "10",
        "比较(0,0)、(4,0)、(4,2)、(0,6)"
      ],
      [
        "平方损失",
        "平方误差惩罚正负偏差而不抵消",
        "L=Σ(y−a)²",
        "观测2与4用常数3预测的损失",
        "2",
        "两个残差−1与1平方后相加"
      ],
      [
        "最小二乘",
        "常数模型的平方损失在均值处最小",
        "a=Σy/n",
        "观测2、4、9的最优常数",
        "5",
        "对损失求导得到2na−2Σy=0"
      ],
      [
        "敏感性分析",
        "最优值依赖约束条件，变化后必须重查",
        "max 3x; x≤b",
        "容量b从4增至5增加的最优利润",
        "3",
        "单位资源边际价值只在当前约束结构有效"
      ]
    ]
  },
  {
    "id": "cs-sequences",
    "subject": "cs",
    "title": "线性数据结构",
    "pre": "cs-algorithms",
    "topics": [
      [
        "数组寻址",
        "连续等宽元素用偏移量定位",
        "addr=base+i×w",
        "基址100、宽4、下标3的地址",
        "112",
        "下标从0开始，地址单位为字节"
      ],
      [
        "动态数组",
        "扩容复制的单次代价与均摊代价不同",
        "容量按2倍增长",
        "容量4已满再追加后新容量",
        "8",
        "扩容会复制旧元素，不能宣称每次都常数时间"
      ],
      [
        "单链表",
        "链表通过后继引用组织节点",
        "next[p]=q",
        "A→B→C删除B后A后继处节点数",
        "1",
        "将A.next改为C，不能只丢弃局部变量B"
      ],
      [
        "双向链表",
        "删除节点要同时维护两个方向",
        "p.next=n; n.prev=p",
        "三个节点中删除中间节点后剩余节点数",
        "2",
        "头尾和单节点情况需要单独处理"
      ],
      [
        "栈与括号",
        "后进先出匹配最近未闭合括号",
        "push与pop",
        "依次压入2、5再弹出所得数",
        "5",
        "栈顶决定弹出顺序，空栈不能弹出"
      ],
      [
        "队列与环缓冲",
        "队列先进先出，模运算复用空间",
        "next=(tail+1)%C",
        "容量5、tail=4的下一个位置",
        "0",
        "回到0不意味着队列为空，需额外状态"
      ]
    ]
  },
  {
    "id": "cs-trees",
    "subject": "cs",
    "title": "树、堆与索引",
    "pre": "cs-sequences",
    "topics": [
      [
        "树的结构",
        "树用父子关系表达层级",
        "树边数=n−1",
        "7个节点的树有几条边",
        "6",
        "结论要求连通且无环"
      ],
      [
        "二叉搜索树",
        "左子树键小于根而右子树键较大",
        "左<根<右",
        "依次插入4、2、6后根的右孩子",
        "6",
        "搜索代价由高度决定，最坏可退化成链"
      ],
      [
        "树的遍历",
        "中序遍历先左再根再右",
        "inorder(L),root,inorder(R)",
        "根4左2右6中序遍历的第二个值",
        "4",
        "遍历顺序不是物理存储顺序"
      ],
      [
        "堆的上浮",
        "最小堆父键不大于子键",
        "parent(i)=floor((i−1)/2)",
        "数组下标5的父下标",
        "2",
        "堆只保证父子偏序，不保证整体排序"
      ],
      [
        "优先队列",
        "每次取当前优先级最高的元素。用最小键表示优先时，可以取出两个最小项，合并它们的权重并把新项放回。这是霍夫曼编码构树时的操作顺序",
        "min键优先",
        "任务优先键8、3、5的首次取出键",
        "3",
        "相同键的稳定顺序需要额外约定"
      ],
      [
        "索引选择",
        "索引减少检索却增加写入维护",
        "总成本=读成本+维护成本",
        "10次查询各省4步但维护花6步净省多少",
        "34",
        "40减6；要按工作负载比较而非只看单次查询"
      ]
    ]
  },
  {
    "id": "cs-graphs",
    "subject": "cs",
    "title": "图结构与路径算法",
    "pre": "cs-trees",
    "topics": [
      [
        "邻接表示",
        "邻接表只存实际相连关系",
        "无向边存两次",
        "无向图3条边的邻接条目数",
        "6",
        "自环和多重边需先约定表示"
      ],
      [
        "广度搜索",
        "队列按层推进无权最短路径",
        "dist[v]=dist[u]+1",
        "起点距离0经3条边到终点距离",
        "3",
        "入队时标记避免重复扩展"
      ],
      [
        "深度搜索",
        "递归栈保存当前探索路径",
        "访问→递归→回退",
        "链A-B-C从A深入需经过几条边到C",
        "2",
        "深度搜索首次路径不保证边数最少"
      ],
      [
        "拓扑排序",
        "零入度节点可以先执行",
        "移除节点并减少后继入度",
        "A→B→C中C初始入度",
        "1",
        "无法移完所有节点说明存在有向环"
      ],
      [
        "非负最短路",
        "Dijkstra固定当前最小暂定距离",
        "d[v]=min(d[v],d[u]+w)",
        "A-B为2、B-C为3、A-C为8的最短距离",
        "5",
        "非负权是贪心正确性的关键条件"
      ],
      [
        "连通与并查集",
        "集合代表元判断节点是否连通",
        "union与find",
        "5个孤点执行两次连接不同分量后分量数",
        "3",
        "已连通节点再次合并不会减少分量"
      ]
    ]
  },
  {
    "id": "cs-architecture",
    "subject": "cs",
    "title": "指令与处理器",
    "pre": "cs-digital",
    "topics": [
      [
        "指令字段",
        "操作码规定动作，操作数规定对象",
        "指令=操作码+操作数",
        "8位指令中操作码3位剩余操作数位数",
        "5",
        "字段位数预算必须覆盖整个字长"
      ],
      [
        "程序计数器",
        "PC标识下一条要取的指令",
        "PC←PC+指令长度",
        "PC=100、定长4字节执行后PC",
        "104",
        "分支会覆盖顺序递增结果"
      ],
      [
        "算术逻辑单元",
        "运算以固定字长解释结果",
        "无符号模2ⁿ",
        "4位无符号回绕计算14+3",
        "1",
        "数学结果17保留低4位得到1"
      ],
      [
        "条件分支",
        "标志与条件共同决定控制流",
        "if zero then jump",
        "计数器3每轮减1至0共执行几轮",
        "3",
        "必须明确先判断还是先执行"
      ],
      [
        "流水线",
        "重叠阶段提高吞吐但存在相关",
        "理想周期=k+n−1",
        "5级流水线执行4条独立指令的周期",
        "8",
        "理想式忽略停顿与分支冲刷"
      ],
      [
        "性能度量",
        "运行时间由指令数、周期和频率共同决定",
        "t=IC×CPI/f",
        "100条指令CPI=2频率100Hz耗时秒",
        "2",
        "提高频率不能自动抵消指令数增加"
      ]
    ]
  },
  {
    "id": "cs-memory",
    "subject": "cs",
    "title": "内存、分页与局部性",
    "pre": "cs-architecture",
    "topics": [
      [
        "地址空间",
        "虚拟地址由进程解释，不等于物理位置",
        "地址=页号×页大小+偏移",
        "页大小16地址35的页内偏移",
        "3",
        "35=2×16+3，页号与偏移不同"
      ],
      [
        "页表映射",
        "页表把虚页转换为物理帧",
        "物理地址=帧号×页大小+偏移",
        "页大小16、帧号5、偏移3的物理地址",
        "83",
        "页表只替换页号对应的帧号，不能同时改变页内偏移"
      ],
      [
        "缺页处理",
        "快表（TLB）缓存地址转换。快表查无对应项时读取页表。合法且驻留的页面可回填转换后继续访问。合法且未驻留的页面需要装入并重试原访问",
        "缺页≠非法地址",
        "4次访问中首次页A和页B各缺页一次的缺页数",
        "2",
        "页仍在内存时再次访问不会必然缺页"
      ],
      [
        "局部性",
        "时间与空间局部性分别来自重复与相邻访问",
        "命中率=命中/访问",
        "10次访问中8次命中的命中率百分数",
        "80",
        "较高命中率仍须考虑未命中代价"
      ],
      [
        "平均访问时间",
        "命中与未命中代价按概率加权",
        "E=t_hit+p_miss×penalty",
        "命中1ns、缺失率0.1、额外20ns的平均ns",
        "3",
        "额外惩罚不能重复计入命中时间"
      ],
      [
        "隔离与权限",
        "映射和权限共同限制可访问数据",
        "允许=存在映射且权限匹配",
        "3个页面中2个只读1个可写，可写页数",
        "1",
        "地址能读取不等于能写入，也不保证跨进程相同"
      ]
    ]
  },
  {
    "id": "cs-compilers",
    "subject": "cs",
    "title": "从源码到执行",
    "pre": "cs-programming",
    "topics": [
      [
        "词法单元",
        "词法分析把字符流分成有类型的记号。用课内推演比较 2+12 与 2 + 12，核对每个记号的类型和在原文的位置",
        "标识符、数字、运算符",
        "表达式x+12包含几个记号",
        "3",
        "12是一个数字记号而非两个"
      ],
      [
        "语法树",
        "语法分析按优先级组织表达式。比较 2+3*4 与 (2+3)*4 的树，找出两棵树的根和首先计算的子树",
        "乘法优先于加法",
        "表达式2+3×4的值",
        "14",
        "语法树结构决定运算顺序"
      ],
      [
        "类型检查",
        "类型约束在执行前发现不相容操作",
        "操作类型必须满足约定",
        "长度为3的数组合法非负下标数量",
        "3",
        "类型合法不自动保证运行时下标合法"
      ],
      [
        "中间表示",
        "三地址形式用临时变量保存中间结果。栈指令可按语法树的后序输出，先压入左、右子树的值，再执行当前节点的运算。逐步追踪栈顶的值，核对减法和除法的两个操作数的位置",
        "t=a op b",
        "计算(a+b)×(c+d)需要几次二元运算",
        "3",
        "两个加法和一个乘法，临时变量不增加算术次数"
      ],
      [
        "常量折叠",
        "常量折叠在编译时对确定且无副作用的子树求值。先回放 2+3*4，记录被折叠的子树，再比较折叠前后的指令条数和输出",
        "3×4→12",
        "表达式x+3×4中的常量乘积",
        "12",
        "不能随意把依赖运行时输入的项折叠"
      ],
      [
        "语义保持",
        "优化前后在约定输入上保持可观察行为。为优先级和括号各写一组可复算的测试，再选一条格式错误的输入，核对诊断停在正确阶段",
        "等价需考虑溢出与副作用",
        "无副作用整数式x×1在x=7时结果",
        "7",
        "数学等价式在浮点异常或副作用条件下需重查"
      ]
    ]
  },
  {
    "id": "physics-statics",
    "subject": "physics",
    "title": "静力平衡与碰撞",
    "pre": "physics-motion",
    "topics": [
      [
        "受力图",
        "受力图只画外界作用于研究对象的力",
        "ΣF=ma",
        "质量2kg取g=10的重力牛顿",
        "20",
        "作用反作用分别作用在不同物体上"
      ],
      [
        "力矩与力臂",
        "力矩取决于垂直力臂",
        "τ=F×d",
        "10N力垂直作用在0.3m力臂的力矩",
        "3",
        "沿杆方向的力分量不贡献绕支点力矩"
      ],
      [
        "杠杆平衡",
        "静止要求合力与合力矩同时为零",
        "F₁d₁=F₂d₂",
        "20N在0.2m处平衡0.4m处所需力",
        "10",
        "支点反力也需纳入平移平衡"
      ],
      [
        "重心与稳定",
        "重力线落在支撑域内是静态稳定条件之一",
        "倾覆边缘力矩比较",
        "重力100N、重心投影距边缘0.2m恢复力矩",
        "20",
        "高重心与外力会改变倾覆边界"
      ],
      [
        "冲量与动量",
        "外力冲量等于系统动量变化",
        "J=Δp",
        "2kg物体速度从1到4m/s的冲量",
        "6",
        "动量有方向，符号必须一致"
      ],
      [
        "完全非弹性碰撞",
        "粘合碰撞在外冲量可忽略时守恒动量",
        "v=(m₁v₁+m₂v₂)/(m₁+m₂)",
        "2kg以3m/s撞静止1kg并粘合后的速度",
        "2",
        "总动能不守恒，损失转为内能等形式"
      ]
    ]
  },
  {
    "id": "physics-transport",
    "subject": "physics",
    "title": "传热与光的传播",
    "pre": "physics-thermal",
    "topics": [
      [
        "热流与温差",
        "热量流向与温度梯度有关",
        "Qdot=ΔT/R",
        "温差20K热阻4K/W的热流瓦",
        "5",
        "热流率是能量每秒，不是温度"
      ],
      [
        "导热定律",
        "稳态均匀材料热流与面积成正比与厚度成反比",
        "Qdot=kAΔT/L",
        "k=2、A=1、温差10、厚度0.5的热流瓦",
        "40",
        "结论需稳态、一维和常导热率假设"
      ],
      [
        "串联热阻",
        "稳态各层通过相同热流",
        "R总=ΣR",
        "热阻2与3串联总热阻",
        "5",
        "接触热阻和旁路不能无条件忽略"
      ],
      [
        "折射定律",
        "界面两侧折射角相对法线测量",
        "n₁sinθ₁=n₂sinθ₂",
        "n₁=1、sin入射角0.6、n₂=1.5的sin折射角",
        "0.4",
        "进入高折射率介质时更靠近法线"
      ],
      [
        "全反射",
        "由高折射率到低折射率且超过临界角才全反射",
        "sinθc=n₂/n₁",
        "n₁=1.5到n₂=1时临界角正弦",
        "0.6666666666666666",
        "反向传播不能套用同一全反射条件"
      ],
      [
        "传播时间",
        "介质中的光速与折射率相联系",
        "v=c/n",
        "c=3亿m/s、n=1.5的速度以亿m/s计",
        "2",
        "频率跨静止界面保持，波长会改变"
      ]
    ]
  },
  {
    "id": "data-exploration",
    "subject": "data",
    "title": "探索性分析与稳健统计",
    "pre": "data-quality",
    "topics": [
      [
        "分布与频数",
        "频数表保留区间和计数约定",
        "总频数=样本数",
        "频数2、3、5的总样本数",
        "10",
        "区间边界不能重复计数"
      ],
      [
        "直方图面积",
        "不等宽直方图应以密度使面积表示频数",
        "密度=频数/组宽",
        "频数12组宽3的频数密度",
        "4",
        "柱高直接比频数会误导不等宽分组"
      ],
      [
        "中位数",
        "排序后中心位置降低极端值影响",
        "奇数样本取中间项",
        "数据1、2、3、4、100的中位数",
        "3",
        "稳健不等于能自动识别测量错误"
      ],
      [
        "四分位距",
        "IQR描述中间一半数据跨度",
        "IQR=Q3−Q1",
        "Q1=2、Q3=8的四分位距",
        "6",
        "小样本四分位算法不同须标明定义"
      ],
      [
        "异常值规则",
        "箱线围栏用于筛查而非自动删除",
        "上界=Q3+1.5IQR",
        "Q3=8、IQR=4的上围栏",
        "14",
        "越界可是真实现象，应核对采集过程"
      ],
      [
        "分组反转",
        "汇总比较受到组别权重影响",
        "总体率=Σ组权重×组内率",
        "两组各50人成功率0.2与0.8的总体百分率",
        "50",
        "组规模变化可使总体趋势与组内比较相反"
      ]
    ]
  },
  {
    "id": "data-evaluation",
    "subject": "data",
    "title": "分类评价与决策阈值",
    "pre": "data-classification",
    "topics": [
      [
        "混淆矩阵",
        "评价先明确阳性定义和计数单位",
        "TP、FP、FN、TN",
        "TP=8、FP=2的预测阳性数",
        "10",
        "真实阳性与预测阳性不是同一分母"
      ],
      [
        "精确率",
        "精确率衡量报警中有多少是真的",
        "precision=TP/(TP+FP)",
        "TP=8、FP=2的精确率百分数",
        "80",
        "不能把漏报数放入精确率分母"
      ],
      [
        "召回率",
        "召回衡量真实阳性有多少被找到",
        "recall=TP/(TP+FN)",
        "TP=6、FN=4的召回率百分数",
        "60",
        "提高召回可能增加误报，须同时报告"
      ],
      [
        "ROC坐标",
        "ROC比较不同阈值下的真阳性率与假阳性率",
        "FPR=FP/(FP+TN)",
        "FP=2、TN=8的假阳性率百分数",
        "20",
        "ROC横轴不是1减精确率"
      ],
      [
        "代价与阈值",
        "业务代价不同会改变阈值选择",
        "成本=cFP×FP+cFN×FN",
        "FP=3每次2元、FN=2每次10元总成本",
        "26",
        "阈值应在验证集选择，不能用测试集反复优化"
      ],
      [
        "基准率变化",
        "精确率依赖真实阳性基础比例",
        "P(Y=1)影响阳性可信度",
        "100人中10人阳性全检出且9次误报，报警总数",
        "19",
        "训练环境的精确率不能无条件迁移至不同人群"
      ]
    ]
  }
];
export const newCurriculumCourses=definitions.map(c=>({id:c.id,subject:c.subject,title:c.title,level:'进阶',summary:c.topics.map(t=>t[0]).join('、'),prerequisiteCourseIds:c.id==='math-optimization'?[c.pre,'math-calculus']:[c.pre],outcome:'能独立完成'+c.title+'的计算、条件检查与解释。',chapters:c.topics.map((t,i)=>{const e=chapterEnrichment[c.id][i];const steps=[e[0]];return {id:c.id+'-'+(i+1),title:t[0],body:[t[1]+'。'+e[0]+'。','适用条件与误区：'+t[5]+'。应用检查：'+e[1]],formula:t[2],example:t[3]+'？'+e[0]+'。',concepts:['n-'+c.id+'-'+(i+1)],keyPoints:[t[1],t[5]],prerequisiteChapters:i?[c.id+'-'+i]:[],depth:{scenario:t[3]+'。',steps:[...steps,'条件检查：'+e[5]+'。','结果解释：'+e[8]+'。'],mistake:t[5]+'。',transfer:e[1]}};})}));
const chapterPrerequisites = {
  'cs-sequences-1': ['k-programming-variables', 'k-algorithms-cost'],
};

export function appendNewCurriculum(state){
 const byId=new Map([...state.courses,...newCurriculumCourses].map(course=>[course.id,course]));
 const nodes=newCurriculumCourses.flatMap(c=>c.chapters.map((ch,i)=>({id:ch.concepts[0],label:ch.title,subject:c.subject,courseId:c.id,chapterId:ch.id,description:ch.body.join(''),formula:ch.formula,example:ch.example,prerequisites:chapterPrerequisites[ch.id]??(i?[c.chapters[i-1].concepts[0]]:c.prerequisiteCourseIds.flatMap(id=>byId.get(id).chapters.at(-1).concepts))})));
 return {courses:[...state.courses,...newCurriculumCourses.map(c=>({...c,concepts:c.chapters.flatMap(ch=>ch.concepts)}))],knowledge:[...state.knowledge,...nodes],edges:[...state.edges,...nodes.flatMap(n=>n.prerequisites.map(from=>({from,to:n.id,type:'前置',explanation:'先掌握前置概念，再使用'+n.label+'的关系与条件。'})))]};
}
export function newCurriculumQuestions(){return definitions.flatMap(c=>c.topics.flatMap((t,i)=>{
 const e=chapterEnrichment[c.id][i];
 const sets=[{title:t[0]+'：数值推演',prompt:t[3]+'？按题中单位选择。',choices:[t[4],...e[2].split('~')],explanation:e[0]+'。'},
 {title:t[0]+'：条件与边界',prompt:e[3],choices:e[4].split('~'),explanation:e[5]+'。'},
 {title:t[0]+'：解释与决策',prompt:e[6],choices:e[7].split('~'),explanation:e[8]+'。'}];
 return sets.map((q,j)=>{const r=(i+j)%4;return {...q,prompt:questionContexts[c.id][i]+'\n'+q.prompt,id:'qn-'+c.id+'-'+(i+1)+'-'+j,subject:c.subject,courseId:c.id,chapterId:c.id+'-'+(i+1),concept:'n-'+c.id+'-'+(i+1),choices:[...q.choices.slice(r),...q.choices.slice(0,r)],answer:(4-r)%4,hints:[t[1],t[2]],reasoning:[q.explanation,t[5]],source:'平台原创教学练习'};});
}));}

const bindings={'math-complex-1':'complex','math-complex-4':'series','math-optimization-5':'leastSquares','math-optimization-3':'linearProgram','cs-sequences-3':'linkedList','cs-trees-4':'heap','cs-trees-5':'priorityQueue','cs-graphs-4':'dependencyOrder','cs-architecture-2':'instruction','cs-memory-2':'paging','cs-memory-3':'virtualMemoryTrace','cs-compilers-1':'compilerTrace','cs-compilers-2':'compilerTrace','cs-compilers-4':'compilerTrace','cs-compilers-5':'compilerTrace','physics-statics-3':'lever','physics-statics-6':'collision','physics-transport-2':'conduction','physics-transport-4':'refraction','data-evaluation-4':'roc','data-evaluation-5':'thresholdEvaluation','data-exploration-2':'histogram','data-exploration-5':'outlier'};
for(const c of newCurriculumCourses)for(const ch of c.chapters)if(bindings[ch.id])ch.simulation=bindings[ch.id];

const compilerAcceptance = newCurriculumCourses.find(course => course.id === 'cs-compilers')
  .chapters.find(chapter => chapter.id === 'cs-compilers-6');
compilerAcceptance.materials = [{ href: '#/computer-studio/project/compiler', label: '打开表达式编译器实作' }];
compilerAcceptance.body.push(
  '在实作台比较 x + 3 * 4 在 x=2 时的两组栈指令。常量折叠把中间乘积换成 12，仍从绑定中读取 x。两组结果都是 14，指令条数分别为 5 条和 3 条。',
  '下载项目后，用本机测试核对括号、执行结果和诊断。为 -(2 + 3) * 4 增加用例，先预测一元负号作用在哪棵子树上，再比较执行结果和出错位置。',
);

const pipelineChapter = newCurriculumCourses.find(course => course.id === 'cs-architecture')
  .chapters.find(chapter => chapter.id === 'cs-architecture-5');
pipelineChapter.body.push(
  '本节实验采用顺序单发射的五级流水线，依次经过 IF 取指、ID 译码并读寄存器、EX 执行或算地址、MEM 访存、WB 写回。每级一拍，分支在 EX 末按指定结果决定下一条路径。这里把有效指令完成 WB 计为退休。',
  '保持「计算 → 读取 → 使用」的程序设置，对比分别开启和关闭转发。四条有效指令分别在第 9 拍和第 12 拍完成。找出读取指令何时在 MEM 末拿到数据，以及使用该数据的指令何时才能进入 EX。',
  '换为实际跳转的分支，记录在分支确认后作废的两条指令。统计总拍数时保留作废路径占过的周期，计算批次 CPI 时只把最终退休的四条有效指令计入分母。用同组输入交给代码练习，逐拍核对停顿和退休记录。',
);

const thresholdChapter = newCurriculumCourses.find(course => course.id === 'data-evaluation')
  .chapters.find(chapter => chapter.id === 'data-evaluation-5');
thresholdChapter.body.push(
  '以工单需要人工复核为阳性。先设定误报和漏报的单位代价，再在验证集上比较阈值。按选定阈值和代价锁定方案，随后只用这套设定评估独立测试集。',
  '以阈值 60、每次误报代价 1、每次漏报代价 3 为例，验证集有 1 次误报、0 次漏报，成本为 1。沿用设定检验常态测试集，可数出 2 次误报、1 次漏报，成本变为 2×1+1×3=5。',
  '记录总体、网页和邮件工单各自的样本数和四种分类结果。将两组的误报成本和漏报成本相加，应当等于总体成本。若两组样本量不同，可同时汇报每条工单的平均成本。',
);
export const curriculumTransferTasks=transferPairs.map((t,i)=>{const course=newCurriculumCourses.find(c=>c.id===t.courseId),chapterId=t.courseId+'-'+t.chapter;return {...t,id:'transfer-nov-'+(i+1),subject:course.subject,chapterId,concept:'n-'+chapterId,lab:bindings[chapterId]||t.lab,theme:course.chapters[t.chapter-1].title,summary:t.scenes.map(s=>s[0]).join(' → ')+'：比较条件，尝试用同一种方法求解。',focus:['已知量的单位与模型条件是否一致？',t.explanation],choice:0,scenes:t.scenes.map(([title,text,answer,unit])=>({title,text,label:'计算结果',answer,unit,figure:'result',details:{labels:[title],values:[answer]}}))};});
