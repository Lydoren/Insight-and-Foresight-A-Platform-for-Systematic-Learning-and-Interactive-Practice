import { firstLessonArt, introTopic } from '../content/introductory-path.js';
import { button, esc, icon, link } from '../components/ui.js';
import { exerciseSticker } from '../components/exercise-sticker.js';
import { experimentScene } from '../components/experiment-scene.js';
import { workedSteps } from '../components/worked-steps.js';
import { coreTopicSection } from '../components/core-topic.js';
import { projectionCheck, projectionFeedback, projectionLesson } from '../components/projection-lesson.js';
import { traceJournalRecovery } from '../labs/journal-commit.js';
import { packetDeliveryLesson } from '../components/packet-delivery-lesson.js';
import { batchReaderLesson, batchSavepointLesson } from '../components/batch-savepoint-lesson.js';

const learnHref = (courseId, chapterId) => '#/learn/'+courseId+'/'+(chapterId || '');
const lessonKey = (course, chapter) => course.id+'/'+chapter.id;
const crumb = items => '<div class="breadcrumb">'+items.map(([label, href],index)=>
  (index ? '<span>/</span>' : '')+(href ? link(href,esc(label)) : '<span>'+esc(label)+'</span>')).join('')+'</div>';

const graphSearchChapters = new Set(['algorithms-graph','cs-algorithms-transfer','cs-graphs-2','cs-graphs-3']);
const spatialChapters = new Set(['cs-graphics-coordinate-spaces', 'cs-graphics-projection']);
const shortChapterNav = {
  'cs-graphics-coordinate-spaces': ['坐标空间', 'cube'],
  'cs-graphics-homogeneous-transforms': ['齐次变换', 'expand'],
  'cs-graphics-projection': ['透视投影', 'target'],
  'cs-graphics-near-clipping': ['近裁剪', 'layers'],
  'cs-graphics-triangle-rasterization': ['光栅化', 'table'],
  'cs-graphics-depth-and-color': ['深度与颜色', 'layers'],
  'cs-texture-mapping-screen-weights': ['屏幕权重', 'table'],
  'cs-texture-mapping-perspective-interpolation': ['透视插值', 'cube'],
  'cs-texture-mapping-texel-sampling': ['采样纹理', 'layers'],
  'cs-texture-mapping-render-audit': ['核对渲染', 'target'],
  'data-training-reproduction-fit-transform': ['训练变换', 'table'],
  'data-training-reproduction-compare-rates': ['比较学习率', 'curve'],
  'data-training-reproduction-locked-holdout': ['独立留出', 'target'],
  'cs-durable-storage-write-and-flush': ['写入与同步', 'layers'],
  'cs-durable-storage-record-framing': ['记录格式', 'table'],
  'cs-durable-storage-valid-prefix': ['有效日志前缀', 'code'],
  'cs-durable-storage-recovery-acceptance': ['恢复验收', 'target'],
  'cs-packet-delivery-local-or-gateway': ['本地或网关', 'layers'],
  'cs-packet-delivery-hop-by-hop': ['逐跳选路', 'route'],
  'cs-packet-delivery-packet-failures': ['判定失败', 'target'],
  'cs-packet-delivery-topology-acceptance': ['拓扑验收', 'check'],
  'cs-db-batch-delivery-guarded-write': ['约束与扣减','table'],
  'cs-db-batch-delivery-savepoint': ['保存点','layers'],
  'cs-db-batch-delivery-reader-visibility': ['读者可见性','target'],
  'cs-db-batch-delivery-batch-proof': ['批次验收','check'],
  'cs-concurrent-bounded-buffer': ['条件等待', 'layers'],
};

