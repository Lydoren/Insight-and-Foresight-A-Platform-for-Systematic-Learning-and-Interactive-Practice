import { labDefinitions } from '../labs/index.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { extensionDefinitions } from '../labs/extension-config.js';
import { labLessons } from '../labs/course-labs.js';
import { codingExercises } from './coding-exercises.js';
import { computerKnowledgeIds, computerLabIds } from './computer-roadmap.js';
import { computerVisualTopics, curatedComputerVisualTopics } from './computer-visual-filters.js';
import { usabilityLabHref, usabilityLabTitle } from '../tools/usability-study.js';

export { computerVisualTopics, filterComputerExperiments } from './computer-visual-filters.js';

const catalogueChapters = {groupedValidation:'validation-folds', gaussianElimination:'math-numerical-linear-pivoted-elimination'};
const topicSearchTerms = {
  algorithm:'算法可视化',
  research:'科研实验 科研向',
};

const supportingExperiments = {
  circuit:'systems', rc:'systems', twoPointCalibration:'systems', windowSpectrum:'systems', lineReflection:'systems', cableEcho:'systems',
  countingProducts:'math', matrix:'math', derivative:'math', function:'math', projection:'math',
  taylor:'math', descent:'math', leastSquares:'math', surfaceGradient:'math', nodeInterpolation:'math', gaussianElimination:'math',
  onlineVariance:'build', groupedValidation:'build',
};
const startLabs = new Set(['textBytes','terminalFiles','studyMinutes','sliding']);
const systemLabs = new Set(['cacheAddress','gates','instruction','paging','pipelineCycle','scheduler','virtualMemoryTrace','lru','retry','switchLearning','dnsCache',
  'deadlockBench','boundedBuffer','embeddedSampling','prefixForwarding','queueFeedback','lostUpdate','parallelReduction',
  'distributedQuorum','replicaRead','reportSave','journalingRecovery','journalCommit','floatRounding']);
const buildLabs = new Set(['pointingTargets','queryPlan','externalMerge','stateWorkflow','imageConvolution','affine2D','triangleRaster','depthBuffer','diffuseLighting','hash','eventDeduplication','compilerTrace','transactionReplay','sqlWorkbench','gitMerge']);
const starterOrder = ['textBytes','terminalFiles','studyMinutes','binary','gates','pipelineCycle','cacheAddress','matrix','gaussianElimination','ruleInference','stateWorkflow','switchLearning','dnsCache','instruction','scheduler','virtualMemoryTrace','reportSave','sqlWorkbench','transactionReplay','gitMerge','compilerTrace','sort','dependencyOrder','intervalMerge','searchBenchmark','priorityQueue','hash','hashIndex','kmeans','thresholdEvaluation','circuit','queryPlan','taylor'];
const labRoute = href => href?.split('/').slice(0,3).join('/');

function linkedCodingExercise(observation) {
  const route = labRoute(observation);
  if (route === '#/experiments/bfs') return codingExercises.find(({id}) => id === 'graph-route-bfs');
  if (route === '#/experiments/dfs') return codingExercises.find(({id}) => id === 'graph-route-traversal');
  // The sort animation and the algorithm workbench teach the same sorting exercise.
  const linkedRoute = route === '#/experiments/sort' ? '#/algorithm-workbench/sort' : route;
  const linked = codingExercises.filter(({links})=>labRoute(links.lab)===linkedRoute);
  return linked.find(({links})=>links.lab===observation)
    ?? linked.find(({links})=>links.lab===linkedRoute) ?? linked[0];
}

function extraTopicsFor(id) {
  const specialties = Object.keys(curatedComputerVisualTopics).filter(topic=>curatedComputerVisualTopics[topic].includes(id));
  if(id==='compilerTrace') return ['systems',...specialties];
  return id==='hash' ? ['algorithm',...specialties] : specialties;
}

