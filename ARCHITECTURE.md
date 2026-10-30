# 架构与扩展

当前项目根目录：知微见远——系统学习与交互实践的学习平台。保留完整运行与开发结构；Git 负责本地版本记录和远端同步，不参与浏览器内的产品功能。

目录与上传范围见 [仓库指南](docs/REPOSITORY_GUIDE.md)，图片、字体和归档状态见 [素材清单](docs/ASSETS.md)。本文件描述当前实现，扩展项不代表已经完成的功能。

## 一条完整的学习链
首页 → 学科系列 → 课程章节 → 知识点 → 实验或练习 → 项目实践 → 我的学习。搜索直接进入任何已存在的内容；课程、图谱、实验、练习使用相同 ID，不各自复制知识体系。

## 路由与页面
| 路由 | 用途 | 负责模块 |
|---|---|---|
| #/home、#/courses、#/series/:subject | 首页、课程筛选、学科路径 | pages/catalog.js |
| #/learn/:course/:chapter | 学习、实验、笔记、收藏 | pages/learning.js |
| #/experiments/:type | 独立实验工作区 | pages/experiments.js |
| #/practice/:subject | 学科练习与复习 | pages/practice.js |
| #/practice/question/:id、#/practice/concept/:id | 直达题目或概念练习 | pages/practice.js |
| #/map、#/map/:subject、#/map/node/:id | 图谱、筛选和节点详情 | pages/knowledge.js |
| #/projects/:subject、#/project/:id | 项目列表与工作簿 | pages/projects.js |
| #/search、#/analysis | 搜索、数据分析 | pages/tools.js |
| #/me、#/me/plan、#/me/notes、#/me/works | 概览、计划、笔记、作品 | pages/account.js |
| #/me/experiments、#/me/data、#/me/settings | 实验记录、数据导出、阅读设置 | pages/account.js |

hash 路由无需服务器路由重写，资源相对 index.html 引用。

## 模块依赖
~~~mermaid
flowchart TD
  A[index.html] --> B[app.js 导航与路由]
  B --> C[pages 页面]
  C --> D[core/context 共享状态与工具]
  C --> T[tools 纯数据处理]
  C --> V[components 页头、插画和界面组件]
  V --> R[assets 图片与字体]
  D --> E[content 内容注册]
  D --> F[core/storage 记录保存]
  D --> G[components/ui 通用界面]
  D --> H[labs/index 实验注册]
  H --> I[实验界面]
  I --> J[science-models 计算模型]
~~~

页面不反向导入 app.js；页面之间不互相导入。内容层不操作 DOM，不访问学习记录。计算和 CSV 解析不依赖页面，可单独验证。core/context 不导入页面，避免循环依赖。

app.js 负责挂载和清理实验。保存实验通过 onSave 回传参数与结果。离开页面清理计时器；在同一章节切换笔记等状态时保留实验，避免丢失正在调整的参数。

第四版将三个中心的呈现职责分开：pages/learning.js 只负责章节学习；pages/experiments.js 输出实验中心和挂载容器；pages/practice.js 导出 practice、questionList、currentQuestion、resetQuestion，供 app.js 渲染和处理现有答题动作。pages/projects.js 继续负责项目目录、工作簿与调查数据。模块拆分不改变内容 ID 或浏览器记录格式。

components/workspace-hero.js 供实验、练习、项目页面共用，通过学科 ID 选择雕塑图与主题色，页头文字和操作保留为独立 DOM。components/project-art.js 将十个现有项目 ID 映射到两张插画板中的独立区域；它只负责装饰插画，不产生题目、项目步骤或学习记录。

## 内容模型
subject → course → chapter。章节含正文、要点、例子、公式、knowledge ID 与可选 simulation type。知识节点指回章节，并声明 prerequisites。edges 区分前置、关联、应用，跨学科关系有解释，不能仅因名称相似就当成前置。

questions 通过 concept/courseId/chapterId 关联章节。projects 引用 concepts，列出步骤、输入、成果与检查要求。旧跨学科项目的 subject=both 表示数学与计算机；跨学科项目的参与学科从 concepts 对应节点推导，筛选与标签共用这套规则。

第四版保持原内容数量：26 门课程、104 章、52 道练习、11 个实验、10 个项目。数学和计算机各 14 道练习，物理与工程和数据科学各 12 道。视觉分区与模块拆分不增加内容条目。

四科视觉集中在 core/subjects.js：数学的函数和几何、计算机的结构和流程、物理的运动和电路、数据科学的点云和分布。学科不创建独立应用，只配置视觉与内容。

图谱默认每门课程显示 2 个概念，共 52 个；每课包含首章节点，另一个根据真实联系及当前选中节点选取。完整模式显示全部 104 个，单学科模式显示其全部章节。tools/graph-layout.js 负责选择、课程分组和坐标，pages/knowledge.js 负责界面与详情。桌面使用宽版/紧凑版几何，窄屏允许画布内部滚动。线段只来自内容中的真实关系；完整模式只保留课内关系和当前选中概念的跨课联系，全部联系仍可在详情查看。节点颜色表达学科，学习状态另作标记。完成章节是学习记录，不是已掌握的科学判断。

## 状态与持久化
state 是可保存的学习记录；view 是筛选、搜索、当前题目等临时界面状态。浏览器存储 key 保持 zhiwei-learning-v1，已有记录继续读取。

| 字段 | 含义 |
|---|---|
| completed / notes / bookmarks | 用 courseId/chapterId 关联章节 |
| answers | 最近选择、正误、时间 |
| experiments | 实验类型、参数、结果、时间 |
| projects | 工作簿阶段、文本、处理选择、完成状态 |
| plan | id、text、done；可选 dueDate、courseId、minutes |
| analysisRecords | 分析标题、时间、来源名、行数、列名、统计摘要和参数 |
| settings | 正文字号、减少动效 |
| lastLesson | 继续学习入口 |

