import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerKnowledgeIds, computerLabIds, computerModules } from '../src/content/computer-roadmap.js';
import { courses, knowledge, questions } from '../src/content/index.js';
import { labLessons } from '../src/labs/course-labs.js';
import { labDefinitions } from '../src/labs/index.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { knowledgeActions } from '../src/tools/knowledge-actions.js';
import { knowledgeActionPanel } from '../src/components/knowledge-actions.js';
import { computerStudioPage } from '../src/pages/computer-studio.js';

const actions = id => knowledgeActions({id});
const hrefs = entries => entries.map(({href}) => href);

test('直接给出本知识点的课、主实验与代码，重复的实验入口只出现一次', () => {
  const active = actions('k-programming-control');
  assert.deepEqual(active.course,{href:'#/learn/cs-programming/programming-control',label:'条件与循环'});
  assert.deepEqual(hrefs(active.labs),['#/experiments/studyMinutes/from/k-programming-control']);
  assert.deepEqual(hrefs(active.code),['#/code/study-minutes','#/code/filtered-study-minutes']);
  assert.deepEqual(active.chapterLabs,[]);
  assert.deepEqual(active.chapterCode,[]);
  assert.equal(active.practice.href,'#/practice/concept/k-programming-control');

  const binary = actions('k-binary-search');
  assert.deepEqual(hrefs(binary.labs),['#/experiments/binary/from/k-binary-search']);
  assert.deepEqual(hrefs(binary.chapterLabs),['#/experiments/searchBenchmark/from/k-binary-search']);
});

test('代码明确引用的独立实验保留自己的入口和真实关联', () => {
  const weighted = actions('n-cs-graphs-5');
  assert.deepEqual(hrefs(weighted.labs),['#/experiments/routingDijkstra/from/n-cs-graphs-5','#/algorithm-workbench/path']);
  assert.deepEqual(hrefs(actions('n-cs-graphs-2').labs),['#/computer-visual/traversal/shorter']);
  const projection = actions('n-cs-graphics-projection');
  assert.deepEqual(hrefs(projection.labs),['#/spatial-computing']);
  assert.deepEqual(hrefs(projection.chapterLabs),['#/experiments/triangleRaster/from/n-cs-graphics-projection']);
  assert.deepEqual(hrefs(actions('n-cs-sequences-6').labs),['#/experiments/queueFeedback']);
  assert.deepEqual(hrefs(actions('n-cs-research-methods-reproduction').labs),['#/reproduce']);
  assert.deepEqual(hrefs(actions('n-cs-embedded-greenhouse-logger-case').labs),[]);
});

test('计算机范围过滤旧实验，直达旧知识点仍有原实验与实际习题', () => {
  const vector = actions('k-vector-direction');
  assert.equal(computerKnowledgeIds.has('k-vector-direction'),true);
  assert.deepEqual(hrefs(vector.labs),['#/experiments/vector/from/k-vector-direction']);
  assert.ok(![...vector.labs,...vector.chapterLabs].some(item => item.id === 'curveCurvature'));

  const motion = actions('p-motion-velocity');
  assert.equal(computerKnowledgeIds.has('p-motion-velocity'),false);
  assert.deepEqual(hrefs(motion.labs),['#/experiments/motion/from/p-motion-velocity']);
  assert.equal(motion.practice.href,'#/practice/concept/p-motion-velocity');
  assert.deepEqual(knowledgeActions({id:'missing'}),{course:null,labs:[],code:[],labCode:[],studio:[],practice:null,chapterLabs:[],chapterCode:[]});
});

test('知识点可沿当前实验进入匹配的编程实作，保留题目原本的主知识点', () => {
  const examples = [
    ['k-programming-variables', 'studyMinutes', 'study-minutes'],
    ['x-math-discrete-application', 'dependencyOrder', 'project-dependency-order'],
    ['k-algorithms-sort', 'sort', 'stable-work-order'],
    ['x-cs-systems-application', 'scheduler', 'scheduler-log-metrics'],
    ['a-network-dns', 'dnsCache', 'dns-cache-replay'],
    ['n-cs-memory-3', 'virtualMemoryTrace', 'page-fault-counter'],
    ['n-cs-graphics-triangle-rasterization', 'triangleRaster', 'raster-coverage-audit'],
    ['n-cs-graphics-exhibit-visibility-case', 'depthBuffer', 'depth-buffer-replay'],
    ['n-cs-db-internals-read-snapshots', 'transactionReplay', 'snapshot-visible-value'],
    ['n-physics-transmission-lines-pulse-timing', 'cableEcho', 'cable-echo-check'],
    ['n-cs-research-methods-claims', 'searchBenchmark', 'paired-timing'],
    ['n-data-training-reproduction-locked-holdout', 'groupedValidation', 'group-split-audit'],
  ];
  for (const [concept, labId, id] of examples) {
    const task = codingExercises.find(item => item.id === id);
    const { labs, chapterLabs, code, labCode } = actions(concept);
    assert.deepEqual(code, [], concept);
    assert.deepEqual(labCode, [{id,label:task.title,href:'#/code/'+id,labId}], concept);
    const lab = [...labs, ...chapterLabs].find(item => item.id === labId);
    assert.equal(lab.href, '#/experiments/'+labId+'/from/'+concept);
    const owner = task.links.graph.split('/').at(-1);
    assert.notEqual(owner, concept);
    assert.ok(actions(owner).code.some(item => item.id === id));
  }
});

