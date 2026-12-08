const question = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint });

const learners = [
  ['A',3,'done'], ['B',4,'open'], ['C',5,null], ['D',6,'done'], ['E',7,'done'], ['Z',2,'open'],
];
const memberships = [
  ['A','web'], ['A','web'], ['A','data'], ['B','web'], ['C','data'], ['E','web'], ['Z','data'], ['X','data'],
];
export const cohortSample = {
  window: { start: 3, end: 7 },
  learners: learners.map(([id, joined, status]) => ({ id, joined, status })),
  memberships: memberships.map(([id, group]) => ({ id, group })),
};

const sampleRows = rows => rows.map(row => '(' + row.map(value =>
  value === null ? 'NULL' : typeof value === 'string' ? "'" + value + "'" : value).join(', ') + ')').join(', ');
export const cohortGroupSql = [
  'WITH learners(id, joined, status) AS (',
  '  VALUES ' + sampleRows(learners),
  '), memberships(id, group_name) AS (',
  '  VALUES ' + sampleRows(memberships),
  '), eligible AS (',
  '  SELECT id, status FROM learners WHERE joined >= ' + cohortSample.window.start + ' AND joined < ' + cohortSample.window.end,
  '), categorized AS (',
  "  SELECT e.id, e.status, COALESCE(m.group_name, 'unassigned') AS tag",
  '  FROM eligible AS e',
  '  LEFT JOIN (SELECT DISTINCT id, group_name FROM memberships) AS m ON e.id = m.id',
  '), labels(tag, position) AS (',
  "  VALUES ('web', 1), ('data', 2), ('unassigned', 3)",
  ')',
  'SELECT l.tag, COUNT(c.id) AS eligible, COUNT(c.status) AS known,',
  "       COUNT(CASE WHEN c.status = 'done' THEN 1 END) AS done",
  'FROM labels AS l LEFT JOIN categorized AS c ON l.tag = c.tag',
  'GROUP BY l.tag, l.position ORDER BY l.position;',
].join('\n');

