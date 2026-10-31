# 架构与扩展

项目为单入口静态应用。浏览器直接加载源代码，没有构建产物、业务后端或数据库。内容规模与运行方法见 [README](README.md)，逐文件职责见 [仓库指南](docs/REPOSITORY_GUIDE.md)。

## 数据如何到达页面

~~~mermaid
flowchart TD
  Entry[index.html] --> App[app.js 路由与事件]
  App --> Pages[pages 页面组织]
  Pages --> Context[core/context 内容与状态入口]
  Context --> Content[content/index 内容聚合]
  Content --> Base[基础学科模块]
  Content --> Curriculum[curriculum-extension 课程扩充]
  Content --> Advanced[curriculum-advanced 课程深化]
  Content --> Depth[lesson-depth 分步讲解]
  Content --> Questions[practice-expansion 与 advanced-questions 题库]
  Pages --> Systems[content/course-system 学习阶段与建议先修]
  Pages --> Transfer[content/transfer 对照情境训练]
  Pages --> Components[components 展示组件]
  Pages --> Tools[tools 查询与布局计算]
  Context --> Storage[core/storage 本地记录]
  App --> Labs[labs/index 实验注册与清理]
  Labs --> Models[纯计算模型]
  Labs --> Workbench[控件 图形 观察记录]
  Workbench --> Storage
~~~

`app.js` 协调 hash 路由、全局事件和实验挂载；`pages/` 输出页面结构；`core/context.js` 汇总共享状态、内容和工具。页面不反向导入 app.js；同一功能的分视图可拆到相邻模块，例如 knowledge.js 调用 knowledge-views.js。内容层不操作 DOM，不访问用户记录；计算模型与布局查询可独立测试。

一次学习沿着“学科 → 课程 → 章节 → 知识点 → 实验/练习 → 迁移训练/项目 → 学习记录”连接，各入口引用相同稳定 ID。不能为图谱、题库或实验另建一套课程目录。

## 内容的聚合方式

`content/index.js` 聚合全站共用的课程、知识、关系、题目与项目：

1. 从 `base.js`、`physics.js`、`data.js` 读取原有学科、课程、知识、关系和项目。
2. `curriculum-extension.js` 为原课程增加应用章，定义新增课程，补充知识节点、先修/应用关系及实验绑定。
3. `curriculum-advanced.js` 在此基础上深化原课程并加入 8 门课程，最终形成每系列 10 门、每门 6 章的内容，并补齐知识节点与关系。
4. `lesson-depth.js` 为章节提供分步推演、误区与迁移任务；新章节自带的深入内容同样通过此接口读取。
5. `practice-expansion.js` 与 `advanced-questions.js` 依次扩充题库。后者的 `buildAdvancedQuestions(courses, existingQuestions)` 检查真实章节映射并追加新 ID，保留原有题目。选项位置变化时同步计算正确答案位置。

`content/course-system.js` 单独声明四个系列各自的三个学习阶段、入门条件、成果目标及建议课程先修，供系列页和学习路线共用。它组织已有课程，不复制课程正文。`content/transfer.js` 定义 12 项成对情境训练，并引用公共课程、章节、知识点和实验 ID。

章节 `depth` 结构为 `{ scenario, steps, mistake, transfer }`，分别提供算例情境、推演步骤、误区和迁移任务；页面按字段渲染，不把内容规则写在 CSS 或装饰图中。

现有课程、章节、知识点、题目和项目 ID 保持不变；新增实体使用新 ID。旧深链接、完成记录、笔记、收藏与答案继续对应原内容。

| 实体 | 关键字段与约束 |
| --- | --- |
| subject | 唯一 ID、名称、说明和学习阶段 |
| course | subject、title、level、summary、chapters、concepts |
| chapter | 正文、公式、例子、要点、concepts、depth，可选 simulation |
| knowledge | 指回 courseId/chapterId；声明 prerequisites，可选 experiment |
| edge | from、to、type；区分前置、关联、应用，跨学科联系有解释 |
| question | courseId/chapterId/concept、题干、选项、答案、提示、解析 |
| project | concepts、阶段任务、输入、成果和检查要求 |
| transfer task | 两个 scenes、各自已知量/结果/单位、关系选项、开放解释、课程/知识/实验引用 |

章节归属与知识先修是不同关系。每章属于一门课程，但知识点可能有多个先修。先修关系不得成环，跨学科边不能只因名称相近就建立。项目的参与学科由其知识引用推导，旧 `subject=both` 保留兼容。

## 知识图谱的四种视图

