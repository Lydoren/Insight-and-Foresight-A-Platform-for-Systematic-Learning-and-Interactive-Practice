# 仓库目录指南

本目录是源码仓库根目录。`index.html`、`src/`、`assets/` 共同构成网页。测试、预览脚本和文档供本地维护。设计参考、工作副本、核对脚本和验收截图位于同级 `准备/` 的各轮工作目录。

## 根目录

| 文件 / 目录 | 职责 | 是否随源码提交 |
| --- | --- | --- |
| index.html | 页面入口、元信息、字体/模块样式的加载顺序 | 是 |
| src/ | 全部产品代码与教学内容 | 是 |
| assets/ | 网页在用的学科插画、标志、字体和字体许可证 | 是 |
| scripts/serve.mjs | 限本机的静态预览，供 npm run dev 使用 | 是 |
| tests/ | Node 内置测试，无第三方框架 | 是 |
| docs/、README.md、ARCHITECTURE.md | 使用、架构、目录和素材说明 | 是 |
| package.json | 模块类型、启动/测试脚本、禁止误发 npm 包 | 是 |
| .gitignore | 排除本地数据、日志、缓存、测试产物 | 是 |
| .nojekyll | GitHub Pages 静态文件兼容标记 | 是 |
| .git/ | 本地版本历史与远端配置 | 由 Git 管理，不作为网页文件上传 |

发布目录保留 GitHub Pages 直接使用的 `assets/site-runtime/`，本地依赖目录由 Git 忽略。不能将整个“暂定”父目录作为本仓库内容上传。

## src/core 与入口

| 文件 | 职责 |
| --- | --- |
| app.js | hash 路由、全局点击/输入事件、页面渲染、实验挂载与清理 |
| core/context.js | 内容、state/view、公共查询、页面辅助工具的共享入口 |
| core/storage.js | localStorage 读取、校验、旧记录兼容、保存和导出 |
| core/subjects.js | 学科视觉注册：颜色、图标、卡片区域、阶段图标 |
| core/navigation.js | 当前会话内保存/恢复筛选、页面滚动、局部滚动、展开项和焦点；不持久化学习记录 |

## src/content：教学内容

| 文件 | 职责 |
| --- | --- |
| index.js | 公共聚合入口；全站课程、知识、关系、题目和项目从此读取 |
| computer-roadmap.js、computer-learning-paths.js、computer-practice-courses.js | 计算机模块、按目标组织的学习路径、先修顺序、补充课程和课程锚点 |
| computer-visual-data.js | 计算机实验目录、分类、检索与课程锚点 |
| base.js、physics.js、data.js | 基础四学科内容 |
| curriculum-extension.js | 课程与应用章扩充、知识节点、关系和实验绑定 |
| curriculum-advanced.js | 进一步深化到 40 课程、240 章/知识点 |
| curriculum-202611.js、curriculum-nov-depth.js、curriculum-nov-contexts.js、curriculum-nov-cases.js、curriculum-nov-transfers.js | 新增12课程/72章，推演、独立题干、案例与16项应用迁移；保持内容层纯数据 |
| lesson-depth.js | 分步推演、常见误区与迁移任务 |
| continuity-math.js、continuity-cs.js、continuity-physics.js、continuity-data.js | 四科新增 24 章及 28 个既有章节的深化稿 |
| core-gap-*.js、message-authentication.js、core-topics.js | 本科深入单元、章节归属与稳定练习编号，供图谱、课程和搜索共用 |
| undergraduate-depth.js、course-assignments.js | 既有章节深化、跨课程连续任务与配套练习；tools/assignment-workbook.js 处理作答核对与报告，core/storage.js 保存草稿 |
| transition-foundations.js | 四科衔接课、24 个章节和 48 道练习 |
| course-cases.js | 课程综合案例，每门课程末章一个，包含推导、模型限制和延伸任务 |
| revision.js、revision-math.js、revision-cs.js、revision-physics.js、revision-data.js | 按既有章节 ID 深化 120 章，增加 240 道练习，并同步图谱说明及十二个实验绑定 |
| dynamic-*.js | 四门新增课程与旧章深化，沿用课程、练习、图谱的公共数据格式 |
| practice-expansion.js、advanced-questions.js | 前两层题库扩充及章节映射 |
| reasoning-questions.js | 160 道推理题 |
| core-curriculum.js、core-math.js、core-cs.js、core-physics.js、core-data-pipeline.js、core-data-statistics.js、core-data-training.js | 四科主干课程稿与适配层，补充 12 门课程、72 章、144 题。|
| bridge-math.js、bridge-cs.js、bridge-physics.js、bridge-data.js、bridge-links.js | 四科衔接课、完整例题与章节先修映射。新增 13 门课程、78 章、156 题，|
| advanced-math-courses.js、advanced-cs-courses.js、advanced-physics-courses.js、advanced-data-courses.js | 四科进阶课程，增加 12 门、72 章、144 题，|
| experiment-math-courses.js、experiment-cs-courses.js、experiment-physics-courses.js、experiment-data-courses.js | 四科实验对应课程。新增 8 门、48 章、96 题，练习进入公共题库 |
| course-system.js | 四系列各四阶段、入门条件、完成目标、建议先修 |
| transfer.js | 聚合 40 个双情境训练，保留旧任务 ID |
| transfer-scenarios.js | 前一轮新增 12 项应用情境和数值、单位、图形数据 |
| studies.js | 8 个专题、32 个深入环节、数值检查与已有课程/实验引用 |

