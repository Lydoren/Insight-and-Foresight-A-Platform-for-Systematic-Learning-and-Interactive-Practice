import { courses, knowledge, questions } from '../content/index.js';
import { computerChapterIds, computerKnowledgeIds, computerLabIds } from '../content/computer-roadmap.js';
import { codingExercises } from '../content/coding-exercises.js';
import { computerLearningPaths } from '../content/computer-learning-paths.js';
import { labDefinitions } from '../labs/index.js';
import { labLessons } from '../labs/course-labs.js';
import { runnableProjects } from '../components/studio-project-index.js';

const chapterRoutes = new Map();
const chapters = new Map();
for (const course of courses) {
  for (const chapter of course.chapters) {
    if (!computerChapterIds.has(chapter.id)) continue;
    const href = '#/learn/' + course.id + '/' + chapter.id;
    const info = { chapter, href };
    chapterRoutes.set(href, info);
    chapters.set(chapter.id, info);
  }
}
const nodes = new Map(knowledge.filter(node => computerKnowledgeIds.has(node.id)).map(node => [node.id, node]));
const exercises = new Map(codingExercises.map(exercise => [exercise.id, exercise]));
const questionById = new Map(questions.map(question => [question.id, question]));
const goalByRoute = new Map(computerLearningPaths.map(path => ['#/computer/path/' + path.id, path]));
const projectByRoute = new Map(runnableProjects.map(project => [project.href, project]));
const projectById = new Map(runnableProjects.map(project => [project.id, project]));
const labRoot = href => href?.match(/^#\/experiments\/[^/]+/u)?.[0];
const identity = href => labRoot(href) ?? href;
const parentChapter = href => href.split('/').slice(0, 4).join('/');

const partnerByProject = new Map(Object.entries({
  quiz: ['#/learn/cs-programming/programming-variables', '#/project/learning-web'],
  browser: ['#/learn/cs-web/web-state', '#/experiments/stateWorkflow'],
  service: ['#/learn/cs-api-delivery/cs-api-delivery-contract', '#/code/study-service-query'],
  'image-tool': ['#/experiments/affine2D', '#/project/image-tool'],
  sensor: ['#/experiments/embeddedSampling'],
  compiler: ['#/experiments/compilerTrace'],
  planner: ['#/code/knapsack-capacity-limit', '#/algorithm-workbench/knapsack', '#/project/schedule'],
  'dashboard-studio': ['#/analysis', '#/code/reconcile-cohort-groups', '#/project/dashboard'],
  'render-stage': ['#/experiments/perspectiveUv', '#/learn/cs-texture-mapping/cs-texture-mapping-render-audit', '#/code/perspective-uv-sample'],
  prediction: ['#/learn/data-training-reproduction/data-training-reproduction-locked-holdout', '#/experiments/gradientBacktrack',
    '#/code/gradient-backtrack-step'],
  batch: ['#/learn/cs-db-batch-delivery/cs-db-batch-delivery-batch-proof','#/experiments/batchSavepoint','#/code/verify-batch-savepoint'],
  topology: ['#/learn/cs-packet-delivery/cs-packet-delivery-topology-acceptance','#/experiments/packetRoute','#/code/packet-route-trace'],
  journal: ['#/learn/cs-durable-storage/cs-durable-storage-recovery-acceptance','#/experiments/journalCommit','#/code/journal-valid-prefix'],
}));
const workbookProjects = new Map([
  ['#/project/learning-web', 'quiz'],
  ['#/project/image-tool', 'image-tool'],
  ['#/project/schedule', 'planner'],
  ['#/project/dashboard', 'dashboard-studio'],
]);
const additionalDestinations = new Map([
  ['#/project/learning-web',['project','答题页工作簿']],
  ['#/project/image-tool',['project','图片尺寸工作簿']],
  ['#/project/schedule',['project','任务排程工作簿']],
  ['#/project/dashboard',['project','数据看板工作簿']],
  ['#/analysis',['lab','数据分析台']],
  ['#/spatial-computing',['lab','空间计算实验室']],
  ['#/computer-visual/series/spatial',['lab','二维／三维空间实验']],
  ['#/computer/calculus',['course','微积分']],
  ['#/computer/networks',['course','计算机网络']],
  ['#/computer/data',['course','数据库与数据处理']],
  ['#/algorithm-workbench/knapsack',['lab','背包取舍']],
  ['#/algorithm-workbench/search',['lab','查找对照工作台']],
  ['#/computer-studio/typing',['practice','打字训练']],
]);
const codingByChapter = new Map();
const codingByLab = new Map();
for (const exercise of codingExercises) {
  for (const [lookup, route] of [[codingByChapter, exercise.links.lesson], [codingByLab, labRoot(exercise.links.lab)]]) {
    if (!route) continue;
    const entries = lookup.get(route) ?? [];
    entries.push('#/code/' + exercise.id);
    lookup.set(route, entries);
  }
}

function destination(href) {
  if (!href) return null;
  const chapter = chapterRoutes.get(parentChapter(href));
  if (chapter) return { kind:'course', title:chapter.chapter.title, href };
  const node = href.startsWith('#/map/node/') ? nodes.get(href.split('/')[3]) : null;
  if (node) return { kind:'graph', title:node.title ?? node.label, href };
  const exercise = href.startsWith('#/code/') ? exercises.get(href.split('/')[2]) : null;
  if (exercise) return { kind:'code', title:exercise.title, href };
  const project = projectByRoute.get(href);
  if (project) return { kind:'project', title:project.title, href };
  const root = labRoot(href);
  const lab = root?.split('/')[2];
  if (lab && computerLabIds.has(lab) && labDefinitions[lab]) return { kind:'lab', title:labDefinitions[lab].label, href };
  const extra = additionalDestinations.get(href);
  return extra ? { kind:extra[0], title:extra[1], href } : null;
}

function chapterCandidates(info) {
  if (!info) return [];
  const concept = info.chapter.concepts?.find(id => nodes.has(id));
  const simulation = info.chapter.simulation;
  const lab = simulation && '#/experiments/' + simulation + (concept ? '/from/' + concept : '');
  return [info.href, lab, ...(codingByChapter.get(info.href) ?? []), concept && '#/map/node/' + concept];
}

export function searchTrail(item) {
  const candidates = [];
  const fromLesson = chapterRoutes.get(parentChapter(item.href));
  if (fromLesson) candidates.push(...chapterCandidates(fromLesson));

  if (item.type === 'labs') {
    const origin = labLessons(item.id).find(({ chapter }) => chapters.has(chapter.id));
    candidates.push(...chapterCandidates(chapters.get(origin?.chapter.id)));
    candidates.push(...(codingByLab.get(labRoot(item.href)) ?? []));
    if (item.id === 'binary') candidates.push('#/algorithm-workbench/search');
    if (item.id === 'data-analysis') candidates.push('#/learn/data-quality/observation-unit', '#/computer-studio/project/dashboard', '#/code/reconcile-cohort-groups');
    if (item.id === 'spatial-computing') {
      candidates.push('#/computer-visual/series/spatial', '#/learn/cs-graphics/cs-graphics-coordinate-spaces', '#/experiments/affine2D');
    }
    if (item.id === 'perspectiveUv') candidates.push('#/computer-studio/project/render-stage', '#/computer-visual/series/spatial');
    if (item.id === 'gradientBacktrack') candidates.push('#/computer/calculus', '#/computer-studio/project/prediction');
    if (item.id === 'journalCommit') candidates.push('#/computer/systems', '#/computer-studio/project/journal');
    if (item.id === 'packetRoute') candidates.push('#/computer/networks', '#/computer-studio/project/topology');
    if (item.id === 'batchSavepoint') candidates.push('#/computer/data', '#/computer-studio/project/batch');
  }
  if (item.id === 'spatial-series') candidates.push('#/spatial-computing', '#/experiments/perspectiveUv', '#/computer-studio/project/render-stage');

  if (item.type === 'traces' && item.id === 'knapsack') {
    candidates.push('#/learn/cs-algorithm-design/cs-algorithm-design-rolling-capacity',
      '#/code/knapsack-capacity-limit', '#/computer-studio/project/planner');
  }
  if (item.type === 'knowledge' || item.type === 'questions') {
    const owner = item.type === 'knowledge' ? nodes.get(item.id) : questionById.get(item.id);
    candidates.push(...chapterCandidates(chapters.get(owner?.chapterId)));
  }
  if (item.type === 'coding') {
    const exercise = exercises.get(item.id);
    if (exercise) {
      candidates.push(exercise.links.lesson, exercise.links.lab, exercise.links.graph, exercise.links.project);
    }
  }
  if (item.type === 'projects') {
    const id = projectByRoute.get(item.href)?.id ?? workbookProjects.get(item.href);
    if (id) {
      candidates.push(projectById.get(id)?.href, ...(partnerByProject.get(id) ?? []));
    }
  }
  if (item.type === 'routes') {
    const path = goalByRoute.get(item.href);
    if (path) {
      for (const step of path.steps) candidates.push(step.action?.[1], ...(step.resources ?? []).map(([,href]) => href));
    }
  }

  const seen = new Set([identity(item.href)]);
  const routes = [];
  const more = [];
  for (const href of candidates) {
    if (!href || seen.has(identity(href))) continue;
    const next = destination(href);
    if (next) {
      if (routes.some(route => route.kind === next.kind)) more.push(next);
      else routes.push(next);
      seen.add(identity(href));
    }
  }
  return routes.concat(more).slice(0, 4);
}
