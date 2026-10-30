# 素材清单

本文件说明网页为什么需要这些文件。上传源码或发布网页时，应保留正在使用的素材及其字体许可；不要仅按文件名中的 v2/v4 判断新旧。

## 当前在用

以下路径相对于 assets/。共 25 个文件：17 张 PNG、1 个 SVG、4 个字体文件、3 份字体许可。字节为 2026-10-30 本地核对值。

| 文件 | 字节 | 用途 / 引用位置 |
|---|---:|---|
| home-v2-art.png | 1,834,762 | 当前首页主图；pages/catalog.js |
| subject-board.png | 1,473,869 | 首页和课程中心四科学科图；pages/catalog.js |
| math-art.png | 1,726,253 | 数学系列页；core/subjects.js → pages/catalog.js |
| cs-art.png | 1,728,689 | 计算机系列页；同上 |
| physics-art.png | 1,726,652 | 物理与工程系列页；同上 |
| data-art.png | 1,716,650 | 数据科学系列页；同上 |
| analysis-art.png | 1,366,339 | 数据分析页；pages/tools.js |
| course-math-board.png | 1,499,550 | 数学课程专属插画；components/course-art.js |
| course-cs-board.png | 1,638,064 | 计算机课程专属插画；同上 |
| course-physics-board.png | 1,804,107 | 物理课程专属插画；同上 |
| course-data-board.png | 1,541,126 | 数据课程专属插画；同上 |
| workspace-math-v4.png | 1,912,387 | 数学中心页雕塑；components/workspace-hero.js |
| workspace-cs-v4.png | 1,963,113 | 计算机中心页雕塑；同上 |
| workspace-physics-v4.png | 1,443,135 | 物理中心页雕塑；同上 |
| workspace-data-v4.png | 1,748,181 | 数据中心页雕塑；同上 |
| project-mixed-v4.png | 1,715,865 | 6 个数学、计算机和跨学科项目插画；components/project-art.js |
| project-science-v4.png | 1,928,388 | 4 个物理、数据项目插画；同上 |
| logo.svg | 399 | 导航标志和网页图标；app.js、index.html |
| fonts/NotoSansSC.ttf | 17,772,300 | 全站中文正文；styles.css |
| fonts/JetBrainsMono-Regular.woff2 | 92,380 | 公式、代码；styles.css |
| fonts/NotoSerifSC-Home600.ttf | 5,972 | 首页标题字形子集；styles/home.css |
| fonts/NotoSerifSC-Workspace600.ttf | 4,648 | 三个中心标题字形子集；styles/workspace-v4.css |
| fonts/NotoSansSC-OFL.txt | 4,388 | Noto Sans SC 字体许可，随字体分发 |
| fonts/JetBrainsMono-OFL.txt | 4,399 | JetBrains Mono 字体许可，随字体分发 |
| fonts/NotoSerifSC-OFL.txt | 4,350 | 两份 Noto Serif SC 子集共用许可，随字体分发 |

在用素材合计 46,655,966 字节（约 46.66 MB）。这不是单次页面一定下载的体积，不同页面按其资源引用加载，浏览器也可能缓存资源。

课程图板与中心雕塑的路径由 JavaScript 动态拼接，搜索完整文件名可能找不到全部引用。四张系列页旧图仍被使用，不能因为新增了中心雕塑就删除。

## 已退役，仅本地留存

| 原路径 | 原项目中的归档路径（本目录不包含） | 字节 | 处理理由 |
|---|---|---:|---|
| assets/home-art.png | .local/archive/retired-assets/home-art.png | 1,858,044 | 首页已改用 home-v2-art；旧选择器不再由当前页面生成 |
| assets/projects-art.png | .local/archive/retired-assets/projects-art.png | 1,791,119 | 项目中心已改用十个项目的独立插画 |

原项目整理时以移动方式归档，移动前后核对 SHA-256 相同，未删除原件。上表两张图片仅保留在同级旧项目“知微见远”的 .local/archive/retired-assets/ 中，没有复制到当前“知微见远——系统学习与交互实践的学习平台”目录，也不是网站运行依赖。src/styles.css 中对应三处退役 URL 声明已去掉，其余 CSS 顺序和选择器保持。归档减少待上传资源 3,649,163 字节（约 3.65 MB），并不减少本机保留的文件总量。.local/ 已被 .gitignore 排除，网站发布也应排除它。

原始页面参考、生成提示词、实页验收截图在项目外的“知微见远-页面设计”目录管理，不属于网页运行依赖。本轮未读取或更改该设计目录。

## 来源与使用约定

- PNG 插画来自本项目开发过程中使用 image 工具生成的结果；作为装饰，知识内容以课程、实际图表和计算为准。
- logo.svg 和界面 SVG 图标由项目代码定义。生成图片或自行绘图不等于已完成商标检索或取得独占登记。
- 字体来源：[Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)、[Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)、[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono)。本地均保留 SIL OFL 1.1 许可。
- 上传字体时保留许可与原版权声明。字体许可只覆盖对应字体，不替整个项目授予许可。
- 修改首页或中心大标题，应检查两个小体积子集的字形；不能假定它们包含全部汉字。
- 后续优先优化完整中文字体和大 PNG。转换格式、裁切或分包须先验证清晰度、字体覆盖与引用关系，不直接删除运行中的原件。