const spatialCode = linkedCodingExercise('#/spatial-computing');
export const spatialExperiment = Object.freeze({
  id:'spatial-computing',
  label:'空间计算实验室',
  topic:'build',
  extraTopics:Object.freeze(extraTopicsFor('spatial-computing')),
  title:'沿坐标空间追踪一个顶点',
  course:'计算机图形学基础',
  intro:'转动摄像机，观察三维模型坐标如何经过透视或正交投影变成二维屏幕坐标。',
  concept:'n-cs-graphics-coordinate-spaces',
  description:'空间计算实验室 计算机图形学基础 沿坐标空间追踪一个顶点 二维／三维空间 空间三维 3D 2D 坐标 透视 正交 投影 矩阵 相机 '+(spatialCode?.title??''),
  observation:'#/spatial-computing',
  chapter:'#/learn/cs-graphics/cs-graphics-coordinate-spaces',
  graph:'#/map/node/n-cs-graphics-coordinate-spaces',
  practice:'#/practice/concept/n-cs-graphics-coordinate-spaces',
  code:spatialCode?'#/code/'+spatialCode.id:null,
});
const usabilityConcept = 'n-cs-hci-evaluation-paired-retest';
const usabilityExperiment = Object.freeze({
  id:'usability-lab', label:usabilityLabTitle, topic:'build',
  extraTopics:Object.freeze(extraTopicsFor('usability-lab')),
  title:'用配对复测检查改动效果', course:'可用性评估与交互研究',
  intro:'保留顺序和失败记录，只将两版均独立完成的观察纳入差值图。',
  description:'科研复现 科研实验 科研向 可用性配对复测 人机交互 HCI 任务观察 配对差 用时中位数 可访问性 顺序效应',
  concept:usabilityConcept, observation:usabilityLabHref,
  chapter:'#/learn/cs-hci-evaluation/cs-hci-evaluation-paired-retest',
  graph:'#/map/node/'+usabilityConcept,
  practice:'#/practice/concept/'+usabilityConcept,
  code:'#/code/paired-timing',
});
const subjectTopics = { math:'math', physics:'systems', data:'build', cs:'algorithm' };
const aliases = {
  ruleInference:'知识表示 正向推理 前向链推理 正向链 正反证据 AI forward chaining 事实 规则',
  switchLearning:'Ethernet MAC 转发表 交换表 局域网 以太网 交换机 端口 泛洪 单播 广播',
  dnsCache:'DNS TTL 域名解析 DNS缓存 正向缓存 权威记录 递归解析 站点迁移 发布 切换地址 旧地址 A记录',
  replicaRead:'分布式 副本读取 会话一致性 会话保证 读己之写 单调读 陈旧读 提交 应用进度 读取下限 离线 故障回放 read-your-writes monotonic reads replica',
  compilerTrace:'compiler lexer tokenizer parser AST 编译器 词法分析 语法分析 抽象语法树 源码 记号 中间表示 IR 栈指令 操作数栈 常量折叠 语义保持',
  expressionTrace:'静态类型 类型推导 类型检查 分支求值 类型错误 运行时错误 运行除零 type checker',
  transactionReplay:'transaction database isolation MVCC snapshot read committed 数据库 事务 并发 隔离 读已提交 不可重复读 固定事务快照 行版本 库存 版本冲突 提交 回滚 写偏斜 写偏差',
  sqlWorkbench:'SQL SQLite WASM 数据库 查询 筛选 排序 SELECT WHERE ORDER BY JOIN 内连接 左连接 LEFT JOIN 空值 NULL 重复匹配 COUNT 分组汇总 GROUP BY HAVING 执行计划 EXPLAIN QUERY PLAN SCAN SEARCH 索引 报表',
  virtualMemoryTrace:'virtual memory TLB 快表 地址转换缓存 页表 缺页 page fault 驻留 页框 局部性 页面置换 页面替换 replacement FIFO LRU 权限',
  reportSave:'report save fsync rename crash consistency atomic replace 文件系统 写回 持久化 文件同步 目录同步 临时文件 原子替换 覆盖写入 崩溃恢复 掉电恢复 采集报告',
  textBytes:'Unicode UTF-8 UTF8 字符编码 文件大小',
  terminalFiles:'终端 命令行 文件列表 工作目录 文件后缀 相对路径 绝对路径 引号 学习记录 PowerShell Bash Get-Location Get-ChildItem Set-Location Get-Content pwd ls cd cat',
  studyMinutes:'第一段代码 零基础 入门 逐行执行 变量 循环 条件 分支 累计 求和 学习用时 伪代码 JavaScript Python',
  intervalMerge:'区间合并 半开区间 设备预约 累计占用 重叠分钟 时间轴 排序 扫描 interval merge',
  dependencyOrder:'拓扑排序 拓扑序 任务依赖 有向无环图 DAG 入度 零入度 环路 环见证 循环依赖 阻塞 Kahn topological sort',
  cableEcho:'TDR 时域反射 传输线 电缆 同轴 线缆 回波 开路 短路 端接 匹配 反射系数 示波器 电压 时延 线速 GPIO 传感器验收',
  kmeans:'K-means kmeans 无监督学习 聚类迭代 最近质心 簇内平方和 SSE 初始质心 分配 更新 空簇',
  binary:'binary search 有序数组 查找首个位置', sort:'sorting 排序稳定性 比较次数',
  priorityQueue:'priority queue binary heap min-heap 二叉堆 最小堆 任务排队 排程 堆顶 入队 出队 上浮 下沉 sift 同优先级 先到先服务',
  hash:'hash table separate chaining 哈希表 散列 链地址法 拉链法 哈希桶 同余 冲突',
  hashIndex:'hash table hash index open addressing linear probing tombstone 哈希表 散列 开放寻址 线性探测 线性探查 删除标记 墓碑 快递柜 取件码 索引',
  searchBenchmark:'benchmark paired timing reproducibility binary search linear search performance 查找基准 查找性能 性能研究 配对计时 性能测量 线性查找 顺序查找 二分查找 首个原下标 随机种子 排序索引 构建成本 查询 原始读数 复现实验',
  thresholdEvaluation:'classification threshold holdout confusion matrix precision recall 分类评估 阈值选择 分类阈值 代价敏感 独立测试 独立检验 留出验证 分组评估 混淆矩阵 误报 漏报 工单分流 网页 邮件',
  groupedValidation:'grouped validation GroupKFold group leakage 分组验证 分组交叉验证 对象隔离 对象泄漏 固定测试集 按记录划分 按对象划分 共享对象',
  pca:'PCA principal component covariance 主成分 降维 协方差 特征向量 主轴 中心化 解释方差 重建误差 传感器校准 冻结训练均值',
  gitMerge:'Git branch merge merge-base commit 分支 提交图 版本控制 版本管理 三方合并 快进 合并冲突 共同祖先 发布验收 回归测试',
  bfs:'BFS 广搜 图搜索 无权最短路径 FIFO', dfs:'DFS 深搜 图搜索 回溯 LIFO',
  dfsTimeline:'DFS 图搜索 回溯 时间戳', routingDijkstra:'Dijkstra 图搜索 最短路',
  cacheAddress:'CPU cache 地址分解 缓存命中 缓存替换',
  pipelineCycle:'CPU instruction pipeline forwarding CPU流水线 指令流水线 五级流水线 取指译码 转发 数据冒险 RAW 读后即用 load-use 端口冲突 分支冲刷 退休 CPI IF ID EX MEM WB',
  boundedBuffer:'bounded buffer producer consumer condition variable pthread_cond_wait Mesa 有界缓冲区 生产者消费者 条件等待 条件变量 唤醒重检 广播 重新持锁 互斥 非空 未满 空取 满写 while if',
  paging:'virtual memory 页表 虚拟内存',
  scheduler:'CPU scheduling 进程调度 事件回放 时间片 轮转 RR FCFS 先来先服务 甘特图 就绪队列 就绪等待 I/O IO 阻塞 唤醒 首次响应 周转 操作系统',
  gates:'logic gates 数字电路 逻辑运算', queryPlan:'SQL explain 索引 执行计划',
  matrix:'linear algebra 线性代数 图形变换', affine2D:'affine 仿射 齐次坐标 旋转 缩放 平移 矩阵 顺序',
  gaussianElimination:'Gaussian elimination partial pivoting linear system 高斯消元 部分主元 换行 增广矩阵 消元倍数 回代 方程组 原方程残差 前向误差 有限精度 多解 无解',
  triangleRaster:'rasterization 栅格化 光栅化 图形渲染 三角形 像素覆盖',
  nearClipping:'near clipping clip plane frustum perspective divide 近裁剪 近面裁剪 裁剪平面 正深度 视锥 线段插值 边与平面求交 透视除法 三角形扇分',
  depthBuffer:'depth buffer Z-buffer 深度缓冲 深度测试 三维遮挡 绘制顺序 片元 等深 光栅化 可见性 正交相机',
  perspectiveUv:'perspective correct UV 透视纹理 纹理映射 重心权重 仿射 插值 纹素 采样',
  gradientBacktrack:'Armijo line search gradient descent 梯度下降 回溯线搜索 学习率 步长 充分下降 二元优化 曲率',
  journalCommit:'application journal commit WAL 日志恢复 日志前缀 应用事务 提交 持久化 日志回放 断点恢复 截断 幂等',
  diffuseLighting:'Lambert diffuse lighting Lambertian 漫反射 朗伯 光源 法线 点积 余弦 线性光量 sRGB 三维光照',
  taylor:'Taylor 泰勒级数 多项式近似 高等数学',
  stateWorkflow:'状态机 FSM 流程设计 事务', retry:'ACK 重传 可靠传输',
};
export const computerExperimentAliases = id => aliases[id] || '';
const ordering = id => {
  const index=starterOrder.indexOf(id);
  return index < 0 ? starterOrder.length : index;
};