function readingHeroArt(courseId,chapterId,scene) {
  if (courseId==='cs-texture-mapping') {
    return '<div class="lesson-reading-hero-art lesson-texture-hero-art" aria-hidden="true"><picture>'
      + '<img src="assets/texture-lesson-observatory.webp" width="946" height="179" alt="" fetchpriority="high"></picture></div>';
  }
  if (courseId==='data-training-reproduction') {
    return '<div class="lesson-reading-hero-art lesson-texture-hero-art" aria-hidden="true"><picture>'
      + '<img src="assets/training-lesson-observatory.webp" width="918" height="308" alt="" fetchpriority="high"></picture></div>';
  }
  if (chapterId==='cs-db-batch-delivery-reader-visibility') {
    return '<div class="lesson-reading-hero-art lesson-texture-hero-art lesson-batch-hero-art" aria-hidden="true"><picture>'
      + '<img src="assets/batch-reader-lesson-observatory.webp" width="872" height="348" alt="" fetchpriority="high"></picture></div>';
  }
  if (courseId==='cs-db-batch-delivery') {
    return '<div class="lesson-reading-hero-art lesson-texture-hero-art lesson-batch-hero-art" aria-hidden="true"><picture>'
      + '<img src="assets/batch-savepoint-lesson-observatory.webp" width="938" height="346" alt="" fetchpriority="high"></picture></div>';
  }
  if (courseId==='cs-packet-delivery') {
    return '<div class="lesson-reading-hero-art lesson-texture-hero-art lesson-packet-hero-art" aria-hidden="true"><picture>'
      + '<img src="assets/packet-delivery-lesson-observatory.webp" width="1126" height="344" alt="" fetchpriority="high"></picture></div>';
  }
  if (courseId==='cs-durable-storage') {
    return '<div class="lesson-reading-hero-art lesson-texture-hero-art" aria-hidden="true"><picture>'
      + '<img src="assets/durable-storage-lesson-observatory.webp" width="780" height="390" alt="" fetchpriority="high"></picture></div>';
  }
  if (chapterId==='cs-concurrent-bounded-buffer') {
    return experimentScene('boundedBuffer', { lesson:true });
  }
  if (chapterId==='cs-graphics-near-clipping') {
    return experimentScene('nearClipping', { lesson:true });
  }
  if (scene) {
    const [file,width,height] = scene;
    const network = courseId === 'cs-local-networks';
    return '<div class="lesson-reading-hero-art lesson-reading-topic-art" aria-hidden="true"><picture>'
      + (network ? '<source media="(max-width:660px)" srcset="assets/course-switch-observatory-mobile.webp">' : '')
      + '<img class="lesson-reading-topic-scene" src="assets/' + file + '" width="' + width + '" height="' + height
      + '" alt="" fetchpriority="high"></picture>'
      + exerciseSticker(network ? 'try' : 'think','lesson-reading-topic-shiji') + '</div>';
  }
  return '<div class="lesson-reading-hero-art lesson-reading-generic-art" aria-hidden="true"><picture>'
    + '<source media="(max-width: 660px)" srcset="assets/course-reading-shiji-mobile.webp" width="644" height="429">'
    + '<img src="assets/course-reading-shiji.webp" width="1440" height="480" alt="" fetchpriority="high"></picture>'
    + exerciseSticker(firstLessonArt[courseId]?.[chapterId] || 'think',
      'lesson-reading-generic-shiji') + '</div>';
}

function readingHeroTitle(title) {
  const [main,detail] = title.split(/：(.+)/u);
  const segments = main.split(/(?<=、)/u);
  const heading = segments.map(part => segments.length > 1 && part.length <= 6
    ? '<span class="lesson-title-segment">' + esc(part) + '</span>' : esc(part)).join('<wbr>');
  return heading + (detail ? '：<span class="lesson-title-detail">' + esc(detail) + '</span>' : '');
}

function lessonExtension(unit) {
  if (!unit) return '';
  return '<section class="lesson-extension" aria-labelledby="lesson-extension-title">'
    + '<p class="lesson-extension-label">进阶讲解</p><h2 id="lesson-extension-title">' + esc(unit.title) + '</h2>'
    + '<p>' + esc(unit.intro) + '</p><ol>' + unit.steps.map(step => '<li>' + esc(step) + '</li>').join('')
    + '</ol><p><strong>适用条件</strong> ' + esc(unit.boundary) + '</p>'
    + '<p><strong>动手自查</strong> ' + esc(unit.check.prompt) + '</p><details><summary>核对参考答案</summary><p>'
    + esc(unit.check.answer) + '</p></details>'
    + (unit.walkthrough ? link('#/walkthrough/' + unit.subject + '/' + unit.walkthrough, '打开分步推演 ' + icon('arrow'), 'button') : '')
    + '</section>';
}

function subjectTheme(visual) {
  return 'style="--learning-accent:' + esc(visual?.accent || '#59705a')
    + ';--learning-soft:' + esc(visual?.soft || '#e7ede1') + '"';
}

function workedFigure(chapter) {
  if (chapter.id==='cs-texture-mapping-screen-weights') {
    return '<figure class="lesson-texture-weights"><svg viewBox="0 0 405 212" role="img" '
      + 'aria-label="屏幕三角形 A 在零零，B 在四零，C 在零四，探针 P 在一一。三块子面积的两倍数依次为八、四、四。">'
      + '<path class="lt-grid" d="M60 32V176M96 32V176M132 32V176M168 32V176M204 32V176M60 32H204M60 68H204M60 104H204M60 140H204M60 176H204"/>'
      + '<path fill="#c9813780" d="M96 140 204 176 60 32Z"/><path fill="#4bb2a575" d="M60 176 96 140 60 32Z"/>'
      + '<path fill="#47789fb0" d="M60 176 204 176 96 140Z"/><path class="lt-edges" d="M60 176 204 176 60 32ZM96 140 60 176M96 140 204 176M96 140 60 32"/>'
      + '<g class="lt-vertices"><circle cx="60" cy="176" r="4"/><circle cx="204" cy="176" r="4"/><circle cx="60" cy="32" r="4"/><circle cx="96" cy="140" r="5"/></g>'
      + '<g><text x="39" y="196">A</text><text x="207" y="194">B</text><text x="41" y="28">C</text><text x="105" y="135">P</text>'
      + '<text x="236" y="67">λA = 8 / 16 = ½</text><text x="236" y="105">λB = 4 / 16 = ¼</text><text x="236" y="143">λC = 4 / 16 = ¼</text></g>'
      + '</svg><figcaption>屏幕探针 P＝(1,1) 将原三角形分为三块。把三块有向面积分别除以原三角形面积，得到三个权重。</figcaption></figure>';
  }
  if (chapter.id !== 'numerical-integral') return '';
  return '<figure class="lesson-worked-figure"><svg viewBox="0 0 500 225" role="img" aria-label="在0到2上，用两个宽为1的梯形近似x平方曲线下的面积。梯形总面积为3，大于精确面积三分之八。">'
    + '<path d="M50 190V150H450M50 30H450" class="worked-grid"/>'
    + '<path d="M50 190L250 150V190ZM250 190V150L450 30V190Z" class="worked-area"/>'
    + '<path d="M50 190H470M50 200V15" class="worked-axis"/>'
    + '<path d="M50 190Q250 190 450 30" class="worked-curve"/>'
    + '<path d="M50 190L250 150L450 30M250 150V190M450 30V190" class="worked-trapezoid"/>'
    + '<g class="worked-points"><circle cx="50" cy="190" r="4"/><circle cx="250" cy="150" r="4"/><circle cx="450" cy="30" r="4"/></g>'
    + '<g class="worked-labels"><text x="45" y="214">0</text><text x="245" y="214">1</text><text x="445" y="214">2</text><text x="28" y="155">1</text><text x="28" y="35">4</text><text x="476" y="195">x</text><text x="60" y="25">y</text><text x="300" y="110">y = x²</text></g></svg>'
    + '<figcaption><span><i></i>曲线 y = x²</span><span><i class="trapezoid-key"></i>梯形上边</span><strong>2 等分：T = 3</strong></figcaption></figure>';
}

