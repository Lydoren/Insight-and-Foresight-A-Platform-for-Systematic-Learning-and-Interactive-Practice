import { codingExercises } from '../content/coding-exercises.js';
import { computerKnowledgeIds, computerLabIds, computerModules } from '../content/computer-roadmap.js';
import { courses, knowledge, questions } from '../content/index.js';
import { labLessons } from '../labs/course-labs.js';
import { labDefinitions } from '../labs/index.js';
import { traversalScenarios, weightedTraversalId } from '../labs/traversal-comparison.js';
import { traceModes } from './algorithm-workbench.js';
import { chapterActionLinks } from './chapter-actions.js';
import { studioMaterials } from './studio-materials.js';

const nodesById = new Map(knowledge.map(node => [node.id,node]));
const coursesById = new Map(courses.map(course => [course.id,course]));
const conceptsWithQuestions = new Set(questions.map(question => question.concept));
const exercisesByGraphHref = new Map();
for (const exercise of codingExercises) {
  const { graph } = exercise.links;
  if (!graph) continue;
  if (!exercisesByGraphHref.has(graph)) exercisesByGraphHref.set(graph,[]);
  exercisesByGraphHref.get(graph).push(exercise);
}
const supportLabsByLesson = new Map();
for (const {support} of computerModules) {
  for (const {courseId,chapterId,labId} of support) {
    if (!labId) continue;
    const lesson = courseId + '/' + chapterId;
    if (!supportLabsByLesson.has(lesson)) supportLabsByLesson.set(lesson,new Set());
    supportLabsByLesson.get(lesson).add(labId);
  }
}

// A shared experiment can cover several skills. Select only the exercise that
// applies the concept studied here, without moving it from its primary lesson.
const labExerciseByConcept = new Map([
  ['k-programming-variables', 'study-minutes'],
  ['k-programming-functions', 'study-minutes'],
  ['k-programming-errors', 'study-minutes'],
  ['n-cs-program-design-loop-invariants', 'filtered-study-minutes'],
  ['x-math-discrete-application', 'project-dependency-order'],
  ['k-algorithms-sort', 'stable-work-order'],
  ['n-cs-algorithm-design-knapsack-table', 'knapsack-capacity-limit'],
  ['n-cs-structure-verification-queue-reference', 'stable-dispatch-queue'],
  ['n-cs-amortized-structures-benchmark-worst-and-total', 'paired-timing'],
  ['n-cs-machine-numbers-carry-and-overflow', 'logic-gate-trace'],
  ['n-cs-architecture-6', 'audit-cpu-pipeline'],
  ['n-cs-memory-3', 'page-fault-counter'],
  ['x-cs-systems-application', 'scheduler-log-metrics'],
  ['n-cs-compilers-5', 'expression-stack-machine'],
  ['n-cs-parallel-tree-reduction', 'parallel-reduction-rounds'],
  ['n-cs-parallel-odd-reduction', 'parallel-reduction-rounds'],
  ['n-cs-file-systems-storage-benchmark', 'report-save-recovery'],
  ['n-cs-io-systems-dma-and-durable-completion', 'report-save-recovery'],
  ['n-physics-transmission-lines-pulse-timing', 'cable-echo-check'],
  ['a-network-dns', 'dns-cache-replay'],
  ['n-cs-distributed-failure-replay', 'replica-read-replay'],
  ['n-cs-progressive-apps-synchronize-drafts', 'report-retries'],
  ['n-testing-merge-verification', 'three-way-config-merge'],
  ['k-database-query', 'reconcile-cohort-groups'],
  ['a-cs-data-transfer', 'reconcile-cohort-groups'],
  ['n-data-cohort-metrics-membership-grain', 'reconcile-cohort-groups'],
  ['n-cs-db-internals-read-snapshots', 'snapshot-visible-value'],
  ['n-cs-graphics-triangle-rasterization', 'raster-coverage-audit'],
  ['n-cs-graphics-evaluation-sampling-contract', 'raster-coverage-audit'],
  ['n-cs-graphics-exhibit-visibility-case', 'depth-buffer-replay'],
  ['n-cs-image-verification-separable-border', 'filter-reference-audit'],
  ['n-math-spectral-pca-calibration', 'sensor-pca-reconstruction'],
  ['n-data-dimension-projection-case', 'sensor-pca-reconstruction'],
  ['n-data-model-training-model-selection', 'group-split-audit'],
  ['n-data-training-reproduction-locked-holdout', 'group-split-audit'],
  ['n-data-model-monitoring-visible-labels', 'delayed-label-monitor'],
  ['a-validation-release', 'ticket-threshold-audit'],
  ['n-cs-research-methods-claims', 'paired-timing'],
]);

