import assert from 'node:assert/strict';
import test from 'node:test';
import { computerGraphCourses, computerLabIds } from '../src/content/computer-roadmap.js';
import { courses, knowledge, questions } from '../src/content/index.js';
import { labLessons, labsForChapter } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { computerConceptFocus } from '../src/tools/computer-concept-graph.js';
import { nearClipPresets, nearClipResult } from '../src/tools/near-clipping.js';
import { boundedBufferFrames, boundedBufferPresets } from '../src/tools/bounded-buffer.js';

function findChapter(courseId, chapterId) {
  const course = courses.find(item => item.id === courseId);
  return [course, course.chapters.find(item => item.id === chapterId)];
}

test('章内关联实验与代码按课程和章节生成精确入口', () => {
  const cli = findChapter('cs-cli-project', 'cs-cli-project-read-json');
  const links = chapterActionLinks(...cli, { scope: 'computer' });
  assert.deepEqual(links.labs.map(item => item.href), [
    '#/experiments/textBytes/from/n-cs-cli-project-read-json',
  ]);
  assert.deepEqual(links.code.map(item => item.href), ['#/code/valid-study-records']);

  const web = findChapter('cs-web', 'web-state');
  assert.equal(web[1].simulation, undefined);
  const [workflow] = chapterActionLinks(...web, { conceptId: 'k-testing-cases' }).labs;
  assert.equal(workflow.href, '#/experiments/stateWorkflow/from/k-web-state');

  assert.deepEqual(chapterActionLinks(undefined, undefined), { labs: [], code: [] });
});

test('报告保存从持久化课开实验和代码，日志恢复课仍优先打开原实验', () => {
  const courseId = 'cs-file-systems';
  const [course, chapter] = findChapter(courseId, 'cs-file-systems-cache-and-flush');
  const concept = 'n-cs-file-systems-cache-and-flush';
  const actions = chapterActionLinks(course, chapter, { scope: 'computer' });
  assert.equal(actions.labs[0].href, '#/experiments/reportSave/from/' + concept);
  assert.equal(actions.code[0].href, '#/code/report-save-recovery');
  assert.ok(chapter.depth.steps.some(step => /第 4 步重命名后.*旧版和新版.*第 5 步成功同步目录.*第 6 步才返回成功/u.test(step)));
  assert.ok(course.materials.some(item => item.url === 'https://man7.org/linux/man-pages/man2/fsync.2.html'));
  const journal = chapterActionLinks(...findChapter(courseId, 'cs-file-systems-journal-replay'), { scope: 'computer' });
  assert.deepEqual(journal.labs.map(item => item.id), ['journalingRecovery', 'reportSave']);
  const benchmark = chapterActionLinks(...findChapter(courseId, 'cs-file-systems-storage-benchmark'), { scope: 'computer' });
  assert.equal(benchmark.labs[0].href, '#/experiments/reportSave/from/n-cs-file-systems-storage-benchmark');
});

test('近面裁剪承接相机投影和线段插值，并连接光栅化及采样研究', () => {
  const chapterId = 'cs-graphics-near-clipping';
  const [course, chapter] = findChapter('cs-graphics', chapterId);
  const focus = computerConceptFocus('n-' + chapterId);
  const actions = chapterActionLinks(course, chapter, { scope: 'computer' });
  assert.equal(actions.labs[0].href, '#/experiments/nearClipping/from/n-' + chapterId);
  assert.equal(actions.code[0].href, '#/code/near-plane-clip');
  assert.match(chapter.depth.steps.join(' '), /I=\(−1\.6,−2,2\).*J=\(−2\.75,−0\.5,2\)/u);
  assert.match(chapter.depth.steps.join(' '), /输出 I、B、C、J.*\(I,B,C\).*\(I,C,J\)/u);
  const [straddle] = nearClipPresets;
  const { vertices, triangles } = nearClipResult(straddle.input);
  assert.deepEqual(vertices, [[-1600,-2000,2000], [4000,-2000,6000], [-2000,4000,5000], [-2750,-500,2000]]);
  assert.deepEqual(triangles, [[0,1,2], [0,2,3]]);
  assert.deepEqual(focus.prerequisites.map(({ node }) => node.id), ['n-cs-graphics-projection', 'k-vector-direction']);
  assert.ok(focus.successors.some(({ node }) => node.id === 'n-cs-graphics-triangle-rasterization'));
  assert.ok(focus.related.some(({ node, edge }) => node.id === 'n-cs-graphics-evaluation-sampling-contract' && edge.type === '应用'));
  const [, vector] = findChapter('math-geometry', 'vector-direction');
  assert.ok(vector.body.some(paragraph => paragraph.includes('P+t(Q−P)')));
});

