# 仓库目录指南

本目录“知微见远——系统学习与交互实践的学习平台”是唯一正式项目目录。功能与运行方法见 [README](../README.md)，数据流与扩展规则见 [ARCHITECTURE](../ARCHITECTURE.md)，资源来源与许可见 [素材清单](ASSETS.md)。

## 根目录

| 路径 | 职责 | 是否进入源码仓库 |
| --- | --- | --- |
| `index.html` | 唯一网页入口；加载样式和 app.js | 是 |
| `src/` | 直接在浏览器运行的代码、教学内容和样式 | 是 |
| `assets/` | 在用图片、字体、标志、字体许可 | 是 |
| `scripts/serve.mjs` | 仅监听本机的静态预览服务 | 是 |
| `tests/` | 验证内容、计算和保存逻辑的 Node 测试 | 是 |
| `docs/`、`README.md`、`ARCHITECTURE.md` | 使用入口、维护结构、素材说明 | 是 |
| `package.json` | 启动和测试命令，无第三方运行时依赖 | 是 |
| `.gitignore` | 本地数据、日志、缓存和测试产物排除规则 | 是 |
| `.nojekyll` | 静态托管兼容标记 | 是 |
| `.git/` | 本地版本管理内部数据 | 不作为项目文件上传 |

静态网站运行所需为 `index.html`、`src/`、`assets/` 及适用的 `.nojekyll`。测试、脚本和说明虽不参与页面运行，仍是源码维护所必需，不能为了减少部署体积从仓库删除。

## src：协调与状态

| 文件 | 职责 |
| --- | --- |
| `app.js` | hash 路由、导航、全局事件、答题动作、实验挂载与清理 |
| `core/context.js` | 内容入口、state/view、共享查询与页面工具 |
| `core/storage.js` | 记录校验、兼容、本地保存、JSON 与文本导出 |
| `core/subjects.js` | 学科名称、颜色、插画与图标的统一配置 |

个人记录只经过统一状态和存储模块，不写入课程定义或源码文件夹。

## src/content：教学内容

| 文件 | 职责 |
| --- | --- |
| `index.js` | 聚合学科、课程、知识节点、关系、题目与项目，供全站使用 |
| `base.js` | 首批数学与计算机内容；保留既有实体 ID |
| `physics.js` | 首批物理与工程内容 |
| `data.js` | 首批数据科学内容 |
| `curriculum-extension.js` | 应用章节、新课程、知识节点/联系和实验绑定 |
| `curriculum-advanced.js` | 本轮 8 门课程与已有课程深化，补充章节、知识节点、关系与实验绑定 |
| `course-system.js` | 四系列的学习阶段、入门条件、成果目标、建议课程先修与排序 |
| `lesson-depth.js` | 分步例题、误区解释与迁移任务 |
| `practice-expansion.js` | 上一轮原创练习；通过章节引用建立题目关系 |
| `advanced-questions.js` | 本轮 217 道原创题，校验章节映射并追加新 ID，合并后共 481 道 |
| `transfer.js` | 12 项双情境迁移训练：条件、已知量、结果、关系选择、解释要求与学习引用 |

以上均为实际运行数据，不是准备材料。维护时从内容源修改，页面数量、图谱和题库跟随公共聚合结果；不手动复制一份页面专用课程列表。

## src/pages：页面

| 文件 | 对应页面 |
| --- | --- |
| `catalog.js` | 首页、课程中心、学科系列 |
| `learning.js` | 章节正文、推演例题、迁移任务、笔记、收藏和内嵌实验 |
| `knowledge.js` | 四种图谱视图切换、关系网/知识树、搜索筛选、共用详情与学习入口 |
| `knowledge-views.js` | 学习路线与概念邻域的页面组织，复用共用节点详情 |
| `experiments.js` | 独立实验标题、学科切换、目录和相关课程；计算交给 labs |
| `practice.js` | 学科/课程/概念与作答状态过滤、题干搜索、材料、提示解析与稳定复习队列 |
| `transfer.js` | 迁移训练目录、双情境作答、检查、保存草稿、导出与相关学习入口 |
| `projects.js` | 项目目录、工作簿、调查样例处理与报告导出 |
| `account.js` | 学习概览、计划、笔记、作品、实验记录、阅读设置与导出 |
| `tools.js` | 全站搜索、CSV/TSV 分析界面及操作 |