function linkedLabCode(conceptId, chapterActions) {
  const id = labExerciseByConcept.get(conceptId);
  if (!id || chapterActions.code.length) return [];
  const exercise = codingExercises.find(item => item.id === id);
  const href = exercise?.links.lab?.split('/from/')[0];
  // The introductory sorting animation and the two-strategy workbench share one coding exercise.
  const chapterHref = href === '#/algorithm-workbench/sort' ? '#/experiments/sort' : href;
  const lab = chapterActions.labs.find(item => '#/experiments/' + item.id === chapterHref);
  if (!lab) return [];
  return [{ id, label: exercise.title, href: '#/code/' + id, labId: lab.id }];
}

const specialExperiments = new Map([
  ['#/spatial-computing', {id:'spatial-computing',label:'空间计算实验室'}],
  ['#/reproduce', {id:'reproduce',label:'实验复现'}],
  ...Object.entries(traceModes).map(([mode,{title}]) => [
    '#/algorithm-workbench/' + mode, {id:'algorithm-workbench/' + mode,label:title},
  ]),
  ...traversalScenarios.map(({id,label}) => [
    '#/computer-visual/traversal/' + id, {id:'traversal/' + id,label:'图搜索对比 · ' + label},
  ]),
  ['#/computer-visual/traversal/' + weightedTraversalId, {id:'traversal/' + weightedTraversalId,label:'图搜索对比 · 加权最短路'}],
]);

function authoredExperiment(href, chapterLabs, scope) {
  const special = specialExperiments.get(href);
  if (special) return {...special,href};
  const match = typeof href === 'string' && /^#\/experiments\/([\w-]+)(?:\/from\/([\w-]+))?$/u.exec(href);
  if (!match || match[0] !== href) return null;
  const [, id, origin] = match;
  if (!Object.hasOwn(labDefinitions,id) || (scope === 'computer' && !computerLabIds.has(id))) return null;
  const backToChapter = chapterLabs.find(item => item.id === id);
  if (backToChapter) return backToChapter;
  if (origin) {
    const node = nodesById.get(origin);
    if (!node || (scope === 'computer' && !computerKnowledgeIds.has(origin))
        || !labLessons(id).some(({course,chapter}) => course.id === node.courseId && chapter.id === node.chapterId)) return null;
  }
  return {id,href,label:labDefinitions[id].label};
}

export function knowledgeActions(node) {
  const selected = nodesById.get(node?.id);
  const course = coursesById.get(selected?.courseId);
  const chapter = course?.chapters.find(item => item.id === selected.chapterId);
  if (!chapter) return {course:null,labs:[],code:[],labCode:[],studio:[],practice:null,chapterLabs:[],chapterCode:[]};

  const scope = computerKnowledgeIds.has(selected.id) ? 'computer' : 'all';
  const lesson = course.id + '/' + chapter.id;
  const chapterActions = chapterActionLinks(course,chapter,{conceptId:selected.id,scope});
  const directExercises = exercisesByGraphHref.get('#/map/node/' + selected.id) ?? [];
  const labs = new Map();
  const primaryLab = chapterActions.labs.find(item => item.id === chapter.simulation);
  if (primaryLab) labs.set(primaryLab.id,primaryLab);
  for (const exercise of directExercises) {
    const lab = authoredExperiment(exercise.links.lab,chapterActions.labs,scope);
    if (lab && !labs.has(lab.id)) labs.set(lab.id,lab);
  }
  const supportLabIds = supportLabsByLesson.get(lesson);
  for (const lab of chapterActions.labs) {
    if ((supportLabIds?.has(lab.id) || lab.id === 'usability-lab') && !labs.has(lab.id)) labs.set(lab.id,lab);
  }

  const code = directExercises.map(({id,title}) => ({id,label:title,href:'#/code/' + id}));
  const directCodeIds = new Set(code.map(({id}) => id));
  return {
    course: {href:'#/learn/' + lesson,label:chapter.title},
    labs: [...labs.values()],
    code,
    labCode: scope === 'computer' && !code.length ? linkedLabCode(selected.id, chapterActions) : [],
    studio: studioMaterials(chapter),
    practice: conceptsWithQuestions.has(selected.id)
      ? {href:'#/practice/concept/' + selected.id,label:'练习这个知识点'} : null,
    chapterLabs: chapterActions.labs.filter(({id}) => !labs.has(id)),
    chapterCode: chapterActions.code.filter(({id}) => !directCodeIds.has(id)),
  };
}