function trainingRatesFigure() {
  const rows=[.05,.2,.6].map(rate=>{
    const residual=1-rate;
    return '<tr><th scope="row">'+rate+'</th><td>'+Number((residual**2/2).toFixed(5))
      +'</td><td>'+(4*residual).toFixed(1)+'</td></tr>';
  }).join('');
  return '<figure class="lesson-training-figure"><figcaption>同一组训练数据、零初值、各更新一步</figcaption>'
    +'<table><thead><tr><th scope="col">学习率</th><th scope="col">训练损失</th><th scope="col">验证 MAE（分钟）</th></tr></thead>'
    +'<tbody>'+rows+'</tbody></table></figure>';
}

function trainingHoldoutFigure() {
  const predict=items=>10+2*.6*(items-2);
  const known=[[1,8],[3,12]];
  const held=[[5,14],[6,16]];
  const actualX=actual=>52+(actual-6)*23;
  const estimateY=estimate=>205-(estimate-6)*12.8;
  const dots=(group,style)=>group.map(([items,actual])=>'<circle class="'+style+'" cx="'+actualX(actual)
    +'" cy="'+estimateY(predict(items))+'" r="6"><title>实际 '+actual+'，预测 '+predict(items).toFixed(1)+' 分钟</title></circle>').join('');
  const guides=[6,8,10,12,14,16,18].map(value=>'<path d="M'+actualX(value)+' 28V205M52 '+estimateY(value)+'H329"/>'
    +'<text x="'+actualX(value)+'" y="225" text-anchor="middle">'+value+'</text>'
    +'<text x="43" y="'+(estimateY(value)+4)+'" text-anchor="end">'+value+'</text>').join('');
  const rows=held.map(([items,actual])=>'<tr><th scope="row">'+items+'</th><td>'+actual+'</td><td>'+predict(items).toFixed(1)
    +'</td><td>'+Math.abs(actual-predict(items)).toFixed(1)+'</td></tr>').join('');
  const mae=(estimate)=>held.reduce((sum,[items,actual])=>sum+Math.abs(actual-estimate(items)),0)/held.length;
  return '<div class="lesson-training-figure"><p>冻结学习率 0.6，标准化斜率 0.6，截距 0。训练均值基线为 10 分钟。</p>'
    + '<details><summary>打开这组独立留出结果</summary><div class="lesson-training-detail">'
    +'<svg viewBox="0 0 366 250" role="img" aria-label="观察耗时与冻结后的预测耗时。训练用青色，留出用琥珀色。">'
    +'<g class="lt-data-grid">'+guides+'</g><path class="lt-data-axis" d="M52 27V205H330"/>'
    +'<path class="lt-data-equal" d="M52 205L328 '+estimateY(18)+'"/>'+dots(known,'lt-data-train')+dots(held,'lt-data-holdout')
    +'<text x="10" y="19">预测</text><text x="263" y="247">实际分钟</text></svg>'
    +'<div><table><thead><tr><th scope="col">项数</th><th scope="col">实际</th><th scope="col">预测</th>'
    +'<th scope="col">绝对误差</th></tr></thead><tbody>'+rows+'</tbody></table>'
    +'<p>留出 MAE '+mae(predict).toFixed(1)+' 分钟，训练均值基线 '+mae(()=>10).toFixed(1)+' 分钟。</p></div>'
    +'</div></details>'+link('#/computer-studio/project/prediction',icon('cube')+' 打开预测实作','lesson-training-action')
    +'</div>';
}

