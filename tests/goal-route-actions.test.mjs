import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import {
  computerGraphCourses, computerGraphNodes, computerLabIds, computerModuleById, computerProjectIds,
} from '../src/content/computer-roadmap.js';
import { labsForChapter } from '../src/labs/course-labs.js';
import { labDefinitions } from '../src/labs/index.js';
import { computerStudioPage } from '../src/pages/computer-studio.js';
import { traceModes } from '../src/tools/algorithm-workbench.js';
import { traversalScenarios } from '../src/labs/traversal-comparison.js';
import { visualExperimentSeries } from '../src/content/visual-experiment-series.js';
import { goalStepAction, groupGoalStepResources } from '../src/tools/goal-route-actions.js';

const coursesById = new Map(computerGraphCourses.map(course => [course.id, course]));
const nodesById = new Map(computerGraphNodes.map(node => [node.id, node]));
const exercisesById = new Set(codingExercises.map(exercise => exercise.id));
const entry = (kind, label, href) => ({ kind, label, href });

test('手写主动作原样保留，默认入口使用打字或真实课程名称并保留目的地', () => {
  const authored = Object.freeze(['逐帧推演', '#/experiments/studyMinutes/from/k-programming-control']);
  assert.strictEqual(goalStepAction({ action: authored }), authored);
  assert.deepEqual(goalStepAction({}, computerModuleById.get('foundations')),
    ['打开打字训练', '#/computer-studio/typing']);
  assert.deepEqual(goalStepAction({}, computerModuleById.get('programming')),
    ['学习变量、类型与输入', '#/learn/cs-programming/programming-variables']);
  assert.deepEqual(goalStepAction({}, { id: 'legacy', title: '归档课程' }), ['打开归档课程', '#/computer/legacy']);
});

test('快捷入口按类别排列，保留其余资源的原标签、顺序与章节来源', () => {
  const primary = '#/experiments/sqlWorkbench/from/k-database-keys';
  const continuation = '#/experiments/sqlWorkbench/from/k-database-query';
  const resources = [
    ['同一个主入口', primary],
    ['学习查询', '#/learn/cs-database/database-query'],
    ['打开记录服务项目', '#/computer-studio/project/service'],
    ['逐步核对左连接', continuation],
    ['用代码核算结果', '#/code/study-minutes'],
    ['继续练习筛选', '#/code/filtered-study-minutes'],
    ['重复的左连接地址', continuation],
    ['打开打字训练', '#/computer-studio/typing'],
    ['参考原始说明', 'https://example.test/reference'],
  ];
  resources.forEach(Object.freeze);
  Object.freeze(resources);

  assert.deepEqual(groupGoalStepResources(primary, resources), {
    quick: [
      entry('code', '用代码核算结果', '#/code/study-minutes'),
      entry('project', '打开记录服务项目', '#/computer-studio/project/service'),
    ],
    groups: [
      { kind: 'course', label: '课程讲解', entries: [entry('course', '学习查询', '#/learn/cs-database/database-query')] },
      { kind: 'lab', label: '可视化实验', entries: [entry('lab', '逐步核对左连接', continuation)] },
      { kind: 'code', label: '编程练习', entries: [entry('code', '继续练习筛选', '#/code/filtered-study-minutes')] },
      { kind: 'reference', label: '资料与方法', entries: [
        entry('reference', '打开打字训练', '#/computer-studio/typing'),
        entry('reference', '参考原始说明', 'https://example.test/reference'),
      ] },
    ],
  });
  assert.deepEqual(groupGoalStepResources(primary), { quick: [], groups: [] });
});

