import { check, example, links, starters } from './coding-exercise-definition.js';

const push = (id, priority) => ({ type: 'push', id, priority });
const pop = () => ({ type: 'pop' });
const state = (heap, returned = null) => ({ returned, heap });
const input = (operations, observed) => ({ operations, observed });
const mismatch = (step, reason) => ({ step, reason });

export const priorityQueueAudit = {
  id: 'priority-queue-audit',
  title: '找出优先队列的第一个失效操作',
  level: 'algorithms',
  summary: '重放同一组派单操作，用列表验证候选返回值，再检查剩余成员和堆的父子顺序。',
  task: '工单派发器换成堆实现后，团队需要逐步验收。编写一个检查函数，返回候选日志中第一个不满足约定的操作。',
  input: '对象含等长数组 operations 和 observed。操作为 {type:"push", id, priority} 或 {type:"pop"}。每份观察为 {returned, heap}，表示本次返回值和操作完成后的堆数组。堆数组只列任务编号。',
  output: '返回 null 代表全部通过。有错误时返回 {step, reason}。step 从 1 数起。reason 为 result（返回值）、membership（成员）或 heap-order（堆序）。',
  constraints: [
    '初始队列为空，包含 0～18 项操作，同时最多七个任务。编号由大写字母开头，可跟最多两个大写字母或数字。活跃编号唯一。一个任务出队后，其编号可以再次入队。',
    '优先级为 −99 到 99 的整数。数字较小的任务先取出，同优先级用本次的入队顺序。入队与空队列取出时，期望 returned 为 null。',
    '每次更新参照状态后，先核对 returned。再核对候选堆是否恰好包含所有仍等待的编号且每个只出现一次。最后核对每个父节点是否早于子节点处理。',
    '堆下标从 0 起，子节点 i 的父节点下标为 floor((i−1)/2)。不要求兄弟节点排序。',
  ],
  pseudocode: [
    '先建立一份普通列表。对每次入队记下它的本次顺序，取出时从列表中挑最先处理的任务。',
    '核对当前返回值后，按任务编号核对候选成员。观察中的未知或重复编号都应报错。',
    '用参照列表里的优先级和次序比较候选父子。发现问题立即返回对应步骤，全部通过返回 null。',
  ],
  hints: [
    '入队步骤的返回值也要检查。输出符合预期时，堆仍可能漏掉等待任务。',
    '兄弟节点可以互换。检查父子关系和成员即可，避免按参照列表的位置对比。',
    '编号复用时以本次入队步骤作为序号。较早使用同一编号的任务已经不在等待列表。',
  ],
  links: links('cs-structure-verification', 'cs-structure-verification-check-heap-steps', 'n-cs-structure-verification-check-heap-steps', {
    lab: '#/experiments/priorityQueue/from/n-cs-structure-verification-check-heap-steps',
  }),
  starters: starters('const { operations, observed } = input;',
    'operations, observed = input["operations"], input["observed"]'),
  cases: [
    example('同一组成员允许另一份合法堆布局',
      input([push('A',3),push('B',1),push('C',2),pop()],
        [state(['A']),state(['B','A']),state(['B','C','A']),state(['C','A'],'B')]), null),
    example('同优先级却让后入队的任务先返回',
      input([push('A',4),push('B',4),pop()],
        [state(['A']),state(['A','B']),state(['A'],'B')]), mismatch(3,'result')),
    check('取出结果正确但遗漏下沉',
      input([push('A',1),push('B',2),push('C',3),pop()],
        [state(['A']),state(['A','B']),state(['A','B','C']),state(['C','B'],'A')]), mismatch(4,'heap-order')),
    check('重复编号挤掉一个等待任务',
      input([push('A',9),push('B',8)], [state(['A']),state(['B','B'])]), mismatch(2,'membership')),
    check('编号出队后可再次使用且重新记到达顺序',
      input([pop(),push('A',-2),pop(),push('B',0),push('A',0),pop(),pop(),pop()],
        [state([]),state(['A']),state([],'A'),state(['B']),state(['B','A']),state(['A'],'B'),state([],'A'),state([])]), null),
    check('有序父子允许两个兄弟保持原存储位置',
      input([push('A',3),push('B',1),push('C',2)], [state(['A']),state(['B','A']),state(['B','A','C'])]), null),
    check('已返回任务仍留在候选的数组里',
      input([push('A',0),pop()], [state(['A']),state(['A'],'A')]), mismatch(2,'membership')),
    check('返回值在成员与堆序之前检查',
      input([push('A',4)], [state(['B'],'B')]), mismatch(1,'result')),
    check('没有操作时没有失败', input([], []), null),
  ],
};