test('流水线的课程、性能补学和缓存图谱使用精确章节入口', () => {
  const courseId = 'cs-architecture';
  const chapterId = 'cs-architecture-5';
  const [course, chapter] = findChapter(courseId, chapterId);
  const focus = computerConceptFocus('n-' + chapterId);
  assert.equal(chapter.simulation, 'pipelineCycle');
  assert.ok(chapter.body.some(paragraph => /第 9 拍和第 12 拍/u.test(paragraph)));
  assert.equal(focus.node.experiment, 'pipelineCycle');
  assert.ok(focus.related.some(({ node, edge }) => node.id === 'n-cs-memory-4' && edge.type === '应用'));
  const actions = chapterActionLinks(course, chapter, { scope: 'computer' });
  assert.equal(actions.labs[0].href, '#/experiments/pipelineCycle/from/n-' + chapterId);
  assert.equal(actions.code[0].href, '#/code/audit-cpu-pipeline');
  assert.deepEqual(labLessons('pipelineCycle').map(({ chapter }) => chapter.id), [chapterId, 'cs-architecture-6']);
  const performance = chapterActionLinks(...findChapter(courseId, 'cs-architecture-6'), { scope: 'computer' });
  assert.ok(performance.labs.some(item => item.href === '#/experiments/pipelineCycle/from/n-cs-architecture-6'));
});

test('条件等待从死锁、线程状态及队列补学，串到消息因果及系统科研', () => {
  const courseId = 'cs-concurrent';
  const chapterId = 'cs-concurrent-bounded-buffer';
  const [course, chapter] = findChapter(courseId, chapterId);
  const chapterIndex = course.chapters.indexOf(chapter);
  const chapterLinks = chapterActionLinks(course, chapter, { scope:'computer' });
  assert.deepEqual(course.chapters.slice(chapterIndex - 1, chapterIndex + 2).map(({id}) => id), [
    'cs-concurrent-locks-deadlock', chapterId, 'cs-concurrent-message-causality',
  ]);
  assert.deepEqual(chapterLinks.labs.map(({href}) => href), ['#/experiments/boundedBuffer/from/n-' + chapterId]);
  assert.equal(chapterLinks.code[0].href,'#/code/bounded-buffer-wakeup');
  const focus = computerConceptFocus('n-' + chapterId);
  assert.deepEqual(focus.prerequisites.map(({ node }) => node.id), [
    'n-cs-concurrent-locks-deadlock', 'n-cs-os-process-thread-states', 'n-cs-sequences-6',
  ]);
  assert.ok(focus.successors.some(({ node }) => node.id === 'n-cs-concurrent-message-causality'));
  assert.ok(focus.related.some(({ node, edge }) => node.id === 'n-cs-network-performance-fifo-capacity' && edge.type === '关联'));
  const [lockLab, bufferLab] = chapterActionLinks(...findChapter(courseId,'cs-concurrent-locks-deadlock'),{ scope:'computer' }).labs;
  assert.equal(lockLab.id,'deadlockBench');
  assert.equal(bufferLab.href,'#/experiments/boundedBuffer/from/n-cs-concurrent-locks-deadlock');
  assert.match(chapter.depth.steps.join(' '), /广播这一帧 P 仍持锁.*B 第 11 步重新持锁.*第 12 步.*从空队列取出.*队列.*\[8\]/u);
  for (const [id, notifyOwner, waitingActor, finalBuffer] of [
    ['empty', 2, 1, []], ['full', 0, 3, [8]],
  ]) {
    const { input } = boundedBufferPresets.find(item => item.id === id);
    const checked = boundedBufferFrames(input);
    const unchecked = boundedBufferFrames({...input, mode:'if'});
    assert.equal(checked[6].result.owner, notifyOwner);
    assert.equal(checked[11].result.owner, waitingActor);
    assert.equal(checked[12].event.type, 'again');
    assert.deepEqual(checked[12].result.buffer, finalBuffer);
    assert.deepEqual(unchecked[12].result.faults, [[12,waitingActor]]);
    assert.deepEqual(unchecked[12].result.buffer, finalBuffer);
  }
  const answers = questions.filter(({id}) => id.startsWith('q-core-' + chapterId + '-'))
    .map(({ choices, answer }) => choices[answer]);
  assert.deepEqual(answers, ['0','准备竞争同一把互斥锁','继续等待非空','Q 继续等待空位，队列仍为 [8]']);
});