## src/components：展示组件

| 文件 | 职责 |
| --- | --- |
| `ui.js` | 基础 SVG 图标、链接、文字转义 |
| `course-art.js` | 课程 ID 到插画板或知识示意的映射 |
| `course-diagrams.js` | 数值计算、安全等扩充课程及本轮 8 门课程的学科 SVG |
| `knowledge-tree.js` | 可展开的学科/课程/章节树、状态和当前节点标记 |
| `question-figure.js` | 与题干一致的图表、已知量、代码或流程材料，无对应数据时不套用泛图 |
| `transfer-figures.js` | 以各训练情境的实际已知量绘制示意、流程和表格 |
| `workspace-hero.js` | 练习和项目页面共用页头与四科学科雕塑 |
| `project-art.js` | 项目 ID 到两张项目插画板独立区域的映射 |

展示组件不定义正确答案、不代替实验计算。教学图与装饰插画分开：图表需要对应真实题干或模型，不能只为填充空白而使用无关图形。

## src/labs：交互实验

| 文件 | 职责 |
| --- | --- |
| `index.js` | 40 个实验的统一注册、挂载/缩略图分发、旧实验观察记录接入 |
| `simulations.js` | 首批数学和计算机实验的计算、步骤、交互与 SVG |
| `science-models.js` | 运动、单摆、电路、回归和样本统计的纯计算 |
| `science.js` | 上述物理/数据实验的图形、控件、保存和清理 |
| `extension-models.js` | 数值计算、数据结构/算法、物理和统计扩充实验的纯模型 |
| `extension-config.js` | 参数边界、默认值、公式、指标、模型假设和观察引导 |
| `extension.js` | 扩充实验工作台、动态图表、结果、观察、重置与保存 |
| `advanced-models.js` | 本轮 16 个过程实验的纯模型，按参数与步数计算状态 |
| `advanced-config.js` | 过程实验的控件边界、默认参数、公式、指标、假设与观察引导 |
| `advanced-visuals.js` | 根据模型输出绘制函数、逻辑电路、传输过程、物理装置和统计图形 |
| `advanced.js` | 过程实验工作台、模型/图形/时间轴连接、当前快照保存与清理 |
| `playback.js` | 可取消的帧驱动播放、暂停、前后步、进度定位、速度与减弱动画支持 |
| `simulations.css`、`science.css`、`extension.css`、`advanced.css` | 对应实验内部布局；独立页与章节内实验共用 |

参数变化必须重新计算结果。清理函数释放本实验监听和定时器，保存回调提供数据快照；页面不能绕过模型将读数写死。

## src/tools：计算与查询

| 文件 | 职责 |
| --- | --- |
| `data-analysis.js` | CSV/TSV 解析、数值概况和安全 CSV 导出 |
| `analysis-model.js` | 表格准备、变量配对、关系分析 |
| `search-index.js` | 课程、知识、项目和笔记等搜索条目 |
| `planning.js` | 计划输入、日期、过滤、排序与统计 |
| `graph-layout.js` | 关系网节点选择、课程分组、坐标和真实关系路径 |
| `knowledge-tree.js` | 课程树的数据组织、搜索筛选和节点路径 |
| `knowledge-views.js` | 按真实阶段组织学习路线，提取当前概念的直接前置/应用/关联节点 |
| `transfer.js` | 输入解析、结果容差比较、关系选择校验、流程完成状态与文本导出；不判开放解释质量 |

`src/tools/` 属于产品运行代码；根目录 `scripts/` 属于开发工具，二者不能混放。

## 样式职责

`index.html` 中的顺序是当前加载顺序。文件后缀 v2/v3/v4 表示改版来源，不表示旧文件可删除。

