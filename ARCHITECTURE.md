# 架构与扩展

项目是单入口静态应用。GitHub Pages 直接提供根目录下的 index.html 和 assets/site-runtime 中的生产资源。运行时无需业务后端和数据库。内容规模与运行方法见 [README](README.md)，文件职责见 [仓库指南](docs/REPOSITORY_GUIDE.md)。

## 计算机学习主线

`content/computer-roadmap.js` 组织计算机方向、模块先修、章节入口和辅助内容。`pages/computer-path.js` 渲染首页和课程路线，`tools/computer-path.js` 根据模块先修生成学习顺序。`pages/computer-graph.js` 从同一课程节点构造当前概念的先修、后续与应用关系。数学、工程物理和数据方法在对应计算机课程中提供支撑。课程、搜索、练习、实验与图谱复用公共内容 ID，旧链接保留对既有学习内容的访问。

`content/computer-learning-paths.js` 定义 13 条目标路线，共 106 步。`pages/computer-goal.js` 在 `#/computer/path` 渲染目标入口，`#/computer/path/:goal` 可直达具体目标。每步复用课程、实验、练习或项目工作台。未单设操作链接的步骤沿用模块起点。`tools/goal-route-progress.js` 按已登记的路线及步骤 ID 校验自查记录，找出当前目标中第一个未完成自查的步骤。首次独立交付包含六步，从打字与文件走到浏览器看板、本机记录服务和独立扩展验收。

课程路线、章节正文和两种图谱详情共用 `tools/chapter-actions.js` 的 `chapterActionLinks`。实验从双向章节关联表取得，代码练习从已登记的课程链接取得。实验链接可以携带 `/from/:concept`，让实验页直接连接回对应章节。

`content/computer-visual-data.js` 为展现在主线上并可搜索的实验选择课程锚点。`pages/computer-visual.js` 在目录提供可操作的过程预览，筛选与分页始终在同一实验集合中进行。图遍历对照以一张图驱动 BFS 与 DFS 的独立轨迹。加权情境允许调整一条边的代价，并通过同一组边比较 BFS 与 Dijkstra 的路径与耗时。算法工作台链接携带当前权重和观察帧。

空间计算实验由 `labs/spatial-projection.js` 计算三轴变换、相机基底和投影。`components/spatial-diagrams.js` 用同一模型结果绘制三维观察视图和二维屏幕，两处共享顶点编号。`pages/spatial-computing.js` 管理控制、读数、键盘操作及观察视图。实验回放链接记录模型与投影参数，浏览器按参数重算结果。

透视投影课通过 `labs/projection-lesson.js` 复用投影计算，跟踪同一个例题的模型、相机和像平面坐标。改动深度的独立练习与推演使用同一公式。

`pages/typing-entry.js`、`pages/project-gallery-entry.js` 和独立实验入口分别承载键盘练习、项目目录与首段程序推演，首访不加载完整应用。最后一练的原文在 `tools/typed-program.js` 校验后只写入会话完成标记，代码区重建固定示例，不读取任意存储文本。项目开发仍由 `pages/computer-studio.js` 提供，`tools/computer-studio.js` 负责正确率、字符速度、进度和项目验收记录。可编辑任务看板由 `assets/studio-task-board.html` 提供，供源码预览、浏览器运行和下载。`components/shiji.js` 根据活动显示对应动作，动画和页面流光都响应减少动效设置。

## 代码练习与内容搜索

`content/coding-exercises.js` 统一定义每道题的起始代码、输入、期望输出、提示和课程链接。`pages/coding-workspace.js` 使用这些数据渲染、运行与评分。示例和完整测试分别运行。通过完整测试后记下语言与任务，草稿也分别保存。

`tools/code-runner.js` 在需要时从站内加载 MicroPython。JavaScript 和 MicroPython 都在沙盒 iframe 内启动的独立 Worker 中运行。代码和输入经消息传入，运行环境限制网络访问、消息体大小与运行时间。完成、取消、超时和离开页面都会释放当前运行资源。运行时文件的版本与许可见 [MicroPython 文件说明](assets/code-runner/NOTICE.md)。

`tools/search-scopes.js` 复用站内课程、实验、图谱、练习和项目索引。关键词和范围可保留在搜索链接中，后退时恢复页码与浏览位置。科研方向复用课程路线的先修与返回机制，并为每个主题链接相应实验和代码任务。

## 学习工作台

`pages/account.js` 提供八个学习子页。概览通过 `tools/learning-dashboard.js` 汇总课程访问、已有答题和复习记录。打开真实章节时记录最近阅读时间，最多保留 120 个不同章节。较早的学习记录缺少时间时，页面展示对应的活动名称。课程进度根据进入计算机主线的课程章节逐项计数。

`tools/learning-backup.js` 校验版本 1 的学习记录导出，并复用 `core/storage.js` 的记录转换。备份包含目标选择和分步自查。学习者查看数量并确认应用后，页面先保存再更新内存状态。代码草稿和动手工作室使用各自的本地存储键。

## 知识表示与规则推理

`content/knowledge-reasoning-course.js` 将事实、前提、前向推理、证明边界、表示选型和综合案例依次组织为六章。课内实验与目录中的规则推理台调用同一模型。正向和反向证据用独立符号表示，两者可以同时存在。实验从已知事实计算能到达的结论，并保留触发规则与缺少的前提。

## 局域网与项目交付

`content/local-networks-course.js` 把一跳通信、帧边界、检错、交换机学习、媒介访问和跨网交付接成六章。`labs/switch-learning.js` 用四个符号端口计算每帧的学习表和出口。课内与独立实验使用同一模型。桌面课内推演在右侧同步显示当前转发表，窄屏在实验下方显示转发表。

