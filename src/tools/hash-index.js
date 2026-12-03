export const hashIndexSamples = Object.freeze({
  deletion: Object.freeze({
    capacity: 7,
    source: ['登记 2 A1', '登记 9 B2', '登记 16 C3', '删除 9', '查找 16', '登记 23 D4', '查找 23'].join('\n'),
  }),
  update: Object.freeze({
    capacity: 7,
    source: ['登记 5 A1', '登记 12 B2', '登记 19 C3', '删除 12', '登记 19 D4', '查找 19'].join('\n'),
  }),
  full: Object.freeze({
    capacity: 3,
    source: ['登记 0 A1', '登记 3 B2', '登记 6 C3', '登记 9 D4', '查找 9',
      '删除 3', '登记 9 D4', '查找 9'].join('\n'),
  }),
});

const minCapacity = 3;
const maxCapacity = 11;
const maxOperations = 18;
const boxCode = /^[A-Z][0-9]{1,2}$/u;
const putPattern = /^登记\s+([+-]?\d{1,3})\s+([A-Z][0-9]{1,2})$/u;
const singleKeyPattern = /^(查找|删除)\s+([+-]?\d{1,3})$/u;
const operationLabel = { put: '登记', get: '查找', delete: '删除' };

function validateInput(input) {
  const { capacity, operations } = input ?? {};
  if (!Number.isInteger(capacity) || capacity < minCapacity || capacity > maxCapacity) {
    throw new RangeError('槽位数须为 3 到 11 的整数。');
  }
  if (!Array.isArray(operations) || operations.length < 1 || operations.length > maxOperations) {
    throw new RangeError('请输入 1 到 18 项操作。');
  }
  for (const [index, command] of operations.entries()) {
    const { type, key, value } = command ?? {};
    if (typeof type !== 'string' || !Object.hasOwn(operationLabel, type) ||
        !Number.isInteger(key) || key < -999 || key > 999 ||
        (type === 'put' && (typeof value !== 'string' || !boxCode.test(value)))) {
      throw new RangeError('第 ' + (index + 1) + ' 项需要有效操作、-999 到 999 的整数单号和有效柜号。');
    }
  }
}

export function readHashIndex(capacity, source) {
  if (typeof source !== 'string' || source.length > 512) {
    throw new RangeError('请输入不超过 512 个字符的操作脚本。');
  }
  const lines = source.split(/\r\n?|\n/u).map(line => line.trim()).filter(Boolean);
  const operations = lines.map((line, index) => {
    const put = putPattern.exec(line);
    if (put) return { type: 'put', key: Number(put[1]) || 0, value: put[2] };
    const single = singleKeyPattern.exec(line);
    if (single) return { type: single[1] === '查找' ? 'get' : 'delete', key: Number(single[2]) || 0 };
    throw new RangeError('第 ' + (index + 1) + ' 项应写成「登记 2 A1」「查找 2」或「删除 2」。');
  });
  const slots = typeof capacity === 'string' && /^\d{1,2}$/u.test(capacity.trim()) ? Number(capacity) : capacity;
  const input = { capacity: slots, operations };
  validateInput(input);
  return input;
}

export function formatHashIndexCommands(operations) {
  return operations.map(({ type, key, value }) => operationLabel[type] + ' ' + key
    + (type === 'put' ? ' ' + value : '')).join('\n');
}

export function encodeHashIndex(input) {
  validateInput(input);
  return encodeURIComponent(JSON.stringify([input.capacity, formatHashIndexCommands(input.operations)]));
}

export function decodeHashIndex(token) {
  if (typeof token !== 'string' || token.length > 1024) return null;
  try {
    const payload = JSON.parse(decodeURIComponent(token));
    if (!Array.isArray(payload) || payload.length !== 2) return null;
    const input = readHashIndex(payload[0], payload[1]);
    return encodeHashIndex(input) === token ? input : null;
  } catch {
    return null;
  }
}

export function hashIndexTrace(input) {
  validateInput(input);
  const { capacity, operations } = input;
  const slots = Array(capacity).fill(null);
  const report = [];
  const frames = [];
  let operation = 0;
  let probes = 0;
  let totalProbes = 0;
  let firstDeleted = null;
  let index = null;

  function record(phase, message) {
    frames.push({ slots: slots.map(slot => slot ? { ...slot } : null),
      operation, phase, index, firstDeleted, message, probes, totalProbes,
      report: report.map(item => ({ ...item })) });
  }

  record('initial', '所有槽位从未使用。先用单号对槽位数取余。');
  for (const { type, key, value } of operations) {
    operation++;
    probes = 0;
    firstDeleted = null;
    const home = ((key % capacity) + capacity) % capacity;
    let match = null;
    let empty = null;
    for (let offset = 0; offset < capacity; offset++) {
      index = (home + offset) % capacity;
      const slot = slots[index];
      let message;
      probes++;
      totalProbes++;
      if (slot === null) {
        empty = index;
        message = '这是从未使用的空槽，检查到这里即可确认单号不存在。';
      } else if (slot.state === 'deleted') {
        firstDeleted ??= index;
        message = '这个槽留有删除标记，继续检查下一槽。';
      } else if (slot.key === key) {
        match = index;
        message = '在这个槽找到相同单号。';
      } else {
        message = '这个槽存放的是单号 ' + slot.key + '，继续检查下一槽。';
      }
      const position = offset === 0 ? '起始槽 ' : index === 0 ? '绕回槽 ' : '检查槽 ';
      record('probe', position + index + '。' + message);
      if (match !== null || empty !== null) break;
    }

    let result = null;
    let summary;
    if (type === 'put') {
      result = match ?? firstDeleted ?? empty;
      if (result !== null) {
        index = result;
        slots[index] = { state: 'occupied', key, value };
        record('write', match !== null ? '在已有槽更新柜号 ' + value + '。'
          : index === firstDeleted ? '已确认单号尚未登记，复用第一个删除槽。' : '写入从未使用的空槽。');
      }
      summary = result === null ? '整圈检查结束，无可用槽位。' : '登记结束，写入槽 ' + result + '。';
    } else if (type === 'get') {
      if (match !== null) result = slots[match].value;
      summary = result === null ? '查找结束，未找到单号。' : '查找结束，柜号是 ' + result + '。';
    } else {
      result = match !== null;
      if (result) {
        slots[index] = { state: 'deleted' };
        record('write', '删除单号及柜号，保留删除标记，让后续查找经过这个槽。');
      }
      summary = result ? '删除成功。' : '单号不存在，表保持原样。';
    }
    report.push({ probes, result });
    record('complete', summary + ' 此项探测 ' + probes + ' 次。');
  }
  return frames;
}
