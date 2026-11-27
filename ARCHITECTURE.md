# 架构与扩展

项目是单入口静态应用。浏览器直接加载源代码，没有构建产物、业务后端或数据库。内容规模与运行方法见 [README](README.md)，文件职责见 [仓库指南](docs/REPOSITORY_GUIDE.md)。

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

`app.js` 协调 hash 路由、全局事件和实验挂载；`pages/` 输出页面结构；`core/context.js` 汇总共享状态、内容和工具。页面不反向导入 app.js。独立功能按职责拆分，例如 catalog.js 重导出 series.js，projects.js 调用 project-workbook.js，knowledge.js 调用各图谱视图。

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

`course-system.js` 声明四个系列的四个学习阶段、入门条件、完成目标和建议课程先修，供 series.js 和学习路线共用。它只组织课程，不复制正文。`transfer.js` 聚合旧训练、`transfer-scenarios.js` 与 `curriculum-nov-transfers.js` 的情境，共 40 项，均引用公共实体。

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

`labs/index.js` 统一注册 145 个实验，分发挂载、缩略图与清理。各层有明确职责：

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

`pages/projects.js` 负责目录和调查样例，`pages/project-workbook.js` 负责工作簿、输入保存和操作，`tools/project-workflow.js` 负责五阶段定义、10 个项目的交付标准、记录校验与 Markdown 报告。

工作簿依次组织需求、方案、执行、检查和交付。检查表包含条件、预期、实际和自查结论；至少一行完整，且所有已填写行均标为符合预期，才能完成检查阶段。系统校验的是记录齐全及自查状态，不自动执行作品或判定质量。修改内容会撤销完成状态。旧数字键阶段笔记保留在“原阶段记录”中并进入导出，新字段放在原 notes 对象的 `wf-` 键下。

## 路由与使用连续性

`components/site-navigation.js` 保持全站导航 DOM 稳定，按路由同步所在模块。窄屏可展开全部入口，切换页面时把键盘焦点移到主标题，返回时从会话快照恢复位置和筛选。实验目录按学科、课程、章节检索，筛选时保留实时工作台及其参数。

| 路由 | 用途 |
| --- | --- |
| `#/home`、`#/courses`、`#/series/:subject` | 首页、课程中心、学科体系 |
| `#/learn/:course/:chapter` | 章节、例题、综合案例、内嵌实验和笔记 |
| `#/map`、`#/map/:subject`、`#/map/node/:id` | 关系网、学科筛选、节点详情 |
| `#/map/tree`、`#/map/route`、`#/map/neighborhood`、`#/map/matrix`、`#/map/panorama` | 其余图谱视图；支持追加学科 ID |
| `#/experiments/:type` | 独立实验工作台 |
| `#/practice/:subject` | 学科练习；课程在页面筛选 |
| `#/practice/question/:id`、`#/practice/concept/:id` | 题目或概念练习深链接 |
| `#/transfer`、`#/transfer/:id` | 迁移目录与双情境训练 |
| `#/projects/:subject`、`#/project/:id` | 项目目录与工作簿 |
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
| answers | 最近选择、正误、时间 |
| experiments | 实验类型、参数、结果、观察和时间 |
| projects | 阶段、notes（含 wf- 字段）、调查处理选择、完成状态 |
| transfers | 两次输入、关系选择、解释、检查与保存时间 |
| plan | 稳定 ID、文本、状态；可选日期、课程与预计分钟 |
| analysisRecords | 来源、行列概况、参数与统计摘要 |
| settings / lastLesson | 阅读偏好与继续学习位置 |

`storage.js` 校验并兼容已有数据。保存失败须反馈；计划操作按稳定 ID，不用筛选后的数组下标。CSV 原始数据仅存于当前内存，不进入分析记录。JSON 导出目前是备份，没有导入恢复功能。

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

`#/routes/:subject/:stage?` 读取 `content/course-paths.js` 的课程分组，以及 `content/teaching-plans.js` 的阶段大纲。课程中心默认显示主入口，学科页在同组下展开应用分支。课程搜索和难度筛选仍以原课程为粒度。共用讲解映射以原章节键定位基础说明，本节应用、练习、记录与章节直达链接保留。

`#/practicum/:subject/:stage?` 与课程路线共用阶段 ID。`teaching-plans.js` 按阶段声明目标、学习顺序、任务、单位、数值范围容差、推导及课程和实验引用。`tools/practicum.js` 核对数值并导出整科记录，`pages/practicum.js` 管理交互。记录按 `subject/stage` 写入 `state.practicum`，读取时仅接受已注册阶段，正确性根据已核对答案重新计算。课程完成与实训记录分别保存。

实验工作台通过同一个路由和视图覆盖已注册的全部实验。实验目录由 `labs/course-labs.js` 根据课程和章节绑定排列，移动端使用同样的分组。主图按学科从 `assets/experiment-scenes.png` 取图格，控制区和实时场景由原四套挂载模块及各学科渲染文件提供。主图用于辨识学科，实时图形按计算结果绘制。多套进阶工作台以实时仪器图为主。`src/labs/` 的 `sequence-*`、`topics-*`、`methods-*` 和 `application-*` 维护扩充实验的模型、绘图与参数。`src/content/` 的同名模块维护相应的课程与练习。`labs/course-labs.js` 将直接嵌入与扩展实验双向关联到课程章节，为图谱详情和实验目录提供同一来源。
新增的八项实验由 `labs/expansion.js` 聚合四科配置、模型和图形，沿用高级工作台的参数、播放、记录和清理。