`tools/virtual-memory.js` 计算每次读写后的地址翻译、权限、TLB 和页框快照。`labs/virtual-memory-ui.js` 在缺页处理课和独立实验共用该模型。教学模型使用两项 TLB 和二至四个页框，比较 FIFO 和 LRU。未映射、写保护和越界访问各自计数，均不进入物理内存。

`tools/cpu-scheduling.js` 生成单核调度事件、运行区间和每个任务的读数。`labs/cpu-scheduling-ui.js` 继续使用 `scheduler` 实验 ID，课程来源决定默认案例，会话按案例恢复。保存的调度记录通过完整保存时间定位，旧记录在经典三任务基准上恢复原策略和时间片。编程练习入口把运行片段传给当前标签页的 `#/code/scheduler-log-metrics/trace`，两种语言使用既有代码运行器。

`tools/expression-compiler.js` 为教学算术语言计算词元、语法树、两种栈指令和运行帧，诊断保留源码或绑定文本的半开范围。`labs/compiler-trace-ui.js` 随章节打开对应阶段，使用 `compilerTrace` 实验 ID。成功执行的指令可带给同一标签页的栈机器题。条件与类型实验保留原 `expressionTrace` ID 和复现协议。

`tools/transaction-replay.js` 从两条会话计算提交视图、行版本和预订回执，区别行锁占用、快照写入失败和行版本条件失败。`labs/transaction-replay-ui.js` 随章节选择案例，在同一步对照两种读法，并把指定行的已提交历史传给同一标签页的快照编程题。

`labs/sql-workbench-ui.js` 提供草稿、表结构、结果和实际查询计划。每次运行由 `tools/sql-workbench-worker.js` 在独立的内存教学库中准备和执行单条只读查询。检查题在同结构的教学数据与核对数据上分别运行。运行库来自随站分发的 SQLite 3.54.1，页面可按 GitHub Pages 的仓库子路径加载。

`pages/study-service-project.js` 使用 `tools/study-service-demo.js` 在站内演示创建、重发、冲突、无效字段和读取。下载包包含独立 Node.js 服务、前端、测试与启动说明。它以本机文件保存学习记录，目标是核对请求键、应用结果和重启后的状态。示例服务通过相同请求键返回已有记录。POST 的一般重试语义参见 [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)。

## 数据如何到达页面

~~~mermaid
flowchart TD
  Entry[index.html] --> App[app.js 路由与事件]
  App --> Pages[pages 页面组织]
  App --> Navigation[core/navigation 会话内位置与筛选]
  Pages --> Context[core/context 内容与状态入口]
  Context --> Content[content/index 内容聚合]
  Content --> Curriculum[基础内容与分层课程扩充]
  Content --> Depth[lesson-depth 与 course-cases]
  Content --> Questions[分层扩充题库与 reasoning-questions]
  Pages --> Systems[course-system 学习阶段与先修]
  Pages --> Transfer[transfer 与 transfer-scenarios]
  Pages --> Components[components 展示组件]
  Pages --> Tools[tools 查询 布局 校验]
  Pages --> Path[学习路径规划]
  Path --> Prereq[章节先修与完成、错题记录]
  Context --> Storage[core/storage 本地记录]
  App --> Labs[labs/index 实验注册与清理]
  Labs --> Models[纯计算模型]
  Models --> Scenes[labs/scenes 四科学科绘图]
  Scenes --> Workbench
  Labs --> Workbench[参数 图形 播放 观察]
  Workbench --> Storage
~~~

`app.js` 协调 hash 路由、全局事件和实验挂载。`pages/` 输出页面结构，`core/context.js` 汇总共享状态、内容和工具。`projects.js` 调用项目工作簿，`knowledge.js` 调用各图谱视图。

内容层不操作 DOM、不访问用户记录；模型与查询可以独立测试。一次学习沿着“学科 → 课程 → 章节 → 知识点 → 实验/练习 → 迁移训练/项目 → 学习记录”连接，各入口复用稳定 ID，不为图谱、题库或实验另建课程目录。

## 从知识图谱生成学习清单

`tools/pathway.js` 接收目标节点、章节完成记录和待复核节点。从目标逆向遍历明确标记的先修，先输出依赖，再输出本章。已访问集合避免多次列出共同先修，递归栈识别环，缺失引用会报错。若目标涉及 V 个节点和 E 条先修，计算量为 O(V+E)。应用或相关关系可在图谱查看。

`pages/pathways.js` 提供下一步学习、关联练习、实验、图谱与清单导出。链接携带目标节点 ID，返回时可恢复目标。课程路线按学科阶段给出全局顺序，学习路径规划针对目标列出所需章节。两处共用同一课程库。

`tests/pathway.test.mjs` 对每个可选目标检查先修出现顺序，核对图边与节点中的先修声明，并将全部课程章节与知识点逐一对齐。

## 路径自测与实验对照

`tools/path-check.js` 接收已拓扑排序的步骤，保留目标，并从前面的区段选出不重复的知识点。重测轮数决定取哪个知识点及哪一道题。答错或跳过的知识点如果存在另一个已错先修，会先推荐较早的先修。依赖扫描经过未抽题的中间章，也保留彼此独立的薄弱起点。页面逻辑位于 `pages/path-check.js`，题目、进度和参数通过稳定 ID 校验。标签页会话可恢复本轮答案；课程完成与正式练习作答沿用原有记录。

`labs/comparison.js` 在支持对照的模型中，把固定参数与当前参数放到同一进度计算。曲线、分布、读数及 CSV 都从模型结果派生。`labs/teaching-math-cs.js` 与 `labs/teaching-physics-data.js` 通过公共注册表进入课内演示、实验目录及图谱。

