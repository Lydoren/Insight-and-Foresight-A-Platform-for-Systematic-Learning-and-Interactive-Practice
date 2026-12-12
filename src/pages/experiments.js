import { subjectList, icon, esc, link, view, button, learnHref, nodeBy, search } from '../core/context.js';
import { experimentEvidencePanel } from '../labs/experiment-workspace-ui.js';
import { visualSeriesReturnLink } from '../components/visual-series-return.js';
import { experimentCourseBack, experimentRelatedLinks } from '../components/experiment-course-links.js';
import { labDefinitions } from '../labs/index.js';
import { labLessons, orderedLabStages } from '../labs/course-labs.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { extensionDefinitions } from '../labs/extension-config.js';
import { ruleInferencePage } from '../labs/rule-inference-ui.js';
import { switchLearningPage } from '../labs/switch-learning-ui.js';
import { virtualMemoryPage } from '../labs/virtual-memory-ui.js';
import { logicGatePage } from '../labs/logic-gate-ui.js';
import { intervalMergePage } from '../labs/interval-merge-ui.js';
import { groupedValidationPage } from '../labs/grouped-validation-ui.js';
import { pcaReconstructionPage } from '../labs/pca-reconstruction-ui.js';
import { reportSavePage } from '../labs/report-save-ui.js';
import { dependencyOrderPage } from '../labs/dependency-order-ui.js';
import { pipelinePracticePage } from '../labs/pipeline-practice-ui.js';
import { eliminationPage } from '../labs/elimination-workbench-ui.js';
import { nearClipPage } from '../labs/near-clipping-ui.js';
import { boundedBufferPage } from '../labs/bounded-buffer-ui.js';
import { stackQueuePage } from '../labs/stack-queue-ui.js';
import { terminalFilesPage } from '../labs/terminal-files-ui.js';
import { cpuSchedulingPage } from '../labs/cpu-scheduling-ui.js';
import { compilerTracePage } from '../labs/compiler-trace-ui.js';
import { transactionReplayPage } from '../labs/transaction-replay-ui.js';
import { sqlWorkbenchPage } from '../labs/sql-workbench-ui.js';
import { priorityQueuePage } from '../labs/priority-queue-ui.js';
import { hashIndexPage } from '../labs/hash-index-ui.js';
import { searchBenchmarkPage } from '../labs/search-benchmark-ui.js';
import { thresholdEvaluationPage } from '../labs/threshold-evaluation-ui.js';
import { gitMergePage } from '../labs/git-merge-ui.js';
import { dnsCachePage } from '../labs/dns-cache-ui.js';
import { replicaReadPage } from '../labs/replica-read-ui.js';
import { depthBufferPage } from '../labs/depth-buffer-ui.js';
import { diffuseLightingPage } from '../labs/diffuse-lighting-ui.js';
import { studyMinutesPage } from '../labs/study-minutes-ui.js';
import { kmeansPage } from '../labs/kmeans-workbench-ui.js';
import { cableEchoPage } from '../labs/cable-echo-ui.js';
import { affineTransformPage } from '../labs/affine-transform-ui.js';
import { avlRotationPage } from '../labs/avl-rotation-ui.js';
import { huffmanLearningPage } from '../labs/huffman-learning-ui.js';
import { perspectiveUvPage } from '../labs/perspective-uv-ui.js';
import { gradientBacktrackPage } from '../labs/gradient-backtrack-ui.js';
import { journalCommitPage } from '../labs/journal-commit-ui.js';
import { packetRoutePage } from '../labs/packet-route-ui.js';
import { arrayAddressPage } from '../labs/array-address-ui.js';
import { batchSavepointPage } from '../labs/batch-savepoint-ui.js';
import { computerChapterIds, computerLabIds } from '../content/computer-roadmap.js';

const normalize = value => value.normalize('NFKC').toLowerCase().trim();
const compactSeriesLabels = { dependencyOrder:'返回算法系列', pipelineCycle:'返回系统系列', nearClipping:'返回空间实验系列', boundedBuffer:'返回系统系列' };
const experimentSearchIndex = Object.entries(labDefinitions).filter(([id]) => computerLabIds.has(id)).map(([id,definition])=>{
  const subject=subjectList.find(item=>item.id===definition.subject);
  const chapters=labLessons(id);
  const matches=[definition.label,subject.title,...chapters.flatMap(({course,chapter})=>[course.title,chapter.title])];
  return {id,title:definition.label,subject:subject.title,terms:normalize(matches.join(' '))};
});