function journalRecoveryFigure() {
  const first=[['BEGIN','T1'],['SET','T1','seat',3],['DEL','T1','queue'],['COMMIT','T1']];
  const last=[['BEGIN','T2'],['SET','T2','seat',5]];
  const log=[...first,...first,...last].map(frame=>JSON.stringify(frame)+'\n').join('');
  const { result }=traceJournalRecovery({initial:{seat:1,queue:2},log});
  return '<section class="lesson-journal-result" aria-labelledby="lesson-journal-title">'
    +'<h2 id="lesson-journal-title">从十帧日志恢复一笔首次提交</h2>'
    +'<div class="lesson-journal-table" tabindex="0" aria-label="事务日志恢复结果">'
    +'<table><thead><tr><th scope="col">帧</th><th scope="col">记录</th><th scope="col">提交检查</th><th scope="col">恢复动作</th></tr></thead>'
    +'<tbody><tr><th scope="row">1 至 4</th><td>首次 T1</td><td>完整提交</td><td>应用写入与移除</td></tr>'
    +'<tr><th scope="row">5 至 8</th><td>重试 T1</td><td>操作相同</td><td>保留现有结果</td></tr>'
    +'<tr><th scope="row">9 至 '+result.completeFrames+'</th><td>末尾 T2</td><td>缺少提交</td><td>丢弃暂存操作</td></tr></tbody></table></div>'
    +'<p>恢复值 seat＝'+result.state.seat+'。首次提交 '+result.committed.join('、')+'，重复 '+result.duplicates.join('、')+'。</p>'
    +'<div class="lesson-journal-actions">'+link('#/experiments/journalCommit/from/n-cs-durable-storage-valid-prefix',icon('flask')+' 打开事务实验','lesson-training-action')
    +link('#/computer-studio/project/journal',icon('cube')+' 打开记录簿实作','lesson-training-action')+'</div></section>';
}

function reasoningSection(chapter, subject) {
  const depth = chapter.depth;
  if (!depth) return '';
  return '<section class="lesson-worked" aria-label="推演例题"><div class="lesson-worked-heading"><h2>'
    + icon('target') + '推演例题</h2></div><p class="lesson-case">' + esc(depth.scenario) + '</p>'
    + workedSteps(chapter.id + ':example', depth.steps, { subject, predict: true, figure: workedFigure(chapter) }) + '</section>'
    + '<div class="lesson-depth-pair"><section class="lesson-misconception"><h3>常见误区</h3><p>'
    + esc(depth.mistake) + '</p></section><section class="lesson-transfer"><h3>换个场景试试</h3><p>'
    + esc(depth.transfer) + '</p></section></div>';
}

function keyPointsSection(chapter) {
  const repeated = new Set([chapter.formula, ...(chapter.depth?.steps || []), chapter.depth?.mistake, chapter.depth?.transfer]);
  const points = chapter.keyPoints.filter(point => !repeated.has(point));
  return points.length ? '<h3>这一节的要点</h3><ul class="key-points">'
    + points.map(point => '<li>' + esc(point) + '</li>').join('') + '</ul>' : '';
}

function caseStudySection(chapter, course, caseArt) {
  const study = chapter.caseStudy;
  if (!study) return '';
  const sameTitle = study.title === chapter.title;
  return '<section class="lesson-case-study" aria-label="综合应用"><header>'
    + (sameTitle ? '<h2>案例情境</h2>' : '<span>综合应用</span><h2>' + esc(study.title) + '</h2>') + '</header>'
    + '<div class="lesson-case-intro"><p>' + esc(study.scenario) + '</p><div class="lesson-case-art" aria-hidden="true">' + caseArt + '</div></div>'
    + '<h3>建立方法，核对结果</h3>' + workedSteps(chapter.id + ':case', study.steps, { subject: course.subject, predict: true })
    + '<section class="lesson-model-boundary"><h3>方法的边界</h3><p>' + esc(study.mistake) + '</p></section>'
    + '<details class="lesson-understanding"><summary>检查理解</summary><p>' + esc(study.transfer) + '</p>' + link('#/practice/concept/'+chapter.concepts[0],'进入练习 '+icon('arrow'),'text-link') + '</details></section>';
}