## 模型检验

`content/model-cases.js` 按学科声明拟合与留出观测、稳定课程锚点和案例边界。拟合函数只使用拟合分区，公开后由同一个模型实例预测留出记录。评分约定为观测减预测，使用平均绝对误差描述本批次。两组条件之间的选择可以不同，避免把某种模型写成固定正确答案。

`tools/model-check.js` 负责数值计算、报告和本地状态验证，`pages/model-check.js` 负责选择及公开流程，`components/model-check-chart.js` 绘制实际使用的参数和结果。浏览器仅保存分区编号、步骤和用户选择，固定教学观测由课程库提供。

## 实验设计与参数深链

`tools/experiment-design.js` 为四科声明可调参数、条件区间、模型读数与双目标。矩阵复用实验中心的计算模型。改变目标重新判定已计算的读数。缺少分母等情况保留空值，统计按当前矩阵覆盖范围解释。

`pages/experiment-design.js` 展示参数表、选中条件、目标和导出，`components/experiment-design-plot.js` 按同组输入绘制曲线。实验链接只包含实验 ID、学科和矩阵行列。路由校验后从定义重建参数和观察步，当前场景与普通实验的暂存状态独立。

## 目录与插图加载

实验目录预取与窗口宽度匹配的首图，八种主题共用一张图标条。结果卡片接近视口时加载插图，筛选改变时断开旧的观察器。科研方向卡片只在进入科研主题后挂载。

首页由 `pages/computer-home.js` 渲染。六个阶段的插图共用一张透明 WebP，进阶入口延后读取插图。`components/home-visuals.js` 在独立入口和完整应用中复用，按三个课程的真实章节键统计本机进度。课程数量、路线数量、阶段顺序和章节对应关系由测试校验。

知识图谱入口与首页的主按钮、进度卡共用 `nextIntroLesson`，只看已完成章节。图谱以课程及章节标识匹配对应概念。选中其他概念后保留浏览位置，点击「回到学习进度」恢复推荐。首屏数据保留 18 节和任务看板网页结构的概念正文，全文查询和其他概念的正文按需加载。入门课内实操和独立可视化实验各有筛选条件，编程基础的六个编辑器也可以从「可写代码」找到。

入门课的六个短练习按章节加载 `pages/lesson-intro.js`。`tools/intro-practice.js` 处理键盘、文件、路径和浏览器检查。`pages/intro-files.js` 对接 `tools/intro-text.js` 的字节编解码和 `tools/terminal-files.js` 的模拟终端。编辑和保存动作只更改课内控件，用户输入的路径不传给浏览器请求。首页推荐、进度图和课末建议共用 `content/introductory-path.js`。学习进度由已有的完成按钮写入，刷新页面可重新练习。

编程基础六节课按课程加载 `lesson-programming.js`。`content/programming-practice.js` 管理题面、样例和两种语言的单行改动，`tools/programming-frames.js` 独立计算目标步骤。实际值来自现有的隔离运行器，逐组比对返回类型与数值。仅完整核对四组通过后，编辑区才显示本节记录按钮。课程页底部仍可按阅读情况手动记录。`sessionStorage` 以章为单位保存两份代码和选择的语言，切换路由会中止运行，重载不沿用判题结果。两种课内练习共用 `first-lessons.css`。

数据处理与分析按课程加载 `pages/lesson-data-practice.js`。`tools/data-practice.js` 负责清洗、聚合、连接表与核对结果，课内表格和柱状图共用同一组记录。最后一节默认衔接任务看板项目，带有目标路线的访问保留返回入口。

构建时将 `content/introductory-path.js` 的 `firstLessonArt` 写入入口页。直接访问这 18 节课时，入口脚本加载后按章节预取对应的拾迹插画及当前屏幕所需的背景图。

课章通过 `content/lesson-entry-data.js` 按课程复用请求，校验课程、章节标识和大纲。明确失败后重试一次，通常在请求挂起 7 秒后另起一次请求，先得到有效数据的一方生效。省流模式不并发补发。课内推演根据模型加载专用、标准或扩展模块。跨章工作簿复用 `components/workbook-controller.js`，只有涉及作业的章节才加载工作簿模块。归档的测量作业收尾章沿用关联路线，不计入课程总数。

课程总览和图谱学习路线共用 `components/catalogue-covers.js`，按视口加载图带或课程图解。课程名、链接、学习进度和展开状态独立于插图。图带下载期间及失败时保留方向图标。异步回调会核对卡片仍属于当前页面，防止迟到的资源替换新页面内容。

## 算法工作台

`tools/algorithm-workbench.js` 校验查找、排序、图上选路、背包和 A* 五类输入，分别生成两个算法的状态快照。各帧记录此时的候选项、已写内容、操作计数与解释。`pages/algorithm-workbench.js` 重用实验播放控制，在同一观察帧上显示两侧状态。较短的轨迹结束后保留末帧。路由变更或离开标签页停止播放。

查找与选路的预测由 `tools/trace-decisions.js` 读取两张相邻快照生成。二分查找将暂存的等值下标与半开待查区间分开，顺序查找与二分查找均返回首个命中位置。广度优先按边数选路，Dijkstra 按总权重选路，完成时同时展示边数和真实代价。

`content/trace-topics.js` 为算法实验提供统一的页签、侧栏与图谱节点。查找和 A* 的代码链接保存规范化参数和当前帧，跨窗口打开时先校验输入和进度，随后重新计算期望输出。A* 题同时验证永久关闭、允许重开两种策略的代价和重开次数。