export const cohortMetricsCourse = {
  id: 'data-cohort-metrics', subject: 'data', level: '基础', title: '分组指标与看板验收',
  summary: '固定报表名单，处理重复与重叠的标签，独立复算分组、总体和结果缺失。',
  focus: '从一人一条记录推导可追溯的分组报表，让每个比例的分母和每项总计都能复核。',
  outcome: '交付按相同输入可重跑的结果，包含筛选边界、分子分母、重复关系、交集与总体复算。',
  materials: [
    { file: 'assets/cohort-metric-groups.csv', label: '下载分组结果 CSV' },
    { title: 'PostgreSQL · 包含和排除区间边界', url: 'https://www.postgresql.org/docs/current/rangetypes.html#RANGETYPES-INCLUSIVITY' },
    { title: 'PostgreSQL · COUNT 与空值', url: 'https://www.postgresql.org/docs/current/functions-aggregate.html' },
    { title: 'Microsoft · 多对多关系下的独立总计', url: 'https://learn.microsoft.com/en-us/power-bi/guidance/relationships-many-to-many' },
  ],
  chapters: [
    {
      slug: 'cohort-scope', title: '先固定入组区间和完成分母',
      prerequisites: ['d-observation-unit', 'd-data-missing-mechanism', 'k-data-grouping', 'n-data-pipeline-reproducible-release'],
      body: [
        '一人一条学习记录。先固定哪段日期加入的人参与报表，再读取同一快照内的结果。使用左闭右开的 [开始, 结束)，使相邻日期窗共享边界时仍各有明确对象。',
        '名单人数 eligible、已有状态的人数 known 和已完成人数 done 单独计数。已知未完成人在 known 里，状态为 null 的人仍在名单里，需报告缺失。已知结果中的完成比例用 done÷known。当 known 为零时，这个比例没有可报告读数。',
      ],
      formula: '开始 ≤ 入组日 < 结束。未知人数 = eligible − known，完成比例 = done ÷ known（known>0）。',
      scenario: '选第 3 天起、第 7 天前加入的人。A、B、C、D、E、Z 的入组日依次为 3、4、5、6、7、2。A、D 完成，B 已知未完成，C 的结果未知。',
      steps: [
        '按日期得到 A、B、C、D。第 3 天的 A 纳入，第 7 天的 E 留给下一期，第 2 天的 Z 属于更早一期。',
        '名单人数为 4。A、B、D 有明确状态，已知人数为 3，已完成人数为 2。',
        '报告已知结果中的完成比例 2/3，并同时报告 1 人结果未知。保留入组窗和结果快照的版本。',
      ],
      mistake: '一开始删除所有未知结果，导致名单人数和可用结果人数变成同一个数。',
      transfer: '将结束日改为 8，设 E 的状态为完成，重新核对三个计数并保留日期窗。',
      questions: [
        question('在 [3,7) 的名单里，哪一项属于本期？', ['第 2 天加入','第 3 天加入','第 7 天加入','以上都纳入'], 1,
          '开始日包含，结束日排除。', '在时间线上分别核对边界。'),
        question('名单 4 人，3 人已有明确状态，已知结果中完成了 2 人。此处的完成比例是多少？', ['2/4','2/3','3/4','4/2'], 1,
          '课内的完成比例以有明确状态的人数作分母，并另报未知 1 人。', '先读指标说的是哪一群人。'),
      ],
    },
    {
      slug: 'membership-grain', title: '让每人在每个标签内只计一次',
      body: [
        '标签表一行是一条人与标签的配对。一个人可以参与网页实作和数据实作两组。相同编号和标签重复出现，只保留一条配对。两个不同标签都有效，应该分别计入对应组。',
        '用名单左连接去重后的标签，使还没有标签的人仍出现在报表里。先得到每人每标签的一行，再从完整标签清单左连接这些配对，使空组也显示出来。COUNT(id) 只计真实成员，COUNT(status) 只计有明确状态的人。空标签归未分组，状态为空仍计入组名单。',
      ],
      simulation: 'sqlWorkbench',
      code: cohortGroupSql,
      formula: '分组行单位为 (人, 标签)。总体行单位为人。对配对去重后再汇总。',
      scenario: 'A 有网页、网页、数据三个标签关系。B 参加网页，C 参加数据，D 尚未分组，并使用上一节的入组日期和状态。',
      steps: [
        '去掉 A 与网页的重复配对。网页组是 A、B，数据组是 A、C，未分组是 D。',
        '在 SQLite 学习台的查询编辑器运行课内语句。网页组的名单、已知、完成应为 2、2、1，数据组为 2、1、1，未分组为 1、1、1。',
        '临时去掉配对的 DISTINCT，重新运行。网页组会被算成 3、3、2。恢复去重后复核，以便报告为什么数字变化。',
      ],
      mistake: '只按编号对标签表去重，会误删同时参加两组的成员关系。',
      transfer: '为 B 再添加数据标签并重放两次查询，解释网页和数据各自的行数怎样变化。',
      questions: [
        question('A 同时有两条网页标签和一条数据标签。去重之后 A 在两组各计几次？', ['网页 2、数据 1','网页 1、数据 0','网页 1、数据 1','只计数据 1'], 2,
          '相同的人和标签只保留一条，两个不同标签各自保留。', '核对组成配对键的两个字段。'),
        question('想让无标签的 D 仍计入名单，哪种做法符合约定？', ['从标签表开始过滤人','从名单左连接标签并保留未分组','去掉所有空值记录','让每人至少选两个标签'], 1,
          '以已经筛定的名单为左表，保留匹配不到标签的 D。', '看哪张表保留了目标人群。'),
      ],
    },
    {
      slug: 'reconcile-and-deliver', title: '独立复算总体与报表交集',
      body: [
        '两组可同时包含一个人时，总体从固定名单独立计算。网页、数据与未分组三项相加后，要按同一计量分别减去两组交集，才能与总体核对。这里恰有两个可重叠标签，未分组互斥。标签增加时直接对每个人的身份作整体去重更清楚。',
        '交付时保存日期窗、数据版本、分组规则、整数计数与比例分母。分组显示取舍应明确。若看板仅隐藏某组，可保留原名单总计并标清，若筛选定义重置了名单，则重新计算总计并标注新范围。总体比例由总体分子分母相除，组比例分别计算。',
      ],
      simulation: 'sqlWorkbench',
      formula: '两个标签加互斥未分组时，所有分组之和 = 总体 + 网页与数据的交集。分别对 eligible、known、done 核算。',
      scenario: '按网页、数据、未分组显示三个计数栏，分别为 (2,2,1)、(2,1,1)、(1,1,1)。A 同时在网页与数据组内，状态为完成。',
      steps: [
        '分组逐栏相加得到 (5,4,3)。A 的交集计数为 (1,1,1)，减去后得到 (4,3,2)。',
        '不读标签表，只从原始名单按日期筛一次。应独立得到名单 4、已知 3、完成 2，和复算一致。',
        '用代码工作台检查空名单、未知状态和重复标签。将课程提供的分组 CSV 导入数据分析工具，核对三行分组和未知数，再到看板记录筛选前后的分子与分母。',
      ],
      mistake: '把分组中的 5 个成员位置作为总人数，再用 3/4 作为整体完成比例。',
      transfer: '为 B 增加数据标签，核对总体三个计数均不变，交集和数据组各增加一个已知未完成人。保留修改前后的两份结果。',
      materials: [
        { href: '#/code/reconcile-cohort-groups', label: '复算分组与总体' },
        { href: '#/analysis', label: '在数据分析工具核对整数列与缺失读数' },
        { href: '#/computer-studio/project/dashboard', label: '到看板项目核对筛选和空状态' },
      ],
      questions: [
        question('所有分组共有 5 个成员位置，有 1 人同时在两组，未分组与两组互斥。独立总体应为多少人？', ['3','4','5','6'], 1,
          '每个交集成员被合计两次，减去交集大小 1 得 4。', '给每个成员数出现次数。'),
        question('某组名单有 2 人，两人结果都未知。该组的已知结果完成比例应怎样展示？', ['显示 0%','显示 100%','说明暂无可用比例并保留名单 2','只显示空名单'], 2,
          '该组已知人数为 0，无法计算以已知人数为分母的比例。', '看分母是否有可用记录。'),
      ],
    },
  ],
};