test('直接消元从方程组基础和残差章可达，并保留两种迭代实验', () => {
  const courseId = 'math-numerical-linear';
  const main = 'math-numerical-linear-pivoted-elimination';
  const residual = 'math-numerical-linear-equations-and-residuals';
  const [course, chapter] = findChapter(courseId, main);
  assert.equal(chapter.simulation, 'gaussianElimination');
  assert.ok(chapter.depth.steps.some(step => /\(0, −0\.01\).*\(0\.0001, 0\)/u.test(step)));
  assert.match(chapter.depth.transfer, /0=0.*0=1/u);
  assert.ok(chapter.body.some(paragraph => /Ax̂−b.*b−Ax̂.*符号相反/u.test(paragraph)));
  const focus = computerConceptFocus('n-' + main);
  assert.ok(focus.prerequisites.some(({ node }) => node.id === 'n-' + residual));
  assert.ok(focus.related.some(({ node, edge }) => node.id === 'n-math-numerical-linear-temperature-model-verification'
    && edge.type === '应用'));
  assert.deepEqual(labLessons('gaussianElimination').map(({ chapter }) => chapter.id), [main, 'linear-system', residual]);
  const primary = chapterActionLinks(course, chapter, { scope: 'computer' });
  assert.equal(primary.code[0].href, '#/code/pivot-linear-system');
  assert.equal(primary.labs[0].href, '#/experiments/gaussianElimination/from/n-' + main);
  const base = chapterActionLinks(...findChapter('math-linear', 'linear-system'), { scope: 'computer' });
  assert.ok(base.labs.some(item => item.href === '#/experiments/gaussianElimination/from/k-linear-system'));
  const comparison = chapterActionLinks(...findChapter(courseId, residual), { scope: 'computer' });
  assert.ok(comparison.labs.some(item => item.href === '#/experiments/gaussianElimination/from/n-' + residual));
  assert.equal(findChapter(courseId, 'math-numerical-linear-jacobi-iteration')[1].simulation, 'iterativeLinear');
  assert.equal(findChapter(courseId, 'math-numerical-linear-sequential-and-sparse-updates')[1].simulation, 'conjugateGradient');
});

test('任务依赖实验串联离散数学、拓扑排序和代码，并与最小生成森林区分', () => {
  const discrete = 'math-discrete-application';
  const topology = 'cs-graphs-4';
  assert.deepEqual(labLessons('dependencyOrder').map(({ chapter }) => chapter.id), [topology, discrete]);
  const prerequisiteId = 'x-' + discrete;
  assert.ok(computerConceptFocus('n-' + topology).prerequisites.some(({ node }) => node.id === prerequisiteId));
  assert.ok(computerConceptFocus(prerequisiteId).prerequisites.some(({ node }) => node.id === 'k-discrete-graphs'));
  const lesson = findChapter('cs-graphs', topology);
  assert.equal(lesson[1].simulation, 'dependencyOrder');
  const { labs, code } = chapterActionLinks(...lesson, { scope: 'computer' });
  assert.deepEqual(labs.map(item => item.href), ['#/experiments/dependencyOrder/from/n-' + topology]);
  assert.ok(code.some(item => item.href === '#/code/project-dependency-order'));
  const mathActions = chapterActionLinks(...findChapter('math-discrete', discrete), { scope: 'computer' });
  assert.equal(mathActions.labs[0].href, '#/experiments/dependencyOrder/from/' + prerequisiteId);
  assert.ok(labsForChapter('cs-graphs-6').includes('kruskalForest'));
});

test('终端主章可内嵌练习，路径课可从自己的知识点打开同一实验', () => {
  const courseId = 'cs-computer-use';
  const [course, terminal] = findChapter(courseId, 'cs-computer-use-terminal');
  assert.equal(terminal.simulation, 'terminalFiles');
  assert.equal(chapterActionLinks(course, terminal, { scope:'computer' }).labs[0].href,
    '#/experiments/terminalFiles/from/n-cs-computer-use-terminal');
  assert.deepEqual(labLessons('terminalFiles').map(({chapter}) => chapter.id),
    ['cs-computer-use-terminal', 'cs-first-records-open-tsv', 'cs-computer-use-paths']);
  const paths = chapterActionLinks(...findChapter(courseId, 'cs-computer-use-paths'), { scope:'computer' });
  assert.equal(paths.labs[0].href, '#/experiments/terminalFiles/from/n-cs-computer-use-paths');
  assert.ok(terminal.depth.steps.some(step => /study\.json.*40 分钟/u.test(step)));
});