算法、空间计算、可用性复测与实验系列按入口单独构建，页面所需的样式随各自入口模块传输。`index.html` 按路由预取入口和首图。空间计算的四步推演共用相机基底、顶点选择和投影结果。

关键帧链接包含规范化输入和帧号。打开后重新计算，不依赖原浏览器状态。`components/site-light.js` 合并鼠标更新，通过底层光斑改变纸面背景，并响应系统和站内减少动效。

## 专题与复习

`content/studies.js` 是八个专题及 32 个深入环节的纯数据源，按稳定的 courseId/chapterId/lab 引用已有内容。`tools/studies.js` 负责严格数值解析、核对、进度和 Markdown 导出；`pages/studies.js` 负责目录、环节导航、输入和保存。专题不是课程副本，也不自动标记课程完成。公开解释不被自动评分。

`tools/review.js` 由 completed、bookmarks、answers 与 reviews 计算去重的章节清单。错题发生时间晚于 reviewedAt 时覆盖未来 dueDate 的暂缓状态；其他情况由本地日历日期判断到期。用户选择 1/3/7 天间隔，这是手动复习安排，不是学习效果预测算法。`pages/review.js` 管理筛选、回忆、要点展示和排期；原题仍在练习中心完成。

两模块共享 `zhiwei-learning-v1`，在旧 schema 上增加 `studies[专题/环节] = {answer, reflection, checked, updatedAt?}` 与 `reviews[课程/章节] = {recall, dueDate?, reviewedAt?}`。存储层限制长度、校验日期并拒绝非法结构；没有新增 key 迁移或重置旧字段。`checked` 必须配合当前答案再次计算才能表示数值通过。

路由：`#/studies`、`#/studies/subject/:subject`、`#/study/:id/:step?`、`#/review`。课程/章节提供进入专题和加入复习入口，搜索索引加入 8 个专题及 32 个环节。导航缓存保留复习筛选、选中章节与局部滚动。

`components/study-art.js` 用 SVG 裁切单个九格插画图板；8 个专题与复习各用独立区域，图像仅作装饰。`styles/studies.css` 负责三类连续布局及手机适配，字体继续使用本地 NotoSC。参考图和运行页面的插画、字号、内容长度存在差异，不能称为像素级一致。

## 内容聚合

`content/index.js` 是课程、知识、关系、题目和项目的公共出口：

1. `base.js`、`physics.js`、`data.js` 提供基础学科内容。
2. `curriculum-extension.js` 扩充课程、应用章、知识节点、关系和实验绑定。
3. `curriculum-advanced.js` 继续深化，形成每系列 10 门、每门 6 章的结构。
4. `curriculum-202611.js` 增加12门、72章、216题与16项迁移训练；`curriculum-nov-depth.js`、`curriculum-nov-contexts.js`、`curriculum-nov-cases.js`、`curriculum-nov-transfers.js`分别维护推演、独立题干条件、综合案例和配对情境。
5. `lesson-depth.js` 为章节提供分步推演、误区与迁移任务。
6. `course-cases.js` 按课程 ID 配置课程综合案例，挂到各课程末章的 `caseStudy`，不增加或替换章节 ID。
7. `practice-expansion.js`、`advanced-questions.js`、`reasoning-questions.js` 依次扩充基础题库，前序推理题使用 `qr-` ID，2026 年 11 月的数值与解释题使用 `qn-` ID，选择题选项轮换时同步换算答案位置。
8. `core-curriculum.js` 将四科主干课程稿接入公共内容模型，共补充 12 门课程、72 章、72 个知识点和 144 道 `q-core-` 练习。
9. 四个学科的衔接课与 `bridge-links.js` 补充 13 门课程、78 章、156 道练习，将既有章节中的先修概念和跨学科应用连到公共图谱。
10. 四科 `advanced-*-courses.js` 用同一适配层加入 12 门进阶课程、72 章与 144 道练习，复用课程阅读、综合案例和图谱入口。
11. `next-*.js` 在 `src/content/` 中定义四门进阶课及 48 道练习，在 `src/labs/` 中定义与课程相连的交互模型和绘图。两层分别由 `core-curriculum.js` 和 `expansion.js` 注册。
12. 四科 `experiment-*-courses.js` 增加 8 门课程、48 章和 96 道练习。课程草稿中的 `simulation` 同时绑定章节内的工作台和对应知识点。
13. `transition-foundations.js` 提供近似误差、浮点可靠性、相似实验和测量误差四门衔接课，通过公共内容入口接入课程序列、图谱和题库。配套模型及绘图位于 `labs/learning-path-*.js` 和 `labs/coverage-interaction-*.js`。
14. `continuity-*.js` 提供四门六章课程及 28 段既有章节修订。模型及绘图位于 `labs/continuity-models.js` 和 `labs/continuity-visuals.js`，八个实验共用 `expansion.js` 播放和保存。

`course-system.js` 提供通用课程组织与先修，供章节、原有进阶工具和图谱视图共用。`transfer.js` 聚合旧训练、`transfer-scenarios.js` 与 `curriculum-nov-transfers.js` 的 40 项情境，均引用公共实体。

`revision.js` 按各批次四科修订中已有的稳定章节 ID 深化 120 章，接在原章节与课程案例聚合之后。正文、公式、例题、图谱说明与新增练习使用同一份内容。`experimentBindings` 连接十二个实验及现有章节。新增题使用 `q-revision-` 前缀，保留原题和学习记录。实验计算与 SVG 由 `labs/coverage-*.js`、`labs/continuity-*.js` 的模型和绘图函数负责，经 `expansion.js` 注册，共用播放、参数、保存和 CSV 导出。

