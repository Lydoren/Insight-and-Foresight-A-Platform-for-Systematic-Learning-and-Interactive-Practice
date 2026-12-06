import { subjectList, icon, esc, link, view, button, learnHref, nodeBy, search } from '../core/context.js';
import { disciplineArt } from '../components/discipline-art.js';
import { visualSeriesReturnLink } from '../components/visual-series-return.js';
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
import { computerChapterIds, computerLabIds } from '../content/computer-roadmap.js';

const normalize = value => value.normalize('NFKC').toLowerCase().trim();
const compactSeriesLabels = { dependencyOrder:'返回算法系列', pipelineCycle:'返回系统系列' };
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
  if (!chapters.length) return '';
  const node = chapters[0].chapter.concepts[0];
  return '<section class="exp-related" aria-label="关联学习"><h2>' + icon('book') + '关联学习</h2><div>'
    + chapters.slice(0, type==='studyMinutes'?5:3).map(({ course, chapter }) => link(learnHref(course.id, chapter.id),
      '<strong>' + esc(chapter.title) + '</strong>' + icon('arrow'), 'exp-related-link')).join('')
    + link('#/map/node/' + node, '<strong>查看知识图谱</strong>' + icon('graph'), 'exp-related-link') + '</div></section>';
}

export function labs(originId, {fromSavedRecord = false, legacyKmeans = false, legacyPca = false} = {}) {
  if (!Object.hasOwn(labDefinitions, view.lab)) {
    view.lab = [...computerLabIds].find(id => Object.hasOwn(labDefinitions, id));
  }
  const selected = labDefinitions[view.lab];
  const seriesBack = visualSeriesReturnLink('#/experiments/' + view.lab,compactSeriesLabels[view.lab]);
  const origin = originId ? nodeBy(originId) : null;
  const originTitle = origin && (['scheduler','compilerTrace','transactionReplay','sqlWorkbench','priorityQueue','hashIndex','searchBenchmark','thresholdEvaluation','gitMerge','dnsCache','replicaRead','depthBuffer','diffuseLighting','studyMinutes','pca','reportSave','terminalFiles','dependencyOrder','pipelineCycle'].includes(view.lab)
    ? '<span>返回课程<span class="sc-wide-return cp-wide-return tx-wide-return sw-wide-return pq-wide-return hi-wide-return sb-wide-return te-wide-return gm-wide-return dns-wide-return rr-wide-return zb-wide-return pcaw-wide-return rs-wide-return tf-wide-return do-wide-return pipe-wide-return"> · ' + esc(origin.label) + '</span></span>'
    : '返回课程 · ' + esc(origin.label));
  const back = origin && labLessons(view.lab).some(({chapter})=>chapter.id===origin.chapterId)
    ? link(learnHref(origin.courseId, origin.chapterId), icon('book') + originTitle, 'exp-return-lesson text-link')
    : '';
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
  if (view.lab==='terminalFiles') return terminalFilesPage(back,relatedChapters(view.lab));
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
  const instrument = advancedDefinitions[view.lab]?.instrument;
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
  const directory = '<aside class="exp-directory" aria-label="按课程阶段排列的实验目录"><div class="exp-directory-heading">'
    + '<span>实验目录</span></div><div class="exp-directory-search">' + searchExperiments() + '</div>' + mobileDirectory
    + stages.map(stage => '<section class="exp-directory-group exp-directory-stage" aria-label="' + esc(stage.title) + '"><h2>'
      + esc(stage.title) + '</h2><div class="exp-directory-items">'
      + stage.items.map(({ id, lab }) => button('lab', esc(lab.label),
        'exp-lab-option' + (view.lab === id ? ' active' : ''),
        'data-value="' + id + '" aria-pressed="' + (view.lab === id) + '"')).join('')
      + '</div></section>').join('') + '</aside>';

  return '<div class="page experiments-v4 subject-' + selected.subject + (instrument ? ' exp-instrument' : '') + '" data-lab="' + view.lab + '">'
    + '<div class="exp-layout">' + directory + '<div class="exp-main">'
    + '<div class="exp-heading-tools">' + catalogLink + '<nav class="exp-heading-links" aria-label="实验工具">'
    + link('#/algorithm-workbench','算法工作台','text-link') + link('#/experiment-design/cs','实验设计','text-link') + link('#/reproduce','实验复现','text-link') + link('#/me/experiments','实验记录','text-link') + '</nav></div>'
    + seriesBack + back + '<header class="exp-page-heading"><div><p class="exp-heading-subject">' + esc(labLabel)
    + '</p><h1>' + esc(selected.label) + '</h1>' + (intro ? '<p>' + esc(intro) + '</p>' : '') + '</div>'
    + (instrument ? '' : '<div class="curriculum-apparatus">' + disciplineArt(selected.subject, 'experiment') + '</div>') + '</header>'
    + '<section class="exp-station" aria-label="' + esc(selected.label) + '工作台"><div id="simulation-host"></div></section>'
    + relatedChapters(view.lab) + (selected.subject === 'data' ? '<nav class="exp-analysis-entry" aria-label="相关工具">'
      + link('#/analysis', '分析自己的数据 ' + icon('arrow'), 'text-link') + '</nav>' : '') + '</div></div></div>';
}