这些文件是运行数据，不是准备材料。维护时修改公共内容源，页面数量、知识图谱和题库跟随聚合结果，不能另建页面专用课程副本。

## src/pages：页面与交互组织

| 文件 | 对应页面 / 职责 |
| --- | --- |
| computer-path.js | 首页、计算机课程路线、模块知识图谱和入门检查 |
| computer-visual.js | 实验观测站、独立分类目录、过程预览和图遍历对照 |
| course-catalogue.js | 课程总览、章节检索、学习进度和章节入口 |
| computer-studio.js | 打字训练、项目任务看板预览和验收记录 |
| learning.js | 章节、推演、综合案例、迁移任务、笔记、收藏和内嵌实验 |
| path-check.js | 路径抽题、作答、返回补学、复测与会话恢复 |
| pathways.js | 选择目标、查看先修、进入关联活动和导出清单 |
| knowledge.js | 六种图谱的切换、关系网/知识树、共用筛选和节点详情 |
| knowledge-views.js | 学习路线与概念邻域 |
| knowledge-panorama.js | 第六种图谱，学科与阶段全景、课程选择、缩放及章节入口 |
| knowledge-matrix.js | 课程联系矩阵、单元格选择、原始关系与章节入口 |
| experiments.js | 连续实验工作台、学科切换、目录、相关课程；计算与绘图交给 labs |
| practice.js | 连续练习界面、范围与状态过滤、题干搜索、材料、解析与稳定复习队列 |
| transfer.js | 连续迁移目录、双情境作答、检查、草稿保存、导出 |
| projects.js | 项目工作簿入口、原创调查样例及其处理函数 |
| project-workbook.js | 五阶段工作簿、字段保存、独立检查表、完成状态和报告导出 |
| account.js | 概览、计划、笔记、作品、实验记录、阅读设置与导出 |
| tools.js | 全站搜索与 CSV/TSV 分析界面 |
| studies.js | 专题目录、四环节学习页、自动保存、检查、导出与相关学习入口 |
| review.js | 到期/全部复习清单、学科筛选、回忆、要点和 1/3/7 天排期 |

## src/components：展示组件