`pages/course-routes.js` 根据实际章节查询题目和实验，课程行直接进入课程、对应题单和配套实验。`#/practice/course/:id` 将题目范围限定为相应课程。课程插画优先使用已有的独立图板，新增实验不会覆盖课程图板。

`content/dynamic-*.js` 按学科补四门六章课程及四科各六章的旧课深化。四个新实验由 `labs/dynamic-lessons.js` 提供计算和绘图。课内与实验中心复用同一工作台，`#/experiments/:id/from/:conceptId` 仅在验证来源章确实和实验相关时显示返回入口。

`components/worked-steps.js` 负责章节例题和综合案例的逐步阅读。进阶实验离开时暂存参数、进度、速度、对照和观察，再进入同一实验时从暂停状态恢复。会话最多保留 24 组，主动保存继续使用原学习记录。

| 实体 | 主要结构与约束 |
| --- | --- |
| subject | 唯一 ID、名称、说明；外观由 core/subjects.js 补充 |
| course | subject、title、level、summary、chapters、concepts |
| chapter | 正文、公式、例子、要点、concepts、depth；可选 simulation、caseStudy |
| depth / caseStudy | scenario、steps、mistake、transfer；案例另有 title |
| knowledge | courseId/chapterId、prerequisites、可选 experiment |
| edge | from、to、type；区分前置、关联、应用；跨学科联系给出解释 |
| question | courseId/chapterId/concept、题干、选项、答案、提示、解析 |
| project | concepts、五阶段任务、输入、成果和检查要求 |
| transfer task | 两个 scenes、已知量/结果/单位、关系选项、开放解释及公共引用 |

章节归属与知识先修不同：每章属于一门课程，知识点可能有多个先修。先修不得成环，跨学科边不能只因名称相近而建立。项目参与学科由知识引用推导，旧 `subject=both` 继续兼容。已有实体 ID 不改名，新增内容使用新 ID。

## 六种知识图谱

| 视图 | 数据与实现 | 表达的含义 |
| --- | --- | --- |
| 关系网 | tools/graph-layout.js、pages/knowledge.js | 真实知识点关系；概览控制密度，完整模式展示全部节点 |
| 知识树 | tools/knowledge-tree.js、components/knowledge-tree.js | 学科、课程、章节的组织层级；支持展开、搜索与节点选择 |
| 学习路线 | tools/knowledge-views.js、pages/knowledge-views.js | course-system 的四个建议阶段，包含章节完成情况 |
| 概念邻域 | 同上 | 当前概念直接前置、后续/应用与关联；不生成传递边 |
| 课程联系矩阵 | tools/knowledge-matrix.js、pages/knowledge-matrix.js | 按来源/去向课程聚合已有知识点边；单元格查看原始关系和章节入口 |
| 学科全景 | tools/knowledge-panorama.js、pages/knowledge-panorama.js | 按学科和阶段定位全部课程；连线仅使用 courseDependencies 中明确配置的课程先修 |

矩阵按 `[fromId,toId]` 保存选择，重复知识边按 from/to/type 去重。对角线代表同一课程内部关系，混合关系以分色表示；空白表示未配置直接关系，不证明绝对无关。关联边按原始存储方向放置，不据此推出先修方向。

六种视图共享公共知识点和课程。树的层级、路线的阶段和矩阵的聚合均不冒充因果关系或整门课程先修。完成/复习标记来自学习记录，不代表经过验证的能力诊断。

## 实验模型与界面

`labs/index.js` 统一注册实验并分发挂载、缩略图与清理。各层的职责如下。

- `simulations.js`：首批数学、算法模型与界面；部分旧实现仍作为兼容出口。
- `science-models.js` / `science.js`：物理、回归和样本统计的纯计算与工作台。
- `extension-models.js` / `extension-config.js` / `extension.js`：13 个扩充实验的模型、参数与假设、工作台、播放控制和保存。
- `advanced-models.js` / `advanced-config.js` / `advanced-visuals.js`：过程实验聚合入口，包含原有 16 个模型及 inquiry 系列。
- `inquiry-models.js` / `inquiry-config.js` / `inquiry-visuals.js`：新增 8 个实验及升级后的向量合成，共 9 组确定性模型、配置和学科图形。
- `tactile-math-cs-*.js`、`tactile-physics-data-*.js`：16个新增实验，分别拆分参数配置、纯数值模型和材质场景；通过 advanced 聚合。统一播放接口为整数 step 和 totalSteps，连续内部进度由适配器换算。
- `advanced.js` / `playback.js`：41 个过程配置共用工作台、播放/暂停、单步、进度定位、重播与速度控制；调参会重新开始，清理会停止播放。
- `scenes.js`：统一的 `labScene(type, parameters, result)` 绘图分发入口。`scenes-math.js`、`scenes-cs.js`、`scenes-physics.js`、`scenes-data.js` 保留各12个原实验并与新增场景共同覆盖各16个实验，接收实际参数和模型结果，返回 SVG/HTML；未知类型返回 null。它们不定义学习记录，也不替代数值模型。

挂载层先计算模型结果，再交给 scenes 绘制图形；参数、指标、播放和记录由工作台负责。原有 visual 函数继续保留兼容回退，不删除既有模型或更换实体 ID。四科场景使用透明背景，与参数、指标和记录组成连续页面。

向量采用等比例坐标和真实平移；计算机实验显示实际数组/动态规划状态；RC 显示理想电路的响应；共振用驱动频率扫描而非假装时间振动；数据实验明确使用期望数量和已知入样率。13 个 extension 实验也接入共用播放控制，其中抛体、冷却沿物理时间推进，其余扫描配置参数或算法步骤。science 的运动/单摆与 simulations 的二分查找/排序保留原有播放。静态调参实验不据此获得物理时间轴，播放语义必须按实验说明。

