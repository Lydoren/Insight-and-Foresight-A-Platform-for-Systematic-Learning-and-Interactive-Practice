# 素材清单与许可

正式项目实际资源于 2026-11-01 核对，共 **30 个文件：23 张 PNG、1 个 SVG、3 个字体、3 份字体许可**，合计 **59,233,132 字节（约 59.23 MB）**。这是完整资源目录体积，不等于首页或单页下载量；页面按引用加载，浏览器可缓存。

## 运行资源

以下路径相对 assets/。

| 文件 | 字节 | 用途 / 主要引用 |
| --- | ---: | --- |
| home-v2-art.png | 1,834,762 | 首页主图；pages/catalog.js |
| subject-board.png | 1,473,869 | 首页、课程中心四科学科图；pages/catalog.js |
| series-math-scene.png | 1,230,073 | 数学系列透明主图；pages/series.js |
| series-cs-scene.png | 1,743,758 | 计算机系列透明主图；同上 |
| series-physics-scene.png | 1,136,705 | 物理与工程系列透明主图；同上 |
| series-data-scene.png | 1,677,685 | 数据科学系列透明主图；同上 |
| analysis-art.png | 1,366,339 | 数据分析页；pages/tools.js |
| course-math-board.png | 1,499,550 | 数学课程插画；components/course-art.js |
| course-cs-board.png | 1,638,064 | 计算机课程插画；同上 |
| course-physics-board.png | 1,804,107 | 物理课程插画；同上 |
| course-data-board.png | 1,541,126 | 数据课程插画；同上 |
| workspace-math-v4.png | 1,912,387 | 数学工作区雕塑；components/workspace-hero.js |
| workspace-cs-v4.png | 1,963,113 | 计算机工作区雕塑；同上 |
| workspace-physics-v4.png | 1,443,135 | 物理工作区雕塑；同上 |
| workspace-data-v4.png | 1,748,181 | 数据工作区雕塑；同上 |
| project-hero.png | 2,681,467 | 项目目录新主图；pages/projects.js |
| project-mixed-v4.png | 1,715,865 | 数学、计算机及跨学科项目插画；components/project-art.js |
| project-science-v4.png | 1,928,388 | 物理、数据项目插画；同上 |
| transfer-hero.png | 2,195,211 | 迁移目录主图；pages/transfer.js |
| transfer-art-math.png | 2,898,438 | 6 个数学迁移任务独立场景；components/transfer-art.js |
| transfer-art-cs.png | 1,885,304 | 6 个计算机迁移任务独立场景；同上 |
| transfer-art-physics.png | 1,986,322 | 6 个物理迁移任务独立场景；同上 |
| transfer-art-data.png | 2,045,095 | 6 个数据迁移任务独立场景；同上 |
| logo.svg | 399 | 导航标志、网页图标；app.js、index.html |
| fonts/NotoSansSC.ttf | 17,772,300 | 中文正文与工作区标题；styles.css |
| fonts/JetBrainsMono-Regular.woff2 | 92,380 | 公式和代码；styles.css |
| fonts/NotoSerifSC-Home600.ttf | 5,972 | 首页标题字形子集；styles/home.css |
| fonts/NotoSansSC-OFL.txt | 4,388 | Noto Sans SC 许可，随字体分发 |
| fonts/JetBrainsMono-OFL.txt | 4,399 | JetBrains Mono 许可，随字体分发 |
| fonts/NotoSerifSC-OFL.txt | 4,350 | Noto Serif SC 子集许可，随字体分发 |

课程图板、工作区雕塑、迁移图板和系列主图的路径部分由代码拼接，仅查完整文件名会遗漏引用。课程/任务图板通过 SVG viewBox 和裁切区域复用，每个任务或课程有对应区域；系列主图按 `assets/series-{id}-scene.png` 直接加载，各自独立且透明，不裁切整张页面截图。

本轮用四张独立透明系列主图替换 `series-hero-board.png`，旧图已转存项目外准备目录。项目、迁移主图和四张 transfer-art 继续在用。更早的四张系列 art 与闲置工作区衬线字体同样不在正式目录；首页衬线字体仍在使用，因此保留 Noto Serif 许可。

## 代码绘制的教学图

| 位置 | 用途 |
| --- | --- |
| components/course-diagrams.js | 扩充课程的知识示意，由 course-art.js 选择 |
| components/question-figure.js | 实际练习的 SVG、表格、已知量、流程和代码材料 |
| components/knowledge-tree.js | 课程树与真实学习状态 |
| pages/knowledge-views.js | 真实课程阶段和直接知识关系生成路线/邻域 |
| pages/knowledge-matrix.js | 课程联系表格，读取真实关系聚合，不使用矩阵截图 |
| components/transfer-figures.js、transfer-applied-figures.js | 根据情境的已知量生成图形、流程、表格 |
| labs/scenes.js | 分发四科学科场景，返回 SVG/HTML 或 null |
| labs/scenes-math.js、scenes-cs.js、scenes-physics.js、scenes-data.js | 各 12 个独立实验图形，根据实际参数与模型结果绘制坐标、算法、仪器和统计状态 |
| labs/*-visuals.js 及原实验绘图函数 | 保留兼容回退与原有图形出口 |
| components/ui.js | 界面 SVG 图标 |

这些图形属于代码，不另存整页运行图片。装饰插画不能作为数值依据；实验的坐标、曲线、数组和读数以模型为准，题目材料必须与条件一致。

48 个实验分别先生成独立页面参考图，再实现对应科学场景；另有 4 张学科系列参考图和 3 张目录/练习参考图，本轮共 55 张。真实界面由 DOM、控件和模型驱动 SVG 组成，采用连续课程行和工作台，保留操作能力与响应式排列。参考图中的错误坐标、数值、线路或占位文字按模型纠正，不复制到运行代码。

## 字体与来源

- PNG 来自项目开发过程中使用 image 工具生成的图像，供装饰和学科场景表达。
- logo、界面图标和教学 SVG 由项目代码定义。素材生成或自行绘图不等于完成商标检索或取得独占登记。
- 本地字体及对应 SIL Open Font License 1.1 许可完整保留。字体原始项目：[Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)、[Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)、[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono)。
- Noto Sans SC 在 @font-face 中提供 100—900 字重；新标题主要使用 500/550。首页 Noto Serif 子集只含有限字形，修改标题需检查覆盖，不能假定包含全部汉字。
- 分发字体须保留随附版权和许可；字体许可不替代码、课程或插画授予软件开源许可。本轮没有新增或改变项目 LICENSE。

完整中文字体约 17.77 MB。后续可按真实字形覆盖和加载验证优化字体、PNG 或按需加载；不能只为减小体积删去许可、课程图或动态图形所需文件。

## 准备材料与提交边界

本轮 55 张页面参考图、提示词、规格、方案、临时脚本、审查过程、退役素材和验收资料位于项目外的同级 `准备/2026-11-01-逐实验参考与连续界面/`，全部不上传。上一轮 `准备/2026-11-01-学习体验升级/` 及更早准备目录继续保留，也不纳入本源码仓库。本轮 55 张数量不累加历史参考图；运行时不引用准备目录，也不能将本机绝对路径写入页面。

新增资源先确认实际消费位置和用途；删除前同时检查静态路径、动态映射、字体声明和浏览器页面。素材版本后缀不表示冗余，OFL 文件虽不参与渲染也属于必要分发内容。