- **关系网**：`tools/graph-layout.js` 负责概览选择、课程分组、坐标和实际边；`pages/knowledge.js` 负责筛选、画布和节点详情。概览控制画面密度，完整模式展示全部知识点，关系说明始终可在详情查看。
- **知识树**：`tools/knowledge-tree.js` 按学科、课程、章节构建层级并筛选；`components/knowledge-tree.js` 渲染可展开的原生 details/summary。支持搜索、展开全部、收起课程、节点选择与学习状态。
- **学习路线**：`pages/knowledge-views.js` 与 `tools/knowledge-views.js` 读取 course-system，将课程按三个阶段排列，展开后查看章节及完成情况。阶段是建议安排，不是自动生成的个性化路径。
- **概念邻域**：显示当前概念的直接前置、后续/应用和相关联系。只读取已有 edges，不生成未定义的传递边；点击相邻节点可继续探索。

四种视图共用知识节点与详情。知识树的父子连接表达课程组织，学习路线表达建议顺序，都不冒充概念之间的先修或因果关系。跨学科关系仍可在节点详情中查看。

视图、展开路径、搜索词属于临时 `view`；完成/复习标记来自已有学习记录，不代表经过验证的知识掌握诊断。

## 实验的模型与界面

`labs/index.js` 统一注册实验名称和学科，并分发挂载、缩略图和清理：

- `simulations.js` 保留首批数学、算法模型与界面。
- `science-models.js` 与 `science.js` 分离物理、回归和样本统计的计算与控件。
- `extension-models.js` 提供数值积分、梯度下降、栈队列、BFS、哈希、调度、抛体、透镜、冷却、直方图、置信区间、离群点和分类阈值的纯函数。
- `extension-config.js` 定义控件边界、默认值、公式、假设、指标与观察引导。
- `extension.js` 将参数送入模型，再绘制 SVG/HTML、更新读数、重置并保存快照；`extension.css` 支持独立页和章节内嵌实验。
- `advanced-models.js`、`advanced-config.js`、`advanced-visuals.js` 分别提供本轮 16 个过程实验的计算、参数/假设配置和模型驱动图形；`advanced.js` 组织工作台、结果与记录，`advanced.css` 负责其内部样式。
- `playback.js` 为这 16 个实验提供播放/暂停、前后一步、定位、重播和 0.5×/1×/2× 速度。播放推进模型状态；调参后重新开始，减弱动画设置降低播放频率。此接口不表示所有旧实验都已有统一时间轴。

统一接口为 `mountSimulation(host, type, { onSave }) → cleanup`。保存通过 `onSave({ type, parameters, result })` 回传；观察文本位于 `result.observation`；过程实验还在 parameters.step 中保存当前步数。app.js 添加保存时间并写入存储，返回保存是否成功。未定义结果使用 null，不伪装成零；模型假设随界面显示。

“我的实验记录”展示参数、计算结果和观察，并保留完整 JSON 详情以便复查。结果格式化复用实验配置，不修改存储中的原始快照。

离开页面调用 cleanup 释放监听与计时器。同一实验内切换笔记等状态可保留挂载节点和参数。已有实验的观察框通过统一入口补充，不复制原模型。

## 迁移训练

`pages/transfer.js` 提供目录、双情境工作台、作答、草稿保存与文本导出；`components/transfer-figures.js` 按各情境的实际已知量绘图。`tools/transfer.js` 单独执行数值解析、容差比较、关系选择校验与导出文本组织。

每项训练完成需要先检查两个结果与共同关系，并写下解释。这个状态只表示活动流程完成：解释非空不等于推理正确，系统不对开放解释自动判分。修改作答后会撤销上次检查状态；参考解释只在检查之后显示。

## 页面路由

| 路由 | 用途 |
| --- | --- |
| `#/home`、`#/courses`、`#/series/:subject` | 首页、课程中心、学科路径 |
| `#/learn/:course/:chapter` | 章节、推演、内嵌实验、笔记和收藏 |
| `#/map`、`#/map/:subject`、`#/map/node/:id` | 原关系网、学科筛选、节点详情 |
| `#/map/tree`、`#/map/route`、`#/map/neighborhood` | 知识树、学习路线、概念邻域；可追加学科 ID，原节点深链接仍有效 |
| `#/experiments/:type` | 独立实验工作台 |
| `#/practice/:subject` | 学科练习；课程筛选在页面中进行 |
| `#/practice/question/:id`、`#/practice/concept/:id` | 直达题目或概念练习 |
| `#/transfer`、`#/transfer/:id` | 迁移训练目录与双情境工作台 |
| `#/projects/:subject`、`#/project/:id` | 项目列表与工作簿 |
| `#/search`、`#/analysis` | 全站搜索、CSV/TSV 分析 |
| `#/me`、`#/me/plan`、`#/me/notes`、`#/me/works` | 学习概览、计划、笔记、作品 |
| `#/me/experiments`、`#/me/data`、`#/me/settings` | 实验记录、数据导出、阅读设置 |

