# 拾迹计算实验室

拾迹计算实验室面向从零开始学计算机的学习者。用可视化实验看见算法、空间投影和计算机系统的过程，再通过代码练习复算结果。从打字、文件和第一段程序逐步学到独立交付一个可运行、可验收的项目，课程路线和知识图谱提供先修顺序。

## 开始学习

下表链接用于本地预览。先在项目目录运行 `npm run dev`。

[首页首屏](http://127.0.0.1:4178/#/home) 提供代码练习和两条实验系列入口。首页下方可直接打开顺序查找与二分查找的对照。

| 入口 | 可以做什么 |
| --- | --- |
| [课程路线](http://127.0.0.1:4178/#/computer) | 从基础操作开始，进入编程、数据结构、算法、计算机组成、操作系统、网络、数据库和工程交付。每个方向页顶部可跳到配套课程、实验、编程和已有项目，实验与代码题按来源课程组织。 |
| [课程总览](http://127.0.0.1:4178/#/computer/catalogue) | 按方向或章节名找课，查看先修要求和学习进度。打开章节可直达实验、代码练习及知识图谱。 |
| [按目标学](http://127.0.0.1:4178/#/computer/path) | 在入门与开发、学科专项、科研与复现中选目标。18 条路线共 149 步，顶部金色节点可定位真实步骤，常用实验、代码与项目从当前步骤直接进入。 |
| [可视化实验](http://127.0.0.1:4178/#/computer-visual) | 首屏进入算法、二维与三维空间、系统与硬件或规则推理。用同一张图逐帧对照 BFS 和 DFS，再调整边的耗时查看路径何时改变。 |
| [实验目录](http://127.0.0.1:4178/#/computer-visual/catalogue) | 按主题、知识点或编程题名找实验。勾选「有编程练习」可直达对应代码工作区，复制地址可分享当前筛选。 |
| [算法可视化系列](http://127.0.0.1:4178/#/computer-visual/series/algorithms) | 按顺序学习查找、稳定排序、图遍历、加权选路和动态规划。每一步连到可操作实验和课程。 |
| [二维／三维空间实验](http://127.0.0.1:4178/#/computer-visual/series/spatial) | 先操作坐标变换和投影，再练习三角形像素覆盖、深度遮挡与光照。做完实验可返回本步骤。 |
| [科研复现实验](http://127.0.0.1:4178/#/computer-visual/catalogue/research) | 用查找计时、阈值评估、分组验证和重抽样练习复现。 |
| [算法工作台](http://127.0.0.1:4178/#/algorithm-workbench) | 给两种算法使用同一组输入，在图上方逐步播放和跳转关键帧。手机通过上方按钮切换算法并保留当前进度。查找、稳定排序、图上选路和背包取舍均可带当前数据做 JavaScript 或 Python 练习，再回到同组对照。 |
| [图上选路](http://127.0.0.1:4178/#/algorithm-workbench/path) | 修改道路权重，分别观察广度优先找最少边数、Dijkstra 找最小总成本。查看每次尝试的计算与原值，编程复算两项结果并回放，包括零权和不可达情况。 |
| [查找性能复现台](http://127.0.0.1:4178/#/experiments/searchBenchmark) | 固定输入和查询，先核对两种实现的首个原始下标，再交替实测。分别显示比较次数、索引准备时间和查询时间，可导出 CSV 与复现记录，把真实计时送进配对代码题。 |
| [分类阈值评估台](http://127.0.0.1:4178/#/experiments/thresholdEvaluation) | 在验证集调整误报、漏报代价和阈值，锁定条件后查独立测试。用得分、混淆矩阵和网页、邮件分组核对结果，再把同组工单送进代码工作台。 |
| [版本合并推演台](http://127.0.0.1:4178/#/experiments/gitMerge) | 沿提交图辨认分支和共同祖先，核对快进、自动合并与同一文件的冲突。逐文件选择保留版本，查看合并提交和发布检查，再用 JavaScript 或 Python 复算同组快照。 |
| [优先队列推演台](http://127.0.0.1:4178/#/experiments/priorityQueue) | 编辑入队和取出操作，逐帧观察数组与小根堆同步改变。比较优先级和到达顺序，把同组操作送进代码工作台或保存当前帧。 |
| [哈希索引推演台](http://127.0.0.1:4178/#/experiments/hashIndex) | 用快递柜编号练习线性探测。逐步看查找越过删除标记、登记查重后复用槽位，再用同组代码核对每项探查次数和结果。 |
| [算法设计与正确性](http://127.0.0.1:4178/#/learn/cs-algorithm-design/cs-algorithm-design-enumeration-baseline) | 从枚举参照、稳定归并和贪心论证进阶到背包状态表、倒序更新和复算报告。 |
| [空间计算实验室](http://127.0.0.1:4178/#/spatial-computing) | 旋转长方体或四棱锥，对照透视与正交投影。将同一场景带进 JavaScript 或 Python，计算屏幕坐标并回放原场景。 |
| [三维遮挡实验台](http://127.0.0.1:4178/#/experiments/depthBuffer) | 旋转两张三角面，点选像素对照颜色、深度与候选片元。比较反向绘制、等深和关闭深度测试，导出缓冲或用 JavaScript、Python 复算。 |
| [三维光照实验台](http://127.0.0.1:4178/#/experiments/diffuseLighting) | 转动平面、光源和观察方向，对照漫反射曲线、线性 RGB 和 8 位 sRGB。把当前参数带入 JavaScript 或 Python 复算，或下载可编辑、自检、离线运行的 HTML。 |
| [机器整数与定点表示](http://127.0.0.1:4178/#/learn/cs-machine-numbers/cs-machine-numbers-interpret-bits) | 从字长、二进制补码和溢出，学到扩展、截断、定点量化与传感器读数核对。 |
| [知识图谱](http://127.0.0.1:4178/#/map) | 浏览 530 个计算机体系知识点，展开直接先修、后续章节及应用。学习路径和路径自测使用同一范围，包含计算机方向需要的数学、数据与硬件基础。 |
| [编程练习](http://127.0.0.1:4178/#/practice) | 从代码工作台或章节题库开始，按课程或主题练习，查看提示和复查错题。 |
| [代码工作台](http://127.0.0.1:4178/#/code) | 34 道练习支持 JavaScript 和 Python 在浏览器执行。编辑器支持自定义 JSON 输入、语法高亮和分语言草稿。 |
| [Java、C、C++ 练习](http://127.0.0.1:4178/#/code/catalogue/all/q/%E6%9C%AC%E6%9C%BA%E7%BC%96%E8%AF%91) | 三道用时统计、门槛筛选与二分查找题支持五种语言。Java、C、C++ 可在浏览器里编译并运行原题用例，也可下载当前代码与测试到本机运行。 |
| [第一段程序推演台](http://127.0.0.1:4178/#/experiments/studyMinutes) | 用伪代码、JavaScript 或 Python 查看同一条执行轨迹。修改记录或门槛，逐步观察初始化、循环判断、累加和返回；切换错误版本定位合计在哪一行被清零，再到代码工作台复算同组输入。 |
| [UTF-8 字节预算](http://127.0.0.1:4178/#/experiments/textBytes/sample/accent) | 实验逐步展示字符、码点和字节。把同一组文本带到代码工作台核算后，回实验观察各步读数。 |
| [计算机科研方法](http://127.0.0.1:4178/#/computer/research) | 按算法性能、系统性能、AI 与数据、图形算法评估或软件可靠性选择先修课程、实验与报告任务。 |
| [规则推理台](http://127.0.0.1:4178/#/experiments/ruleInference) | 逐步查看哪些事实让一条规则成立，比较多前提、循环缺少起点和正反证据共存三种情境。 |
| [交换机学习台](http://127.0.0.1:4178/#/experiments/switchLearning) | 先预测帧的出口，再逐步核对源地址学习、未知单播、已知单播和广播。 |
| [DNS 缓存回放台](http://127.0.0.1:4178/#/experiments/dnsCache) | 比较直接切换、提前降 TTL 和零 TTL。逐帧核对权威记录及两台解析器的缓存，导出查询记录，或带着同一组参数用 JavaScript 和 Python 复算。 |
| [副本读取回放台](http://127.0.0.1:4178/#/experiments/replicaRead) | 先看一次提交何时能读到，再在同一日志对照允许旧读、读己之写和单调读。可编辑事件、核对等待或不可用、导出记录并用两种语言复算。 |
| [虚拟内存推演台](http://127.0.0.1:4178/#/experiments/virtualMemoryTrace) | 编辑读写地址记录，逐步查看 TLB、页表和物理页框。在同一记录上比较 FIFO 与 LRU，再用 JavaScript 或 Python 编写缺页计数器。 |
| [进程调度推演台](http://127.0.0.1:4178/#/experiments/scheduler/from/n-cs-os-process-thread-states) | 逐步重放任务到达、时间片耗尽、设备阻塞和唤醒。用相同任务比较先来先服务与轮转，再把运行日志交给 JavaScript 或 Python 代码练习。 |
| [并行树归约](http://127.0.0.1:4178/#/experiments/parallelReduction) | 逐轮观察奇数项怎样传到下一层，比较增减工人时的轮数与空闲槽。带着当前设置做汇总练习，再回到实验核对。 |
| [表达式编译推演台](http://127.0.0.1:4178/#/experiments/compilerTrace) | 编辑表达式，逐步观察分词、语法树、栈指令和数值栈。对照常量折叠前后的指令，再动手实现解释器。 |
| [表达式编译器实作](http://127.0.0.1:4178/#/computer-studio/project/compiler) | 点击记号或指令定位源码，并排查看原始与优化后的树、指令和数值栈。下载当前输入与同一份编译器源码，用 Node.js 离线运行并扩展随附测试。 |
| [事务并发推演台](http://127.0.0.1:4178/#/experiments/transactionReplay) | 编辑双会话操作顺序，比较读已提交与固定事务快照。跟踪回滚、条件预订和写偏斜，再用代码复算读视图。 |
| [SQL 查询实作台](http://127.0.0.1:4178/#/experiments/sqlWorkbench) | 在浏览器用真实 SQLite 写查询，用两套数据核对结果，比较有无索引的计划，并下载 SQL 与建表数据。 |
| [查找学习内容](http://127.0.0.1:4178/#/search) | 直接查找课程章节、可视化实验、图谱知识点、练习和项目。 |
| [我的学习](http://127.0.0.1:4178/#/me) | 回到上次打开的章节，查看近期记录，安排下一次学习，整理笔记、错题、实验和作品。 |
| [动手工作室](http://127.0.0.1:4178/#/computer-studio/typing) | 从基本键位练习到代码输入。项目页提供可编辑的任务看板、运行预览、交付清单和四个方向的独立项目。 |
| [学习记录服务](http://127.0.0.1:4178/#/computer-studio/project/service) | 在站内对照 HTTP 请求与响应。下载源码后用 Node.js 在本机运行，验证重发、读取和重启后保留记录。 |
| [传感器记录实作](http://127.0.0.1:4178/#/computer-studio/project/sensor) | 导入时间戳与 ADC 原始码 CSV，用时间线核对缺样、重复和超限，再以两点标定换算毫伏。可导出原始与核对记录，下载可编辑离线 HTML 或 Uno Rev3 采集示例。 |
| [命令行程序与数据实作](http://127.0.0.1:4178/#/learn/cs-cli-project/cs-cli-project-run-module) | 下载可运行的学习记录汇总程序，练习读入 JSON、检查输入、编写测试和交付。 |

[第一次独立交付](http://127.0.0.1:4178/#/computer/path/first-project) 分六步完成，依次是打字与文件、编写第一个函数、组织并校验记录、完成浏览器看板、运行本机记录服务、独立扩展与验收。先完成浏览器版任务看板，再下载 Node.js 服务，在本机验证 HTTP 请求、重发和重启后的记录。最后交付自主扩展的源码、启动说明和可复做的验收记录。

之后可按方向继续学习系统与硬件、图形与交互、人工智能、安全和科研方法。原创角色「拾迹」用发光的尾巴记录计算轨迹，陪学习者预测、追踪变化和核对结果。

课程方向参考 [ACM/IEEE-CS/AAAI CS2023 知识领域](https://csed.acm.org/knowledge-areas/) 与 [Nand to Tetris 课程项目](https://www.nand2tetris.org/course)。

## 本地运行

在项目目录执行 `npm run dev`，打开 [本地首页](http://127.0.0.1:4178/#/home)。执行 `npm test` 运行 Node 内置测试。项目使用原生 JavaScript、HTML 和 CSS，运行无需安装依赖。`scripts/serve.mjs` 提供本机预览。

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