test('五个算法实验对应的知识点均能直达同题编程，排序保留原分治章节的入口', () => {
  for (const [node, exercise] of [
    ['k-binary-search','first-sensor-reading'],
    ['k-algorithms-sort','stable-work-order'],
    ['n-cs-graphs-5','campus-route-costs'],
    ['n-cs-algorithm-design-knapsack-table','knapsack-capacity-limit'],
    ['n-cs-ai-foundations-heuristic-search','astar-reopen'],
  ]) {
    const panel = knowledgeActionPanel(actions(node));
    assert.equal(panel.split('data-knowledge-action="code" href="#/code/' + exercise + '"').length, 2, node);
  }
  assert.deepEqual(hrefs(actions('n-cs-algorithm-design-divide-and-merge').code), ['#/code/stable-work-order']);
});

test('共享实验不自动附上跨阶段、偏题或原本已有的代码', () => {
  for (const id of [
    'k-database-keys', 'k-linear-system', 'k-testing-boundaries', 'n-cs-compilers-1',
    'n-cs-memory-6', 'n-cs-db-internals-index-selectivity', 'n-data-dimension-covariance',
    'k-programming-control', 'k-binary-search', 'n-cs-graphs-2', 'p-motion-velocity',
  ]) {
    assert.deepEqual(actions(id).labCode, [], id);
  }
});

test('图谱用课章现有材料直达打字训练与可运行项目', () => {
  const cases = [
    ['n-cs-computer-use-keyboard', 'training', '#/computer-studio/typing', 'data-studio-typing-input'],
    ['n-cs-compilers-6', 'project', '#/computer-studio/project/compiler', 'data-compiler-project'],
    ['n-cs-embedded-greenhouse-logger-case', 'project', '#/computer-studio/project/sensor', 'data-studio-track="sensor"'],
    ['n-cs-api-delivery-contract', 'project', '#/computer-studio/project/service/filter', 'data-studio-service-filter'],
    ['n-cs-api-delivery-verification', 'project', '#/computer-studio/project/service/filter', 'data-studio-service-filter'],
    ['k-testing-reproduction', 'project', '#/computer-studio/project/service/filter', 'data-studio-service-filter'],
  ];
  for (const [id, kind, href, marker] of cases) {
    const node = knowledge.find(item => item.id === id);
    const chapter = courses.find(course => course.id === node.courseId).chapters.find(item => item.id === node.chapterId);
    const material = chapter.materials.find(item => item.href === href);
    const resolved = actions(id);
    assert.deepEqual(resolved.studio, [{ ...material, kind }], id);
    assert.ok(knowledgeActionPanel(resolved).includes('data-knowledge-action="'+kind+'" href="'+href+'"'), id);
    assert.ok(computerStudioPage(...href.split('/').slice(2)).includes(marker), href);
  }
  assert.deepEqual(actions('n-cs-cli-project-run-module').studio, []);
  assert.deepEqual(actions('a-validation-folds').studio, []);
});

test('图形方向的线代补学可从矩阵实验返回精确的线性变换章', () => {
  const transform = actions('k-linear-transform');
  assert.equal(transform.course.href,'#/learn/math-linear/linear-transform');
  assert.deepEqual(hrefs(transform.labs),['#/experiments/matrix/from/k-linear-transform']);
  assert.ok(!transform.chapterLabs.some(lab => lab.id === 'matrix'));
  const graphics = actions('n-cs-graphics-homogeneous-transforms');
  assert.equal(graphics.labs[0].href,'#/experiments/affine2D/from/n-cs-graphics-homogeneous-transforms');
  assert.ok(graphics.chapterLabs.some(lab => lab.href === '#/experiments/matrix/from/n-cs-graphics-homogeneous-transforms'));
});

test('合并日程区间不会推荐求根实验，数值案例仍能打开二分求根', () => {
  const interval = knowledge.find(node => node.chapterId === 'cs-program-design-interval-case');
  const numerical = knowledge.find(node => node.chapterId === 'numerical-case');
  assert.ok(interval && numerical);
  assert.ok(!labLessons('bisection').some(({chapter}) => chapter.id === interval.chapterId));
  const intervals = knowledgeActions(interval);
  const numbers = knowledgeActions(numerical);
  assert.deepEqual(intervals.labs.map(lab => lab.href), ['#/experiments/intervalMerge/from/' + interval.id]);
  assert.deepEqual(intervals.code.map(task => task.href), ['#/code/device-occupancy-intervals']);
  assert.ok(![...intervals.labs,...intervals.chapterLabs].some(lab => lab.id === 'bisection'));
  assert.ok([...numbers.labs,...numbers.chapterLabs].some(lab => lab.href === '#/experiments/bisection/from/' + numerical.id));
});

