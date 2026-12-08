import { esc, icon, link } from './ui.js';

const wideReturn = new Set([
  'scheduler', 'compilerTrace', 'transactionReplay', 'sqlWorkbench', 'priorityQueue',
  'hashIndex', 'searchBenchmark', 'thresholdEvaluation', 'gitMerge', 'dnsCache',
  'replicaRead', 'depthBuffer', 'diffuseLighting', 'studyMinutes', 'pca', 'reportSave',
  'terminalFiles', 'dependencyOrder', 'pipelineCycle',
]);
const learnHref = (courseId, chapterId) => '#/learn/'+courseId+'/'+chapterId;

export function experimentCourseBack(type, origin, canReturn, researchReturnHref) {
  const researchBack = researchReturnHref ? '<a class="exp-research-return text-link" data-research-return href="'
    + esc(researchReturnHref) + '">' + icon('arrow') + '返回科研实验</a>' : '';
  if (!origin || !canReturn) return researchBack;

  const originTitle = wideReturn.has(type)
    ? '<span>返回课程<span class="sc-wide-return cp-wide-return tx-wide-return sw-wide-return pq-wide-return hi-wide-return sb-wide-return te-wide-return gm-wide-return dns-wide-return rr-wide-return zb-wide-return pcaw-wide-return rs-wide-return tf-wide-return do-wide-return pipe-wide-return"> · ' + esc(origin.label) + '</span></span>'
    : '返回课程 · ' + esc(origin.label);
  return researchBack + link(learnHref(origin.courseId, origin.chapterId), icon('book') + originTitle, 'exp-return-lesson text-link');
}

export function experimentRelatedLinks(type, chapters) {
  if (!chapters.length) return '';
  return '<section class="exp-related" aria-label="关联学习"><h2>' + icon('book') + '关联学习</h2><div>'
    + chapters.slice(0, type==='studyMinutes'?5:3).map(({ courseId, chapterId, title }) => link(learnHref(courseId, chapterId),
      '<strong>' + esc(title) + '</strong>' + icon('arrow'), 'exp-related-link')).join('')
    + link('#/map/node/' + chapters[0].conceptId, '<strong>查看知识图谱</strong>' + icon('graph'), 'exp-related-link') + '</div></section>';
}