| 文件 | 职责 |
| --- | --- |
| ui.js | SVG 图标、链接、文字转义 |
| shiji.js、site-light.js、site-navigation.js | 拾迹动作与反馈、全站流光、桌面和移动导航 |
| traversal-comparison.js | 将 BFS、DFS 实际搜索轨迹绘制成同步动画 |
| study-art.js | 八个专题及复习的独立装饰图裁切，不承载计算结果 |
| course-art.js、course-diagrams.js | 课程到插画区域或学科 SVG 的映射 |
| knowledge-tree.js | 原生可展开课程树和学习状态 |
| question-figure.js | 与题干匹配的图表、已知量、代码或流程 |
| transfer-art.js | 16 个结果核对任务在合图中的裁切坐标 |
| transfer-figures.js、transfer-applied-figures.js | 根据真实情境数据绘制教学图、流程和表格 |
| project-art.js | 10 个项目对应两张图板的独立插画区域 |

装饰插画与教学图分开：展示组件不定义答案、不代替模型。题目图与已知量必须一致，无对应数据时不套用不相关图形。

## src/labs：交互实验

| 文件 | 职责 |
| --- | --- |
| expansion.js 与各科 expansion-*.js | 八个新增实验的配置、计算与绘图，接入现有工作台 |
| learning-path-*.js、coverage-interaction-*.js | 数值求解、采样缓存、能级、梯度反传、浮点、相似模型、指向与监测实验 |
| index.js | 实验统一注册、挂载/缩略图分发、旧实验观察记录接入 |
| simulations.js | 首批数学和计算机模型、步骤、交互与 SVG；旧出口保持兼容 |
| science-models.js、science.js | 运动、单摆、电路、回归、样本统计的模型与界面 |
| extension-models.js | 数值、算法、物理和统计扩充模型 |
| extension-config.js | 参数边界、默认值、公式、指标、假设和观察引导 |
| extension.js | 13 个扩充实验的工作台、播放/定位/速度控制、图形、重置与快照保存 |
| continuity-models.js、continuity-visuals.js | 八个动态图、振动、选路与数据实验的参数、计算和绘图 |
| advanced-models.js、advanced-config.js、advanced-visuals.js | 过程实验模型/配置/图形聚合入口 |
| inquiry-models.js | 新增 8 个实验和升级向量合成的确定性模型 |
| inquiry-config.js | 对应参数、假设、指标和明确课程/章节链接 |
| inquiry-visuals.js | 模型驱动的数学坐标、算法状态、物理仪器和样本对照图 |
| advanced.js | 过程实验的工作台、图形、时间轴、快照和清理 |
| scenes.js | labScene(type, parameters, result) 统一绘图分发；未匹配时返回 null |
| scenes-math.js、scenes-cs.js、scenes-physics.js、scenes-data.js | 每学科 12 个模型驱动科学场景；透明 SVG/HTML，不改数值模型和学习记录 |
| tactile-math-cs-*.js、tactile-physics-data-*.js | 新增16实验的配置、纯模型和材质SVG；整数step契约 |
| playback.js | 可取消的播放、暂停、前后步、定位、速度和减弱动画支持 |
| simulations.css、science.css、extension.css、advanced.css | 各实验内部布局；独立页与章节内实验共用 |

参数变化必须重新计算结果。挂载层将模型结果交给 scenes 绘图，原有 visual 函数保留兼容回退。保存回调提供快照，清理函数释放监听和计时器；页面不得绕过模型把读数写死。

播放含义按实验区分：抛体、冷却等表示实际时间；共振、透镜等扫描频率或物距；算法显示执行步骤。过程实验及扩充实验使用共用播放控制；运动/单摆及二分查找/排序保留原有播放，不能将所有实验描述为物理时间演示。

## src/tools：纯计算与查询

| 文件 | 职责 |
| --- | --- |
| data-analysis.js | CSV/TSV 解析、数值概况、安全 CSV 导出 |
| analysis-model.js | 表格准备、变量配对和关系分析 |
| search-index.js | 课程、知识、项目、笔记等搜索条目 |
| planning.js | 计划日期、过滤、排序与统计 |
| path-check.js | 按先修序列抽题、恢复数据校验和待复核起点计算 |
| pathway.js | 从目标回溯先修、去重、排序，结合本地记录确定学习步骤 |
| graph-layout.js | 关系网覆盖、课程分组、坐标与实际边 |
| knowledge-tree.js | 树的数据组织、搜索和节点路径 |
| knowledge-views.js | 学习阶段组织与概念直接邻域提取 |
| knowledge-panorama.js | 第六种图谱，学科与阶段全景、课程选择、缩放及章节入口 |
| knowledge-matrix.js | 按课程聚合已有知识关系、去重和单元格选择 |
| transfer.js | 数值解析、容差、关系选择、流程检查与文本导出 |
| project-workflow.js | 五阶段定义、10 个项目的交付标准、检查示例、完整性校验与报告文本 |

