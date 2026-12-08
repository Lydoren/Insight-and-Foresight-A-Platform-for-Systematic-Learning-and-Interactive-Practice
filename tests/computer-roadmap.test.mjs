import test from 'node:test';
import assert from 'node:assert/strict';

import { courses, knowledge, questions, projects } from '../src/content/index.js';
import { courseDependencies } from '../src/content/course-system.js';
import { labDefinitions } from '../src/labs/index.js';
import { labsForChapter } from '../src/labs/course-labs.js';
import { computerKnowledgeAreas, computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { traceModes } from '../src/tools/algorithm-workbench.js';
import { traversalScenarios } from '../src/labs/traversal-comparison.js';
import { visualExperimentSeries } from '../src/content/visual-experiment-series.js';
import { computerGroups } from '../src/tools/computer-path.js';
import { computerStudioPage } from '../src/pages/computer-studio.js';
import {
  computerModules, computerModuleById, computerPrimaryPath, computerCourseIds,
  computerSupportCourseIds, computerLabIds, computerProjectIds,
  computerKnowledgeIds, computerChapterIds, computerCurriculumCourseIds, computerGraphEdges, computerGraphCourses,
} from '../src/content/computer-roadmap.js';

const coursesById = new Map(courses.map(course => [course.id, course]));
const projectById = new Map(projects.map(project => [project.id, project]));

function chapter(target) {
  return coursesById.get(target.courseId)?.chapters.find(item => item.id === target.chapterId);
}

function assertAction(pathId, [label, href]) {
  assert.ok(label, pathId);
  const [, route, courseOrId, chapterId, sourceConcept] = href.split('/');
  let available;
  if (route === 'learn') available = chapter({ courseId: courseOrId, chapterId }) && computerChapterIds.has(chapterId);
  else if (route === 'code') available = codingExercises.some(exercise => exercise.id === courseOrId);
  else if (route === 'experiments') {
    available = computerLabIds.has(courseOrId) && labDefinitions[courseOrId];
    if (chapterId === 'from') {
      const source = knowledge.find(node => node.id === sourceConcept);
      available = available && source && labsForChapter(source.chapterId).includes(courseOrId);
    }
  }
  else if (route === 'project') available = computerProjectIds.has(courseOrId);
  else if (route === 'algorithm-workbench') available = Object.hasOwn(traceModes, courseOrId);
  else if (route === 'spatial-computing' || route === 'usability-lab') available = !courseOrId;
  else if (route === 'computer-visual' && courseOrId === 'traversal') {
    available = traversalScenarios.some(scenario => scenario.id === chapterId);
  }
  else if (route === 'computer-visual' && courseOrId === 'series') {
    available = Object.hasOwn(visualExperimentSeries,chapterId);
  }
  else if (route === 'computer-studio') {
    const html = computerStudioPage(courseOrId, chapterId, sourceConcept);
    available = html.includes('data-computer-studio="' + courseOrId + '"') &&
      (!chapterId || html.includes('data-studio-track="' + chapterId + '"'));
  }
  assert.ok(available, pathId + ' → ' + href);
}

function reachableFrom(module, requiredOnly=false) {
  const ids = new Set();
  function visit(id) {
    assert.ok(computerModuleById.has(id), 'unknown prerequisite '+id);
    if (ids.has(id)) return;
    ids.add(id);
    const entry = computerModuleById.get(id);
    for (const prior of entry.prerequisites) visit(prior);
    if (!requiredOnly) for (const prior of entry.advancedPrerequisites || []) visit(prior);
  }
  for (const prior of module.prerequisites) visit(prior);
  if (!requiredOnly) for (const prior of module.advancedPrerequisites || []) visit(prior);
  return ids;
}

test('图形实作路线按投影、近面裁剪、光栅化学习，科研路线固定裁后输入比较覆盖', () => {
  const findPath = id => computerLearningPaths.find(path => path.id === id);
  const practice = findPath('graphics').steps.find(step => step.id === 'graphics');
  const graphicsLinks = practice.resources.map(([, href]) => href);
  const projection = graphicsLinks.indexOf('#/code/camera-grid-projection');
  assert.ok(projection >= 0);
  const clipping = [
    '#/learn/cs-graphics/cs-graphics-near-clipping',
    '#/experiments/nearClipping/from/n-cs-graphics-near-clipping',
    '#/code/near-plane-clip',
  ];
  assert.deepEqual(graphicsLinks.slice(projection + 1, projection + 5), [...clipping, '#/experiments/triangleRaster']);

  const research = findPath('research-graphics');
  const related = research.steps.flatMap(step => step.resources ?? []);
  for (const href of clipping) assert.ok(related.some(([, resource]) => resource === href));
  const report = research.steps.find(step => step.id === 'research');
  assert.ok(report.checks.some(check => /原始顶点.*近面深度.*裁剪后的面片.*同一份面片/u.test(check)));
});

test('系统及系统科研路线共用队列实验，保留网络与副本研究的独立入口', () => {
  const [system, research] = ['systems','research-systems'].map(id => computerLearningPaths.find(path => path.id === id));
  const shared = [
    '#/learn/cs-concurrent/cs-concurrent-bounded-buffer',
    '#/experiments/boundedBuffer/from/n-cs-concurrent-bounded-buffer',
    '#/code/bounded-buffer-wakeup',
  ];
  for (const path of [system, research]) {
    const advanced = path.steps.find(step => step.id === 'systems-advanced');
    assert.deepEqual(advanced.resources.slice(0, 3).map(([, href]) => href), shared);
  }
  assert.equal(research.steps.find(step => step.id === 'networks').action[1], '#/experiments/queueFeedback');
  const advanced = research.steps.find(step => step.id === 'systems-advanced');
  assert.ok(advanced.resources.some(([, href]) => href === '#/experiments/replicaRead/from/n-cs-distributed-read-guarantees'));
  assert.ok(advanced.checks.some(check => /容量为 1.*重获锁.*while.*if/u.test(check)));
});

test('计算机课全部有归属且只归属一次，补充课不作为第二学科', () => {
  const moduleIds = new Set(computerModules.map(module => module.id));
  assert.equal(moduleIds.size, 23);
  assert.equal(computerModules.length, moduleIds.size);
  assert.deepEqual(computerCourseIds, new Set(courses.filter(course => course.subject === 'cs').map(course => course.id)));
  const computerAssignments = computerModules.flatMap(module => module.courseIds).filter(id => computerCourseIds.has(id));
  assert.equal(computerAssignments.length, computerCourseIds.size);
  for (const id of computerSupportCourseIds) assert.ok(['math','physics','data'].includes(coursesById.get(id)?.subject));
  assert.equal(computerModules.filter(module => module.category === '数学支撑').length, 4);
  assert.ok(computerModules.every(module => !module.courseIds.some(id => coursesById.get(id)?.subject === 'physics')));
});

test('两类先修图没有循环，首次开发路线从零起顺序完成必需模块', () => {
  for (const module of computerModules) {
    assert.ok(!reachableFrom(module).has(module.id), 'cycle at '+module.id);
  }
  assert.equal(computerPrimaryPath[0], 'foundations');
  assert.equal(computerPrimaryPath.at(-1), 'engineering');
  assert.equal(computerModuleById.get('foundations').startHref, '#/computer-studio/typing');
  for (let index=0; index<computerPrimaryPath.length; index++) {
    const module = computerModuleById.get(computerPrimaryPath[index]);
    const completed = new Set(computerPrimaryPath.slice(0,index));
    for (const id of reachableFrom(module,true)) assert.ok(completed.has(id), module.id+' requires '+id);
  }
  assert.ok(reachableFrom(computerModuleById.get('research')).has('discrete'));
  assert.ok(reachableFrom(computerModuleById.get('embedded')).has('hardware'));
});

test('所归课程的既有先修可从前序课或模块找到', () => {
  const owner = new Map();
  for (const module of computerModules) for (const id of module.courseIds) {
    assert.ok(coursesById.has(id), 'unknown course '+id);
    assert.ok(!owner.has(id), 'duplicate owner '+id);
    owner.set(id,module.id);
  }
  for (const module of computerModules) {
    const priorModules = reachableFrom(module);
    for (let index=0; index<module.courseIds.length; index++) {
      const course = module.courseIds[index];
      for (const prior of courseDependencies[course] || []) {
        assert.ok(
          module.courseIds.slice(0,index).includes(prior) || priorModules.has(owner.get(prior)),
          course+' has a missing or later prerequisite '+prior,
        );
      }
    }
  }
});

test('课程、补充章、知识图谱、练习、实验与项目使用真实锚点', () => {
  for (const module of computerModules) {
    if (module.start) {
      assert.ok(chapter(module.start), module.id+' missing first chapter');
      assert.ok(module.courseIds.includes(module.start.courseId), module.id+' starts outside its own courses');
      assert.ok(knowledge.some(node => node.chapterId === module.start.chapterId));
      assert.ok(questions.some(item => item.chapterId === module.start.chapterId));
    }
    if (module.labId) assert.ok(computerLabIds.has(module.labId) && labDefinitions[module.labId], module.id+' missing lab');
    if (module.projectId) assert.ok(computerProjectIds.has(module.projectId) && projectById.has(module.projectId));
    for (const entry of module.support) {
      assert.ok(chapter(entry), module.id+' broken support link '+entry.chapterId);
      assert.ok(knowledge.some(node => node.chapterId === entry.chapterId));
      if (entry.labId) assert.ok(computerLabIds.has(entry.labId) && labDefinitions[entry.labId]);
    }
  }
  for (const id of computerLabIds) {
    assert.ok(labDefinitions[id]);
    assert.ok(['cs','math','physics','data'].includes(labDefinitions[id].subject));
  }
});

test('过渡练习有实操解释、有效单选答案和锚点', () => {
  const all = computerModules.flatMap(module => module.bridges);
  assert.equal(all.length, 15);
  assert.equal(new Set(all.map(bridge => bridge.id)).size, all.length);
  for (const bridge of all) {
    assert.ok(bridge.concept && bridge.explain && bridge.task && bridge.reveal);
    assert.ok(Number.isInteger(bridge.answer) && bridge.choices[bridge.answer]);
    assert.equal(new Set(bridge.choices).size,bridge.choices.length);
    if (bridge.target) assert.ok(chapter(bridge.target));
  }
  const priority = computerModuleById.get('algorithms').bridges.find(bridge => bridge.id === 'priority-with-arrival-order');
  assert.equal(priority.choices[priority.answer], 'B、C、A');
  assert.equal(priority.target.chapterId, 'cs-trees-5');
});

test('计算机图谱保留计算机先修与硬件补学，仅收录相关的物理分支', () => {
  assert.ok(computerKnowledgeIds.size < knowledge.length);
  const byId = new Map(knowledge.map(node => [node.id, node]));
  const included = knowledge.filter(node => computerKnowledgeIds.has(node.id));
  assert.equal(included.length, computerKnowledgeIds.size);
  for (const node of included) {
    assert.ok(computerChapterIds.has(node.chapterId));
    assert.ok(computerCurriculumCourseIds.has(node.courseId));
    assert.ok(['cs','math','physics','data'].includes(node.subject));
    for (const id of node.prerequisites || []) {
      if (node.subject === 'physics' && byId.get(id).subject === 'physics'
        && !computerSupportCourseIds.has(byId.get(id).courseId)) continue;
      assert.ok(computerKnowledgeIds.has(id), node.id+' requires '+id);
      assert.ok(computerGraphEdges.some(edge=>edge.from===id&&edge.to===node.id&&edge.type==='前置'), node.id+' missing scoped edge from '+id);
    }
  }
  for (const courseId of computerCourseIds) {
    for (const chapter of coursesById.get(courseId).chapters) assert.ok(computerChapterIds.has(chapter.id));
  }
  assert.ok(computerChapterIds.has('math-random-variables-expectation-variance'));
  assert.ok(computerChapterIds.has('physics-ac-circuits-series-impedance'));
  assert.ok(computerChapterIds.has('physics-transmission-lines-reflection-and-load'));
  assert.ok(computerChapterIds.has('physics-measurement-calibration'));
  for (const id of ['motion-forces', 'waves-period', 'physics-measurement-photogate-measurement-case', 'physics-electromagnetism-plane-wave-case', 'physics-thermodynamics-pv-work']) {
    assert.ok(knowledge.some(node => node.chapterId === id), id + ' should retain the original archived chapter');
    assert.ok(!computerChapterIds.has(id), id + ' should stay outside the computer graph');
  }
  assert.ok(computerChapterIds.has('data-neural-forward-pass'));
  assert.ok(computerGraphCourses.every(course=>course.chapters.every(chapter=>computerChapterIds.has(chapter.id))));
  assert.deepEqual(new Set(computerGraphCourses.flatMap(course=>course.chapters.map(chapter=>chapter.id))), computerChapterIds);
});


test('分组包含每个模块一次，目标路线逐步覆盖必需先修', () => {
  assert.deepEqual(computerGroups.flatMap(([, modules])=>modules.map(item=>item.id)).sort(), [...computerModuleById.keys()].sort());
  assert.deepEqual(computerLearningPaths[0].steps.map(step=>step.id), computerPrimaryPath);
  assert.equal(new Set(computerLearningPaths.map(path=>path.id)).size, computerLearningPaths.length);
  for (const route of computerLearningPaths) {
    assert.ok(route.outcome);
    const seen = new Set();
    for (const step of route.steps) {
      const module = computerModuleById.get(step.id);
      assert.ok(module && step.deliverable);
      assert.ok(!seen.has(step.id), route.id+' repeats '+step.id);
      for(const id of reachableFrom(module,true))assert.ok(seen.has(id), route.id+' goes to '+step.id+' before '+id);
      seen.add(step.id);
    }
  }
});

test('离线开发、外设驱动与交互研究的课程先修和实作入口均在计算机主线', () => {
  const directions = [
    ['embedded','cs-embedded-interfaces','cs-embedded','hardware'],
    ['deployment','cs-progressive-apps','cs-api-delivery','offline-web'],
    ['development','cs-hci-evaluation','cs-hci','research-hci'],
  ];
  for (const [moduleId, courseId, priorId, pathId] of directions) {
    const module = computerModuleById.get(moduleId);
    assert.equal(module.courseIds.indexOf(courseId), module.courseIds.indexOf(priorId) + 1);
    const { chapters } = computerGraphCourses.find(course => course.id === courseId);
    assert.equal(chapters.length, 3);
    const firstConcept = chapters[0].concepts[0];
    assert.ok(computerGraphEdges.some(edge => edge.type === '前置' && edge.to === firstConcept
      && knowledge.find(node => node.id === edge.from)?.courseId === priorId));
    const path = computerLearningPaths.find(path => path.id === pathId);
    for (const { action, resources = [] } of path.steps) {
      for (const link of [action, ...resources].filter(Boolean)) assertAction(path.id, link);
    }
  }
});

test('传输线入口要求串联阻抗，交流扫频与带宽保留课程直达入口', () => {
  const firstChapter = 'physics-transmission-lines-energy-and-delay';
  const retained = 'physics-ac-circuits-series-impedance';
  const extra = 'physics-ac-circuits-bench-sweep-case';
  assert.ok(computerGraphEdges.some(edge => edge.type === '前置' && edge.to === 'n-' + firstChapter && edge.from === 'n-' + retained));
  assert.ok(chapter({ courseId: 'physics-ac-circuits', chapterId: extra }));
  assert.ok(!computerChapterIds.has(extra));
});

test('设备 I/O 和动态容器各有顺序明确的图谱节点并保留实验回程', () => {
  const variant = (id, topics) => [id, topics.map(([suffix, lab]) => [id+'-'+suffix, lab])];
  for (const [courseId, lessons] of [
    variant('cs-io-systems', [['registers-and-polling', null], ['interrupt-to-ready', 'scheduler'], ['dma-and-durable-completion', 'reportSave']]),
    variant('cs-amortized-structures', [['count-appends', null], ['shrink-with-headroom', 'hashIndex'], ['benchmark-worst-and-total', 'searchBenchmark']]),
  ]) {
    assert.deepEqual(computerGraphCourses.find(course => course.id === courseId).chapters.map(chapter => chapter.id),
      lessons.map(([chapterId]) => chapterId));
    for (const [chapterId, labId] of lessons) {
      if (labId) assertAction(courseId, [labId, '#/experiments/'+labId+'/from/n-'+chapterId]);
      assert.ok(computerKnowledgeIds.has('n-'+chapterId));
    }
    for (let index = 1; index < lessons.length; index += 1) {
      assert.ok(computerGraphEdges.some(edge => edge.type === '前置'
        && edge.from === 'n-' + lessons[index-1][0] && edge.to === 'n-' + lessons[index][0]));
    }
  }
});

test('AI 方向的降维先修接续完整聚类课程，可从图谱、目录和搜索打开实验', async () => {
  const ai = computerModuleById.get('ai');
  const earlier = ai.courseIds.indexOf('data-dimension');
  const later = ai.courseIds.indexOf('data-clustering');
  assert.ok(earlier >= 0 && later > earlier);
  const clustering = computerGraphCourses.find(course => course.id === 'data-clustering');
  assert.deepEqual(clustering.chapters.map(chapter => chapter.id), [
    'clustering-distance', 'clustering-scale', 'clustering-kmeans', 'clustering-validation',
    'clustering-case', 'data-clustering-transfer',
  ]);
  assert.ok(computerGraphEdges.some(edge => edge.from === 'x-clustering-kmeans'
    && edge.to === 'x-clustering-validation' && edge.type === '前置'));
  assert.ok(computerLabIds.has('pca'));
  assert.ok(computerLabIds.has('kmeans'));

  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  try {
    const { view } = await import('../src/core/context.js');
    const { searchPage, syncSearchRoute } = await import('../src/pages/tools.js');
    const { computerGraphPage } = await import('../src/pages/computer-graph.js');
    const { computerRoadmapPage } = await import('../src/pages/computer-path.js');
    const previousView = { ...view };
    try {
      view.computerGraphSelection = 'x-clustering-kmeans';
      const graph = computerGraphPage();
      assert.match(graph, /href="#\/learn\/data-clustering\/clustering-kmeans"/u);
      assert.match(graph, /href="#\/experiments\/kmeans\/from\/x-clustering-kmeans"/u);
      assert.match(computerRoadmapPage('ai'), /href="#\/experiments\/kmeans\/from\/x-clustering-kmeans"/u);

      syncSearchRoute('experiments', encodeURIComponent('聚类'));
      assert.match(searchPage(), /href="#\/experiments\/kmeans"/u);
      const kmeansChapter = clustering.chapters.find(chapter => chapter.id === 'clustering-kmeans');
      syncSearchRoute('study', encodeURIComponent(kmeansChapter.title));
      assert.match(searchPage(), /href="#\/learn\/data-clustering\/clustering-kmeans"/u);
    } finally {
      Object.assign(view, previousView);
    }
  } finally {
    if (previousDocument) Object.defineProperty(globalThis, 'document', previousDocument);
    else delete globalThis.document;
  }
});

test('首次交付贯通基础、代码、实验、浏览器看板、本机服务和独立验收', () => {
  const first = computerLearningPaths.find(path => path.id === 'first-project');
  const advanced = computerLearningPaths.find(path => path.id === 'web-release');
  assert.deepEqual(first.steps.map(step => step.action[1]), [
    '#/computer-studio/typing',
    '#/experiments/studyMinutes/from/k-programming-control',
    '#/learn/cs-data/data-structures',
    '#/computer-studio/project/browser',
    '#/computer-studio/project/service',
    '#/computer-studio/project/service/filter',
  ]);
  assert.ok(first.steps[0].resources.some(([,href]) => href.endsWith('cs-computer-use-files')));
  assert.ok(first.steps[3].resources.some(([,href]) => href === '#/experiments/stateWorkflow/from/k-web-state'));
  const engineering = first.steps.at(-1);
  assert.ok(engineering.resources.some(([,href]) => href === '#/learn/cs-api-delivery/cs-api-delivery-verification'));
  assert.ok(engineering.resources.some(([,href]) => href === '#/learn/cs-engineering/testing-reproduction'));
  assert.ok(first.steps.at(-1).checks.some(item => item.includes('无命中')));
  assert.equal(advanced.steps.find(step => step.id === 'data').action[1], '#/learn/cs-database/database-transaction');
  assert.equal(advanced.steps.find(step => step.id === 'deployment').action[1], '#/learn/cs-api-delivery/cs-api-delivery-release');
  assert.equal(advanced.steps.at(-1).action[1], '#/learn/cs-professional-practice/cs-professional-practice-privacy');
  for (const path of [first, advanced]) {
    for (const step of path.steps) {
      assert.ok(step.title && step.checks.length && step.checks.every(Boolean), path.id + ' ' + step.id);
      for (const action of [step.action, ...(step.resources ?? [])]) assertAction(path.id, action);
    }
  }
});

test('接口契约、服务验收与工程复现通过同一个可交付的实作汇合', () => {
  const route = '#/computer-studio/project/service/filter';
  for (const target of [
    {courseId:'cs-api-delivery', chapterId:'cs-api-delivery-contract'},
    {courseId:'cs-api-delivery', chapterId:'cs-api-delivery-verification'},
    {courseId:'cs-engineering', chapterId:'testing-reproduction'},
  ]) assert.ok(chapter(target).materials.some(({href}) => href === route));
  const verification = computerGraphEdges.find(({from, to}) =>
    from === 'k-testing-reproduction' && to === 'n-cs-api-delivery-verification');
  assert.equal(verification?.type, '应用');
  assert.match(verification.explanation, /返回顺序|响应顺序/u);
});

test('五个科研方向各有专项内容、能打开的实验与可复算的终点任务', () => {
  const finalTaskByPath = {
    'research-algorithms': ['algorithms', 'paired-timing'],
    'research-systems': ['systems-advanced', 'audit-repeatability'],
    'research-graphics': ['graphics', 'raster-coverage-audit'],
    'research-software-reliability': ['engineering', 'first-replay-divergence'],
    'research-ai-data': ['ai', 'audit-repeatability'],
  };
  for (const [pathId, [emphasis, finalTask]] of Object.entries(finalTaskByPath)) {
    const path = computerLearningPaths.find(item => item.id === pathId);
    assert.ok(path?.outcome.includes('提交') || path?.outcome.includes('交付'), pathId);
    assert.ok(path.steps.some(step => step.id === emphasis), pathId);
    assert.equal(path.steps.at(-1).id, 'research', pathId);
    assert.equal(path.steps.at(-1).action[1], '#/code/' + finalTask, pathId);
    assert.ok(path.steps.some(step => step.action?.[1].startsWith('#/experiments/') ||
      step.action?.[1].startsWith('#/algorithm-workbench/')), pathId);

    for (const step of path.steps) {
      if (step.action) assertAction(pathId, step.action);
      for (const resource of step.resources ?? []) assertAction(pathId, resource);
    }
  }
});

test('算法路线从队列、图遍历接到任务依赖、加权选路和背包，算法研究保留同图证据', () => {
  const path = computerLearningPaths.find(item => item.id === 'algorithms');
  assert.equal(path.steps.find(step => step.id === 'discrete').action[1], '#/learn/math-discrete/discrete-graphs');
  const checkpoint = path.steps.find(step => step.id === 'algorithms');
  const actionHrefs = checkpoint.resources.map(([, href]) => href);
  for (const action of checkpoint.resources) assertAction(path.id, action);
  const dispatchSequence = [
    '#/experiments/heap/from/n-cs-trees-4',
    '#/experiments/priorityQueue/from/n-cs-trees-5',
    '#/code/stable-dispatch-queue',
    '#/code/service-queue',
    '#/learn/cs-graphs/cs-graphs-2',
    '#/code/graph-route-bfs',
    '#/learn/cs-graphs/cs-graphs-3',
    '#/computer-visual/traversal/shorter',
    '#/code/graph-route-traversal',
    '#/learn/cs-graphs/cs-graphs-4',
    '#/experiments/dependencyOrder/from/n-cs-graphs-4',
    '#/code/project-dependency-order',
    '#/learn/cs-graphs/cs-graphs-5',
    '#/algorithm-workbench/path',
    '#/experiments/huffmanBuild/from/n-cs-information-coding-huffman-merge',
  ];
  assert.deepEqual(actionHrefs.filter(href => dispatchSequence.includes(href)), dispatchSequence);
  for (const [workbench, code] of Object.entries({
    path: 'campus-route-costs', knapsack: 'knapsack-capacity-limit',
  })) {
    const experimentIndex = actionHrefs.indexOf('#/algorithm-workbench/' + workbench);
    const codeIndex = actionHrefs.indexOf('#/code/' + code);
    assert.ok(experimentIndex >= 0 && codeIndex > experimentIndex, workbench);
  }
  const research = computerLearningPaths.find(item => item.id === 'research-algorithms')
    .steps.find(step => step.id === 'algorithms');
  assert.ok(research.resources.some(([, href]) => href === '#/code/campus-route-costs'));
  assert.match(research.checks.join(' '), /零成本可达、断开终点、并列最优/u);
});

test('硬件和系统目标路线按课程、流水线实验、编程核对组织实作', () => {
  const expected = [
    '#/learn/cs-architecture/cs-architecture-5',
    '#/experiments/pipelineCycle/from/n-cs-architecture-5',
    '#/code/audit-cpu-pipeline',
  ];
  for (const pathId of ['hardware','systems']) {
    const path = computerLearningPaths.find(item => item.id === pathId);
    const step = path.steps.find(item => item.id === 'hardware');
    const resourceHrefs = step.resources.map(([, href]) => href);
    assert.deepEqual(resourceHrefs.filter(href => expected.includes(href)), expected);
    for (const resource of step.resources) assertAction(pathId, resource);
  }
});

test('数学支撑和研究目标从解的分类接到消元实验与原方程残差核对', () => {
  const links = [
    '#/learn/math-numerical-linear/math-numerical-linear-equations-and-residuals',
    '#/learn/math-numerical-linear/math-numerical-linear-pivoted-elimination',
    '#/experiments/gaussianElimination/from/n-math-numerical-linear-pivoted-elimination',
    '#/code/pivot-linear-system',
  ];
  const path = computerLearningPaths.find(item => item.id === 'research');
  const step = path.steps.find(item => item.id === 'linear-algebra');
  assert.equal(step.action[1], '#/learn/math-linear/linear-system');
  assert.deepEqual(step.resources.map(([,href])=>href), links);
  for (const resource of [step.action, ...step.resources]) assertAction(path.id, resource);
  assert.ok(computerModuleById.get('linear-algebra').support.some(item =>
    item.chapterId === 'linear-system' && item.labId === 'gaussianElimination'));
  assert.ok(computerModuleById.get('scientific-computing').support.some(item =>
    item.chapterId === 'math-numerical-linear-pivoted-elimination' && item.labId === 'gaussianElimination'));
});

test('科研目录和目标路线可直接打开新增研究的实验与代码', async () => {
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null };
  try {
    const { computerGoalPage } = await import('../src/pages/computer-goal.js');
    const { computerRoadmapPage } = await import('../src/pages/computer-path.js');
    const roadmap = computerRoadmapPage('research');
    assert.match(roadmap, /data-roadmap-target="research-graphics"/u);
    const goal = computerGoalPage('research-graphics');
    assert.match(goal, /href="#\/experiments\/triangleRaster\/from\/n-cs-graphics-evaluation-sampling-contract"/u);
    assert.match(goal, /href="#\/code\/raster-coverage-audit"/u);
    assert.match(roadmap, /data-roadmap-target="research-software-reliability"/u);
    const reliability = computerGoalPage('research-software-reliability');
    assert.match(reliability, /href="#\/experiments\/stateWorkflow\/from\/n-cs-software-design-workflow-verification"/u);
    assert.match(reliability, /href="#\/code\/replay-pickup-deadline"/u);
    assert.match(reliability, /href="#\/code\/first-replay-divergence"/u);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('CS2023 的十七个知识领域能追溯到已有课程', () => {
  assert.deepEqual(computerKnowledgeAreas.map(area=>area.code), ['AL','AR','AI','DM','FPL','GIT','HCI','MSF','NC','OS','PDC','SEC','SEP','SDF','SE','SPD','SF']);
  for(const area of computerKnowledgeAreas){
    assert.ok(area.label&&area.detail&&area.level);
    assert.ok(area.moduleIds.length&&area.moduleIds.every(id=>computerModuleById.get(id)?.courseIds.length));
  }
});
