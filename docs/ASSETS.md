# 素材清单与许可

素材目录包含网页所用的插画、字体、图标和任务看板样例。素材按页面加载，设计参考和验收截图保存在准备目录。

拾迹的角色直接使用透明二维贴纸。观测站横幅、主题装置和图标由 ImageGen 分别绘制。准备目录「拾迹课程地图与实验入口」保留角色原稿、场景图版、桌面与手机参考，以及运行素材对应的图版格位。

## 运行资源

首页的三个主要入口与顶部导航的罗盘、图标条在构建时从各自的 WebP 文件读取，随启动脚本发送。图标条 `learning-icons/navigation.webp` 含 9 个 64 像素方形图标。

教学、项目与迁移任务的 11 张大图集以 WebP 编码，保留原有宽高、透明度和每个分格的坐标。解码后的图像用于装饰，示例数值和操作控件由页面单独提供。

路径相对 `assets/`。

| 文件 | 字节 | 用途 |
| --- | ---: | --- |
| repair-apparatus.jpg / bench-boundaryGrid.jpg / bench-deadlockBench.jpg | 93,586 / 17,330 / 21,470 | ImageGen 整页参考的仪器裁片，用于错题修复、边值网格和互斥等待 |
| model-check-apparatus.webp | 24,012 | 模型检验页的玻璃拟合板，由整页参考提取 |
| bench-windowSpectrum.jpg / bench-quarterWaveMatch.jpg | 29,024 / 19,212 | 频谱和传输线实验的仪器，右侧图表由实际模型绘制 |
| bench-externalMerge.jpg / bench-priorShift.jpg | 26,922 / 28,422 | 外存排序与分类预警实验的仪器，读数随实际步骤更新 |
| experiment-design-apparatus.webp | 13,136 | 实验设计页的玻璃坐标板和黄铜滑轨 |
| algorithm-workbench-apparatus.webp | 28,388 | 算法工作台的青蓝玻璃数列装置 |
| rule-inference-observatory.webp | 17,482 | 规则推理台的条件与结论光路，来自 ImageGen 图版 |
| switch-learning-observatory.webp / switch-learning-observatory-mobile.webp | 34,320 / 26,450 | 交换机学习台的端口与线路，来自 ImageGen 图版 |
| virtual-memory-observatory.webp / virtual-memory-observatory-mobile.webp | 19,134 / 22,506 | 虚拟内存推演台的地址片和页框，来自 ImageGen 图版 |
| scheduling-observatory.webp / scheduling-observatory-mobile.webp | 21,660 / 21,828 | 进程调度推演台的时间条与计时器，来自 ImageGen 图版 |
| compiler-observatory.webp / compiler-observatory-mobile.webp | 16,488 / 26,492 | 表达式编译推演台的玻璃语法树，来自 ImageGen 图版 |
| compiler-acceptance-shiji.jpg / compiler-acceptance-shiji-mobile.jpg | 45,108 / 59,465 | 拾迹将折叠后的常量压入指令栈，取自本轮表达式编译器桌面和手机参考图 |
| series-*.webp | 按系列保留 | 算法、系统以及实验目录和检索使用的横幅与示意图。原空间系列的三张已替换图移到本轮准备目录 |
| series-{systems,systems-mobile,logic-gates,stack-code,cache-address,virtual-pages,cpu-scheduling}.webp | 7 张，共 183,362 | 系统实验系列的拾迹与处理器桌面、手机横幅，以及门电路、指令栈、缓存行、页框和调度时间线五幅装置。横幅和双输入与门分别由 ImageGen 单独绘制，其余装置取自整页参考的无字区域。原稿位于 `准备/拾迹系统实验系列/图稿/` |
| transaction-observatory.webp / transaction-observatory-mobile.webp | 38,318 / 51,006 | 事务并发推演台的双账册，来自 ImageGen 图版 |
| sql-observatory.webp / sql-observatory-mobile.webp | 28,708 / 36,848 | SQL 查询实作台的表与连接光路，来自 ImageGen 图版 |
| sqlite-runtime/sqlite3.mjs / sqlite-runtime/sqlite3.wasm | 438,757 / 879,430 | 官方 SQLite 3.54.1 浏览器运行库。见[上游版本与许可](../assets/sqlite-runtime/NOTICE.md) |
| exercise-observatory.webp | 120,972 | 编程练习与代码工作台共用的三维观测站，由 ImageGen 单独绘制场景 |
| shiji-stickers/*.webp | 17 张，共 617,132 | 全站共用的透明二维拾迹动作与表情 |
| shiji-stickers/read-code.webp | 34,788，计入上一行 | 拾迹用放大镜追踪代码，360 × 360 透明贴纸。原图为「拾迹代码阅读与并行实验」的 `图稿/拾迹-逐行读代码.png` |
| shiji-stickers/dispatch-queue.webp | 41,560，计入总数 | 拾迹手持派单牌，透明贴纸。原图为「拾迹堆与任务排队」的 `图稿/拾迹-排急件.png` |
| shiji-stickers/hash-probe.webp | 25,456，计入总数 | 拾迹用放大镜检查快递柜，360 × 240 透明贴纸。原图为「拾迹哈希索引实作」的 `图稿/拾迹-越过删除位.png` |
| shiji-stickers/balance-threshold.webp | 22,030，计入总数 | 拾迹手持两类报告卡，360 × 240 透明贴纸。原图为「拾迹分类阈值评估」的 `图稿/拾迹-平衡误报与漏报.png` |
| shiji-stickers/compare-replica-logs.webp | 57,946，计入总数 | 拾迹核对两叠副本日志并盖章，540 × 360 透明贴纸。原图和页面参考见「拾迹副本读取回放」准备目录 |
| coding-journal-hero.jpg / coding-journal-hero-mobile.jpg | 53,679 / 47,952 | 拾迹记下代码实验结果。分别取自本轮桌面与手机工作台参考图 |
| course-catalogue-observatory.webp / course-catalogue-observatory-mobile.webp | 132,418 / 26,662 | 桌面课程总览与手机专用的拾迹标注课程地图，来自 ImageGen 图版 |
| course-reading-shiji.webp / course-reading-shiji-mobile.webp | 29,702 / 14,436 | 通用章节的工作台布景，由 ImageGen 绘制，拾迹使用独立透明贴纸 |
| studio-first-typing*.webp / studio-typing-ready.webp、correct.webp、passed.webp | 5 张 | 以用户提供的圆耳拾迹为形象参考，绘制敲键盘的桌面和手机插画，以及提示键位、放大镜纠错和完成庆祝三种状态。 |
| search-nav-*.webp | 6 张 | 学习检索桌面和手机首图、AVL 题卡、关联资源、查找起点与无匹配状态的拾迹插画，提取自本轮 ImageGen 参考图 |
| search-binary-lesson.webp / search-binary-experiment.webp / search-binary-exercise.webp | 7,712 / 7,240 / 9,244 | 二分查找的课程、实验和题目预览图 |
| catalogue-{search-benchmark,threshold-evaluation,replica-read,depth-buffer,grouped-validation,pca}.webp | 6 张，共 63,024 | 六件科研复现装置，分别对应配对计时、分类阈值、副本日志、深度遮挡、对象分组和主成分投影，来自 ImageGen 图版 |
| git-merge-observatory.webp | 33,734 | 沿提交分支查看共同祖先的拾迹，取自 ImageGen「版本合并推演台-桌面与手机.png」。源图和导出记录在「拾迹版本合并推演」准备目录 |
| dns-cache-observatory.webp | 34,148 | 拾迹对照新旧地址，取自 ImageGen「DNS缓存回放台-桌面与手机.png」。源图和导出记录在「拾迹DNS缓存回放」准备目录 |
| depth-buffer-observatory.webp | 20,642 | 拾迹手持相交的两张三角片，取自 ImageGen「三维遮挡实验台-桌面与手机.png」。源图和导出记录在「拾迹三维遮挡实验」准备目录 |
| diffuse-lighting-shiji.webp | 30,344 | 用户认可的二维拾迹调节台灯，取自 ImageGen「三维光照实验台-桌面参考.png」。原图、离线实作参考和导出记录在「拾迹三维光照实作」准备目录 |
| direction-blueprint-shiji.webp / direction-blueprint-shiji-mobile.webp / direction-paper-contours.webp | 52,336 / 29,918 / 14,146 | 拾迹在蓝图上规划路线，以及课程页的纸面线稿，取自 ImageGen「课程方向-桌面.png」和「课程方向-手机.png」。原稿、旧版科研横幅和导出记录在「拾迹方向导航与动手入口」准备目录 |
| sensor-review-shiji.jpg / sensor-review-shiji-mobile.jpg | 44,771 / 40,047 | 拾迹用探针和示波器核对读数，分别裁自本轮实作的桌面和手机参考图 |
| study-minutes-shiji.webp / study-minutes-shiji-mobile.webp | 37,054 / 30,926 | 拾迹按下单步键并指认输入记录。分别裁自 ImageGen「第一段程序推演台-桌面.png」和「第一段程序推演台-手机.png」，原图与裁切记录在「拾迹第一段程序」准备目录 |
| kmeans-shiji.webp / kmeans-shiji-mobile.webp | 30,060 / 31,306 | 拾迹用圆规比较点与质心的距离。来自 ImageGen 桌面及手机参考图，原图和裁切记录在「拾迹聚类质心推演」准备目录 |
| cable-echo-shiji.webp / cable-echo-shiji-mobile.webp | 52,770 / 40,062 | 拾迹观察示波器与同轴插头，来自电缆回波实验桌面和手机图稿。原图和裁切记录在「拾迹电缆回波推演」准备目录 |
| shiji-code-hero.webp | 56,358 | 编程练习目录横幅。拾迹手持键盘站在观测台，取自本轮目录参考图 |
| learning-icons/*.webp | 19 张，共 179,352 | 原创学习入口和操作图标，源于三张 ImageGen 图板 |
| learning-archive-desk.webp / learning-archive-pocket.webp | 43,664 / 36,046 | 我的学习的桌面与手机记录室，分别取自本轮 ImageGen 桌面与手机页面参考的无文字区域 |
| learning-archive-continue.webp | 11,038 | 概览续学卡片的设备记录、程序与图关系玻璃板，取自桌面参考。标题与已完成章节由课程学习记录生成 |
| course-rule-observatory.webp | 7,112 | 知识表示与规则推理课程的条件光路，来自 ImageGen 图版 |
| course-switch-observatory.webp / course-switch-observatory-mobile.webp | 13,114 / 16,784 | 局域网与以太网课程的交换机装置，来自 ImageGen 图版 |
| code-runner/ | 运行文件共 541,607 | MicroPython WebAssembly 及加载器，另附上游许可与来源说明 |
| native-coding/ | 本机判题源码 | 随学习者的 Java、C 或 C++ 源码与用例打包，只保留所选语言的适配器 |
| java-browser/ | 约 8 MB | javac 与 TeaVM 浏览器编译资源，按需加载。[来源与许可](../assets/java-browser/NOTICE.md) |
| clang-browser/ | 约 27.4 MB，C++ 头文件独立加载 | Clang、LLD、WASI 资源和宿主，常用文件预压缩。[来源与许可](../assets/clang-browser/NOTICE.md) |
| bench-textBytes.jpg / bench-cacheAddress.jpg | 51,132 / 50,070 | 文本编码和缓存寻址实验的背景装置，来自 ImageGen 图版 |
| shiji-home-dome.webp / shiji-door-*.webp / shiji-compass.webp | 按页面裁切 | ImageGen 首页参考图的大厅、实验索引插画与罗盘标志，页面文字和控件由源码渲染 |
| home-compare-observatory.webp | 21,984 | 首页算法对比入口的双玻璃图网络，来自 ImageGen 图版 |
| visual-portal-*.webp | 4 张 | 响应式观测站与系统、推理入口插画 |
| shiji-spatial-observer.webp | 14,236 | 空间实验室的三维坐标装置，角色使用独立贴纸，来自 ImageGen 图版 |
| shiji-projection-observatory.webp / shiji-project-workbench.webp | 25,472 / 27,866 | 投影课的相机和平面以及项目工作簿的台面，来自 ImageGen 图版 |
| roadmap-observatory.webp / roadmap-observatory-mobile.webp | 89,136 / 58,550 | 桌面与手机课程路线插画，拾迹展开路线图，来自 ImageGen 图版 |
| dependency-order-shiji.webp / dependency-order-shiji-mobile.webp / series-dependencies.webp | 87,238 / 60,214 / 20,254 | 桌面与手机的任务依赖实验、算法系列卡片。拾迹逐一接好构建任务的连线，来自 ImageGen 图版 |
| pipeline-shiji.webp / pipeline-shiji-mobile.webp / series-pipeline.webp | 108,286 / 66,208 / 23,304 | 五级流水线的桌面、手机和系列卡片。拾迹把指令片送过五级装置，来自 ImageGen 图版 |
| elimination-shiji.webp / elimination-shiji-mobile.webp | 122,598 / 72,000 | 消元与主元的桌面及手机横幅，分别为 1350 × 450 和 570 × 343。拾迹在黄铜装置前交换方程行，来自 ImageGen「拾迹-交换方程行.png」。角色原图与页面参考位于 `准备/拾迹消元与主元/图稿/` |
| near-clipping-shiji.webp / near-clipping-shiji-mobile.webp | 32,580 / 14,234 | 近裁剪桌面及手机布景，1260 × 663 / 590 × 427。青色近面与琥珀色三角片，搭配原有追踪贴纸 |
| series-clipping.webp | 9,364 | 空间实验系列及目录缩略图，456 × 306，取自近裁剪布景 |
| bounded-buffer-shiji.webp / bounded-buffer-shiji-mobile.webp | 36,142 / 18,290 | 条件等待桌面及手机布景，1250 × 630 / 610 × 460。缓冲槽、锁和状态灯，搭配原有修复贴纸 |
| series-bounded-buffer.webp | 14,380 | 系统实验系列及目录的条件等待卡，469 × 384，取自条件等待布景 |
| buffer-lesson-wait.webp / buffer-lesson-notify.webp / buffer-lesson-relock.webp / buffer-lesson-retry.webp | 5,614 / 5,278 / 4,534 / 4,358 | 课程中四个动作表情，224 × 103。真实持锁者与队列状态由实验模型计算 |
| research-landing-shiji.webp / research-landing-shiji-mobile.webp | 106,216 / 65,450 | 科研复现目录独立顶部插画，1224 × 584 / 650 × 415，拾迹核对两套读数 |
| research-card-algorithms.webp / research-card-systems.webp / research-card-graphics.webp / research-card-reliability.webp / research-card-ai-data.webp | 27,154 / 21,670 / 27,218 / 21,872 / 26,624 | 科研五方向的 256 × 256 图标，与桌面和手机目录参考图对应 |
| learning-icons/home-research.webp | 16,230 | 208 × 208。首页科研直达的放大镜与报告图标，与同一图板的另外五枚图标同源 |
| experiment-catalogue-shiji.webp / experiment-catalogue-shiji-mobile.webp | 104,084 / 59,584 | 实验目录桌面与手机首图，拾迹打开实验柜挑选标本，来自 ImageGen 图版 |
| 其余 roadmap-*.webp | 5 张，共 50,484 | 课程方向插画，来自 ImageGen 图版 |
| goal-route-shiji.webp / goal-route-shiji-mobile.webp | 117,456 / 82,236 | 按目标学的桌面与手机星空观测站。拾迹展开地图并指向下一站，画面取自原版布局的 ImageGen 还原参考。图稿、裁切记录与旧背景归档在「拾迹目标路径对图还原」准备目录 |
| shiji-graph-*.webp | 7 张，共 54,416 | 知识图谱的观测厅与六幅模式图标，来自 ImageGen 图版 |
| studio-task-board.html | 7,387 | 浏览器任务看板的可编辑模板，含标题搜索、状态筛选与本地记录 |
| studio-board-mascot.jpg / studio-board-mascot-mobile.jpg | 55,350 / 50,535 | 拾迹用清单检查项目，裁自本轮看板桌面和手机参考图 |
| sensor-capture/sensor-capture.ino | 816 | 传感器记录实作的 Uno Rev3 可编辑采集示例 |
| studio-independent-hero*.webp / studio-project-cards.webp | 3 张 | 项目总览的桌面与手机拾迹插画，以及 13 个项目共用的缩略图集。项目详情使用各自的原图。 |
| studio-resize-hero*.webp / studio-resize-lake.webp / studio-resize-tower.webp | 4 张 | 图片尺寸工具的参考图插画与原创横竖样例 |
| studio-study-service.zip | 82,542 | 可解压编辑的本机学习记录服务，含教学前端、接口、基础测试、独立扩展验收与启动说明 |
| studio-service-filter-shiji.webp / studio-service-filter-shiji-mobile.webp | 123,600 / 62,084 | 任务名筛选挑战的桌面和手机首图，1280 × 674 / 590 × 497，拾迹用放大镜查阅任务卡片，原图在 `准备/拾迹第一次独立交付/图稿/` |
| study-cli/ | 四个练习文件 | 命令行程序课程的程序、样例数据、测试和运行说明 |
| bench-nodeInterpolation.jpg / bench-pistonProcesses.jpg | 20,958 / 26,730 | 插值节点量具和对照活塞 |
| bench-kruskalForest.jpg / bench-onlineVariance.jpg | 24,474 / 26,691 | 生成森林布线台和在线统计量具 |
| bench-conjugateGradient.jpg / bench-filmInterference.jpg | 28,239 / 19,072 | 共轭梯度和薄膜干涉实验的仪器 |
| bench-triangleRaster.jpg / bench-sequentialLooks.jpg | 25,313 / 29,587 | 像素扫描和重复查看实验的仪器 |
| bench-phasePortrait.jpg / bench-trendDifference.jpg / open-assignment-apparatus.jpg | 25,101 / 29,040 / 72,824 | ImageGen 参考图的仪器局部，用于相图、双重差分及开放作业。图表与读数由页面实时计算 |
| bench-pipelineCycle.jpg / reproduce-apparatus.jpg | 26,385 / 66,273 | ImageGen 设计参考中的处理器与光学仪器裁片，分别用于流水线实验和实验复现首页 |
| bench-integratingFactor.jpg / bench-avlRotation.jpg | 122,326 / 89,906 | 积分因子实验的机械积分仪、AVL 实验的实体转轴。由 ImageGen 为本项目绘制，实时代数与树图在代码中生成 |
| bench-spinAnalyzer.jpg / bench-deletedResidual.jpg | 112,960 / 116,474 | 自旋测量的磁极与留一回归的散点板。由 ImageGen 为本项目绘制，分支概率与拟合曲线随输入变化 |
| study-scenes.webp | 193,510 | 八个专题与复习插画，九个独立区域；components/study-art.js |
| practicum-math.jpg / practicum-cs.jpg | 55,400 / 84,295 | 数学曲面与计算机电路板，综合实训及课程路线 |
| practicum-physics.jpg / practicum-data.jpg | 58,226 / 41,823 | 物理测量装置与数据玻璃直方图，综合实训及课程路线 |
| specialty-math.jpg / specialty-cs.jpg | 64,330 / 72,678 | 数学几何量具与算法存储阵列，学科专项 |
| specialty-physics.jpg / specialty-data.jpg | 63,126 / 62,652 | 工程游标量具与数据分拣装置，学科专项 |
| walkthrough-math.jpg / walkthrough-cs.jpg | 46,681 / 90,969 | 数学曲面与计算机存储槽，分步推演 |
| walkthrough-physics.jpg / walkthrough-data.jpg | 63,485 / 55,878 | 电容装置与分组样本，分步推演 |
| practicum-route.jpg | 53,938 | 计算机课程路线的存储模块 |
| experiment-scenes.webp | 129,834 | 实验工作台及课程路线的四科实体图板 |
| validation-scenes.webp | 198,854 | 验证工作台与学习计划的四科实体图板 |
| analysis-workbench-hero.webp / analysis-workbench-hero-mobile.webp | 65,100 / 35,192 | 拾迹核对散点与残差的桌面、手机标题图 |
| analysis-workbench-{import,records,plot,export}.webp | 共 25,926 | 拾迹用于导入、核对、绘图和归档的四个独立动作 |
| studio-dashboard-hero.jpg / studio-dashboard-hero-mobile.jpg | 49,336 / 32,342 | 拾迹测量木制柱状图并留出缺失位置，来自数据看板桌面和手机设计图 |
| huffman-shiji.webp / huffman-shiji-mobile.webp | 28,214 / 28,334 | 拾迹观察频次砝码与前缀树，来自霍夫曼实验桌面和手机设计图 |
| spatial-series-stage.webp / spatial-series-stage-mobile.webp | 55,024 / 37,630 | 拾迹观察玻璃相机、三角面和像素网格。裁自空间实验系列的双端参考图 |
| spatial-stage-*.webp | 8 张，共 16,576 | 空间系列七个阶段与渲染实作的独立图标，取自本轮设计图 |
| perspective-uv-shiji.webp / perspective-uv-shiji-mobile.webp | 18,296 / 24,054 | 拾迹比较两种纹理采样。课程与实验读数由可执行模型生成 |
| texture-lesson-observatory.webp | 52,214 | 拾迹用放大镜核对纹理，来自「从投影到纹理」课程设计图 |
| studio-render-stage-hero.jpg / studio-render-stage-hero-mobile.jpg | 51,435 / 30,950 | 三维展台放置可比较的青色和紫色展板，桌面与手机版各有参考图 |
| calculus-observatory.webp / calculus-observatory-mobile.webp | 56,700 / 55,438 | 拾迹转动切线尺，取自微积分方向的双端参考图 |
| calculus-{slope,approximation,integral,gradient}.webp | 共 13,092 | 微积分四个现象的独立图标，来自手机参考图 |
| gradient-backtrack-shiji.webp / gradient-backtrack-shiji-mobile.webp | 25,220 / 21,354 | 拾迹对照损失地形上的候选步长，等高线与地形由实验模型计算 |
| training-lesson-observatory.webp | 76,620 | 拾迹按用途摆放耗时量表，来自独立验证授课页设计图 |
| studio-prediction-hero.jpg / studio-prediction-hero-mobile.jpg | 53,209 / 38,647 | 拾迹核对训练、验证和留出，来自任务耗时预测的双端参考图 |
| os-direction-observatory.webp / os-direction-observatory-mobile.webp | 79,058 / 58,506 | 拾迹追踪 CPU、内存和磁盘之间的写入，裁自操作系统方向的双端参考图 |
| os-direction-{schedule,memory,io,save}.webp | 共 15,188 | 调度、地址、设备和写入四个入口的独立图标 |
| durable-storage-lesson-observatory.webp | 95,368 | 拾迹核对带有事务标记的日志卡，来自持久化课程参考图 |
| journal-commit-shiji.webp / journal-commit-shiji-mobile.webp | 23,718 / 23,528 | 拾迹以标记区分完整提交和不完整尾部，来自事务日志双端参考图 |
| studio-journal-hero.jpg / studio-journal-hero-mobile.jpg | 65,988 / 28,552 | 拾迹把已盖印记的记录放入记录簿，来自日志实作双端参考图 |
| course-cs-board.webp | 222,356 | 计算机课程插画；components/course-art.js |
| course-data-board.webp | 198,092 | 数据课程插画；components/course-art.js |
| course-math-board.webp | 134,410 | 数学课程插画；components/course-art.js |
| course-advanced-board.jpg | 231,959 | 四科 12 门进阶课程的专用图板，课程中心和综合案例使用；components/course-art.js |
| course-bridge-board.jpg | 199,341 | 数学证明、操作系统、物理测量、逻辑回归等 13 门课程的专用插画；components/course-art.js |
| course-core-board.jpg | 233,089 | 四科新主干课程的 12 幅专用插画；components/course-art.js |
| course-nov-board.webp | 321,796 | 新增12门课程独立插画；components/course-art.js |
| course-physics-board.webp | 247,842 | 物理课程插画；components/course-art.js |
| fonts/JetBrainsMono-OFL.txt | 4,399 | JetBrains Mono 许可，随字体分发 |
| fonts/JetBrainsMono-Regular.woff2 | 92,380 | 公式和代码，由 `src/styles/fonts.css` 加载 |
| fonts/NotoSansSC-OFL.txt | 4,388 | Noto Sans SC 许可，随字体分发 |
| fonts/NotoSansSC-Site.woff2 | 227,900 | Noto Sans SC 常用字与公式符号的可变字重子集。其余字形使用系统字体。重建脚本为 `scripts/subset-chinese-font.py` |
| fonts/NotoSerifSC-Home600.ttf | 92,960 | 首页、实验入口及学习工作台标题字形子集 |
| fonts/NotoSerifSC-OFL.txt | 4,350 | Noto Serif SC 子集许可，随字体分发 |
| path-check-math.jpg | 34,926 | 数学路径自测页题头插画 |
| logo.svg | 399 | 浏览器标签图标；index.html |
| project-mixed-v4.webp | 146,786 | 数学、计算机及跨学科项目插画；components/project-art.js |
| project-science-v4.webp | 208,612 | 物理、数据项目插画；同上 |
| series-core-cs.jpg / series-core-data.jpg / series-core-physics.jpg | 97,735 / 70,958 / 60,174 | 实验设计和模型检验的主题插画 |
| transfer-art-cs.webp | 184,396 | 6 个计算机迁移任务独立场景 |
| transfer-art-data.webp | 223,304 | 6 个数据迁移任务独立场景 |
| transfer-art-math.webp | 464,998 | 6 个数学迁移任务独立场景；components/transfer-art.js |
| transfer-art-physics.webp | 213,560 | 6 个物理迁移任务独立场景 |
| transfer-nov-board.webp | 282,906 | 16 项迁移任务独立场景；components/transfer-art.js |

课程图板和迁移图板通过 SVG viewBox 裁切，使用每门课程、每个任务对应的区域。练习图包含透明通道。清点素材时需要核对组件生成的动态链接和浏览器资源请求。

## 教学图与交互场景

`interval-merge-shiji.webp`（1280×427）和 `interval-merge-shiji-mobile.webp`（690×405）由 ImageGen 绘制，呈现拾迹在时间尺上对齐相接的预约色块。区间合并桌面、手机参考及原稿在 `准备/拾迹区间合并实验/图稿/`。实验轴的刻度、区间位置和读数由当前输入计算。

`grouped-validation-shiji.webp`（1280×427）、`grouped-validation-shiji-mobile.webp`（690×400）和 `grouped-validation-specimens.webp`（112×42）取自 ImageGen 绘制的拾迹核对样本原稿与桌面、手机参考。原稿保存在 `准备/拾迹分组验证实作/图稿/`。积木托盘对应两种划分，卡片编号、类别、交集描边和得分来自实验数据。

`pca-shiji-workbench.webp`（1280×427）和 `pca-shiji-workbench-mobile.webp`（690×365）来自内置 ImageGen 的拾迹校准投影尺原稿。桌面和手机参考保存在 `准备/拾迹主成分重建实作/图稿/`。图中实际坐标、主轴、投影和残差由模型动态绘制。

`report-save-shiji.webp`（1280×427）和 `report-save-shiji-mobile.webp`（690×368）为内置 ImageGen 绘制的拾迹暂存采集报告。桌面和手机参考、原稿存放在 `准备/拾迹报告可靠保存/图稿/`。实验卡片、步骤和读数由保存模型决定。

新终端首图 `terminal-files-repair.webp` 与 `terminal-files-repair-mobile.webp` 提取自桌面和手机 ImageGen 参考图，使用拾迹辨认路径断点的动作。索引缩略图仍使用 `terminal-files-shiji-mobile.webp`。终端历史、当前目录和文件树读取同一份虚拟目录数据。

项目开发的桌面、手机索引和详情切换栏参考保存于 `准备/拾迹终端找文件/图稿/项目导航-桌面手机与详情切换.png`。页面索引中的项目卡调用原有发布插画，跳转与当前项目标记由路由确定。

`shiji-graph-detail.webp`（840×280，2,200 字节）是 ImageGen 绘制的知识关系布景，供图谱概览和节点详情共用。页面叠加已有的拾迹追踪贴纸，动手入口沿用原学习图标。布景原稿位于 `准备/拾迹知识图谱独立加载/图稿/`。

`logic-gate-shiji.webp`（1280×427）和 `logic-gate-shiji-mobile.webp`（700×375）来自 ImageGen 绘制的拾迹拨动开关插画。逻辑门实验的桌面和手机参考及插画原稿位于 `准备/拾迹真值表实验/图稿/`。开关读数、连线明暗、真值表和播放状态来自当前实验数据。

`affine-shiji-rotate.webp` 为 720×480 透明插画，由 ImageGen 依照用户认可的二维拾迹角色绘制。它用于二维仿射实验页的横幅。真实坐标图、图形轨迹和矩阵由实验参数计算。桌面、手机参考和透明原稿归档在 `准备/拾迹二维仿射变换/图稿/`。

`raster-shiji-scan.webp` 为 640×320 的透明双格姿势图板。原图由 ImageGen 按用户认可的二维拾迹角色绘制，光栅化实验按当前进度切换扫描和完成动作。桌面和手机参考图、透明原稿及验收截图保存在项目外的 `准备/拾迹五语言空间计算/`。

| 代码位置 | 作用 |
| --- | --- |
| components/course-art.js、course-diagrams.js | 课程插画与知识示意 |
| components/question-figure.js | 与题干条件对应的图形、表格、代码及装饰插画 |
| components/knowledge-tree.js、pages/knowledge-*.js | 六种知识图谱，读取实际课程、章节和前置关系 |
| components/transfer-art.js、transfer-figures.js、transfer-applied-figures.js | 40项双情境任务的场景与已知量，答案只在检查后显示 |
| labs/scenes-{math,cs,physics,data}.js | 原有48个实验的学科场景，读取模型状态 |
| labs/tactile-*-scenes.js | 新增16个实验：复数、级数、最小二乘、线性规划、链表、堆、指令、分页、杠杆、碰撞、导热、折射、A/B、主成分、ROC、平滑预测 |
| labs/*-models.js | 纯计算，与界面绘图分离，数值与边界由测试验证 |
| labs/expansion-cs.js | 并行树归约随输入和轮次绘制。蓝色连线连接配对的项，琥珀色虚线标记直接传递的末项 |
| components/ui.js | 导航与操作图标 |

主要工作区和新增实验的 ImageGen 参考位于准备目录。可操作的图形、布局、中文控件和读数分别由 HTML、CSS、SVG 和模型生成，真实参数变化会改变图形与结果。截图可用于核对构图、大小和视觉细节，交互内容、字体渲染和光影可能与参考图有差异。

## 字体与来源

PNG由image工具生成；logo、界面图标和教学SVG由代码定义。素材生成不代表获得商标或独占权。

本地字体均保留 SIL Open Font License 1.1 文件：Noto Sans SC用于中文正文和工作区标题，JetBrains Mono用于代码和公式，Noto Serif SC子集用于首页标题。字体许可允许相应使用与分发，须随附版权及许可。首页子集不包含全部汉字，改文案时须检查覆盖。本轮未改变项目LICENSE，字体许可不替代码或课程授予开源许可。

## 准备与提交边界

本轮73张有效页面参考图（64实验、4体系页、4练习页、1全景图）、修订稿、提示词、素材原稿、验收截图、对照表、临时脚本与日志均放在项目外的 `准备/2026-11-02-学科体系与实体实验/`。旧系列主图4张、旧工作区主图4张及无引用组件转存该目录的 `退役素材/`。运行代码不依赖准备目录。

保留必要源代码、测试、文档、运行素材和字体许可；不把图片原稿、整页参考截图、历史备份、缓存或日志放进仓库。

2026-11-03 新增专题目录、专题学习和复习工作台三类 image 参考图，留在项目外 `准备/2026-11-03-专题研习与复习工作台/参考图/`。`study-scenes.webp` 为同日使用 image 工具生成的九格生产图板；显示区域由代码裁切，装饰模型不用于推断数值。无新字体或外部运行服务。

## 问题诊断实体图板（2026-11-04）

`diagnostic-scenes.webp` 的尺寸为 2172×724，使用内置 image 工具生成，按 2×2 排列数学、计算机、物理与工程、数据科学。消费者是 `components/discipline-art.js`，用于问题诊断与方法对照；每科显示区域为 1086×362。玻璃、金属与陶瓷材质延续迁移训练的实体风格。它是装饰图，不表示精确函数、真实接线或业务记录。

四张独立学科页面参考图先于界面实现生成。首版较窄图板经浏览器检查后改为横向构图；两版原稿、完整提示词与截图均在项目外 `准备/2026-11-04-问题诊断与学科质感/`。正式仓库只保留最终在用图板。原专题图板仍被专题页使用，不删除。

页面保留既有许可字体。参考图中的公式错误、占位文字和错误主张在实现时按教学目的纠正或清晰标为待核查结论。布局与材质按参考实现，但导航、部分字距、实际内容长度及手机布局有差异，不能宣称逐像素完全相同。

2026-11-05 的学科验证图板由 imagegen 生成，尺寸 2172×724。四格分别为排产量具、存储装置、温度标定和数据量测。学习计划按所选继续课程取对应图格，数据分析取数据科学图格。旧数据分析整页参考素材已移至准备目录。

2026-11-07 的实验图板由 ImageGen 生成，尺寸 2172×724。四格是数学曲线量具、计算机存储轨、物理摆与计时器、数据科学样本量具。新的五张页面参考和逐实验截图归档在准备目录。

2026-11-08 的五张参考由 ImageGen 生成。运行版 JPG 取参考右侧无字装置区，整页参考、提示词与对照截图保存在项目外同级准备目录。原有站点导航与字体继续使用。

本轮的代码语法颜色、并行归约落单项和拾迹放大镜动作均有对应图稿。代码工作台按所选语言显示实际源代码，配色图稿的双列用于比较两种语言。并行实验的树、传递路径和排程读数由当前数据生成。稳定排序沿用算法工作台的双列图稿，编号、优先级和回放帧来自同一组输入。图稿与浏览器截图对照、发布位图来源核对均在项目外的 `准备/拾迹代码阅读与并行实验/`。

本轮 ImageGen 项目素材另包括 A* 双轨实验大厅（shiji-astar-hero.webp）、编程目录大厅（shiji-code-hero.webp）和拾迹动作表情（shiji-stickers 下的 hypothesis、focus-typing、surprised-branch、inspect-cube、compare-notes、celebrate-release）。原始参考图保存在同级准备目录。

可用性配对复测使用 `shiji-usability-hero.webp` 与 `shiji-usability-hero-mobile.webp`。两张插图取自同版 ImageGen 页面参考，表格、任务与差值图由程序实时渲染。

空间计算的桌面和手机布景分别使用 `shiji-spatial-prism.webp` 和 `shiji-spatial-prism-mobile.webp`，取自本轮 ImageGen 参考。三维场景、相机线及二维投影由同一数学模型渲染。

先修关系网使用 `shiji-prerequisite-hero.webp`、`shiji-prerequisite-hero-mobile.webp`。稳定排序和背包取舍分别使用 `trace-stable-sort*.webp`、`trace-knapsack*.webp`。横幅取自各自桌面和手机 ImageGen 参考，关系图和算法状态由数据渲染。

完整关系图使用 `shiji-atlas-hero.webp` 和 `shiji-atlas-hero-mobile.webp`。虚拟内存推演台使用 `virtual-memory-address-path.webp` 和 `virtual-memory-address-path-mobile.webp`。两组均取自本轮各自的桌面和手机参考图，实际图谱和地址轨迹由程序绘制。

## 网络方向与拓扑验收（2026-12-09）

| 在用图像 | 字节 | 用途 |
| --- | ---: | --- |
| network-direction-observatory.webp / network-direction-observatory-mobile.webp | 60,448 / 67,026 | 拾迹用放大镜沿着交换机和发光路段追踪报文；分为桌面和手机构图 |
| network-direction-{frame,route,retry,queue}.webp | 30,616 | 交换端口、前缀分流、重传计时和待发队列入口 |
| packet-delivery-lesson-observatory.webp | 87,452 | 四节逐跳课程的教材横幅 |
| packet-route-shiji.webp / packet-route-shiji-mobile.webp | 23,624 / 26,160 | 逐跳实验桌面、手机横幅与目录缩略图 |
| studio-topology-hero.jpg / studio-topology-hero-mobile.jpg | 52,953 / 49,991 | 拾迹在主备线路之间核对四个节点，项目横幅与入口卡片 |

桌面、手机和教材参考稿位于项目外 `准备/2026-12-09-网络路径与拓扑验收/设计稿/`。顶部导航仍采用站点共用组件，候选路由、TTL、拓扑与报告由模型生成。参考图里的装饰、示意地址与静态读数按实际学习交互调整。

## 数据库事务与批次验收（2026-12-09）

| 在用图像 | 字节 | 用途 |
| --- | ---: | --- |
| database-direction-observatory.webp / database-direction-observatory-mobile.webp | 70,092 / 62,164 | 数据库方向页的桌面和手机构图。拾迹夹出重复回执，旁边的铜制抽屉表现暂存和复查 |
| database-direction-{guard,deduct,savepoint,audit}.webp | 51,682 | 约束、条件扣减、保存点、提交验收四个图卡 |
| batch-savepoint-lesson-observatory.webp | 68,552 | 保存点课程横幅。拾迹在两个抽屉之间核对同一笔领用及其回执 |
| batch-reader-lesson-observatory.webp | 55,762 | 读者可见性课程横幅。拾迹用两组读数窗口比较快照 |
| batch-savepoint-shiji.webp / batch-savepoint-shiji-mobile.webp | 32,902 / 21,338 | 保存点实验桌面与手机横幅，用铜轨和返回线表现撤回 |
| studio-batch-hero.jpg / studio-batch-hero-mobile.jpg | 60,480 / 42,646 | 器材领用批次验收的桌面、手机横幅及项目卡图 |

ImageGen 参考稿位于项目外的 `准备/2026-12-09-数据库事务与批次验收/设计稿/`。整站导航继续使用共享组件。暂存、已提交、回执和库存读数根据输入和事务步骤生成。课程与方向页的录入选项随屏幕调整。