| 文件 | 当前负责范围 |
| --- | --- |
| `src/styles.css` | 全局字体、颜色、导航和基础组件 |
| `styles/catalog-v2.css`、`catalog-v3.css` | 首页/系列基础、课程中心卡片与插画 |
| `styles/home.css` | 首页标题、主图与学科卡片分区 |
| `styles/learning-v2.css` | 章节页、深入讲解区域 |
| `styles/knowledge-v2.css` | 关系网、知识树与共用详情 |
| `styles/knowledge-views.css` | 学习路线、概念邻域及相应窄屏布局 |
| `styles/account-v2.css`、`workspaces-v3.css` | 我的学习及相关工作区 |
| `styles/tools.css` | 搜索与数据分析 |
| `styles/workspace-v4.css` | 共用学科页头、雕塑、标题字体 |
| `styles/experiments-v4.css` | 实验详情整体布局、目录与学科主题 |
| `styles/practice-v4.css` | 练习布局、题目材料、学科表现与答题状态 |
| `styles/projects-v4.css` | 项目目录与工作簿 |
| `styles/transfer.css` | 迁移训练目录、双情境对照、学科主题、作答与反馈 |
| `labs/*.css` | 各实验内部图形和控件 |

一个旧样式文件可能同时含仍在使用的规则与待合并规则。后续去重必须比较实际计算样式及桌面/窄屏截图，不应按文件版本号删除。

## tests：维护验证

测试使用 Node 内置工具，无需额外测试框架。执行 `npm test` 读取当前全部测试模块；数量随功能增加，不在文档固定。

| 测试模块 | 主要验证 |
| --- | --- |
| `content.test.mjs` | 内容规模、稳定 ID、章节/题目/实验引用、先修无环、可计算答案 |
| `practice-expansion.test.mjs` | 上一轮题库覆盖、题图对应与答案解析一致性 |
| `advanced-questions.test.mjs` | 本轮题量/章节映射、独立算术验算、题图数据、稳定筛选与搜索范围 |
| `course-system.test.mjs` | 四系列阶段、建议先修顺序、旧 ID 兼容、章节算例与每章至少两题 |
| `simulations.test.mjs` | 数学/算法计算、步骤、保存和播放清理 |
| `science-models.test.mjs`、`science-ui.test.mjs` | 物理/统计边界、控件、保存与清理 |
| `extension-models.test.mjs`、`extension-ui.test.mjs` | 新实验独立验算、极端参数、光线几何、重置、保存失败和快照隔离 |
| `advanced-labs.test.mjs`、`advanced-labs-ui.test.mjs` | 40 实验注册、本轮模型独立验算、参数边界、时间轴、快照、失败反馈与清理 |
| `graph-layout.test.mjs` | 关系网覆盖、坐标、连线与详情入口 |
| `knowledge-tree.test.mjs` | 全课程树、筛选、搜索、层级路径与原生展开结构 |
| `knowledge-views.test.mjs` | 路线阶段覆盖/搜索与概念直接邻域，不虚构传递关系 |
| `transfer.test.mjs` | 训练引用、独立结果验算、输入容差、完成条件、导出、图形说明与旧存储兼容 |
| `data-analysis.test.mjs` | 解析格式、缺失值、统计口径与导出 |
| `tools.test.mjs` | 配对分析、搜索范围与匹配 |
| `planning.test.mjs` | 日期、筛选排序、稳定 ID 与统计 |
| `storage.test.mjs` | 记录校验兼容、损坏数据、导出和本地服务器边界 |

轻量 DOM 替身测试验证交互绑定，不证明浏览器布局。视觉、焦点、实际导航和手机页面需要单独验收；教学效果也不能由测试通过推断。

## 提交范围与准备目录

正式仓库保留上面列出的运行、测试和维护文件。以下内容放在项目外或明确排除：

- 本轮参考图、生成提示词、方案、课程审查过程、验收资料：同级 `准备/2026-10-31-系统进阶第二轮/`。上一轮资料保留在 `准备/2026-10-31-课程与交互升级/`，不覆盖历史过程记录。
- 学习记录导出、笔记、个人原始数据：用户自有资料，不作为教学内容上传。
- 日志、缓存、覆盖率、浏览器测试报告、安装目录：开发产物，不进入源码仓库。
- 密钥、令牌、真实账户信息：不写入项目文件或远端地址。

远端为 [项目 GitHub 仓库](https://github.com/Lydoren/Insight-and-Foresight-A-Platform-for-Systematic-Learning-and-Interactive-Practice)。版本维护以本目录为根；提交前检查差异与测试，推送前核对目标分支并保留已有历史。不要把“暂定”父目录或其他仓库嵌入本仓库。

公开仓库、网页托管、软件许可分别决定。当前没有为整个项目新增开源 LICENSE，字体许可只覆盖对应字体；资源分发须保留已有版权与许可说明。
