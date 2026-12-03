const ACTION_LIMIT = 24;
const VALUE_LIMIT = 999999;
const txIds = ['T1', 'T2'];
const arity = { begin: 0, read: 1, set: 2, add: 2, reserve: 3, commit: 0, rollback: 0 };

export const transactionReplayScenarios = [
  {
    id: 'repeat-read',
    title: '同一事务读三次',
    description: '先读库存 5，再观察另一事务的草稿和提交。比较提交后两个隔离模式的读值。',
    initial: { stock: 5 },
    baseVersion: 0,
    schedule: [
      'T1 BEGIN', 'T1 READ stock', 'T2 BEGIN', 'T2 SET stock 2', 'T1 READ stock',
      'T2 READ stock', 'T2 COMMIT', 'T1 READ stock', 'T1 COMMIT',
    ].join('\n'),
  },
  {
    id: 'reservation',
    title: '抢订同一行库存',
    description: '两个请求都读到库存 5 和版本 3，分别预订 3 件和 4 件。比较同行写冲突、版本过期与库存不足。',
    initial: { stock: 5 },
    baseVersion: 3,
    schedule: [
      'T1 BEGIN', 'T1 READ stock', 'T2 BEGIN', 'T2 READ stock', 'T1 RESERVE stock 3 3',
      'T1 COMMIT', 'T2 RESERVE stock 4 3', 'T2 ROLLBACK', 'T2 BEGIN', 'T2 READ stock',
      'T2 RESERVE stock 4 4', 'T2 ROLLBACK',
    ].join('\n'),
  },
  {
    id: 'rollback',
    title: '转账后回滚',
    description: '扣款和入账同时保存在事务草稿里。另一事务在回滚前后都只能读到提交版余额。',
    initial: { balanceA: 10, balanceB: 5 },
    baseVersion: 0,
    schedule: [
      'T1 BEGIN', 'T1 ADD balanceA -3', 'T1 ADD balanceB 3', 'T1 READ balanceA',
      'T2 BEGIN', 'T2 READ balanceA', 'T2 READ balanceB', 'T1 ROLLBACK',
      'T2 READ balanceA', 'T2 READ balanceB', 'T2 COMMIT',
    ].join('\n'),
  },
  {
    id: 'write-skew',
    title: '两行值班与写偏斜',
    description: '两人都先看到对方在岗，再各自修改自己的记录。检查同行写冲突规则是否保护跨行约束。',
    initial: { dutyA: 1, dutyB: 1 },
    baseVersion: 0,
    schedule: [
      'T1 BEGIN', 'T1 READ dutyA', 'T1 READ dutyB', 'T2 BEGIN', 'T2 READ dutyA',
      'T2 READ dutyB', 'T1 SET dutyA 0', 'T2 SET dutyB 0', 'T1 COMMIT', 'T2 COMMIT',
    ].join('\n'),
  },
];

const isValue = value => Number.isSafeInteger(value) && Math.abs(value) <= VALUE_LIMIT;
const isVersion = value => Number.isSafeInteger(value) && value >= 0;
const isInitial = initial => initial && typeof initial === 'object' && !Array.isArray(initial)
  && Object.keys(initial).length > 0 && Object.values(initial).every(isValue);

function actionError(action, initial) {
  if (!action || !txIds.includes(action.tx) || !Object.hasOwn(arity, action.type)) {
    return '须指定 T1 或 T2 及一个支持的操作。';
  }
  const count = arity[action.type];
  if (count > 0 && (typeof action.key !== 'string' || !Object.prototype.propertyIsEnumerable.call(initial, action.key))) {
    return '只能访问场景中已有的行。';
  }
  if (count > 1 && !isValue(action.amount)) {
    return '数值须为 −999999 至 999999 的整数。';
  }
  if (action.type === 'reserve' && (action.amount < 1 || !isVersion(action.expectedVersion))) {
    return '预订数量须为正整数，预期版本须为非负整数。';
  }
  return null;
}

export function parseTransactionSchedule(text, initial) {
  if (typeof text !== 'string' || !isInitial(initial)) return { actions: [], error: '请提供操作文本和有效的初始行。' };
  const actions = [];
  const fail = (index, message) => ({ actions: [], error: '第 ' + (index + 1) + ' 行。' + message });
  for (const [index, raw] of text.normalize('NFKC').split(/\r\n?|\n/u).entries()) {
    const line = raw.trim();
    if (!line) continue;
    if (actions.length >= ACTION_LIMIT) return fail(index, '一条时间线最多包含 24 个操作。');
    const [name, command = '', ...args] = line.split(/\s+/u);
    const tx = name.toUpperCase();
    const type = command.toLowerCase();
    if (!Object.hasOwn(arity, type) || args.length !== arity[type]) {
      return fail(index, '操作或参数格式不正确，例如 T1 READ stock 或 T2 SET stock 2。');
    }
    if (args.slice(1).some(field => !/^[+-]?[0-9]+$/u.test(field))) {
      return fail(index, '数量、数值和预期版本须写成整数。');
    }
    const action = { tx, type };
    if (args.length) action.key = args[0];
    if (args.length > 1) action.amount = Number(args[1]);
    if (args.length > 2) action.expectedVersion = Number(args[2]);
    const error = actionError(action, initial);
    if (error) return fail(index, error);
    actions.push(action);
  }
  return { actions, error: null };
}

