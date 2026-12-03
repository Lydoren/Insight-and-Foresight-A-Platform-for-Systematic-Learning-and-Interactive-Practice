const courseId = 'cs-trees';
const chapterId = 'cs-trees-hash-tombstones';
const concept = 'n-cs-trees-hash-tombstones';
const title = '哈希索引与线性探测';
const prerequisites = [
  ['cs-trees-6', 'n-cs-trees-6', '先比较索引查询节省的工作和维护索引需要付出的成本。'],
  ['binary-search', 'k-binary-search', '沿候选查找范围观察何时能判定键不存在，再比较散列表的停止条件。'],
  ['cs-program-design-loop-invariants', 'n-cs-program-design-loop-invariants', '用循环不变量核对已经探查的槽，以及删除如何保持查找的正确性。'],
];
const scenario = '用 7 个槽记录快递柜。先登记 2→A1、9→B2、16→C3，再删除 9、查找 16、登记 23→D4，并查找 23。';
const formula = '起始槽 h(k)=((k % m)+m) % m。第 i 次探查访问 (h(k)+i) % m，i 从 0 开始，最多检查 m 个槽。';
const mistake = '删除后直接把槽恢复成从未使用，会让查找过早结束。写入看见删除标记就停，也可能把已有的键登记两次。';

const chapter = {
  id: chapterId,
  title,
  simulation: 'hashIndex',
  concepts: [concept],
  prerequisiteChapters: prerequisites.map(([id]) => id),
  body: [
    '快递柜用取件码查柜号。哈希也称散列，先把键换算成起始槽。不同的键可以有相同的起始槽，遇到冲突要继续比较实际的键。链地址法将同桶记录串起来，线性探测则把记录存在表内，依次检查下一槽，越过表尾后回到槽 0。',
    '槽有三种状态。遇到匹配的键就返回柜号，遇到从未使用的槽就能判定不存在，遇到删除标记则继续查找。原因是每个仍然存在的键，从起始槽走到实际存放位置的过程中，都不会经过从未使用的槽。删除时留下标记，才能保持这条性质。',
    '登记时记住第一个删除标记，并继续寻找相同的键。找到旧键就原位更新。遇到从未使用的槽，或检查完整一圈仍未找到时，才优先复用记下的槽。若没有可用位置，则报告写入失败。一圈至多检查 m 个槽，连续占用和大量删除标记都会增加实际探查次数。',
    '等值查询和范围查询会用到不同的索引。哈希索引可以用完整键定位记录，按键取一段范围还需保留顺序。选择数据库索引时，还要根据查询的选择率与读页成本比较索引和扫描。',
  ],
  formula,
  example: scenario,
  keyPoints: ['探查经过删除标记，在第一个从未使用的槽或走完一圈时结束。', '写入优先更新已有键，确认不存在后才复用第一个删除标记。'],
  depth: {
    scenario,
    steps: [
      '2、9、16 除以 7 的余数都是 2。依次登记时分别落在槽 2、3、4，检查槽数是 1、2、3。',
      '删除 9 要检查槽 2 和 3，在槽 3 留下删除标记。随后查找 16 检查槽 2、3、4，返回 C3，共检查 3 个槽。',
      '登记 23 时记住槽 3。继续检查占用的槽 4，直到槽 5 确认 23 不存在，再把 23 写入槽 3，共检查 4 个槽。',
      '查找 23 从槽 2 开始，在槽 3 找到 D4，共检查 2 个槽。此时三个已登记码都能找到各自的柜号。',
    ],
    mistake,
    transfer: '回到删除 9 后的状态，改为登记 16→D4。先预测检查经过的槽、探查次数和最终写入槽，再用推演台检查是否更新了原记录。',
  },
};

export function appendHashIndexLesson(state) {
  const node = {
    id: concept, label: title, subject: 'cs', courseId, chapterId,
    description: chapter.body.join('\n'), formula, example: scenario, experiment: chapter.simulation,
    prerequisites: prerequisites.map(([, id]) => id),
  };
  return {
    ...state,
    courses: state.courses.map(course => course.id === courseId ? {
      ...course, summary: course.summary + '、' + title,
      chapters: [...course.chapters, chapter], concepts: [...course.concepts, concept],
    } : course),
    knowledge: [...state.knowledge, node],
    edges: [
      ...state.edges,
      ...prerequisites.map(([, from, explanation]) => ({ from, to: concept, type: '前置', explanation })),
      {
        from: concept, to: 'n-cs-db-internals-index-selectivity', type: '关联',
        explanation: '从等值定位进入索引选择，再用查询选择率、范围条件和读页成本检验哪种访问方式更合适。',
      },
    ],
  };
}

export const hashIndexQuestions = [
  {
    id: 'after-delete', label: '越过删除标记',
    prompt: '在示例中删除 9 后查找 16，要检查哪些槽，最后得到什么？',
    choices: ['2、3，找不到', '2、3、4，得到 C3', '4，得到 C3', '2、3、4、5，找不到'],
    answer: 1,
    explanation: '16 的起始槽是 2。槽 2 存着 2，槽 3 有删除标记，要继续到槽 4 才找到 16 和它的柜号 C3。',
    hint: '先算 16 对 7 的余数，再逐槽核对。',
  },
  {
    id: 'overwrite', label: '更新已有记录',
    prompt: '删除 9 后改为登记 16→D4。槽 3 有删除标记，槽 4 还存着 16。最终该怎样写入？',
    choices: ['把 16 写到槽 3，保留槽 4 的记录', '把 16 写到槽 5', '检查 2、3、4 后，更新槽 4', '槽 3 有删除标记，所以报告失败'],
    answer: 2,
    explanation: '经过槽 3 时记住它，但继续探查。在槽 4 找到已有的 16 后更新柜号，共检查 3 个槽。',
    hint: '删除标记允许将来复用，先确认表里是否已有同一个键。',
  },
  {
    id: 'full-cycle', label: '满表终止',
    prompt: '容量为 3，已依次登记 0→A1、3→B2、6→C3。继续登记 9→D4 时会怎样？',
    choices: ['检查 3 个槽后报告写入失败', '检查 1 个槽后替换 0', '检查 2 个槽后替换 3', '一直探查直到空出一个槽'],
    answer: 0,
    explanation: '9 从槽 0 开始，检查 0、1、2 后已经走完一圈。三个槽都被不同的键占用，因此本次写入失败。',
    hint: '槽位到达末尾后回绕，检查总数不能超过容量。',
  },
].map(({ id, label, hint, ...question }) => ({
  ...question,
  id: 'q-' + chapterId + '-' + id, title: label, subject: 'cs', courseId, chapterId, concept,
  hints: [hint], reasoning: [question.explanation], source: '平台原创教学练习',
}));
