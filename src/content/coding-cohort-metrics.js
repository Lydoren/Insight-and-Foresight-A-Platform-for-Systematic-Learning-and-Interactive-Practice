import { check, example, links, starters } from './coding-exercise-definition.js';
import { cohortSample } from './cohort-metrics-course.js';

const learner = (id, joined, status) => ({ id, joined, status });
const membership = (id, group) => ({ id, group });
const input = (start, end, learners, memberships = []) => ({ window: { start, end }, learners, memberships });
const count = ([eligible, known, done]) => ({ eligible, known, done });
const zero = [0, 0, 0];
const output = (overall = zero, web = zero, data = zero, unassigned = zero, overlap = zero) => ({
  overall: count(overall),
  groups: [
    { group: 'web', ...count(web) },
    { group: 'data', ...count(data) },
    { group: 'unassigned', ...count(unassigned) },
  ],
  overlap: count(overlap),
});

export const reconcileCohortGroups = {
  id: 'reconcile-cohort-groups',
  title: '复算看板的分组人数与总体',
  level: 'algorithms',
  summary: '按入组日固定名单，对每人每组去重，再独立核对总体、交集和结果未知。',
  task: '学习看板支持同时参加网页与数据两个方向。写一个报表函数，核对分组和总体人数，使重复标签、缺失结果或窗口边界都不会悄悄改变比例的分母。',
  input: '对象包含 window 的 start、end，learners 的 {id, joined, status} 列表，以及 memberships 的 {id, group} 配对列表。joined 为入组日，status 取 done、open 或 null。group 为 web 或 data。',
  output: '返回 {overall, groups, overlap}。overall 和 overlap 包含 eligible、known、done 三个整数。groups 按 web、data、unassigned 顺序返回，包含 group 和相同的三个计数。',
  constraints: [
    '最多 100 名学习者与 400 条标签配对。joined 为 0 至 366 的整数，start 和 end 为 0 至 367 的整数，start 不大于 end。只统计 start ≤ joined < end 的学习者。',
    'learners 中每个 id 唯一，状态来自同一固定快照。open 是已有结果且未完成，null 表示结果未知。eligible 含全部入组者，known 只含状态明确者，done 只含已完成人。',
    '同一 id 和 group 的重复配对只计一次。找不到在期内学习者的配对不参与。某人同时有 web 和 data 则进入两个分组，同时进入 overlap 一次。',
    '没有有效标签的人进入 unassigned。总体每个入组者只计一次。即使名单或分组为空，也返回相应的三个零计数。',
  ],
  pseudocode: [
    '按照日期筛出名单，用编号记下每人在当前快照的状态。',
    '为名单中的人收集唯一标签。从每个人出发分别累计总体、所属分组与碰到两个标签时的交集。',
    '核对每个计量，网页、数据、未分组的和应等于总体加交集。',
  ],
  hints: [
    '名单独立于标签发现。忘记从名单的每个人出发，会漏掉没有标签的人。',
    '状态为 open 也进入 known，状态为 null 仍进入 eligible。返回整数，让显示端按分母决定是否能报告比例。',
  ],
  links: links('data-cohort-metrics', 'data-cohort-metrics-reconcile-and-deliver', 'n-data-cohort-metrics-reconcile-and-deliver', {
    lab: '#/experiments/sqlWorkbench/from/n-data-cohort-metrics-reconcile-and-deliver',
    project: '#/project/dashboard',
  }),
  starters: starters('const { window, learners, memberships } = input;',
    'window, learners, memberships = (input[k] for k in ("window", "learners", "memberships"))'),
  cases: [
    example('重复网页标签、同时参加两组与一人未分组',
      cohortSample, output([4,3,2], [2,2,1], [2,1,1], [1,1,1], [1,1,1])),
    example('只选一日，已知未完成与未知不混用',
      input(4,5,[learner('B',4,'open'),learner('H',4,null),learner('L',5,'done'),learner('F',3,'done')],
        [membership('L','web'),membership('H','data'),membership('B','web'),membership('B','data'),membership('B','data')]),
      output([2,1,0], [1,1,0], [2,1,0], zero, [1,1,0])),
    check('开始和结束相同，名单及分组为空',
      input(6,6,[learner('D',6,'done')],[membership('D','web')]), output()),
    check('无标签的人全部保留在未分组',
      input(2,5,[learner('N',2,null),learner('K',4,'done')]),
      output([2,1,1], zero, zero, [2,1,1])),
    check('交集可以有成员而没有任何已知结果',
      input(1,9,[learner('M',1,null)],[membership('M','data'),membership('M','web'),membership('M','web')]),
      output([1,0,0], [1,0,0], [1,0,0], zero, [1,0,0])),
    check('孤立的标签配对不生成学习者',
      input(0,1,[],[membership('X','web'),membership('X','data')]), output()),
    check('只有数据组时保留网页组零计数',
      input(0,3,[learner('学-04',2,'done'),learner('学-05',3,'open')],
        [membership('学-04','data'),membership('学-05','web')]),
      output([1,1,1], zero, [1,1,1])),
    check('重新排序并重复标签不改变结果',
      { ...cohortSample, learners: [...cohortSample.learners].reverse(),
        memberships: [...cohortSample.memberships].reverse().concat(cohortSample.memberships) },
      output([4,3,2], [2,2,1], [2,1,1], [1,1,1], [1,1,1])),
    check('窗口可包含允许的最后一天',
      input(366,367,[learner('R',366,'open'),learner('Q',365,'done')],[membership('R','web')]),
      output([1,1,0], [1,1,0])),
  ],
};