hash 路由无需服务器重写；资源路径相对 index.html。新增路径不得占用现有实体 ID 或破坏原链接。

## 学习记录与答题状态

`state` 是可持久化记录，`view` 是筛选条件、当前题号、选择和界面模式。存储 key 保持 `zhiwei-learning-v1`。

| 字段 | 含义 |
| --- | --- |
| completed / notes / bookmarks | 按 courseId/chapterId 关联章节 |
| answers | 题目最近选择、正误和时间 |
| experiments | 类型、参数、结果、观察与时间 |
| projects | 工作簿阶段、文本、处理选择与完成状态 |
| transfers | 按训练 ID 保存两个输入、关系选择、开放解释、检查状态与保存时间 |
| plan | 稳定 ID、文本、完成状态；可选日期、课程与预计分钟数 |
| analysisRecords | 数据来源、行列概况、参数和统计摘要 |
| settings / lastLesson | 阅读偏好与继续学习位置 |

`storage.js` 校验和兼容已存数据；旧记录没有 transfers 时补为 {}，原完成、笔记、收藏、答案、计划等继续保留。保存失败须明确反馈。计划操作使用稳定 ID，不能用筛选后的下标更新。CSV 原始行不进入分析记录；导入原始数据仅保留在本次内存。JSON 导出是备份，目前没有导入恢复功能。

`pages/practice.js` 负责学科/课程/概念过滤、题干搜索、作答状态筛选和本轮题目队列；app.js 处理选择、检查、提示、保存与下一题。状态筛选和错题复习在进入时保存题目 ID 快照，检查后不会因状态改变而跳走；切换学习范围会重置不再适用的筛选。搜索不索引答案与解析。已检查选项锁定，阶段检测在检查前隐藏提示和关联概念引导。`question-figure.js` 根据实际题目提供图表/代码材料，不为没有匹配材料的题目套不相关图形。

## 扩展约定

1. 新课程/章节先写内容与稳定 ID，再登记 course-system 的阶段/建议先修、知识引用、练习和必要实验。测试应核对新增内容实际规模与有效链接。
2. 新实验先实现独立模型和边界验算，再配置控件、图形、保存与清理；不能把示意图数字硬编码为结果。
3. 新学科统一配置 `core/subjects.js`；课程、图谱、练习和项目复用现有页面。按主题补充插画或代码绘制的知识示意，避免复用不相干素材。
4. 新页面先将参考图片和方案放到项目外准备目录，再实现可操作页面。图中示意数值须以真实数据替换，窄屏重新排列而非压缩整张截图。
5. 新持久字段通过 storage 校验并考虑旧记录；未来接入服务端时更换存储适配，不让课程文件绑定某个数据库或登录服务。

学科视觉由 `core/subjects.js` 统一管理。`course-art.js` 使用已有插画板，数值计算、安全、光学等扩充课程及本轮 8 门课程由 `course-diagrams.js` 提供与知识特点对应的原创 SVG；`workspace-hero.js` 仍供练习和项目页共用；实验详情使用独立工作台。

## 样式与验证边界

`src/styles.css` 是全局基础；`styles/` 管理页面样式，`labs/` 管理实验内部样式。index.html 的加载顺序是实际层叠顺序；v2/v3/v4 不是可按编号淘汰的备份。调整样式需要逐页核对实际引用和不同屏宽，不以文件名判断冗余。

Node 内置测试覆盖课程阶段与先修、内容/答案引用、每章题量、树状筛选、关系布局、学习路线与直接邻域、实验数值/图形/播放边界、迁移训练校验、交互保存/清理、数据解析、搜索、计划、存储兼容和预览服务路径。浏览器验收检查真实点击、键盘、保存与外观。教学效果、诊断准确度和知识迁移能力仍需学科审校与学习者研究，不由功能测试替代。

本轮设计图片、提示词和验收资料保存在同级 `准备/2026-10-31-系统进阶第二轮/`；上一轮 `准备/2026-10-31-课程与交互升级/` 保留历史资料，均不混入正式项目。源码仓库保留维护需要的测试、脚本和文档；精简静态发布范围时使用部署文件清单，不删除维护材料。
