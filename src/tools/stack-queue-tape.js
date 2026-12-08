const itemName = /^[A-Za-z0-9][A-Za-z0-9_-]{0,5}$/u;
export const stackQueueLimit = 20;
export const stackQueuePresets = [
  { id: 'undo', label: '编辑撤销', tape: '+A +B - +C - -', description: '每次撤销应先移除最近一项编辑。观察中途继续编辑时，两种顺序怎样分开。' },
  { id: 'print', label: '打印任务', tape: '+J1 +J2 - +J3 - +J4 - -', description: '先到的打印任务应先处理，后来加入的任务排在队尾。' },
  { id: 'repeat', label: '同名任务与空取', tape: '- +X +X - - -', description: '同名任务仍是两次独立加入。空结构被取出时，没有取出任何元素。' },
];

export function readStackQueueTape(text) {
  if (typeof text !== 'string' || text.length > 200) return { operations: [], error: '请输入至多 200 字符的操作记录。' };
  const tokens = text.normalize('NFKC').replaceAll('−','-').trim().split(/[\s,，]+/u).filter(Boolean);
  if (tokens.length > stackQueueLimit) return { operations: [], error: '最多可输入 ' + stackQueueLimit + ' 步操作。' };
  const operations = [];
  for (const token of tokens) {
    if (token === '-') operations.push({ kind: 'take' });
    else if (token.startsWith('+') && itemName.test(token.slice(1))) operations.push({ kind: 'add', value: token.slice(1) });
    else return { operations: [], error: '写 +A 表示加入 A，写 - 表示取出。名称用 1 至 6 个字母、数字、下划线或连字符，以字母或数字开头。' };
  }
  return { operations, error: null };
}

export function stackQueueOperationText(operation) {
  return operation.kind === 'take' ? '-' : '+' + operation.value;
}

export const stackQueueTapeText = operations => operations.map(stackQueueOperationText).join(' ');

export function traceStackAndQueue(operations) {
  if (!Array.isArray(operations) || operations.length > stackQueueLimit) throw new RangeError('操作记录过长。');
  const structures = { stack: { items: [], removed: [], emptyTakes: 0 }, queue: { items: [], removed: [], emptyTakes: 0 } };
  let number = 0;
  const result = [{ step: 0, operation: null, added: null, ...snapshot() }];

  function snapshot(taken = {}) {
    return Object.fromEntries(Object.entries(structures).map(([mode, state]) => [mode, {
      items: state.items.map(item => ({ ...item })), removed: state.removed.map(item => ({ ...item })),
      emptyTakes: state.emptyTakes, taken: taken[mode] ? { ...taken[mode] } : null,
    }]));
  }

  for (const [index, operation] of operations.entries()) {
    const taken = {};
    let added = null;
    if (operation?.kind === 'add' && typeof operation.value === 'string' && itemName.test(operation.value)) {
      added = { value: operation.value, number: ++number };
      for (const state of Object.values(structures)) state.items.push(added);
    } else if (operation?.kind === 'take') {
      taken.stack = structures.stack.items.pop() ?? null;
      taken.queue = structures.queue.items.shift() ?? null;
      for (const [mode, state] of Object.entries(structures)) {
        if (taken[mode]) state.removed.push(taken[mode]);
        else state.emptyTakes++;
      }
    } else throw new RangeError('未知操作。');
    result.push({ step: index + 1, operation: { ...operation }, added: added ? { ...added } : null, ...snapshot(taken) });
  }
  return result;
}

export function stackQueueReplayHref(operations, step) {
  return '#/experiments/stack/replay/' + encodeURIComponent(JSON.stringify([stackQueueTapeText(operations), step]));
}

export function readStackQueueReplay(token) {
  if (typeof token !== 'string' || token.length > 1000) return null;
  try {
    const data = JSON.parse(decodeURIComponent(token));
    if (!Array.isArray(data) || data.length !== 2 || !Number.isInteger(data[1])) return null;
    const [tape, step] = data;
    const { operations, error } = readStackQueueTape(tape);
    if (error || step < 0 || step > operations.length || tape !== stackQueueTapeText(operations)) return null;
    return { parameters: { tape }, step };
  } catch { return null; }
}
