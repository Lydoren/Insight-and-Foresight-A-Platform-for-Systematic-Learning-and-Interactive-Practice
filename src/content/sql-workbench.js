const schema = `CREATE TABLE tickets (
  id INTEGER PRIMARY KEY,
  work_key TEXT,
  priority INTEGER NOT NULL CHECK (priority BETWEEN 1 AND 3)
);
CREATE TABLE audits (
  id INTEGER PRIMARY KEY,
  work_key TEXT,
  status TEXT NOT NULL CHECK (status IN ('pass', 'fail')),
  note TEXT
);`;

function literal(value) {
  if (value === null) return 'NULL';
  if (typeof value === 'string') return "'" + value.replaceAll("'", "''") + "'";
  return String(value);
}

function dataset(tickets, audits) {
  const tables = [
    { name: 'tickets', columns: ['id', 'work_key', 'priority'], rows: tickets },
    { name: 'audits', columns: ['id', 'work_key', 'status', 'note'], rows: audits },
  ];
  const inserts = tables.map(({name, columns, rows}) =>
    'INSERT INTO ' + name + ' (' + columns.join(', ') + ') VALUES\n  '
    + rows.map(row => '(' + row.map(literal).join(', ') + ')').join(',\n  ') + ';');
  return { tables, setup: [schema, ...inserts].join('\n') };
}

export const sqlWorkbookDatasets = {
  lesson: dataset([
    [1, 'A', 3], [2, 'A', 2], [3, 'B', 1], [4, null, 3], [5, 'C', 2],
  ], [
    [11, 'A', 'pass', null], [12, 'A', 'pass', ''], [13, 'A', 'fail', '角度需复核'],
    [14, 'B', 'fail', ''], [15, null, 'pass', '无归属记录'], [16, 'D', 'pass', null],
  ]),
  verification: dataset([
    [21, 'A', 2], [4, 'B', 3], [9, 'A', 3], [35, null, 2],
    [62, 'C', 1], [15, 'E', 3], [48, 'Z', 2],
  ], [
    [64, 'A', 'pass', '二次核对'], [22, 'A', 'fail', ''], [83, 'A', 'pass', null],
    [40, 'B', 'pass', ''], [52, 'B', 'fail', null], [36, 'C', 'fail', '无现场证据'],
    [71, null, 'pass', null], [93, 'K', 'pass', ''], [16, 'E', 'fail', ''], [57, 'E', 'pass', ''],
  ]),
};

export const sqlWorkbookIndex = {
  name: 'idx_audits_key_status',
  sql: 'CREATE INDEX idx_audits_key_status ON audits (work_key, status);',
};

export const sqlWorkbookTasks = [
  {
    id: 'ticket-priority', label: '筛选排序', title: '列出优先处理的工单',
    description: '值班人员先处理优先级至少为 2 的工单。优先级数字越大越紧急。同一优先级先看编号较大的工单。',
    expectation: '返回 ticket_id 和 priority 两列。按 priority 降序，同一优先级按 ticket_id 降序。',
    starter: 'SELECT id AS ticket_id, priority\nFROM tickets;',
    answer: `SELECT id AS ticket_id, priority
FROM tickets
WHERE priority >= 2
ORDER BY priority DESC, ticket_id DESC;`,
  },
  {
    id: 'audit-notes', label: '空值判断', title: '区分缺失备注和空字符串',
    description: "找出备注为 NULL 或空字符串 '' 的复核。原样保留 note，便于核对两种数据状态。",
    expectation: '返回 audit_id 和 note 两列，按 audit_id 降序。',
    starter: 'SELECT id AS audit_id, note\nFROM audits;',
    answer: `SELECT id AS audit_id, note
FROM audits
WHERE note IS NULL OR note = ''
ORDER BY audit_id DESC;`,
  },
  {
    id: 'inner-audit-rows', label: '内连接', title: '列出工单的每次复核',
    description: '按 work_key 连接工单和复核。同一工单匹配到多次复核时逐条列出，通过和未通过都纳入。',
    expectation: '返回 ticket_id、audit_id、status 三列。按 ticket_id 降序，同一工单按 audit_id 升序。',
    starter: 'SELECT id AS ticket_id, work_key\nFROM tickets;',
    answer: `SELECT t.id AS ticket_id, a.id AS audit_id, a.status
FROM tickets AS t
JOIN audits AS a ON t.work_key = a.work_key
ORDER BY ticket_id DESC, audit_id ASC;`,
  },
  {
    id: 'left-passed-audits', label: '左连接', title: '保留还没有通过复核的工单',
    description: '每个工单都要出现在清单里。按 work_key 匹配已经通过的复核，逐条展示匹配；没有通过复核的工单用 NULL 保留。',
    expectation: '返回 ticket_id 和 audit_id 两列。没有通过复核的工单排在前面，两组均按 ticket_id、audit_id 升序。',
    starter: `SELECT t.id AS ticket_id, a.id AS audit_id
FROM tickets AS t
LEFT JOIN audits AS a ON t.work_key = a.work_key;`,
    answer: `SELECT t.id AS ticket_id, a.id AS audit_id
FROM tickets AS t
LEFT JOIN audits AS a ON t.work_key = a.work_key AND a.status = 'pass'
ORDER BY a.id IS NOT NULL, ticket_id ASC, audit_id ASC;`,
  },
  {
    id: 'audit-counts', label: '分组计数', title: '按工单统计复核和备注',
    description: '为每个工单统计按 work_key 匹配的复核数和 note 有值的复核数。空字符串属于已记录的备注，NULL 表示缺失。',
    expectation: '返回 ticket_id、audit_count、recorded_notes 三列。保留零复核工单，按 audit_count 降序，同数按 ticket_id 升序。',
    starter: `SELECT work_key, COUNT(*) AS audit_count
FROM audits
GROUP BY work_key;`,
    answer: `SELECT t.id AS ticket_id, COUNT(a.id) AS audit_count, COUNT(a.note) AS recorded_notes
FROM tickets AS t
LEFT JOIN audits AS a ON t.work_key = a.work_key
GROUP BY t.id
ORDER BY audit_count DESC, ticket_id ASC;`,
  },
  {
    id: 'indexed-audits', label: '索引计划', title: '让 SQLite 用组合索引查找复核',
    description: '查找设备 A 已通过的复核。先查看未启用索引时的计划，再启用 work_key 与 status 的组合索引，重新查看计划。',
    expectation: '返回 audit_id 和 note 两列，按 audit_id 降序。检查时可查到 SQLite 使用 idx_audits_key_status 搜索复核。',
    starter: 'SELECT id AS audit_id, note\nFROM audits\nORDER BY audit_id DESC;',
    answer: `SELECT id AS audit_id, note
FROM audits
WHERE work_key = 'A' AND status = 'pass'
ORDER BY audit_id DESC;`,
    requiresIndex: true,
  },
];