test('算法、空间和实验设计入口都是实验，工作室打字属于参考资源', () => {
  const links = [
    ['任务看板', '#/computer-studio/project'],
    ['算法工作台', '#/algorithm-workbench'],
    ['用代码汇总', '#/code/study-minutes'],
    ['空间投影', '#/spatial-computing'],
    ['图搜索对照', '#/computer-visual/traversal/shorter'],
    ['设计对照', '#/experiment-design/cs'],
    ['练习打字', '#/computer-studio/typing'],
  ];
  const { quick, groups } = groupGoalStepResources('#/computer-studio/typing', links);
  assert.deepEqual(quick.map(({ kind, href }) => [kind, href]), [
    ['lab', '#/algorithm-workbench'],
    ['code', '#/code/study-minutes'],
    ['project', '#/computer-studio/project'],
  ]);
  assert.deepEqual(groups.map(({ kind, entries }) => [kind, entries.map(({ href }) => href)]), [
    ['lab', ['#/spatial-computing', '#/computer-visual/traversal/shorter', '#/experiment-design/cs']],
  ]);
  const projectPrimary = groupGoalStepResources('#/project/dashboard', links);
  assert.deepEqual(projectPrimary.groups.find(group => group.kind === 'project'), {
    kind: 'project', label: '项目实作', entries: [entry('project', '任务看板', '#/computer-studio/project')],
  });
});

function isRealGoalDestination(href) {
  const [, route, id, suffix, origin] = href.split('/');
  if (route === 'learn') return coursesById.get(id)?.chapters.some(chapter => chapter.id === suffix);
  if (route === 'computer') return computerModuleById.has(id);
  if (route === 'code') return exercisesById.has(id);
  if (route === 'project') return computerProjectIds.has(id);
  if (route === 'algorithm-workbench') return !id || Object.hasOwn(traceModes, id);
  if (route === 'spatial-computing' || route === 'usability-lab' || route === 'analysis') return !id;
  if (route === 'computer-visual' && id === 'traversal') return traversalScenarios.some(scene => scene.id === suffix);
  if (route === 'computer-visual' && id === 'series') return Object.hasOwn(visualExperimentSeries,suffix);
  if (route === 'experiments') {
    if (!computerLabIds.has(id) || !Object.hasOwn(labDefinitions, id)) return false;
    if (!suffix) return true;
    const node = nodesById.get(origin);
    return suffix === 'from' && node && labsForChapter(node.chapterId).includes(id);
  }
  if (route === 'computer-studio') {
    const html = computerStudioPage(id, suffix);
    return html.includes('data-computer-studio="' + id + '"')
      && (!suffix || html.includes('data-studio-track="' + suffix + '"'));
  }
  return false;
}

test('29 条路线的 244 步保留全部已写主动作和配套链接，每个目标都能解析', () => {
  assert.equal(computerLearningPaths.length, 29);
  assert.equal(computerLearningPaths.flatMap(path => path.steps).length, 244);
  for (const path of computerLearningPaths) {
    for (const step of path.steps) {
      const module = computerModuleById.get(step.id);
      const [label, href] = goalStepAction(step, module);
      const location = path.id + '/' + step.id;
      if (step.action) assert.deepEqual([label, href], step.action, location);
      else {
        const originalHref = module.startHref || (module.start
          ? '#/learn/' + module.start.courseId + '/' + module.start.chapterId
          : '#/computer/' + module.id);
        assert.equal(href, originalHref, location);
      }
      const { quick, groups } = groupGoalStepResources(href, step.resources);
      const shown = [...quick, ...groups.flatMap(group => group.entries)].map(link => [link.label, link.href]);
      const authored = step.resources || [];
      assert.deepEqual(new Map(shown.map(([title, link]) => [link, title])),
        new Map(authored.map(([title, link]) => [link, title])), location);
      assert.equal(new Set([href, ...shown.map(([, target]) => target)]).size, shown.length + 1, location);
      for (const [title, target] of [[label, href], ...shown]) {
        assert.ok(title.trim(), location + ' 缺少入口名称');
        assert.ok(isRealGoalDestination(target), location + ' → ' + target);
      }
    }
  }
});
