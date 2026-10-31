# 素材清单与许可

本文件记录正式项目实际使用的资源。功能与运行方法见 [README](../README.md)，模块职责见 [仓库指南](REPOSITORY_GUIDE.md)。

## 在用资源

以下路径相对 `assets/`；字节数于 2026-10-31 核对。共有 17 张 PNG、1 个 SVG、4 个字体和 3 份字体许可。参考设计图片不在此目录。

| 文件 | 字节 | 用途 / 主要引用 |
| --- | ---: | --- |
| `home-v2-art.png` | 1,834,762 | 首页主图；pages/catalog.js |
| `subject-board.png` | 1,473,869 | 首页和课程中心四科学科图；pages/catalog.js |
| `math-art.png` | 1,726,253 | 数学系列页；core/subjects.js |
| `cs-art.png` | 1,728,689 | 计算机系列页；core/subjects.js |
| `physics-art.png` | 1,726,652 | 物理与工程系列页；core/subjects.js |
| `data-art.png` | 1,716,650 | 数据科学系列页；core/subjects.js |
| `analysis-art.png` | 1,366,339 | 数据分析页；pages/tools.js |
| `course-math-board.png` | 1,499,550 | 既有数学课程插画；components/course-art.js |
| `course-cs-board.png` | 1,638,064 | 既有计算机课程插画；components/course-art.js |
| `course-physics-board.png` | 1,804,107 | 既有物理课程插画；components/course-art.js |
| `course-data-board.png` | 1,541,126 | 既有数据课程插画；components/course-art.js |
| `workspace-math-v4.png` | 1,912,387 | 数学主题页头雕塑；components/workspace-hero.js |
| `workspace-cs-v4.png` | 1,963,113 | 计算机主题页头雕塑；同上 |
| `workspace-physics-v4.png` | 1,443,135 | 物理主题页头雕塑；同上 |
| `workspace-data-v4.png` | 1,748,181 | 数据主题页头雕塑；同上 |
| `project-mixed-v4.png` | 1,715,865 | 数学、计算机及跨学科项目插画；components/project-art.js |
| `project-science-v4.png` | 1,928,388 | 物理与数据项目插画；components/project-art.js |
| `logo.svg` | 399 | 导航标志与网页图标；app.js、index.html |
| `fonts/NotoSansSC.ttf` | 17,772,300 | 全站中文正文；styles.css |
| `fonts/JetBrainsMono-Regular.woff2` | 92,380 | 公式、代码；styles.css |
| `fonts/NotoSerifSC-Home600.ttf` | 5,972 | 首页标题字形子集；styles/home.css |
| `fonts/NotoSerifSC-Workspace600.ttf` | 4,648 | 共用页头标题字形子集；styles/workspace-v4.css |
| `fonts/NotoSansSC-OFL.txt` | 4,388 | Noto Sans SC 许可，随字体分发 |
| `fonts/JetBrainsMono-OFL.txt` | 4,399 | JetBrains Mono 许可，随字体分发 |
| `fonts/NotoSerifSC-OFL.txt` | 4,350 | 两份 Noto Serif SC 子集共用许可，随字体分发 |

资源共 46,655,966 字节，约 46.66 MB。此值不等于每个页面的下载量，各页按引用加载，浏览器也可能缓存。

课程图板和学科雕塑路径由 JavaScript 动态拼接，仅搜索完整文件名可能遗漏引用。四张系列页插画仍在使用；实验详情采用独立工作台后，雕塑仍服务于练习、项目页面，不能因此删除。字体许可虽然不参与渲染，仍属于必要分发文件。

## 代码绘制的教学图

| 位置 | 用途 |
| --- | --- |
| `src/components/course-diagrams.js` | 数值计算、安全等扩充课程及本轮 8 门课程的知识示意；由 course-art.js 统一选择 |
| `src/components/question-figure.js` | 与具体练习匹配的 SVG、表格、已知量、流程和代码材料 |
| `src/components/knowledge-tree.js` | 可展开课程树，使用真实内容和状态 |
| `src/pages/knowledge-views.js` | 使用真实课程阶段和知识关系生成路线/邻域画布，不另存关系截图 |
| `src/components/transfer-figures.js` | 双情境训练的已知量图形与表格，直接读取各场景数据 |
| `src/labs/*.js` | 模型参数驱动的数学、算法、物理和统计图形；advanced-visuals.js 读取当前模型步数与结果 |
| `src/components/ui.js` | 项目界面图标 |

以上图形直接来自代码，不需要另存整页图片作为运行资产。装饰性课程示意不能作为数值依据；实验曲线、坐标和读数以模型输出为准。题目材料必须与题干一致，不能把无关图形通用于所有题目。

## 参考图与准备资料

本轮页面参考图、生成提示词、方案与验收资料位于项目外的同级 `准备/2026-10-31-系统进阶第二轮/`；上一轮资料保留在 `准备/2026-10-31-课程与交互升级/`。它们用于设计对照和复查，不是网页运行依赖，也不纳入本源码仓库。本轮新增界面以真实 DOM 与模型驱动图形实现，未增加整页参考图作为运行资源。

新增界面先绘制参考图，再实现真实 DOM、控件和图表。生成图中的示意数字、文字与品牌形状需按项目内容核对，不能直接当作正确答案或实验结果。

## 来源与权益

- PNG 插画来自本项目开发过程中使用 image 工具生成的结果，用于装饰与学科表达。
- logo.svg、界面图标和上述教学 SVG 由项目代码定义。生成图片或自行绘图不等于已完成商标检索或取得独占登记。
- 字体来源：[Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)、[Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)、[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono)。本地保留 SIL OFL 1.1 许可及原版权声明。
- 字体文件发布时应保留对应许可；字体许可只覆盖字体，不替整个项目代码或课程授予许可。本次没有新增或改变项目 LICENSE。
- 两份小体积标题字体仅含有限字形；修改相关标题必须检查覆盖，不能假定包含全部汉字。
- 后续可优化完整中文字体或大 PNG 的加载，须先验证清晰度、字形和引用关系。删除资源前同时检查静态路径、动态映射和实际页面，不按 v2/v4 文件名判定冗余。