export function simulateTransactions(scenario, { mode = 'read-committed', actions } = {}) {
  const { initial, baseVersion = 0, schedule } = scenario || {};
  if (!isInitial(initial) || !isVersion(baseVersion) || baseVersion > Number.MAX_SAFE_INTEGER - ACTION_LIMIT) {
    throw new RangeError('场景需要有界整数初始行和有效的初始版本。');
  }
  if (mode !== 'read-committed' && mode !== 'snapshot') throw new RangeError('未知隔离模式。');
  if (actions === undefined) {
    const parsed = parseTransactionSchedule(schedule, initial);
    if (parsed.error) throw new TypeError(parsed.error);
    actions = parsed.actions;
  }
  if (!Array.isArray(actions) || actions.length > ACTION_LIMIT) throw new RangeError('一条时间线最多包含 24 个操作。');
  const validationError = Array.from(actions, action => actionError(action, initial)).find(Boolean);
  if (validationError) throw new TypeError(validationError);

  let clock = baseVersion;
  const usesSnapshot = mode === 'snapshot';
  const rows = new Map(Object.entries(initial).map(([key, value]) => [key, [{ commit: baseVersion, value, tx: null }]]));
  const sessions = txIds.map(id => ({
    id, status: 'idle', snapshot: null, published: null, writes: new Map(), reads: [], pendingReceipts: [],
  }));
  const receipts = [];

  function clearDraft(tx) {
    tx.writes.clear();
    tx.pendingReceipts.length = 0;
  }

  function makeFrame(step, action = null, event = null) {
    return {
      step, action: action && { ...action }, event, clock,
      rows: Array.from(rows, ([key, versions]) => ({ key, versions: versions.map(version => ({ ...version })) })),
      transactions: sessions.map(({ id, status, snapshot, published, writes, reads }) => ({
        id, status, snapshot, published,
        writes: Array.from(writes, ([key, value]) => ({ key, value })),
        reads: reads.map(read => ({ ...read })),
      })),
      receipts: receipts.map(receipt => ({ ...receipt })),
    };
  }

  function applyAction(action, index) {
    const { tx: id, type, key, amount, expectedVersion } = action;
    const tx = sessions.find(session => session.id === id);
    function event(kind, message, fields) {
      return makeFrame(index + 1, action, { kind, message: id + ' ' + message, ...fields });
    }

    if (type === 'begin') {
      if (tx.status === 'active') return event('rejected', '已有未结束的事务。');
      tx.status = 'active';
      tx.snapshot = null;
      tx.published = null;
      tx.reads.length = 0;
      return event('begin', '开始事务。');
    }
    if (type === 'rollback' && (tx.status === 'active' || tx.status === 'aborted')) {
      clearDraft(tx);
      tx.status = 'rolled-back';
      return event('rollback', '回滚，草稿和待提交回执已清除。');
    }
    if (tx.status !== 'active') return event('rejected', '没有可执行此操作的事务，请先开始事务。');
    if (type === 'commit') {
      tx.status = 'committed';
      if (tx.writes.size === 0) return event('commit', '结束事务，无待提交修改，版本不变。');
      clock += 1;
      tx.published = clock;
      for (const [rowKey, value] of tx.writes) {
        rows.get(rowKey).push({ commit: clock, value, tx: id });
      }
      for (const receipt of tx.pendingReceipts) receipts.push({ ...receipt, commit: clock });
      clearDraft(tx);
      return event('commit', '发布所有草稿和回执。', { commit: clock });
    }

    const snapshot = usesSnapshot ? (tx.snapshot ??= clock) : clock;
    const versions = rows.get(key);
    const latest = versions.at(-1);
    const visible = versions.findLast(version => version.commit <= snapshot);
    const isOwn = tx.writes.has(key);
    const currentValue = isOwn ? tx.writes.get(key) : visible.value;
    const context = { key, snapshot };
    if (type === 'read') {
      const commit = isOwn ? null : visible.commit;
      tx.reads.push({ key, value: currentValue, commit, source: isOwn ? 'own' : 'committed', snapshot });
      const message = isOwn ? '读取自己的草稿。' : '读取已提交版本 ' + commit + '。';
      return event('read', message, { ...context, value: currentValue, commit });
    }

    const holder = sessions.find(other => other !== tx && other.writes.has(key));
    if (holder) return event('locked', '未取得该行的写入权。' + holder.id + ' 持有草稿，请在释放后重试。', context);
    if (usesSnapshot && latest.commit > snapshot) {
      clearDraft(tx);
      tx.status = 'aborted';
      return event('conflict', '遇到快照之后的同一行提交，终止本事务。', { ...context, commit: latest.commit });
    }
    if (type === 'reserve') {
      if (expectedVersion !== visible.commit) {
        return event('rejected', '预期版本 ' + expectedVersion + ' 已不匹配，未更新库存。', { ...context, commit: visible.commit });
      }
      if (currentValue < amount) return event('rejected', '可用库存不足，未生成回执。', { ...context, value: currentValue });
      tx.writes.set(key, currentValue - amount);
      tx.pendingReceipts.push({ tx: id, key, quantity: amount });
      return event('write', '暂存扣减与回执。', { ...context, value: currentValue - amount });
    }

    const value = type === 'add' ? currentValue + amount : amount;
    if (!isValue(value)) return event('rejected', '计算结果超出教材模型的整数范围。', context);
    tx.writes.set(key, value);
    return event('write', '暂存修改。', { ...context, value });
  }

  return [makeFrame(0), ...actions.map(applyAction)];
}