src/tools 属于产品运行代码；根目录 scripts 属于开发工具，不混放。

## 样式职责

index.html 中的顺序是加载顺序。文件后缀代表改版来源，不表示旧文件可以整份删除。

| 文件 | 负责范围 |
| --- | --- |
| src/styles.css | 字体、全局颜色、导航、基础组件与通用页面规则 |
| styles/computer.css、styles/computer-scope.css | 计算机首页、课程路线、模块图谱与主线工作区 |
| styles/computer-visual.css、styles/computer-studio.css | 实验互动界面、动手工作室与移动布局 |
| styles/learning-v2.css | 章节、例题与深入讲解 |
| styles/knowledge-v2.css | 关系网、知识树、筛选和详情 |
| styles/knowledge-views.css | 学习路线与概念邻域 |
| styles/knowledge-matrix.css | 课程矩阵、单元格和关系详情 |
| styles/account-v2.css、workspaces-v3.css | 我的学习及工作区布局 |
| styles/tools.css | 搜索和数据分析 |
| styles/workspace-v4.css | 共用页头、学科雕塑与基础布局 |
| styles/experiments-v4.css | 连续实验目录、透明科学图、参数与指标区及四科主题；#main 作用域覆盖旧面板样式 |
| styles/practice-v4.css | 连续练习目录、题目材料、选项与作答状态 |
| styles/projects-v4.css | 五阶段工作簿、验收和结果区 |
| styles/transfer.css | 连续迁移目录、双情境、作答与反馈 |
| styles/reading.css | 最后加载的跨页面阅读与交互节奏：标题、字号、正文、学习案例和窄屏 |
| labs/*.css | 实验内部图形与控制项 |

局部规则可能通过后加载文件覆盖。后续合并应逐条核对 DOM 消费、选择器优先级及桌面/窄屏计算样式；不能只因名称含 v2 就删除整个文件。

## tests：维护验证

执行 npm test 运行全部测试，不需额外测试框架。

| 测试模块 | 主要验证 |
| --- | --- |
| content、course-system | 内容规模、ID、引用、先修无环、阶段和章节覆盖 |
| course-cases | 97 案例覆盖、末章挂载、结构和独立计算 |
| practice-expansion、advanced-questions、reasoning-questions | 题库覆盖、答案、材料、解析和稳定映射 |
| simulations、science-models、science-ui | 既有模型、控件、保存与清理 |
| extension-models、extension-ui | 扩充模型、极端参数、光线几何和保存失败 |
| advanced-labs、advanced-labs-ui、inquiry-models | 64 实验注册、独立手算、全部参数边界、播放、快照和清理 |
| scenes-math、scenes-cs、scenes-physics、scenes-data | 四科学科图形的参数边界、模型状态与几何一致性；不替代真实浏览器外观验收 |
| graph-layout、knowledge-tree、knowledge-views、knowledge-matrix | 节点覆盖、真实关系、层级、筛选和矩阵聚合 |
| transfer | 40 项训练引用、数值、容差、完成条件、导出与旧记录兼容 |
| project-workflow、project-workflow-ui | 工作簿阶段完整性、自查状态、旧笔记、自动保存、导出与失败反馈 |
| data-analysis、tools、planning、storage | 解析统计、搜索、计划、保存校验及兼容 |

以上名称对应 tests 下的 `.test.mjs` 文件。轻量 DOM 替身测试验证绑定和状态，不证明浏览器外观；真实导航、焦点、手机页面需单独验收，也不能从测试通过推断教学效果。

## 提交范围

保留运行、测试和必要维护文件。以下不纳入正式仓库：

- 页面参考图、生成提示词、方案、审查过程、退役素材、临时脚本和验收资料：同级 `准备/2026-11-02-学科体系与实体实验/`。本轮73张有效页面参考图由64张逐实验图、4张学科图、4张练习图和1张学科全景图组成，不累加历史参考图；上一轮 `准备/2026-11-01-学习体验升级/` 及更早准备目录同样排除。
- 学习记录导出、笔记和个人原始数据：用户自有资料，不作为课程上传。
- 安装目录、日志、缓存、覆盖率、截图和浏览器报告：开发产物。
- 密钥、令牌、真实账户信息：不写入文件或远端地址。

目标远端为 [项目 GitHub 仓库](https://github.com/Lydoren/Insight-and-Foresight-A-Platform-for-Systematic-Learning-and-Interactive-Practice)。提交状态以 Git 历史和远端分支为准。发布时以本目录为根，检查差异、测试与目标分支，保留已有历史。

公开仓库、网页托管和软件许可分别决定。当前没有为整个项目新增开源 LICENSE；字体许可只覆盖对应字体，资源分发保留已有版权和许可说明。

本轮新增样式：`subject-tactile.css`负责学科/练习的实体插图与连续布局，`knowledge-panorama.css`负责学科全景。两者由index.html在原基础样式后加载。已退役的8张旧主图与无人引用的workspace-hero.js保存在项目外准备目录。

## 专题与复习维护

`tools/studies.js` 负责答案核对、进度和导出，`tools/review.js` 负责纯队列与日历排期。两者可独立测试。`styles/studies.css` 组织专题目录、详情与复习页面，`tests/studies-review.test.mjs` 覆盖内容引用、计算、检索、排期与旧数据兼容。2026-11-03 参考图、素材提示、测试日志与验收截图在项目外的 `准备/2026-11-03-专题研习与复习工作台/`，不提交到源码仓库。

## 方法对照与综合挑战维护

| 文件 | 职责 |
| --- | --- |
| src/content/comparisons.js | 四科对照定义、参数、课程引用、方法边界 |
| src/tools/comparisons.js | 积分、查找、仪表负载与预测的纯计算 |
| src/pages/comparisons.js | 四科路由共用工作台、交互、保存与导出 |
| src/styles/comparisons.css | 双列连续布局、窄屏适配与综合挑战样式 |
| src/content/study-challenges.js | 八个专题的综合挑战与参考推导 |
| tests/comparisons.test.mjs | 独立公式、全参数边界、内容引用和保存兼容 |

本轮准备资料位于项目外 `准备/2026-11-04-方法对照与综合挑战/`。正式目录没有复制整页参考图、验收截图或临时开发脚本；运行素材复用已有学科插画。

## 问题诊断与专题深化维护

| 文件 | 职责 |
| --- | --- |
| src/content/diagnostics.js | 八个诊断案例、原始材料、原因、数值、推导与专题关联 |
| src/tools/diagnostics.js | 严格数值解析、原因与结果核对、记录导出 |
| src/pages/diagnostics.js | 共用四科工作台、自动保存、反馈、案例切换 |
| src/content/study-extensions.js | 八个专题新增第四环节；由 studies.js 聚合 |
| src/components/discipline-art.js | 四科横向插画的裁切与唯一 SVG clip ID |
| src/styles/diagnostics.css | 诊断桌面/手机布局及方法对照实体图尺寸 |
| assets/diagnostic-scenes.webp | 唯一在用的四科实体图板，2172×724 |
| tests/diagnostics.test.mjs、diagnostics-ui.test.mjs | 独立答案验算、引用、搜索、存储兼容、改答撤销、转义与失败反馈 |

准备目录 `准备/2026-11-04-问题诊断与学科质感/` 存放四张参考图、两版素材原稿、提示词、修改脚本、测试日志和验收对照。正式目录没有复制这些过程材料，没有新增依赖或独立课程副本。