test('第一段程序推演从基础课和循环不变量章返回各自课程', () => {
  const chapters = ['programming-control', 'programming-variables', 'programming-functions', 'programming-errors'];
  const invariant = 'cs-program-design-loop-invariants';
  assert.deepEqual(labLessons('studyMinutes').map(({ chapter }) => chapter.id),
    [chapters[0], 'cs-first-records-report-accepted', invariant, ...chapters.slice(1)]);
  const invariantActions = chapterActionLinks(...findChapter('cs-program-design', invariant), {scope:'computer'});
  assert.deepEqual(invariantActions.labs.map(item => item.href), ['#/experiments/studyMinutes/from/n-' + invariant]);
  for (const id of chapters) {
    const [course, chapter] = findChapter('cs-programming', id);
    const { labs, code } = chapterActionLinks(course, chapter, { scope: 'computer' });
    assert.deepEqual(labs.map(item => item.href), ['#/experiments/studyMinutes/from/k-' + id]);
    const primary = id === 'programming-control';
    assert.equal(chapter.simulation, primary ? 'studyMinutes' : undefined);
    assert.deepEqual(code.map(item => item.href), primary ? ['#/code/study-minutes', '#/code/filtered-study-minutes'] : []);
  }
});

test('图谱范围内的每个实验入口都有对应章节，课内实验优先', () => {
  const nodes = new Map(knowledge.map(node => [node.id, node]));
  for (const course of computerGraphCourses) {
    for (const chapter of course.chapters) {
      const { labs } = chapterActionLinks(course, chapter, { scope: 'computer' });
      const expected = new Set(labsForChapter(chapter.id).filter(id => computerLabIds.has(id)));
      if (chapter.id === 'cs-hci-evaluation-paired-retest') expected.add('usability-lab');
      assert.deepEqual(new Set(labs.map(lab => lab.id)), expected);
      if (computerLabIds.has(chapter.simulation)) assert.equal(labs[0].id, chapter.simulation);
      for (const lab of labs) {
        if (lab.id === 'usability-lab') {
          assert.equal(lab.href, '#/usability-lab');
          assert.equal(chapter.id, 'cs-hci-evaluation-paired-retest');
          continue;
        }
        const [,, id, from, concept] = lab.href.split('/');
        assert.equal(id, lab.id);
        assert.equal(from, 'from');
        assert.equal(nodes.get(concept)?.courseId, course.id);
        assert.equal(nodes.get(concept)?.chapterId, chapter.id);
        assert.ok(labLessons(id).some(owner => owner.course.id === course.id && owner.chapter.id === chapter.id));
      }
    }
  }
});

test('SQLite 实作回到精确查询章和索引章，原事务与读页实验仍在', () => {
  const query = findChapter('cs-database', 'database-query');
  const transaction = findChapter('cs-database', 'database-transaction');
  const index = findChapter('cs-db-internals', 'cs-db-internals-index-selectivity');
  assert.equal(query[1].simulation, 'sqlWorkbench');
  assert.equal(chapterActionLinks(...query).labs[0].href, '#/experiments/sqlWorkbench/from/k-database-query');
  assert.ok(chapterActionLinks(...transaction).labs.some(lab => lab.href === '#/experiments/transactionReplay/from/k-database-transaction'));
  assert.equal(chapterActionLinks(...index).labs[0].href, '#/experiments/queryPlan/from/n-cs-db-internals-index-selectivity');
  assert.ok(chapterActionLinks(...index).labs.some(lab => lab.href === '#/experiments/sqlWorkbench/from/n-cs-db-internals-index-selectivity'));
});

test('堆的上浮先练插入，再进入优先队列核对同级顺序与下沉', () => {
  const insertion = findChapter('cs-trees', 'cs-trees-4');
  const dispatch = findChapter('cs-trees', 'cs-trees-5');
  assert.equal(insertion[1].simulation, 'heap');
  assert.equal(dispatch[1].simulation, 'priorityQueue');
  assert.deepEqual(labLessons('priorityQueue').map(({ chapter }) => chapter.id),
    ['cs-trees-5', 'cs-structure-verification-queue-reference', 'cs-structure-verification-check-heap-steps', 'cs-trees-4']);
  const first = chapterActionLinks(...insertion, { scope: 'computer' });
  assert.equal(first.labs[0].href, '#/experiments/heap/from/n-cs-trees-4');
  assert.ok(first.labs.some(lab => lab.href === '#/experiments/priorityQueue/from/n-cs-trees-4'));
  const second = chapterActionLinks(...dispatch, { scope: 'computer' });
  assert.equal(second.labs[0].href, '#/experiments/priorityQueue/from/n-cs-trees-5');
  assert.ok(second.labs.some(lab => lab.href === '#/experiments/huffmanBuild/from/n-cs-trees-5'));
  assert.ok(second.code.some(item => item.href === '#/code/stable-dispatch-queue'));
});