实验复现使用 `labs/reproduction.js` 组装和校验 JSON。从工作台提取已注册控件参数，重算起点与选中帧，选中步为零时使用末帧。导入时校验格式版本、控件范围、阶段上限和字段类型。页面在内存中对照两个观察点，数值采用绝对及相对容差，缺省结果保留为空。从复现页打开实验时使用独立会话键传入参数和阶段，常规会话中的草稿与对照不被覆盖。

`tools/repair.js` 连接错题、学习状态和图谱先修，保存最近一次错选和两题核对结果。加载旧状态时，从已有练习答案初始化尚存的错题记录。选择补学章节时只遍历显式先修边，优先显示已有错题的前置概念。换题仅使用同一概念和不同题干的既有练习，未作答的优先。核对结果保持在修复记录中，原练习答案不会被自动改写。

开放作业由 `content/open-assignments.js` 配置任务、原始输入、列口径与参考计算。`tools/open-assignment.js` 复用站内 CSV/TSV 解析器，验证学生结果的列、条件编号和有限数值，再逐项核对误差。它只接受结果数值，从可信任务数据生成核对基准。草稿进入既有本机学习状态，可与文字依据和自查结果一同导出。

统一接口为 `mountSimulation(host, type, { onSave }) → cleanup`。保存调用 `onSave({ type, parameters, result })`，观察文本位于 `result.observation`；过程状态保存在 `parameters.step`。app.js 增加时间并写入存储，回传保存是否成功。未定义结果使用 null，不伪装为零。

“我的实验记录”复用配置格式化参数、结果和观察，同时保留完整 JSON。格式化不得改变原快照，旧字段需要兼容。离开页面调用 cleanup 释放监听与计时器；适用的同页更新保留挂载节点和参数。新增实验可在配置中指定课程/章节，不必覆盖章节已有 simulation。

## 练习中心

`pages/practice.js` 依据学科、阶段、课程和章节限定题库范围，处理提示、作答、题目定位与错题复习。`tools/practice-session.js` 管理固定检测题单与评分。检测按课程轮换选题，尽量覆盖不同章节，作答草稿在交卷后才写入原有的答题记录。课内练习链接和知识点链接仍使用原题目与概念 ID。

## 迁移训练与项目工作簿

`pages/transfer.js` 组织目录、双情境作答、检查、保存和导出。`components/transfer-art.js` 使用装饰图；`transfer-figures.js` 与 `transfer-applied-figures.js` 根据真实已知量生成教学图。`tools/transfer.js` 执行数值解析、容差比较、关系选择校验和文本导出。

训练完成需要检查两次结果、共同关系并写解释。解释非空只表示流程记录齐全，不表示推理已被判正确。修改作答撤销上次检查，参考解释在检查之后显示。

`pages/computer-studio.js` 提供计算机项目入口，`pages/projects.js` 接入工作簿与调查样例。`pages/project-workbook.js` 负责工作簿和输入保存，`tools/project-workflow.js` 负责五阶段定义、各项目的交付标准、记录校验与 Markdown 报告。

工作簿依次组织需求、方案、执行、检查和交付。检查表包含条件、预期、实际和自查结论。至少一行完整，且所有已填写行均标为符合预期，才能完成检查阶段。修改检查证据会清除对应旧结论，报告沿用原检查编号。系统核对记录齐全及自查状态。旧数字键阶段笔记保留在“原阶段记录”中并进入导出，新字段放在原 notes 对象的 `wf-` 键下。

## 路由与使用连续性

构建时将 `src/core/module-preload.js` 内联到入口 HTML。加载器和运行文件的内容共同决定版本号，预载、动态导入与按页样式使用相同版本。支持模块预载的浏览器只执行第一个成功的模块地址。首次请求明确失败时立即尝试一次备用地址，持续 7 秒没有结果时保留原请求并尝试备用地址。省流模式跳过计时触发的并行请求，离线、后台和已经切走的页面推迟重试。若备用请求先失败，仍接受原请求随后成功的结果。此机制从收到 HTML 后才生效。

图谱总览和学习路线首屏包含完整关系、索引、操作入口和默认选中节点的正文。其他节点的正文与例题由同版本的 `graph-details.js` 提供。选中节点时先显示标题、关系和可用操作，加载完成后原位补入讲解。检索期间可继续切换节点或修改条件。正文到达后只更新当前页面的最新操作。其余图谱视图和具体概念的直达链接会并行请求正文包。数据安装前核对全包的节点顺序及所属章节，失败时保留可操作的索引。

章节直接对应的编程题仍归属原章。对于共享实验，`src/content/lab-coding-practice.js` 按知识点指定相关代码题和可核对的学习任务。只有当前章与题目使用同一实验、该章没有直接配题且有明确内容对应时，课程目录、方向、章节与图谱才提供这条实验编程入口。

导航图集与罗盘由启动模块提供，完整应用在同一文档内复用对象地址。键盘、项目目录、迁移训练和编程页面的所需样式随对应模块加载。本地图片恢复覆盖 HTML 图片、响应式候选图和 SVG 内嵌图片。若首屏图在 6.5 秒后仍未显示，先保留原请求并尝试备用地址。快速重试仍失败或探测一直未返回时，再等 12 秒或等网络恢复，优先为可见图片补载一次。相同地址合并，延后补载同时最多两张。加载成功后才切换地址，保留版本参数。离开页面、切换角色动作或进入省流模式后跳过未开始的补载。

`components/site-navigation.js` 保持全站导航 DOM 稳定，按路由同步所在模块。窄屏可展开全部入口，切换页面时把键盘焦点移到主标题，返回时从会话快照恢复位置和筛选。实验目录按学科、课程、章节检索，筛选时保留实时工作台及其参数。

