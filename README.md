# 拾迹计算实验室

拾迹计算实验室是一套从零基础到独立开发的计算机课程。第一课从认识键盘开始，随后学习文件管理、编程、数据、计算机系统与应用开发。数学和硬件课程为后续的开发与科研提供基础。

## 开始学习

[打开拾迹计算实验室（GitHub Pages）](https://lydoren.github.io/Insight-and-Foresight-A-Platform-for-Systematic-Learning-and-Interactive-Practice/)

下表链接用于本地预览。先在项目目录运行 `npm run dev`。

[首页](http://127.0.0.1:4178/#/home) 的主按钮直达[第一课](http://127.0.0.1:4178/#/learn/cs-computer-use/cs-computer-use-keyboard)。可以沿[六步项目路线](http://127.0.0.1:4178/#/computer/path/first-project) 制作能在浏览器中保存任务的看板，再按说明安装 Node.js，运行本机服务、扩展功能并交付测试结果。也可以按目标选修其他课程。

第一课可直接用 Tab 在两个输入框间移动，输入 `(a=1)`，再根据提示修正全角、大小写或空格。接下来模拟建立文件夹、检查扩展名、拼接图片路径，观察字符编码，练习终端命令，最后修复网页上找不到的图片。文件和网站请求都在页面内模拟，不读写本机项目，不会访问你填入的网址。

[编程基础](http://127.0.0.1:4178/#/learn/cs-programming/programming-variables) 的六节课都可以直接写 JavaScript 或 Python。第一节先运行带错的程序，看看为什么输入 “12” 后得到 “123”。观察目标推演，改动一行，再核对四组不同输入。后续练习依次涉及条件与循环、函数调用、调试、设备计费和逐项累加。切换语言会在当前标签页分别保留草稿。Python 在浏览器中使用 MicroPython，首次运行才加载。

核对通过后，点「记录本节完成」才会更新进度。回到首页，主按钮指向入门、编程、数据三门课中第一节尚未完成的课。全部 18 节完成后，主按钮会带你进入项目路线。重练保留进度。

点首页首屏的「四种可视化」即可在本页体验。切换二进制位查看数值，单步观察插入排序，拨动两个输入验证与门，查看入门、编程与数据三门基础课已完成的章节。进度来自本机记录。已有学习记录或编程草稿时，首页提供继续学习或恢复编辑的入口。

| 入口 | 可以做什么 |
| --- | --- |
| [课程路线](http://127.0.0.1:4178/#/computer) | 从基础操作开始，进入编程、数据结构、算法、计算机组成、操作系统、网络、数据库和工程交付。每个方向页顶部可跳到配套课程、实验、编程和已有项目，实验与代码题按来源课程组织。 |
| [课程总览](http://127.0.0.1:4178/#/computer/catalogue) | 按方向或章节名找课，查看先修要求和学习进度。筛选与页码可通过地址分享。课程页首屏可直达本章实验、代码和题库。 |
| [按目标学](http://127.0.0.1:4178/#/computer/path) | 在入门与开发、学科专项、科研与复现中选目标。32 条路线共 271 步，顶部金色节点可定位真实步骤，常用实验、代码与项目从当前步骤直接进入。 |
| [可视化实验](http://127.0.0.1:4178/#/computer-visual) | 首屏进入算法、二维与三维空间、系统与硬件或规则推理。用同一张图逐帧对照 BFS 和 DFS，再调整边的耗时查看路径何时改变。 |
| [实验目录](http://127.0.0.1:4178/#/computer-visual/catalogue) | 按主题、知识点或编程题名找实验，直达对应课程、代码和图谱。分享地址可恢复主题、关键词、编程筛选与页码。 |
| [算法可视化系列](http://127.0.0.1:4178/#/computer-visual/series/algorithms) | 按顺序学习查找、稳定排序、图遍历、任务依赖、加权选路、A* 寻路和背包问题。每一步都连到可操作实验、课程和代码练习。 |
| [计算机系统实验系列](http://127.0.0.1:4178/#/computer-visual/series/systems) | 从逻辑门、栈指令、五级流水线继续学到缓存、虚拟内存、CPU 调度和条件等待。各站可打开对应课程、实验与代码题。 |
| [唤醒后再检查](http://127.0.0.1:4178/#/experiments/boundedBuffer/from/n-cs-concurrent-bounded-buffer) | 改容量与线程调度，观察持锁、释放并等待、广播及重新获锁。用同一排程比较循环重检和跳过重检，带结果进入五语言练习或下载逐步记录。 |
| [五级指令流水线](http://127.0.0.1:4178/#/experiments/pipelineCycle/from/n-cs-architecture-5) | 改指令表和硬件选项，每拍查看五级状态、数据停顿、访存端口冲突与分支作废。把同一程序交给五种语言复算，再回到原来的周期。 |
| [逻辑门电路](http://127.0.0.1:4178/#/experiments/gates/from/a-digital-logic) | 拨动 A、B、C，或从八行真值表直达任一组合。切换第一级门时保留输入，可以预测下一行，再用五种语言核对整张表。 |
| [图搜索对照台](http://127.0.0.1:4178/#/computer-visual/traversal/shorter) | 在同一张图上逐帧对照 BFS 和 DFS。可先练队列找路，再用两种方法复算访问顺序与路径，回到原实验帧继续观察。 |
| [排定项目任务](http://127.0.0.1:4178/#/experiments/dependencyOrder/from/n-cs-graphs-4) | 在项目构建图里增删依赖，逐步观察零入度任务怎样释放后续。看清环与受阻任务的差别，带同一张图用五种语言复算，再回到当前步骤。 |
| [二维／三维空间实验](http://127.0.0.1:4178/#/computer-visual/series/spatial) | 用同一个场景操作坐标变换、投影、近面裁剪、像素覆盖、深度、纹理和光照。每一步直达相应实验、课程与代码。 |
| [微积分方向](http://127.0.0.1:4178/#/computer/calculus) | 逐步缩小割线间距，比较切线近似误差和中点积分，再调步长核对同一个梯度方向何时越过最低处。 |
| [步长回溯实验台](http://127.0.0.1:4178/#/experiments/gradientBacktrack) | 在二维等高线与可旋转的三维损失地形上比较固定和自适应步长。逐次核对候选损失与接受阈值，用代码复算同一试探。 |
| [从训练到独立验证](http://127.0.0.1:4178/#/computer/path/prediction-training) | 从训练变换、同预算学习率对照到冻结模型、用原单位复算留出误差，再打开可运行预测项目。 |
| [透视纹理实验](http://127.0.0.1:4178/#/experiments/perspectiveUv) | 点选屏幕像素，逐步比较屏幕线性插值和透视校正的权重、UV 与纹素。把同一探针交给代码核对，再返回同一步。 |
| [二维仿射变换回放](http://127.0.0.1:4178/#/experiments/affine2D) | 交换缩放、旋转和平移的顺序，逐步核对点、方向与累计齐次矩阵。 |
| [可用性配对复测](http://127.0.0.1:4178/#/usability-lab) | 为同一任务记录 A、B 版本与匿名观察，比较两次独立完成的用时，查看顺序和未完成情况，导出 CSV、JSON 或 Markdown。 |
| [数据分析台](http://127.0.0.1:4178/#/analysis) | 导入 CSV 或 TSV，按原始序号核对有效、缺失和非数值记录。在散点图与残差图中查看同一个样本，导出配对明细和方法报告。 |
| [分组指标与看板验收](http://127.0.0.1:4178/#/computer/path/cohort-dashboard-report) | 定义观察区间与分母，用 SQLite 去重和核对重叠分组，再用 JavaScript 或 Python 复算总体并交付看板。 |
| [科研复现实验](http://127.0.0.1:4178/#/computer-visual/catalogue/research) | 六个方向直接展示可运行的实验，并提供先修课程、报告任务和可编辑的复现报告模板。从这里打开实验后，可回到原来的关键词、编程筛选与页码。 |
| [按对象隔离验证](http://127.0.0.1:4178/#/experiments/groupedValidation/from/a-validation-folds) | 固定四条检验记录，逐步比较按记录与按对象划分，核对重复对象怎样改变标签记忆模型的结果。可导出两种划分的输入与结果，用五种语言复算并重放。 |
| [主成分投影与重建](http://127.0.0.1:4178/#/experiments/pca/from/n-data-dimension-reconstruction) | 编辑双传感器训练读数与独立新记录，逐步中心化、求主轴、投影、重建。比较保留一维或二维的误差，以及协方差分母 n 和 n−1 的读数。可导出报告或用五种语言复算。 |
| [消元与主元](http://127.0.0.1:4178/#/experiments/gaussianElimination/from/n-math-numerical-linear-pivoted-elimination) | 编辑二元或三元方程，逐步比较高斯消元的两种选主元策略与两种精度。用原方程的 Ax−b 核对舍入结果，可下载计算记录，用五种语言复算并返回原步骤。 |
| [采集报告的可靠保存](http://127.0.0.1:4178/#/experiments/reportSave/from/n-cs-file-systems-cache-and-flush) | 比较覆盖写入和临时文件替换。在中断点分别观察当前可读的版本、教学模型中的恢复候选与成功确认。支持导出回放和五语言核对。 |
| [稳定排序](http://127.0.0.1:4178/#/algorithm-workbench/sort) · [背包取舍](http://127.0.0.1:4178/#/algorithm-workbench/knapsack) | 猜相同值的原队列顺序，对照两种排序逐帧核对；点选背包容量格，检查上一行的选与不选及各自收益。 |
| [算法工作台](http://127.0.0.1:4178/#/algorithm-workbench) | 在同一组输入上逐帧比较两种算法。查找和选路可预测下一次区间收缩或节点更新，排序可追踪等值项，背包可逐列核对取舍。五个实验都能带数据去写代码，查找和 A* 还可从代码页回到同一帧。 |
| [A* 寻路](http://127.0.0.1:4178/#/algorithm-workbench/astar) | 在同一张图逐帧对照永久关闭与允许重开。可预测路径代价、修改启发值及分享实验帧。 |
| [图上选路](http://127.0.0.1:4178/#/algorithm-workbench/path) | 修改道路权重，分别观察广度优先找最少边数、Dijkstra 找最小总成本。查看每次尝试的计算与原值，编程复算两项结果并回放，包括零权和不可达情况。 |
| [查找性能复现台](http://127.0.0.1:4178/#/experiments/searchBenchmark) | 固定输入和查询，先核对两种实现的首个原始下标，再交替实测。分别显示比较次数、索引准备时间和查询时间，可导出 CSV 与复现记录，把真实计时送进配对代码题。 |
| [分类阈值评估台](http://127.0.0.1:4178/#/experiments/thresholdEvaluation) | 在验证集调整误报、漏报代价和阈值，锁定条件后查独立测试。用得分、混淆矩阵和网页、邮件分组核对结果，再把同组工单送进代码工作台。 |
| [版本合并推演台](http://127.0.0.1:4178/#/experiments/gitMerge) | 沿提交图辨认分支和共同祖先，核对快进、自动合并与同一文件的冲突。逐文件选择保留版本，查看合并提交和发布检查，再用 JavaScript 或 Python 复算同组快照。 |
| [优先队列推演台](http://127.0.0.1:4178/#/experiments/priorityQueue) | 编辑入队和取出操作，逐帧观察数组与小根堆同步改变。比较优先级和到达顺序，把同组操作送进代码工作台或保存当前帧。 |
| [哈希索引推演台](http://127.0.0.1:4178/#/experiments/hashIndex) | 用快递柜编号练习线性探测。逐步看查找越过删除标记、登记查重后复用槽位，再用同组代码核对每项探查次数和结果。 |
| [霍夫曼编码推演台](http://127.0.0.1:4178/#/experiments/huffmanBuild) | 输入文本或符号频次，预测下一次合并并逐步画出前缀树。修改位流，检查解码路径和半条码字，再分享当前步骤。 |
| [算法设计与正确性](http://127.0.0.1:4178/#/learn/cs-algorithm-design/cs-algorithm-design-enumeration-baseline) | 从枚举参照、稳定归并和贪心论证进阶到背包状态表、倒序更新和复算报告。 |
| [空间计算实验室](http://127.0.0.1:4178/#/spatial-computing) | 在三维场景和二维投影中选中同一个顶点，依次核算世界坐标、相机坐标、投影缩放和屏幕像素。旋转长方体或四棱锥，对照透视与正交投影。用五种语言计算同一场景的屏幕坐标，再回放原场景。 |
| [近裁剪平面](http://127.0.0.1:4178/#/experiments/nearClipping/from/n-cs-graphics-near-clipping) | 调整近面深度和三角形顶点，在可旋转的三维剖视与二维屏幕图中逐边核对交点。用五种语言复算同一输入，再回到原步骤。 |
| [像素覆盖核对](http://127.0.0.1:4178/#/experiments/triangleRaster) | 逐行扫描两个三角形，用五种语言核对当前网格的漏画和重复归属。回到实验时恢复边规则和扫描位置。 |
| [三维遮挡实验台](http://127.0.0.1:4178/#/experiments/depthBuffer) | 旋转两张三角面，点选像素对照颜色、深度与候选片元。比较反向绘制、等深和关闭深度测试，可导出缓冲或用五种语言复算。 |
| [三维光照实验台](http://127.0.0.1:4178/#/experiments/diffuseLighting) | 转动平面、光源和观察方向，对照漫反射曲线、线性 RGB 和 8 位 sRGB。把当前参数带入五语言代码，或下载可编辑、自检、离线运行的 HTML。 |
| [机器整数与定点表示](http://127.0.0.1:4178/#/learn/cs-machine-numbers/cs-machine-numbers-interpret-bits) | 从字长、二进制补码和溢出，学到扩展、截断、定点量化与传感器读数核对。 |
| [先修关系网](http://127.0.0.1:4178/#/map/network/focus) | 从一个知识点沿真实先修箭头查看依赖和后续，按先修分组补学；可分享某个概念并切回完整关系图。 |
| [完整关系图](http://127.0.0.1:4178/#/map/network) | 按课程、关系类型检索，拖动画布、缩放和定位，可分享具体节点并打开先修关系网。 |
| [知识图谱](http://127.0.0.1:4178/#/map) | 按领域、关键词和实验或编程条件筛选 597 个计算机体系知识点，在详情顶部打开对应课程、可视化实验、代码题与习题。章节补充资源在「本章延伸」，直接先修、后续与应用关系各有入口。 |
| [编程练习](http://127.0.0.1:4178/#/code/catalogue) | 按知识方向、语言、阶段和完成状态找题。左栏直达分步实战、打字、独立项目及章节练习。 |
| [数组寻址](http://127.0.0.1:4178/#/experiments/arrayAddress) | 改变基址、每项字节数、数组长度和下标，定位首尾字节。可将有效和越界请求带到编程题中，再回放每一步。 |
| [代码工作台](http://127.0.0.1:4178/#/code/study-minutes) | 63 道练习支持 JavaScript 和 Python 在浏览器执行。编辑器支持自定义 JSON 输入、语法高亮和分语言草稿。 |
| [学习记录服务实战](http://127.0.0.1:4178/#/code/study-service-query) | 依次实现任务名查询、处理断网重试、核对发布结果。三步均可在浏览器判题，通过后可继续运行完整的学习记录服务。 |
| [五语言练习](http://127.0.0.1:4178/#/code/catalogue/all/language/java) | 34 道题支持在浏览器运行 JavaScript、Python、Java、C 和 C++，覆盖入门、算法、空间计算、计算机系统、开发交付和科研方法。Java、C 和 C++ 还可下载当前代码和用例到本机运行。 |
| [设备预约区间合并](http://127.0.0.1:4178/#/experiments/intervalMerge/from/n-cs-program-design-interval-case) | 编辑当天的预约记录，逐步观察排序、重叠、相接和空档。用五种语言复算实际覆盖与重复预约分钟，返回实验时恢复原顺序与步骤。 |
| [第一段程序推演台](http://127.0.0.1:4178/#/experiments/studyMinutes) | 用伪代码、JavaScript 或 Python 查看同一条执行轨迹。修改记录或门槛，逐步观察初始化、循环判断、累加和返回；切换错误版本定位合计在哪一行被清零，再到代码工作台复算同组输入。 |
| [终端找文件](http://127.0.0.1:4178/#/experiments/terminalFiles/from/n-cs-computer-use-terminal) | 用 PowerShell 或 Bash 逐段查看路径，修复起点、空格和双后缀问题。找到 JSON 后把原始数据带进第一段程序。 |
| [UTF-8 字节预算](http://127.0.0.1:4178/#/experiments/textBytes/sample/accent) | 实验逐步展示字符、码点和字节。把同一组文本带到代码工作台核算后，回实验观察各步读数。 |
| [计算机科研方法](http://127.0.0.1:4178/#/computer/research) | 按算法性能、系统性能、AI 与数据、图形算法评估或软件可靠性选择先修课程、实验与报告任务。 |
| [规则推理台](http://127.0.0.1:4178/#/experiments/ruleInference) | 逐步查看哪些事实让一条规则成立，比较多前提、循环缺少起点和正反证据共存三种情境。 |
| [计算机网络方向](http://127.0.0.1:4178/#/computer/networks) | 同一工作台逐步观察交换机出端口、最长前缀、确认与重传、队列与拥塞反馈。每个场景都直达相应课程和完整实验。 |
| [报文怎样逐跳到达](http://127.0.0.1:4178/#/learn/cs-packet-delivery/cs-packet-delivery-hop-by-hop) | 四节课从同链路与默认网关学到最长前缀、TTL、失败定位和拓扑验收。 |
| [报文逐跳实验](http://127.0.0.1:4178/#/experiments/packetRoute) | 改目的地址、TTL、路由表与链路，观察候选前缀、下一跳和首次停止位置。可重放、下载逐跳记录，或到 JavaScript 与 Python 复算。 |
| [网络路径验收路线](http://127.0.0.1:4178/#/computer/path/topology-delivery) | 从字节和网络分层逐步做到可重现的网络验收。 |
| [教学拓扑验收实作](http://127.0.0.1:4178/#/computer-studio/project/topology) | 对比主表与备用表，核对到达、断链、无路由与 TTL。下载实现、测试与报告，在本机运行。 |
| [交换机学习台](http://127.0.0.1:4178/#/experiments/switchLearning) | 先预测帧的出口，再逐步核对源地址学习、未知单播、已知单播和广播。 |
| [DNS 缓存回放台](http://127.0.0.1:4178/#/experiments/dnsCache) | 比较直接切换、提前降 TTL 和零 TTL。逐帧核对权威记录及两台解析器的缓存，导出查询记录，或带着同一组参数用 JavaScript 和 Python 复算。 |
| [副本读取回放台](http://127.0.0.1:4178/#/experiments/replicaRead) | 先看一次提交何时能读到，再在同一日志对照允许旧读、读己之写和单调读。可编辑事件、核对等待或不可用、导出记录并用两种语言复算。 |
| [虚拟内存推演台](http://127.0.0.1:4178/#/experiments/virtualMemoryTrace) | 编辑读写地址，先分别预测 TLB 查询与页框结果，再在同一轨迹上比较 TLB 容量、FIFO 与 LRU。可用 JavaScript 或 Python 复算。 |
| [进程调度推演台](http://127.0.0.1:4178/#/experiments/scheduler/from/n-cs-os-process-thread-states) | 逐步重放任务到达、时间片耗尽、设备阻塞和唤醒。用相同任务比较先来先服务与轮转，再把运行日志交给 JavaScript 或 Python 代码练习。 |
| [操作系统与内存](http://127.0.0.1:4178/#/computer/systems) | 从首屏逐帧对照 CPU、就绪队列和设备，重放一次地址访问，再比较正式文件可读与写入确认的边界。 |
| [事务日志与中断恢复](http://127.0.0.1:4178/#/experiments/journalCommit) | 编辑小事务，选择同步与中断位置，检查可恢复前缀、缺提交和重复事务。将同一组落盘字节带入 JavaScript 或 Python 复算。 |
| [从追加到可恢复记录](http://127.0.0.1:4178/#/computer/path/journal-delivery) | 从短写和同步边界、记录格式到应用事务重放和本机重启验收。 |
| [并行树归约](http://127.0.0.1:4178/#/experiments/parallelReduction) | 逐轮观察奇数项怎样传到下一层，比较增减工人时的轮数与空闲槽。带着当前设置做汇总练习，再回到实验核对。 |
| [表达式编译推演台](http://127.0.0.1:4178/#/experiments/compilerTrace) | 编辑表达式，逐步观察分词、语法树、栈指令和数值栈。对照常量折叠前后的指令，再动手实现解释器。 |
| [AVL 插入与旋转](http://127.0.0.1:4178/#/experiments/avlRotation) | 自定整数序列，从空树逐帧追踪查找、插入与旋转。核对缓存高度、平衡因子和普通 BST 的同序列高度，也可以分享当前帧。 |
| [表达式编译器实作](http://127.0.0.1:4178/#/computer-studio/project/compiler) | 点击记号或指令定位源码，并排查看原始与优化后的树、指令和数值栈。下载当前输入与同一份编译器源码，用 Node.js 离线运行并扩展随附测试。 |
| [事务并发推演台](http://127.0.0.1:4178/#/experiments/transactionReplay) | 编辑双会话操作顺序，比较读已提交与固定事务快照。跟踪回滚、条件预订和写偏斜，再用代码复算读视图。 |
| [数据库与数据处理](http://127.0.0.1:4178/#/computer/data) | 在同一批领用里切换约束检查、条件扣减、保存点和提交核对，逐步对照暂存与已提交的库存和回执。 |
| [用保存点验收批次事务](http://127.0.0.1:4178/#/learn/cs-db-batch-delivery/cs-db-batch-delivery-savepoint) | 四节课从非负与唯一约束走到局部撤回、读者可见性和批次验收。 |
| [保存点实验](http://127.0.0.1:4178/#/experiments/batchSavepoint) | 在浏览器用 SQLite 试两种回滚策略，逐笔核对实际读数，再用 JavaScript 或 Python 复算。 |
| [交付可复查的库存批次](http://127.0.0.1:4178/#/computer/path/batch-acceptance) | 依次验证输入、约束、两条连接的观测和可复跑交付。 |
| [器材领用批次验收](http://127.0.0.1:4178/#/computer-studio/project/batch) | 保存本批输入与预期，下载 Node.js 项目，用真实 SQLite 安排写读连接并核对库存和回执。 |
| [SQL 查询实作台](http://127.0.0.1:4178/#/experiments/sqlWorkbench) | 在浏览器用真实 SQLite 写查询，用两套数据核对结果，比较有无索引的计划，并下载 SQL 与建表数据。 |
| [查找学习内容](http://127.0.0.1:4178/#/search) | 按类型查找课程、实验、代码、项目和笔记。从结果直接展开相关资源，返回时恢复关键词、分类和页码。 |
| [我的学习](http://127.0.0.1:4178/#/me) | 回到上次打开的章节，查看近期记录，安排下一次学习，整理笔记、错题、实验和作品。 |
| [键盘练习](http://127.0.0.1:4178/#/computer-studio/typing) | 4 组 16 练，练习找键、文件名、终端命令和完整程序。输错时可定位修正，结束后可复练易错片段。复练不覆盖原成绩。 |
| [任务取舍实作](http://127.0.0.1:4178/#/computer-studio/project/planner) | 自定预算、任务和必做项，用枚举与动态规划核对最优组合。修改时长并比较结果，下载可在 Node.js 运行的数据、源码与验收用例。 |
| [项目开发](http://127.0.0.1:4178/#/computer-studio/project) | 从页首直接打开十三个可运行实作或三个自主项目。详情页顶部可以切换项目，项目内容继续提供运行预览与交付检查。 |
| [可恢复记录簿实作](http://127.0.0.1:4178/#/computer-studio/project/journal) | 编辑事务，检查长度、CRC32、可用前缀和幂等重试。下载 Node.js 项目，用本机文件验证截断后的重启和恢复。 |
| [任务耗时预测实作](http://127.0.0.1:4178/#/computer-studio/project/prediction) | 导入三段数据，查看真实梯度损失，用验证集选择学习率，冻结模型再检查留出中的分钟误差。可下载能用 Node.js 和本机浏览器复算的工作区。 |
| [三维展台渲染实作](http://127.0.0.1:4178/#/computer-studio/project/render-stage) | 编辑展板，旋转三维视图并在二维像素中核对覆盖、深度与纹理。下载独立渲染器与场景，用 Node.js 生成 PPM、复算指定像素并运行验收。 |
| [数据看板实作](http://127.0.0.1:4178/#/computer-studio/project/dashboard) | 导入数据，按日期和分组对比计数、合计、均值及缺失。下载看板、当前数据和验收用例，离线打开并用 Node.js 复查。 |
| [浏览器任务看板](http://127.0.0.1:4178/#/computer-studio/project/browser) | 编辑完整 HTML、CSS、JavaScript，运行独立预览，验证任务新增、重复处理、组合筛选和刷新保留，下载当前作品与验收结果。 |
| [学习记录服务](http://127.0.0.1:4178/#/computer-studio/project/service) | 在站内对照 HTTP 请求与响应。下载源码后用 Node.js 在本机运行，验证重发、读取和重启后保留记录。 |
| [任务名筛选挑战](http://127.0.0.1:4178/#/computer-studio/project/service/filter) | 对照原版和目标响应，下载同一个学习记录服务。先跑 `npm test` 和 `npm run check:extension`，再补目标筛选并重新验收。 |
| [传感器记录实作](http://127.0.0.1:4178/#/computer-studio/project/sensor) | 导入时间戳与 ADC 原始码 CSV，用时间线核对缺样、重复和超限，再以两点标定换算毫伏。可对照采样容差，用未参与两点标定的独立测量检验残差，并导出可复验 JSON、离线 HTML 与 Uno Rev3 示例。 |
| [命令行程序与数据实作](http://127.0.0.1:4178/#/learn/cs-cli-project/cs-cli-project-run-module) | 下载可运行的学习记录汇总程序，练习读入 JSON、检查输入、编写测试和交付。 |

[统计学习用时](http://127.0.0.1:4178/#/computer-studio/typing/study-minutes) 把键盘、终端、程序推演和代码练习串在一起。用终端查出三段学习时间 15、0、25，逐步观察循环怎样累加到 40。准确敲完七行函数后，点「带到代码区运行」打开临时 JavaScript 副本，再手动运行测试。临时副本不会覆盖已有草稿，也不计入正式成绩。

[第一次独立交付](http://127.0.0.1:4178/#/computer/path/first-project) 分六步完成，依次是打字与文件、编写第一个函数、组织并校验记录、完成浏览器看板、运行本机记录服务、独立扩展与验收。起始项目可用 `npm start` 在 `127.0.0.1:4191` 运行。扩展验收先指出原版缺少哪些筛选行为，完成筛选后复跑并交付源码、启动说明和验收记录。

之后可按方向继续学习系统与硬件、图形与交互、人工智能、安全和科研方法。原创角色「拾迹」用发光的尾巴记录计算轨迹，陪学习者预测、追踪变化和核对结果。

课程方向参考 [ACM/IEEE-CS/AAAI CS2023 知识领域](https://csed.acm.org/knowledge-areas/) 与 [Nand to Tetris 课程项目](https://www.nand2tetris.org/course)。

## 本地运行

在项目目录执行 `npm run dev`，打开 [本地首页](http://127.0.0.1:4178/#/home)。执行 `npm test` 运行 Node 内置测试。项目使用原生 JavaScript、HTML 和 CSS，预览仓库中已经构建的版本无需安装依赖。

修改源码时，可打开 [源码预览](http://127.0.0.1:4178/?source=1#/home)。发布前执行 `npm ci`、`npm run build` 和 `npm run build:check`，一并提交 `assets/site-runtime/` 的发布产物。首页、可视化实验目录、知识图谱、普通课章及部分工作台可独立加载。普通课章请求当前课程的数据，课内实验在进入可读区域时启动。课程与实验入口共用源码渲染器和模型。新样式表应按级联顺序加入 `scripts/site-styles.json`。

学习记录保存在当前浏览器，包括最近选择的目标和各路线的完成自查。「我的学习 → 数据备份」可以导出 JSON 文件，也能预览备份中的记录数量并确认恢复。实验读数由模型和当前输入计算，界面说明模型采用的条件和读数含义。

代码工作台的 Python 使用随站分发的 MicroPython WebAssembly。任务约定函数接收和返回 JSON 数据，草稿按任务和语言保存在当前浏览器。运行说明和上游许可见 [MicroPython 文件说明](assets/code-runner/NOTICE.md)。

Java、C 和 C++ 仅在相应题目首次点击运行时加载编译器。源码和输入通过消息传到禁网的隔离 Worker。每次提交编译一次，所有用例各自启动一个新的运行实例。Java 使用 OpenJDK javac 与 TeaVM，运行库覆盖部分 Java API。C、C++ 使用 Clang 的 C17、C++17 模式，浏览器里的 C++17 关闭异常处理。[Java 运行时来源](assets/java-browser/NOTICE.md) · [Clang 来源](assets/clang-browser/NOTICE.md)

Java、C 和 C++ 练习包使用 Node.js 20 或以上版本调用本机的 JDK 17、GCC、Clang 或 MSVC。解压后执行 `node judge.mjs` 查看编译诊断和逐条输出。实验带来的输入可与同组预期值核对。自定义输入会输出实际结果，方便手算对照。[练习包使用说明](assets/native-coding/README.md)

## 发布和维护

静态应用使用 hash 路由，可部署到 GitHub Pages 的仓库子路径。仓库根目录包含 `index.html`、`src/`、`assets/`、`.nojekyll`、本地预览脚本、测试和维护文档。设计参考、验收截图、工作副本与同步备份存放在同级 `准备/`。访问 [GitHub 源码仓库](https://github.com/Lydoren/Insight-and-Foresight-A-Platform-for-Systematic-Learning-and-Interactive-Practice)。

- [架构与扩展](ARCHITECTURE.md)
- [仓库目录指南](docs/REPOSITORY_GUIDE.md)
- [素材清单与字体许可](docs/ASSETS.md)

字体按随附的 SIL Open Font License 1.1 分发。本仓库尚未为项目代码与课程内容声明统一开源许可。