test('图搜索入门、带权选路和进阶验收都能打开同一选路工作台', async () => {
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  try {
    const { lesson } = await import('../src/pages/learning.js');
    const expectedBridge = '#/algorithm-workbench/path';
    const chapters = ['cs-graphs-2', 'cs-graphs-5', 'cs-graph-algorithms-route-network-audit'];
    for (const chapter of chapters) {
      const course = chapter.startsWith('cs-graphs-') ? 'cs-graphs' : 'cs-graph-algorithms';
      assert.ok(lesson(course, chapter, { recordVisit: false }).includes('href="' + expectedBridge + '"'), chapter);
    }
    const weighted = lesson('cs-graphs', 'cs-graphs-5', { recordVisit: false });
    assert.match(weighted, /href="#\/code\/campus-route-costs"/u);
    assert.match(weighted, /两条道路，沿 A→B→E 的成本为 15。最低成本为 7/u);
    const advanced = lesson('cs-algorithm-design', 'cs-algorithm-design-rolling-capacity', { recordVisit: false });
    assert.match(advanced, /href="#\/algorithm-workbench\/knapsack"/u);
    assert.match(advanced, /href="#\/code\/knapsack-capacity-limit"/u);
  } finally {
    if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument);
    else delete globalThis.document;
  }
});

test('图谱工作台与完整知识点都呈现同一章的可运行入口', async () => {
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  try {
    const { view } = await import('../src/core/context.js');
    const { computerGraphPage } = await import('../src/pages/computer-graph.js');
    const { graph } = await import('../src/pages/knowledge.js');
    const { labs } = await import('../src/pages/experiments.js');
    view.computerGraphSelection = 'n-cs-cli-project-read-json';
    view.graphNode = 'n-cs-cli-project-read-json';
    for (const markup of [computerGraphPage(), graph()]) {
      assert.ok(markup.includes('href="#/experiments/textBytes/from/n-cs-cli-project-read-json"'));
      assert.ok(markup.includes('href="#/code/valid-study-records"'));
      assert.ok(!markup.includes('href="#/code/study-minutes"'));
    }
    view.lab = 'textBytes';
    assert.match(labs('n-cs-cli-project-read-json'),
      /class="exp-return-lesson text-link" href="#\/learn\/cs-cli-project\/cs-cli-project-read-json"/u);
  } finally {
    if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument);
    else delete globalThis.document;
  }
});

test('数据库课参考资料打开官方文档，本机项目仍提供 ZIP 下载', async () => {
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  try {
    const { lesson } = await import('../src/pages/learning.js');
    const database = lesson('cs-db-internals', 'cs-db-internals-index-selectivity');
    assert.match(database, /href="https:\/\/www\.sqlite\.org\/eqp\.html" target="_blank" rel="noopener noreferrer"/u);
    assert.match(database, /href="https:\/\/www\.postgresql\.org\/docs\/19\/transaction-iso\.html" target="_blank" rel="noopener noreferrer"/u);
    assert.doesNotMatch(database, /href="" download/u);
    const api = lesson('cs-api-delivery', 'cs-api-delivery-contract');
    assert.match(api, /href="assets\/studio-study-service\.zip" download/u);
  } finally {
    if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument);
    else delete globalThis.document;
  }
});

test('键盘课直达打字，条件与循环课有推演和两道代码题', async () => {
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  try {
    const { lesson } = await import('../src/pages/learning.js');
    const keyboard = lesson('cs-computer-use', 'cs-computer-use-keyboard');
    const navigation = keyboard.match(/<nav class="lesson-jumps"[^>]*>([\s\S]*?)<\/nav>/u)?.[1];
    assert.match(navigation, /href="#\/computer-studio\/typing">打开打字训练/u);

    const control = lesson('cs-programming', 'programming-control');
    assert.match(control, /data-lesson-jump="lesson-demonstration"/u);
    assert.match(control, /0 → 15 → 15 → 40/u);
    assert.match(control, /最低用时为 25 时，只有第三项 25 分钟达标，返回 25/u);
    assert.match(control, /href="#\/experiments\/studyMinutes\/from\/k-programming-control"/u);
    assert.match(control, /href="#\/code\/study-minutes"/u);
    assert.match(control, /href="#\/code\/filtered-study-minutes"/u);
    const functions = lesson('cs-programming', 'programming-functions');
    assert.match(functions, /href="#\/learn\/cs-cli-project\/cs-cli-project-run-module">运行本地学习记录统计器/u);
  } finally {
    if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument);
    else delete globalThis.document;
  }
});