| 路由 | 用途 |
| --- | --- |
| `#/home`、`#/computer/:module?` | 首页、计算机课程路线与模块 |
| `#/computer/path`、`#/computer/path/:goal` | 按目标学，打开最近选择的路线或直达指定路线 |
| `#/courses`、`#/series/:subject` | 兼容旧课程入口并显示对应计算机方向 |
| `#/learn/:course/:chapter` | 章节、例题、综合案例、内嵌实验和笔记 |
| `#/map`、`#/map/:subject`、`#/map/node/:id` | 模块图谱、关系网、节点详情 |
| `#/map/tree`、`#/map/route`、`#/map/neighborhood`、`#/map/matrix`、`#/map/panorama` | 其余图谱视图；支持追加学科 ID |
| `#/computer-visual`、`#/experiments/:type` | 实验目录、过程预演和独立实验工作台 |
| `#/algorithm-workbench` | 算法逐步对照，支持精确重放 |
| `#/practice/:subject` | 学科练习；课程在页面筛选 |
| `#/practice/question/:id`、`#/practice/concept/:id` | 题目或概念练习深链接 |
| `#/transfer`、`#/transfer/:id` | 迁移目录与双情境训练 |
| `#/computer-studio/typing`、`#/computer-studio/project`、`#/computer-studio/project/service`、`#/project/:id` | 打字训练、浏览器项目、学习记录服务、项目工作簿 |
| `#/search`、`#/analysis` | 搜索、CSV/TSV 分析 |
| `#/me`、`#/me/plan`、`#/me/notes`、`#/me/works` | 学习概览、计划、笔记、作品 |
| `#/me/experiments`、`#/me/data`、`#/me/settings` | 实验记录、数据导出、阅读设置 |

hash 路由无需服务器重写；资源相对 index.html，适合静态站点子路径。新增路径不得占用实体 ID 或破坏旧深链接。

`core/navigation.js` 用内存 Map 记录最多 60 个路由的临时视图、页面和局部滚动、展开项及可定位焦点。app.js 在切换或重绘时调用捕获/恢复；它不写学习记录，刷新后不保证保留。恢复焦点、列表筛选与实验挂载分别处理，避免一次保存或检查使用户突然跳走。

## 持久化与临时状态

`state` 是学习记录，`view` 是当前筛选、题目选择和界面模式。存储 key 保持 `zhiwei-learning-v1`。

| 字段 | 含义 |
| --- | --- |
| completed / notes / bookmarks | 章节完成、笔记、收藏 |
| goalPath / goalRouteProgress | 最近选择的目标 ID、各目标已完成自查的步骤 ID |
| answers | 最近选择、正误、时间 |
| experiments | 实验类型、参数、结果、观察和时间 |
| projects | 阶段、notes（含 wf- 字段）、调查处理选择、完成状态 |
| transfers | 两次输入、关系选择、解释、检查与保存时间 |
| plan | 稳定 ID、文本、状态；可选日期、课程与预计分钟 |
| analysisRecords | 来源、行列概况、参数与统计摘要 |
| settings / lastLesson | 阅读偏好与继续学习位置 |

`storage.js` 校验并兼容已有数据。保存失败须反馈。计划操作使用稳定 ID。CSV 原始数据仅保存在当前内存，分析记录保存摘要。版本 1 JSON 备份可从学习工作台导出，经预览和确认后恢复。

练习的状态筛选与错题复习保存本轮题目 ID 快照，检查后不会因状态改变而跳题。已检查选项锁定，阶段检测检查前隐藏提示与概念引导。搜索不索引答案和解析；题图只在与实际题干匹配时出现。

## 样式和扩展约定

全局样式由 styles.css 提供，各页面与 labs 样式按 index.html 的顺序加载。series.css、knowledge-matrix.css 分别负责新模块；reading.css 最后统一标题、正文大小、色彩对比和阅读间距。v2/v3/v4 文件仍包含有效规则，合并前必须检查具体选择器、层叠与断点，不能整份按名称删除。

学科系列使用四张独立透明 PNG 主图和连续课程行；练习、迁移训练、项目目录与工作簿用留白和细分隔线区分内容。实验独立页由 `#main .experiments-v4` 作用域统一覆盖旧工作台面板底色，保留科学图内必要的器件、区域和网格，避免学科样式重新带回多层卡片。

本轮 64 个实验各有独立参考图，另有4张学科系列、4张练习和1张学科全景图，位于项目外 `准备/2026-11-02-学科体系与实体实验/`。准备资料不作为运行资源；修订与参考差异保留在验收记录，不把生成图中的占位数值当作计算依据。

1. 新课程先定义稳定 ID，再补学习阶段、先修、案例、知识引用、练习和必要实验；测试核对规模和链接。
2. 新实验先做独立模型与边界验算，再绘制该实验的独立参考图；在对应学科 scenes 模块实现图形，配置控件、保存与清理，图中数字来自模型。
3. 新学科补 core/subjects.js 的视觉和公共内容，不复制页面骨架；示意和插画须符合该学科内容。
4. 新界面先在项目外准备目录生成参考图，再实现可操作 DOM 和图形；生成图的错误数字和占位文字不能照搬。
5. 新持久字段经 storage 校验并兼容旧记录；未来接入服务端时替换存储适配，避免课程文件绑定数据库或登录服务。
6. 测试、参考图与验收分别回答计算/行为、设计意图和真实浏览器效果；均不能单独证明教学有效性。

## 方法对照与综合挑战