test('全部知识点的精准题目、课程资源和实验锚点都可核对', () => {
  const courseById = new Map(courses.map(course => [course.id,course]));
  const nodeById = new Map(knowledge.map(node => [node.id,node]));
  const conceptsWithQuestions = new Set(questions.map(question => question.concept));
  const surfacedCode = new Set();

  for (const node of knowledge) {
    const { id,courseId,chapterId } = node;
    const course = courseById.get(courseId);
    const chapter = course.chapters.find(item => item.id === chapterId);
    const scope = computerKnowledgeIds.has(id) ? 'computer' : 'all';
    const authored = chapterActionLinks(course,chapter,{conceptId:id,scope});
    const resolved = knowledgeActions(node);
    assert.equal(resolved.course.href,'#/learn/' + courseId + '/' + chapterId,id);
    assert.equal(resolved.course.label,chapter.title,id);
    assert.equal(resolved.practice?.href,conceptsWithQuestions.has(id) ? '#/practice/concept/' + id : undefined,id);

    const exact = codingExercises.filter(exercise => exercise.links.graph === '#/map/node/' + id).map(exercise => exercise.id);
    assert.deepEqual(resolved.code.map(({id}) => id),exact,id);
    exact.forEach(codeId => surfacedCode.add(codeId));
    assert.deepEqual(resolved.chapterCode,authored.code.filter(item => !exact.includes(item.id)),id);

    const allLabs = [...resolved.labs,...resolved.chapterLabs];
    const allCode = [...resolved.code,...resolved.chapterCode,...resolved.labCode];
    assert.equal(new Set(allCode.map(item => item.id)).size, allCode.length, id);
    for (const item of resolved.labCode) {
      assert.ok(computerKnowledgeIds.has(id), id);
      const task = codingExercises.find(exercise => exercise.id === item.id);
      assert.equal(item.label, task.title, id);
      assert.equal(item.href, '#/code/' + task.id, id);
      if (id === 'k-algorithms-sort') {
        assert.equal(item.labId,'sort');
        assert.equal(task.links.lab,'#/algorithm-workbench/sort');
      } else assert.equal(task.links.lab.split('/from/')[0], '#/experiments/' + item.labId, id);
      assert.ok(allLabs.some(lab => lab.id === item.labId), id);
      assert.ok(task.cases.length && Object.keys(task.starters).length, id);
    }
    assert.equal(new Set(allLabs.map(({id}) => id)).size,allLabs.length,id);
    assert.ok(authored.labs.every(item => allLabs.some(candidate => candidate.href === item.href)),id);
    for (const lab of allLabs.filter(item => item.href.startsWith('#/experiments/'))) {
      const [,,labId,from,origin] = lab.href.split('/');
      assert.ok(Object.hasOwn(labDefinitions,labId),lab.href);
      if (scope === 'computer') assert.ok(computerLabIds.has(labId),lab.href);
      if (!origin) continue;
      const owner = nodeById.get(origin);
      assert.equal(from,'from',lab.href);
      assert.ok(labLessons(labId).some(({course,chapter}) => course.id === owner?.courseId && chapter.id === owner?.chapterId),lab.href);
    }
  }

  assert.deepEqual(surfacedCode,new Set(codingExercises.map(({id}) => id)));
});

test('课程方向明确声明的补学实验均可回到对应章节', () => {
  for (const {support} of computerModules) {
    for (const {courseId,chapterId,labId} of support) {
      if (!labId) continue;
      const node = knowledge.find(item => item.courseId === courseId && item.chapterId === chapterId);
      assert.ok(node,chapterId);
      assert.ok(knowledgeActions(node).labs.some(({id,href}) => id === labId && href === '#/experiments/' + labId + '/from/' + node.id),chapterId);
    }
  }
});

test('生产图谱恢复每个知识点的公式和完整学习行动', async () => {
  const { graphRuntimeSources } = await import('../scripts/graph-runtime-data.mjs');
  const { sources } = graphRuntimeSources();
  const moduleURL = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  const roadmapURL = moduleURL(sources['src/content/computer-roadmap.js']);
  const questionURL = moduleURL(sources['src/content/index.js']);
  const actionURL = moduleURL(sources['src/tools/knowledge-actions.js']
    .replace('../content/computer-roadmap.js',roadmapURL)
    .replace('../content/index.js',questionURL));
  const { computerGraphNodes: projected } = await import(roadmapURL);
  const { knowledgeActions: projectedActions } = await import(actionURL);
  const sourceNodes = new Map(knowledge.map(node => [node.id,node]));
  const graphNodes = projected.filter(node => computerKnowledgeIds.has(node.id));
  assert.equal(graphNodes.length,computerKnowledgeIds.size);
  assert.equal(graphNodes.length,projected.length);
  for (const node of graphNodes) {
    const source = sourceNodes.get(node.id);
    assert.equal(node.formula,source.formula,node.id);
    assert.deepEqual(projectedActions({id:node.id}),knowledgeActions(source),node.id);
  }
});