storage.js 校验已存值，忽略损坏或不符合格式的字段。计划操作始终使用稳定 ID，不能用筛选或排序后的数组下标更新。CSV 原始行不进入 analysisRecords；只允许摘要、标量及嵌套参数对象，不接收原始数据数组。保存失败显示明确反馈。

错题复习在进入时固定本轮队列，答对后保留当前解析。practice.js 按学科、课程或概念过滤题目，并保持该队列的索引稳定；app.js 继续负责选择、检查、保存答案、提示累计和下一题。已检查的选项锁定，阶段检测隐藏分步提示，位置条仅表达当前题号，不代表完成率。章节笔记支持中文输入法，组合输入完成后再执行需要重绘的搜索。

## 扩展一种新学科
1. 在 content 新建数据模块，定义唯一 subject/course/chapter/node/question/project ID。
2. 在 content/index.js 聚合；配置 core/subjects.js 的颜色、插画和阶段图标。
3. 先把现有课程与新内容的前置、应用关系写清楚；只建立能解释的边。
4. 复用课程、图谱、练习、项目页面。若确需新交互形式，先绘制参考图，再扩展 labs 或 pages。
5. 新课程在 components/course-art.js 登记唯一插画区域；先绘制匹配其知识特点的插画，缺失映射时只使用通用书本图标，不复用无关课程图。新增学科还需更新 components/workspace-hero.js 的雕塑映射；新增项目需登记 components/project-art.js 的插画。当前这两处是显式映射，不会仅靠添加课程数据自动生成美术资源。
6. 新实验先写独立计算模型，再在 labs/index.js 注册统一挂载接口。
7. 验证内容引用、答案、模型边界，浏览器检查路由、键盘操作和手机布局。

未来加入服务端时先更换 storage 适配并制定版本迁移，保留内容 ID；不要让课程文件绑定具体数据库或登录服务。当前无数据库、业务服务器、构建工具或第三方运行时包。

## 视觉与验证
以 1536×1024 参考图对照桌面结构；窄屏重新排列，不机械压缩截图。装饰图只裁切无文字区域，课程正文、按钮、图表和公式都是真实 DOM/SVG。用实际数值替换生成图中的示意值，因此不能把相同像素作为科学内容的验收标准。

基础样式在 styles.css；每个复杂功能的样式在 styles/，实验内部在 labs/。home.css 仅负责首页；catalog-v3.css 仅负责课程中心和系列课程卡片；workspaces-v3.css 保留早期工作区与账户页面样式。第四版在其后引入以下样式：

| 文件 | 负责范围 |
|---|---|
| styles/workspace-v4.css | 三个中心共用页头、学科雕塑布局、标题字体和公共响应式规则 |
| styles/experiments-v4.css | 实验中心目录、实验工作区和相关学习区域 |
| styles/practice-v4.css | 学科与模式切换、课程分类、题纸、位置与提示区域 |
| styles/projects-v4.css | 项目目录卡片和项目工作簿 |

课程插画由 components/course-art.js 显式映射到 assets/course-*-board.png 的独立区域。第四版 assets/workspace-{math,cs,physics,data}-v4.png 为四张透明背景学科雕塑；assets/project-mixed-v4.png 和 assets/project-science-v4.png 分别承载六个和四个项目的插画。assets/fonts/NotoSerifSC-Workspace600.ttf 为中心标题使用的 600 字重子集，大小 4,648 字节（约 4.6 KB）；依照 SIL OFL 1.1 使用，并保留同目录 NotoSerifSC-OFL.txt。标题新增字形时需同步更新子集。

项目外同级“知微见远-页面设计/第四版”保存 19 张参考：12 张中心学科页、1 张项目工作簿、2 张项目插画板、4 张学科雕塑。参考图用于布局和视觉对照，实际文字、数值与控件以内容模块和交互状态为准。CSS 引入顺序在 index.html 可见。图谱宽画布只在自身容器滚动，不能撑开文档。

自动测试覆盖内容 ID/引用、前置关系无环、计算边界、CSV 格式与公式注入防护、搜索、计划与存储兼容、服务路径边界。浏览器验收负责实际操作、状态保存、页面和响应式外观。教学效果、诊断准确度、知识迁移能力需要后续学科审校及学习者研究，不由功能测试替代。

## 当前维护边界

- 运行入口只有 index.html 和 app.js，没有多套独立前端、服务端或生成后的 dist。scripts/serve.mjs 只为本机预览服务；静态托管不需要部署它。
- app.js 集中处理路由、交互事件和实验销毁；context.js 汇总内容、状态和通用工具。它们是当前原型的集中协调模块，不是独立业务服务。后续功能增加时，可按练习、项目等职责拆事件处理，不先引入框架或数据库。
- content/base.js 仍合并数学与计算机内容，physics.js 和 data.js 分开。当前聚合入口稳定；需要多人并行编辑时再按学科拆 base.js，保持既有 ID。
- index.html 依次加载 15 份 CSS。v2/v3/v4 是形成顺序，不能按版本号删除。旧实验和练习样式存在少量残留，后续合并应逐页比较计算样式和截图；本次只去掉两个退役图片的 3 处旧 URL，未重排层叠顺序。
- .local 是被忽略的本地归档约定，本目录未复制原项目的归档；它不是新的运行层。页面不能引用它；.gitignore 只排除 Git 待跟踪文件，不是网站部署权限控制。
- tests 保留内容数量与引用断言。扩充课程或学科时，应同时更新真实数据和对应规模断言，不能仅删除测试以通过验证。