function topicOf(id, subject) {
  if(Object.hasOwn(supportingExperiments,id)) return supportingExperiments[id];
  if(id==='kmeans') return 'algorithm';
  if(startLabs.has(id)) return 'start';
  if(systemLabs.has(id)) return 'systems';
  if(buildLabs.has(id)) return 'build';
  return subjectTopics[subject];
}

export function availableComputerExperiments() {
  const registered = Object.entries(labDefinitions).filter(([id])=>computerLabIds.has(id))
    .map(([id,item])=>{
      const lessons=labLessons(id);
      const visible=lessons.filter(({chapter})=>chapter.concepts.some(id=>computerKnowledgeIds.has(id)));
      const anchor=visible.find(({chapter})=>chapter.id===catalogueChapters[id])
        ??visible.find(({course})=>course.subject==='cs')??visible[0]??lessons[0];
      const title=anchor?.chapter.title??'';
      const course=anchor?.course.title??'';
      const concept=anchor?.chapter.concepts.find(id=>computerKnowledgeIds.has(id))??anchor?.chapter.concepts[0]??null;
      const intro=item.intro??advancedDefinitions[id]?.intro??extensionDefinitions[id]?.intro??'';
      const topic=topicOf(id,item.subject);
      const extraTopics=extraTopicsFor(id);
      const topicLabels=[topic,...extraTopics].flatMap(id=>[
        computerVisualTopics.find(item=>item.id===id).label, topicSearchTerms[id],
      ]);
      const lessonNames=[...new Set(lessons.flatMap(entry=>[entry.course.title,entry.chapter.title]))]
        .filter(name=>name!==course&&name!==title);
      const observation=concept?'#/experiments/'+id+'/from/'+concept:'#/experiments/'+id;
      const exercise=linkedCodingExercise(observation);
      const description=[...topicLabels,computerExperimentAliases(id),...lessonNames,exercise?.title].filter(Boolean).join(' ');
      return {
        id, label:item.label, topic, extraTopics, title, course, intro, concept, description, observation,
        chapter:anchor?'#/learn/'+anchor.course.id+'/'+anchor.chapter.id:null,
        graph:concept&&computerKnowledgeIds.has(concept)?'#/map/node/'+concept:null,
        practice:concept?'#/practice/concept/'+concept:null,
        code:exercise?'#/code/'+exercise.id:null,
      };
    }).sort((left,right)=>ordering(left.id)-ordering(right.id));
  return [spatialExperiment,...registered,usabilityExperiment];
}