export function renderLesson(model, { state, view, goalReturn = null, assignmentHtml: assignment = '', introHtml = '' }) {
  const {
    course, chapter, key, chapters, index, concepts, prerequisites, shared, nextCourse,
    moduleHref, moduleTitle, routeHref, hasNavigation, practiceHref, hasChapterQuestion, hasInstrument,
    studies, openAssignment, extension, hasModelCase, hasDesignCase, traceMode, subjectVisual,
    observatoryArt, caseArt, sameCaseSteps, previewHtml, actions,
  } = model;
  const { labs:[primaryLab, ...additionalLabs], labCode } = actions;
  const code = labCode ?? actions.code;
  const trainingVisual=chapter.id==='data-training-reproduction-compare-rates' ? trainingRatesFigure()
    : chapter.id==='data-training-reproduction-locked-holdout' ? trainingHoldoutFigure() : '';
  const journalVisual=chapter.id==='cs-durable-storage-valid-prefix' ? journalRecoveryFigure() : '';
  const packetVisual=chapter.id==='cs-packet-delivery-hop-by-hop' ? packetDeliveryLesson() : '';
  const batchVisual=chapter.id==='cs-db-batch-delivery-savepoint' ? batchSavepointLesson()
    : chapter.id==='cs-db-batch-delivery-reader-visibility' ? batchReaderLesson() : '';
  const previous = chapters[index - 1];
  const next = chapters[index + 1];
  const body = chapter.body.map(paragraph => '<p>' + esc(paragraph) + '</p>').join('');
  const reading = shared
    ? '<section class="lesson-shared-foundation"><h2>共用讲解</h2>'
      + link(learnHref(shared.courseId, shared.chapterId), esc(shared.title) + ' ' + icon('arrow'))
      + '<p><strong>本节应用</strong> ' + esc(shared.focus) + '</p></section>'
      + '<details class="lesson-shared-reference"><summary>查看本节原有说明</summary>' + body + '</details>'
    : body;
  const codingLinks = code.map(({ href, label }) => link(href, icon('code') + esc(label) + ' ' + icon('arrow'))).join('');
  const isProjection = chapter.id === 'cs-graphics-projection';
  const isSwitchLesson = chapter.id === 'cs-local-networks-switch-learning' && chapter.simulation === 'switchLearning';
  const standardPage = !isProjection && !isSwitchLesson;
  const graphSearchLink = graphSearchChapters.has(chapter.id)
    ? link('#/computer-visual/traversal/shorter', '并排比较 BFS 与 DFS ' + icon('arrow'), 'text-link') : '';
  const weightedSearchLink = chapter.id === 'cs-graphs-5'
    ? link('#/computer-visual/traversal/weighted', '比较按边数与按代价选路 ' + icon('arrow'), 'text-link') : '';
  const spatialLink = spatialChapters.has(chapter.id)
    ? link('#/spatial-computing', '对照 3D 空间与 2D 投影 ' + icon('arrow'), 'text-link') : '';
  const chapterMaterials = (chapter.materials || []).filter(({ href, label }) =>
    label && typeof href === 'string' && href.startsWith('#/'));
  const [primaryMaterial] = chapterMaterials;
  const materialJump = primaryMaterial ? link(primaryMaterial.href, esc(primaryMaterial.label) + ' ' + icon('arrow')) : '';
  const programming = course.id === 'cs-programming';
  const laterCode = chapter.id==='cs-computer-use-editor';
  const optionalWindow = chapter.id === 'cs-programming-transfer';
  const codeJump = code[0] ? link(code[0].href, (programming || laterCode ? '进阶编程 ' : labCode ? '实验编程 ' : '编写本节代码 ') + icon('code','lesson-entry-icon')) : '';
  const readingJump = '<button type="button" data-lesson-jump="lesson-reading">课程内容</button>';
  const topicJump = chapter.topics?.length ? '<button type="button" data-lesson-jump="lesson-topics">深入推导</button>' : '';
  const assignmentJump = assignment ? '<button type="button" data-lesson-jump="lesson-assignment">跨课作业</button>' : '';
  const workbenchJumps = [
    hasModelCase ? link('#/model-check/'+course.subject, '检验本章模型 ' + icon('arrow')) : '',
    hasDesignCase ? link('#/experiment-design/'+course.subject, '比较参数组合 ' + icon('arrow')) : '',
    traceMode ? link('#/algorithm-workbench/'+traceMode, '逐步对照算法 ' + icon('arrow')) : '',
    course.id === 'cs-api-delivery' ? link('#/computer-studio/project/service', '操作学习记录接口 ' + icon('arrow')) : '',
    graphSearchLink, weightedSearchLink, spatialLink,
  ].join('');
  const lessonJump = '<nav class="lesson-jumps" aria-label="本节导航">'
    + (isProjection ? '<button type="button" data-lesson-jump="lesson-projection">透视推演</button>' : '')
    + readingJump
    + (chapter.simulation ? '<button type="button" data-lesson-jump="lesson-demonstration"'
      + (isSwitchLesson ? ' aria-current="location"' : '') + '>课内推演</button>' : '')
    + (!chapter.simulation && primaryLab ? link(primaryLab.href, '打开关联实验 ' + icon('arrow')) : '')
    + materialJump + codeJump + topicJump + assignmentJump + workbenchJumps
    + link(practiceHref, '本节练习 ' + icon('arrow')) + '</nav>';
  const primaryExperiment = chapter.simulation
    ? '<button type="button" data-lesson-jump="lesson-demonstration">' + (optionalWindow ? '选做 · 滑动窗口 ' : '做本章实验 ') + icon('flask','lesson-entry-icon') + '</button>'
    : primaryLab ? link(primaryLab.href, '打开关联实验 ' + icon('flask','lesson-entry-icon')) : '';
  const chapterPractice = hasChapterQuestion ? link(practiceHref, '做本章习题 ' + icon('arrow')) : '';
  const primaryJump = (programming ? '' : materialJump) || primaryExperiment || chapterPractice || codeJump;
  const graphJump = concepts.length ? link('#/map/node/' + concepts[0].id, '查看知识图谱 ' + icon('graph','lesson-entry-icon')) : '';
  const moreJumps = (laterCode && primaryJump!==codeJump ? codeJump : '') + (programming ? materialJump : '') + (primaryJump === primaryExperiment ? '' : primaryExperiment) + topicJump + assignmentJump + workbenchJumps
    + (primaryJump === chapterPractice ? '' : chapterPractice)
    + (chapter.simulation && primaryLab ? link(primaryLab.href, '单独打开实验 ' + icon('arrow')) : '')
    + additionalLabs.map(({ href, label }) => link(href, esc(label) + ' ' + icon('arrow'))).join('')
    + code.slice(1).map(({ href, label }) => link(href, esc(label) + ' ' + icon('arrow'))).join('');
  const quickJumps = primaryJump || graphJump ? '<nav class="lesson-jumps" aria-label="本节动手入口">'
    + '<div class="lesson-quick-actions"><h2>动手学习</h2>' + primaryJump + (primaryJump === codeJump || laterCode ? '' : codeJump) + graphJump + (introHtml ? readingJump : '') + '</div>'
    + (moreJumps ? '<details class="lesson-more-jumps"><summary>更多本节资源</summary><div>'
      + (introHtml ? '' : readingJump) + moreJumps + '</div></details>' : '') + '</nav>' : '';
  const demonstration = chapter.simulation ? '<section class="lesson-demonstration" aria-labelledby="lesson-demonstration">'
    + '<header><h2 id="lesson-demonstration" tabindex="-1">' + (optionalWindow ? '选做 · 滑动窗口推演' : '课内推演') + '</h2>'
    + '<div class="lesson-demo-actions">'
    + (hasInstrument ? '<button type="button" data-lesson-plot aria-controls="simulation-host" aria-pressed="false">放大实验图</button>' : '')
    + graphSearchLink + weightedSearchLink
    + (primaryLab ? link(primaryLab.href, '打开实验中心 ' + icon('arrow'), 'text-link') : '') + '</div></header>'
    + '<div id="simulation-host"></div></section>' : '';
  const formula = chapter.formula ? '<div class="formula">' + esc(chapter.formula) + '</div>' : '';
  const materialLinks = (course.materials || []).flatMap(({file, label, url, title}) => {
    if (file && label) return '<a class="button" href="' + esc(file) + '" download>' + icon('download') + esc(label) + '</a>';
    if (title && typeof url === 'string' && /^https:\/\//u.test(url)) {
      return '<a class="button" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + icon('book') + esc(title) + '</a>';
    }
    return [];
  });
  materialLinks.push(...chapterMaterials.map(({ href, label }) => link(href, icon('arrow') + esc(label), 'button')));
  if (labCode) {
    const practice = labCode[0];
    const lab = actions.labs.find(item => item.id === practice.labId);
    if (lab && !chapterMaterials.some(item => item.href === lab.href)) {
      materialLinks.push(link(lab.href, icon('flask') + esc(lab.label), 'button'));
    }
    if (!chapterMaterials.some(item => item.href === practice.href)) {
      materialLinks.push(link(practice.href, icon('code') + esc(practice.label), 'button'));
    }
  }
  const materials = materialLinks.length
    ? '<section class="lesson-materials" aria-labelledby="lesson-materials-title"><h2 id="lesson-materials-title">动手材料</h2>'
      + (model.labCodingCheckpoint ? '<p data-lab-coding-checkpoint><strong>实验编程</strong> ' + esc(model.labCodingCheckpoint) + '</p>' : '')
      + (chapter.code ? '<pre tabindex="0" aria-label="本节代码或命令"><code>' + esc(chapter.code) + '</code></pre>' : '')
      + '<div class="button-row">' + materialLinks.join('') + '</div></section>'
    : '';
  const readingBlock = '<div class="lesson-reading" id="lesson-reading" tabindex="-1" aria-label="课程内容">'
    + (isProjection ? '' : '<h2>课程内容</h2>')
    + (isProjection ? '<h2>透视除法</h2><div class="projection-reading-layout"><div>' + reading + '</div>' + formula + '</div>'
      : (hasInstrument ? formula : '') + reading) + materials + '</div>';
  const closeOutline = !isProjection && globalThis.matchMedia?.(standardPage ? '(max-width: 900px)' : '(max-width: 820px)').matches;
  const outline = '<aside class="outline"><details class="lesson-chapter-menu"' + (closeOutline ? '' : ' open') + '>'
    + '<summary class="lesson-series"><span><span class="lesson-series-title">' + esc(course.title) + '</span>'
    + (isSwitchLesson ? '<span class="lesson-switch-outline-label"> · 课程目录</span>' : '')
    + '<span class="lesson-series-progress">第 ' + (index + 1) + ' 节 / 共 ' + chapters.length + ' 节</span></span>'
    + icon('arrow', 'lesson-chapter-menu-icon') + '</summary>'
    + '<nav class="lesson-chapter-links" aria-label="课程目录">'
    + chapters.map((item, i) => {
      const [label, diagram] = shortChapterNav[item.id] || [introTopic(item.id) || item.title, null];
      const complete = state.completed.includes(lessonKey(course, item));
      return '<a href="' + esc(learnHref(course.id, item.id)) + '"' + (item.id === chapter.id ? ' class="active" aria-current="page"' : '') + '>'
        + '<span class="step-dot">' + (complete ? icon('check') : diagram ? icon(diagram) : i + 1)
        + '</span><span>' + esc(label) + (complete ? '<span class="sr-only">（已完成）</span>' : '')
        + '</span>' + icon('arrow', 'lesson-outline-arrow') + '</a>';
    }).join('')
    + '</nav></details></aside>';
  const related = '<h3>' + icon('graph') + ' 相关知识</h3><div class="concept-chain">'
    + concepts.map((node) => link('#/map/node/' + node.id,
      icon(node.icon) + '<strong>' + esc(node.label) + '</strong>', 'concept-link')).join('') + '</div>'
    + (prerequisites.length ? '<h3>' + icon('book') + ' 前置知识</h3>' + prerequisites.map((node) =>
      link(learnHref(node.courseId, node.chapterId), icon(node.icon) + esc(node.label), 'concept-link')).join('') : '')
    + '<div class="lesson-aside-links">' + link('#/map', '查看完整知识图谱 ' + icon('arrow'), 'text-link') + '</div>'
    + '<section class="lesson-route-context"><h3>这门课在体系中</h3>'
    + link(routeHref, moduleTitle ? '查看' + esc(moduleTitle) + '路线 ' + icon('arrow')
      : '查看课程路线 ' + icon('arrow'), 'text-link') + '</section>';
  const notes = '<label for="lesson-note">记录自己的理解</label><textarea class="note-field" id="lesson-note" '
    + 'placeholder="写下理解、疑问或一个新的例子…">' + esc(state.notes[key] || '') + '</textarea>'
    + button('save-note', icon('save') + '保存笔记', 'primary', 'data-key="' + esc(key) + '"');
  const heading = standardPage ? readingHeroTitle(chapter.title) : esc(chapter.title);
  const hero = '<header class="lesson-observatory-hero ' + (isProjection ? 'lesson-observatory-projection-hero' : 'lesson-reading-hero') + '">'
    + '<div class="lesson-observatory-heading">'
    + (introHtml ? '<div class="breadcrumb">' + link(learnHref(course.id, chapters[0].id), esc(course.title))
      + '<span>· 第 ' + (index+1) + ' 节</span></div>'
      : crumb([['课程路线', '#/computer'], [course.title, learnHref(course.id, chapters[0].id)]]))
    + '<h1>' + heading + '</h1>'
    + (isProjection ? '<p>同一个横向坐标，离相机越远，投影越靠近中心。</p>' : '')
    + '</div>' + (isProjection ? '<div class="lesson-projection-visual" aria-hidden="true">'
      + '<img src="assets/shiji-projection-observatory.webp" class="lesson-observatory-art" width="766" height="318" alt="">'
      + exerciseSticker('think', 'lesson-projection-mascot') + '</div>'
      : readingHeroArt(course.id,chapter.id,observatoryArt)) + '</header>';
  const switchBreadcrumb = isSwitchLesson ? crumb([['课程路线', '#/computer'], ['计算机网络', '#/computer/networks'],
    [course.title, learnHref(course.id, chapters[0].id)]]) : '';
  const switchHero = isSwitchLesson ? '<header class="lesson-switch-hero"><div><h1>' + esc(chapter.title)
    + '</h1><p>源地址写入转发表，再按目的地址选择出口。</p></div>'
    + '<picture><source media="(max-width: 660px)" srcset="assets/course-switch-observatory-mobile.webp">'
    + '<img src="assets/course-switch-observatory.webp" width="652" height="153" alt="" fetchpriority="high"></picture></header>' : '';
  const switchTable = isSwitchLesson ? '<section class="lesson-switch-table-panel" data-lesson-switch-table-panel>'
    + '<h2 id="lesson-switch-table-title" tabindex="-1">转发表</h2><table><thead><tr><th scope="col">源地址</th>'
    + '<th scope="col">端口</th></tr></thead><tbody data-lesson-switch-table></tbody></table></section>' : '';
  const nextSteps = '<section class="lesson-next-steps"><h2>' + icon('route') + ' 学完去哪里</h2>'
    + (spatialLink ? link('#/spatial-computing', icon('cube') + '打开空间计算实验室' + icon('arrow'), 'lesson-next-primary')
    : primaryLab ? link(primaryLab.href, icon('flask')
      + (isSwitchLesson ? '单独打开实验' : '打开关联实验') + icon('arrow'), 'lesson-next-primary') : '')
    + codingLinks
    + (course.id==='cs-texture-mapping' ? link('#/computer-studio/project/render-stage', icon('cube') + '交付三维展台渲染 ' + icon('arrow')) : '')
    + link(practiceHref, icon('code') + '做配套练习' + icon('arrow'))
    + (concepts.length ? link('#/map/node/' + concepts[0].id, icon('graph') + '查看知识图谱' + icon('arrow')) : '')
    + '</section>' + (isProjection ? projectionFeedback() : '');
  return '<div class="page wide learning-v2 lesson-page lesson-observatory' + (isProjection ? ' lesson-projection' : '')
    + (hasInstrument ? ' lesson-instrument' : '') + (isSwitchLesson ? ' lesson-switch-page' : '')
    + (standardPage ? ' lesson-standard-page' : '') + (introHtml ? ' lesson-intro' : '')
    + (course.id==='cs-packet-delivery' ? ' lesson-packet-delivery' : '')
    + (course.id==='cs-db-batch-delivery' ? ' lesson-batch-delivery' : '')
    + ' subject-' + esc(course.subject) + '" ' + subjectTheme(subjectVisual) + '>'
    + (isSwitchLesson ? switchBreadcrumb : isProjection ? hero : '')
    + '<div class="learning-layout' + (isSwitchLesson ? ' lesson-switch-workspace' : '') + '">' + outline
    + (standardPage ? '<div class="lesson-opening">' + hero + introHtml + quickJumps + '</div>' : '')
    + switchHero + '<article class="lesson-main"' + (isProjection ? ' data-projection-lesson' : '') + '>'
    + (isProjection ? projectionLesson() : isSwitchLesson ? lessonJump : '')
    + trainingVisual + journalVisual + packetVisual + batchVisual + previewHtml
    + (isSwitchLesson ? '<p class="lesson-switch-statement">交换机先把帧的源地址和入口端口记入转发表，再查找目的地址，决定把帧从哪个端口送出。</p>' : '')
    + (hasInstrument || isSwitchLesson ? '' : readingBlock)
    + (hasInstrument || isProjection || isSwitchLesson ? '' : formula)
    + (isProjection ? projectionCheck() + lessonJump : '')
    + (chapter.simulation === 'sliding' ? '<p class="lesson-simulation-context">切换窗口时，检查当前和是否始终等于窗口内数值的总和。</p>' : '')
    + (chapter.simulation === 'split' ? '<p class="lesson-simulation-context">此实验比较随机留出与按时间留出。完整交叉验证需要轮换并重新训练。</p>' : chapter.simulation === 'spring' ? '<p class="lesson-simulation-context">在无阻尼、无驱动的水平弹簧模型中观察周期和能量变化。</p>' : chapter.simulation === 'dfs' ? '<p class="lesson-simulation-context">此实验展示深度优先的访问与回退。比较它与本节的广度优先搜索。</p>' : '')
    + demonstration + (hasInstrument || isSwitchLesson ? readingBlock : '') + (isSwitchLesson ? formula : '')
    + (standardPage ? '' : additionalLabs.map(({ href, label }) => '<p class="lesson-simulation-entry">'
      + link(href, esc(label) + ' ' + icon('arrow'), 'text-link') + '</p>').join(''))
    + (chapter.caseStudy ? (sameCaseSteps ? '' : '<details class="lesson-foundation"><summary>回顾基础推演</summary>' + reasoningSection(chapter, course.subject) + '</details>') + caseStudySection(chapter,course,caseArt) : reasoningSection(chapter, course.subject))
    + keyPointsSection(chapter) + lessonExtension(extension)
    + coreTopicSection(chapter) + assignment
    + (openAssignment ? '<section class="lesson-study-links"><h3>独立作业</h3>'
      + link('#/open-assignments/'+openAssignment.id,esc(openAssignment.title)+' '+icon('arrow')) + '</section>' : '')
    + (studies.length ? '<section class="lesson-study-links" aria-labelledby="lesson-studies-title">'
      + '<h3 id="lesson-studies-title">专题研习</h3>'
      + studies.map(item => link('#/study/' + item.id, esc(item.title) + ' ' + icon('arrow'))).join('') + '</section>' : '')
    + '<div class="lesson-actions">' + button('complete', state.completed.includes(key) ? icon('check') + ' 已完成本节' : '完成本节', 'primary', 'data-key="' + esc(key) + '"')
    + button('bookmark', icon('bookmark') + (state.bookmarks.includes(key) ? ' 已收藏' : ' 收藏本节'), 'secondary', 'data-key="' + esc(key) + '"')
    + link(practiceHref, '巩固练习 ' + icon('arrow'), 'button')
    + button('review-add','加入复习','secondary','data-key="'+esc(key)+'"') + link('#/review','复习工作台','text-link')
    + (previous ? link(learnHref(course.id, previous.id), '‹ 上一节', 'text-link') : '')
    + (next ? link(learnHref(course.id, next.id), '下一节 ' + icon('arrow'), 'text-link')
      : goalReturn ? link(goalReturn.hash, '回到目标路线 ' + icon('arrow'), 'text-link')
        : chapter.id==='cs-data-transfer' ? link('#/computer/path/first-project', '进入项目 · 任务看板 '+icon('arrow'),'text-link')
          + (nextCourse ? link(learnHref(nextCourse.id, nextCourse.chapterId),'选修 · '+esc(nextCourse.title),'text-link') : '')
        : nextCourse ? link(learnHref(nextCourse.id, nextCourse.chapterId),'建议下一课：'+esc(nextCourse.title)+' '+icon('arrow'),'text-link')
          : hasNavigation ? link(moduleHref, moduleTitle ? '返回' + esc(moduleTitle) : '返回课程总览', 'text-link')
            : link('#/series/' + course.subject, '返回课程体系', 'text-link'))
    + '</div></article><aside class="lesson-aside">' + switchTable + (standardPage ? '' : nextSteps) + '<div class="tabs">'
    + button('note-tab', '相关知识', !view.noteTab ? 'active' : '', 'data-value="false" aria-pressed="' + !view.noteTab + '"')
    + button('note-tab', icon('notes') + '我的笔记', view.noteTab ? 'active' : '', 'data-value="true" aria-pressed="' + !!view.noteTab + '"')
    + '</div>' + (view.noteTab ? notes : related) + '</aside></div></div>';
}

export function revealActiveLessonChapter(root) {
  const outline = root.querySelector('.lesson-observatory .outline');
  const menu = outline?.querySelector('.lesson-chapter-menu');
  const links = menu?.querySelector('.lesson-chapter-links');
  const active = links?.querySelector('[aria-current="page"]');
  if (!active) return;

  const reveal = () => {
    if (!menu.open) return;
    const scroller = links.scrollHeight > links.clientHeight ? links
      : getComputedStyle(outline).position === 'sticky' ? outline : null;
    if (!scroller) return;
    const top = scroller.getBoundingClientRect().top + scroller.clientTop;
    const bottom = top + scroller.clientHeight;
    const current = active.getBoundingClientRect();
    if (current.top < top) scroller.scrollTop += current.top - top;
    else if (current.bottom > bottom) scroller.scrollTop += current.bottom - bottom;
  };
  if (outline.closest('.lesson-standard-page')) menu.addEventListener('toggle', reveal);
  reveal();
}