`content/comparisons.js` 定义四科方法、参数范围、模型假设和关联课程；`tools/comparisons.js` 独立计算真实结果；`pages/comparisons.js` 组织图形、表格、参数更新、判断保存和 Markdown 导出。`#/compare/:subject` 支持 math/cs/physics/data，样式在 `styles/comparisons.css`，复用现有学科插画与字体。

`state.comparisons[subject]` 保存整数参数与最多 5000 字的 reflection，storage 校验范围；旧记录缺少此字段时使用空对象。输入参数后点击“更新对照”生效，判断自动保存。该模块不改变实验完成状态。

`content/study-challenges.js` 以专题 ID 定义八个末尾任务，复用专题详情页面。解释存在 `state.studies[专题ID+'/capstone'].reflection`，参考推导默认收起。专题导出包含综合挑战记录，数值环节进度仍只统计原有检查题。新增模块继续分离内容、计算、页面和保存，不引入后端或新依赖。

## 问题诊断与专题深化

路由为 `#/diagnose/:subject/:case?`（缺省数学第一例），四科共用一个连续工作台。`content/diagnostics.js` 是八个原创案例的证据、待核查结论、原因选项、修正数值、参考推导和专题引用；`tools/diagnostics.js` 严格解析数值并核对原因，提供纯 Markdown 导出；`pages/diagnostics.js` 负责选择案例、输入、反馈和保存。开放验证文字只保存，不被自动评判。

`state.diagnostics[caseId]` 保存 choice、answer、reflection、checked、updatedAt；storage 校验选项范围、限制答案 64 字、解释 5000 字并拒绝危险键。更改原因或数值会撤销旧检查并立即更新页面状态，写解释不改变数值检查结果。导出和旧记录采用原有存储适配，未引入后端或代码执行服务。全站搜索仅索引案例标题、条件与待检查主张，不索引参考推导。

`content/study-extensions.js` 为八个专题定义第四环节，在 `studies.js` 中按专题 ID 组合；每项复用同专题中已有的课程、章节和实验引用，原三个环节的 ID 与记录保持不变。进度分母取实际环节数。综合挑战仍位于末环节，原 capstone 记录键不变。

`components/discipline-art.js` 从 2172×724 四格图板中显示单科的 1086×362 区域；图板作为装饰，不用于读取电路连接或数据值。`styles/diagnostics.css` 在既有样式后加载，组织诊断页及方法对照的局部插画尺寸。增加案例修改内容文件即可，增加学科则需扩充学科注册、诊断学科选择和图板映射。

## 验证工作台与项目检查

`#/validate/:subject` 由 `content/validation.js` 定义模型条件和案例，`tools/validation.js` 执行独立计算，`pages/validation.js` 管理输入、结果表、验证依据与导出。已运行参数和观察记在 `state.validations`，读取时校验范围与步长，结果按参数重新计算。正式运行图板供验证、学习计划与分析共用。

`content/project-checks.js` 为十个工作簿提供三项建议检查。每项包含条件、预期结果与判读方法，展开时可参照填写现有检查栏。

## 算法与学科专项

`#/specialty/:subject/:lesson?` 读取 `content/specialties.js` 注册的四条专项路线。每科按阶段维护基础课程 ID、衔接说明、讲解与练习。`pages/specialty.js` 管理学习顺序、题目核对、例题与代码下载，`styles/specialty.css` 管理三栏布局及移动端重排。示例代码为文本，可下载到本地运行。专项答题与完成状态按 `subject/lesson` 存到 `state.specialty`，由存储层校验登记的章节和题目。

## 分步推演与进阶讲解

`#/walkthrough/:subject/:case?` 读取 `content/walkthroughs.js` 的确定性模型。输入条件由案例声明，每次生成三步解释、算式或状态及结果。条件与步次只保存在当前页面会话。`content/lesson-extensions.js` 按已有课程、章节与阶段 ID 组织进阶讲解，供课程路线、章节和搜索使用。`components/teaching-layout.js` 统一课程路线、综合实训与分步推演的学科切换和导航，推演页采用自己的学科插画。

## 课程路线与实验工作台

`#/routes/:subject/:stage?` 读取 `content/course-paths.js` 的课程分组和 `content/teaching-plans.js` 的阶段大纲。共用讲解映射以原章节键定位基础说明，并继续提供本节应用、练习、记录与章节直达链接。

`#/practicum/:subject/:stage?` 与课程路线共用阶段 ID。`teaching-plans.js` 按阶段声明目标、学习顺序、任务、单位、数值范围容差、推导及课程和实验引用。`tools/practicum.js` 核对数值并导出整科记录，`pages/practicum.js` 管理交互。记录按 `subject/stage` 写入 `state.practicum`，读取时仅接受已注册阶段，正确性根据已核对答案重新计算。课程完成与实训记录分别保存。

实验工作台通过同一个路由和视图覆盖已注册的全部实验。实验目录由 `labs/course-labs.js` 根据课程和章节绑定排列，移动端使用同样的分组。主图按学科从 `assets/experiment-scenes.webp` 取图格，控制区和实时场景由原四套挂载模块及各学科渲染文件提供。主图用于辨识学科，实时图形按计算结果绘制。多套进阶工作台以实时仪器图为主。`src/labs/` 的 `sequence-*`、`topics-*`、`methods-*` 和 `application-*` 维护扩充实验的模型、绘图与参数。`src/content/` 的同名模块维护相应的课程与练习。`labs/course-labs.js` 将直接嵌入与扩展实验双向关联到课程章节，为图谱详情和实验目录提供同一来源。
新增的八项实验由 `labs/expansion.js` 聚合四科配置、模型和图形，沿用高级工作台的参数、播放、记录和清理。