function searchExperiments() {
  const query=view.experimentSearch||'';
  const lookup=normalize(query).split(/\s+/u).filter(Boolean);
  const field=search('experiment-search','搜索实验或课程',query);
  if(!lookup.length)return field;
  const results=experimentSearchIndex.filter(row=>lookup.every(term=>row.terms.includes(term)));
  return field+'<p class="exp-search-status" aria-live="polite">'+(results.length?results.length+' 个实验':'没有找到匹配的实验')+'</p>'
    +(results.length?'<ul class="exp-search-results" aria-label="实验搜索结果">'+results.map(row=>'<li>'
      +link('#/experiments/'+row.id,'<strong>'+esc(row.title)+'</strong><span>'+esc(row.subject)+'</span>')+'</li>').join('')+'</ul>':'');
}

function relatedChapters(type) {
  const allChapters = labLessons(type);
  const visibleChapters = allChapters.filter(({ chapter }) => computerChapterIds.has(chapter.id));
  const chapters = visibleChapters.length ? visibleChapters : allChapters;
  return experimentRelatedLinks(type, chapters.map(({ course, chapter }) => ({
    courseId: course.id, chapterId: chapter.id, title: chapter.title, conceptId: chapter.concepts[0],
  })));
}

export function labs(originId, {fromSavedRecord = false, legacyKmeans = false, legacyPca = false, legacyAvl = false, legacyHuffman = false, researchReturnHref = ''} = {}) {
  if (!Object.hasOwn(labDefinitions, view.lab)) {
    view.lab = [...computerLabIds].find(id => Object.hasOwn(labDefinitions, id));
  }
  const selected = labDefinitions[view.lab];
  const seriesBack = visualSeriesReturnLink('#/experiments/' + view.lab,compactSeriesLabels[view.lab]);
  const origin = originId ? nodeBy(originId) : null;
  const canReturn = origin && labLessons(view.lab).some(({ chapter }) => chapter.id === origin.chapterId);
  const back = experimentCourseBack(view.lab, origin, canReturn, researchReturnHref);
  if (view.lab==='ruleInference') return ruleInferencePage(back,relatedChapters(view.lab));
  if (view.lab==='switchLearning') return switchLearningPage(back,relatedChapters(view.lab));
  if (view.lab==='gates') return logicGatePage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='intervalMerge') return intervalMergePage(back,relatedChapters(view.lab));
  if (view.lab==='groupedValidation') return groupedValidationPage(back,relatedChapters(view.lab));
  if (view.lab==='pca' && !legacyPca) return pcaReconstructionPage(back,relatedChapters(view.lab));
  if (view.lab==='reportSave') return reportSavePage(back,relatedChapters(view.lab));
  if (view.lab==='dependencyOrder') return dependencyOrderPage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='pipelineCycle') return pipelinePracticePage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='gaussianElimination') return eliminationPage(back,relatedChapters(view.lab));
  if (view.lab==='nearClipping') return nearClipPage(back,relatedChapters(view.lab),seriesBack);
  if (view.lab==='perspectiveUv') return perspectiveUvPage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='gradientBacktrack') return gradientBacktrackPage(back+seriesBack,relatedChapters(view.lab));
  if (view.lab==='journalCommit') return journalCommitPage(back+seriesBack,relatedChapters(view.lab));
  if (view.lab==='packetRoute') return packetRoutePage(back+seriesBack,relatedChapters(view.lab));
  if (view.lab==='arrayAddress') return arrayAddressPage(back+seriesBack,relatedChapters(view.lab));
  if (view.lab==='batchSavepoint') return batchSavepointPage(back+seriesBack,relatedChapters(view.lab));
  if (view.lab==='boundedBuffer') return boundedBufferPage(back,relatedChapters(view.lab),seriesBack);
  if (view.lab==='stack') return stackQueuePage(back,relatedChapters(view.lab));
  if (view.lab==='terminalFiles') return terminalFilesPage(back,relatedChapters(view.lab));
  if (view.lab==='avlRotation' && !legacyAvl) return avlRotationPage(back,relatedChapters(view.lab));
  if (view.lab==='huffmanBuild' && !legacyHuffman) return huffmanLearningPage(back,relatedChapters(view.lab));
  if (view.lab==='virtualMemoryTrace') return virtualMemoryPage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='compilerTrace') return compilerTracePage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='transactionReplay') return transactionReplayPage(back,relatedChapters(view.lab));
  if (view.lab==='sqlWorkbench') return sqlWorkbenchPage(back,relatedChapters(view.lab));
  if (view.lab==='priorityQueue') return priorityQueuePage(back,relatedChapters(view.lab));
  if (view.lab==='hashIndex') return hashIndexPage(back,relatedChapters(view.lab));
  if (view.lab==='searchBenchmark') return searchBenchmarkPage(back,relatedChapters(view.lab));
  if (view.lab==='thresholdEvaluation') return thresholdEvaluationPage(back,relatedChapters(view.lab));
  if (view.lab==='gitMerge') return gitMergePage(back,relatedChapters(view.lab));
  if (view.lab==='dnsCache') return dnsCachePage(back,relatedChapters(view.lab));
  if (view.lab==='replicaRead') return replicaReadPage(back,relatedChapters(view.lab));
  if (view.lab==='depthBuffer') return depthBufferPage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='diffuseLighting') return diffuseLightingPage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='affine2D') return affineTransformPage(back + seriesBack,relatedChapters(view.lab));
  if (view.lab==='studyMinutes') return studyMinutesPage(back,relatedChapters(view.lab));
  if (view.lab==='kmeans' && !legacyKmeans) return kmeansPage(back,relatedChapters(view.lab));
  if (view.lab==='cableEcho') return cableEchoPage(back,relatedChapters(view.lab));
  if (view.lab==='scheduler') {
    const returnLink=fromSavedRecord
      ? link('#/me/experiments',icon('book')+'返回实验记录','exp-return-lesson text-link') : back;
    return cpuSchedulingPage(returnLink + seriesBack,relatedChapters(view.lab));
  }
  const advanced = advancedDefinitions[view.lab];
  const instrument = advanced?.instrument;
  const intro = advancedDefinitions[view.lab]?.intro || extensionDefinitions[view.lab]?.intro || ({derivative:'让割线逐渐靠近切线，理解瞬时变化率。',vector:'改变两个向量的分量，观察合成结果。',function:'调节系数，看抛物线的形状与位置如何变化。',matrix:'把矩阵作用到平面，观察方向、长度与面积的变化。',binary:'逐步缩小查找范围，读懂每次比较的作用。',sort:'逐步比较元素，观察不同排序方法的过程。',motion:'改变初速度与加速度，对照位置和速度图像。',pendulum:'改变摆长与振幅，观察周期和近似条件。',circuit:'搭配电阻并切换连接方式，比较电压和电流。',regression:'把观测数据放进坐标系，比较拟合值与残差。',sampling:'用同一组观测，比较均值和两种方差口径。'}[view.lab]);
  const subject = subjectList.find(item => item.id === selected.subject);
  const stages = orderedLabStages(subject.id).map(stage => ({
    ...stage,
    items: stage.items.filter(({ id }) => computerLabIds.has(id) || id === view.lab),
  })).filter(({ items }) => items.length);
  const catalogLink = link('#/computer-visual', icon('arrow') + '全部可视化实验', 'exp-catalog-return text-link');
  const labLabel = ({ cs: '计算机实验', math: '数学基础', physics: '硬件基础', data: '数据与科研' })[subject.id];
  const mobileDirectory = '<label class="exp-mobile-directory" for="exp-mobile-lab">选择实验<select id="exp-mobile-lab">'
    + stages.map(stage => '<optgroup label="' + esc(stage.title) + '">' + stage.items.map(({ id, lab }) =>
      '<option value="' + id + '"' + (id === view.lab ? ' selected' : '') + '>' + esc(lab.label) + '</option>'
    ).join('') + '</optgroup>').join('') + '</select></label>';
  const directory = '<aside id="exp-workspace-directory" class="exp-directory" aria-label="按课程阶段排列的实验目录">'
    + '<h2 class="exp-directory-heading">' + icon('layers') + '实验目录</h2><div class="exp-workspace-picker">' + mobileDirectory
    + '<div class="exp-directory-search">' + searchExperiments() + '</div></div>'
    + stages.map(stage => '<details class="exp-directory-group exp-directory-stage"'
      + (stage.items.some(({ id }) => id === view.lab) ? ' open' : '') + '><summary>'
      + esc(stage.title) + '</summary><div class="exp-directory-items">'
      + stage.items.map(({ id, lab }) => button('lab', esc(lab.label) + icon('arrow'),
        'exp-lab-option' + (view.lab === id ? ' active' : ''),
        'data-value="' + id + '" aria-pressed="' + (view.lab === id) + '"')).join('')
      + '</div></details>').join('') + '</aside>';
  const jump = (target, glyph, label, id) => '<button type="button" data-exp-jump="' + target
    + '" aria-controls="' + id + '">' + icon(glyph) + label + '</button>';
  const adjacent = relatedChapters(view.lab) + (selected.subject === 'data' ? '<nav class="exp-analysis-entry" aria-label="相关工具">'
    + link('#/analysis', '分析自己的数据 ' + icon('arrow'), 'text-link') + '</nav>' : '');
  const heroImage = view.lab === 'cacheAddress'
    ? '<picture class="exp-workspace-cache-art"><source media="(max-width:760px)" srcset="./assets/lab-workspace-cache-mobile.webp">'
      + '<img class="exp-workspace-hero-art" src="./assets/lab-workspace-cache.webp" alt="" width="768" height="207" decoding="async"></picture>'
    : '<img class="exp-workspace-hero-art" src="./assets/lab-workspace-' + selected.subject
      + '.webp" alt="" width="768" height="512" decoding="async">';
  return '<div class="page experiments-v4 exp-lab-workspace subject-' + selected.subject + (instrument ? ' exp-instrument' : '')
    + '" data-experiment-workspace data-lab="' + view.lab + '">'
    + '<nav class="exp-workspace-context" aria-label="实验来源">' + catalogLink + back + seriesBack + '</nav>'
    + '<header class="exp-page-heading exp-workspace-hero"><div class="exp-workspace-hero-copy"><p class="exp-heading-subject">' + esc(labLabel)
    + '</p><h1>' + esc(selected.label) + '</h1>' + (intro ? '<p>' + esc(intro) + '</p>' : '') + '</div>'
    + heroImage + '</header>'
    + '<nav class="exp-workspace-bar" aria-label="工作区导航">'
    + jump('directory', 'layers', '实验目录', 'exp-workspace-directory')
    + link('#/experiment-design/' + selected.subject, icon('flask') + '实验设计', 'exp-workspace-nav-link')
    + (adjacent ? jump('courses', 'book', '相关课程', 'exp-workspace-related') : '')
    + jump('evidence', 'notes', '预测与核对', 'exp-evidence-start')
    + link('#/me/experiments', icon('clock') + '实验记录', 'exp-workspace-nav-link') + '</nav>'
    + '<div class="exp-layout">' + directory + '<div class="exp-main">'
    + '<section class="exp-station" aria-labelledby="exp-station-title"><header class="exp-workspace-station-head">'
    + '<h2 id="exp-station-title" tabindex="-1">' + icon('play') + esc(selected.label) + '实验台</h2>'
    + '<button type="button" data-exp-jump="evidence" aria-controls="exp-evidence-start">' + icon('flask') + '记录对照</button></header>'
    + '<div id="simulation-host"></div></section>' + (advanced ? '' : experimentEvidencePanel())
    + (adjacent ? '<div class="exp-workspace-related" id="exp-workspace-related" tabindex="-1">' + adjacent + '</div>' : '')
    + '<nav class="exp-workspace-extra" aria-label="更多实验工具">'
    + link('#/algorithm-workbench', icon('graph') + '算法工作台', 'text-link')
    + link('#/reproduce', icon('flask') + '实验复现', 'text-link') + '</nav></div></div></div>';
}
