export const usabilityLabHref = '#/usability-lab';
export const usabilityLabTitle = '可用性配对复测';
export const maxUsabilityPairs = 40;
export const maxUsabilityPacketBytes = 32_768;
export const attemptOutcomes = [
  ['independent', '独立完成'],
  ['assisted', '经提示完成'],
  ['incomplete', '未完成'],
];
const validOutcomes = new Set(attemptOutcomes.map(([id]) => id));
const conditionFields = ['task', 'criterion', 'versionA', 'versionB', 'context'];

export const emptyUsabilityStudy = () => ({
  schema: 1, task: '', criterion: '', versionA: '', versionB: '', context: '', rows: [],
});

export function validateUsabilityPair(value) {
  const id = typeof value?.id === 'string' ? value.id.trim().toUpperCase() : '';
  if (!/^[A-Z][A-Z0-9-]{0,9}$/u.test(id) || !['AB', 'BA'].includes(value.order)) return null;
  const attempts = {};
  for (const key of ['a', 'b']) {
    const attempt = value[key];
    if (!validOutcomes.has(attempt?.outcome)) return null;
    const { outcome, seconds } = attempt;
    if (outcome === 'incomplete' && seconds === null) {
      attempts[key] = { outcome, seconds };
      continue;
    }
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0.1 || seconds > 3600) return null;
    attempts[key] = { outcome, seconds: Math.round(seconds * 10) / 10 };
  }
  if (value.note !== undefined && (typeof value.note !== 'string' || value.note.length > 100)) return null;
  const note = value.note?.trim();
  return { id, order: value.order, ...attempts, ...(note ? { note } : {}) };
}

export function validateUsabilityStudy(value) {
  if (value?.schema !== 1 || !Array.isArray(value.rows) || value.rows.length > maxUsabilityPairs) return null;
  const study = emptyUsabilityStudy();
  if (value.dataOrigin !== undefined) {
    if (!['example','observed'].includes(value.dataOrigin)) return null;
    study.dataOrigin = value.dataOrigin;
  }
  for (const key of conditionFields) {
    if (typeof value[key] !== 'string' || value[key].length > 180) return null;
    study[key] = value[key].trim();
  }
  const seen = new Set();
  for (const input of value.rows) {
    const row = validateUsabilityPair(input);
    if (!row || seen.has(row.id)) return null;
    seen.add(row.id);
    study.rows.push(row);
  }
  return study;
}

export function parseUsabilityStudy(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > maxUsabilityPacketBytes) return null;
  try {
    return validateUsabilityStudy(JSON.parse(text.replace(/^\uFEFF/u, '')));
  } catch {
    return null;
  }
}

function describeDeltas(deltas) {
  const values = deltas.map(({ difference }) => difference).sort((a, b) => a - b);
  if (!values.length) return { count: 0, median: null };
  const lower = Math.floor((values.length - 1) / 2);
  const upper = Math.ceil((values.length - 1) / 2);
  return { count: values.length, median: Math.round((values[lower] + values[upper]) * 5) / 10 };
}

export function summarizeUsabilityPairs(rows) {
  const deltas = rows.flatMap(({ id, order, a, b }) =>
    a.outcome === 'independent' && b.outcome === 'independent'
      ? [{ id, order, difference: Math.round((b.seconds - a.seconds) * 10) / 10 }]
      : []);
  const summarizeVariant = key => Object.fromEntries(attemptOutcomes.map(([outcome]) =>
    [outcome, rows.filter(row => row[key].outcome === outcome).length]));
  const groups = Object.fromEntries(['AB', 'BA'].map(order => [
    order, {
      ...describeDeltas(deltas.filter(pair => pair.order === order)),
      total: rows.filter(pair => pair.order === order).length,
    },
  ]));
  return {
    pairs: rows.length,
    a: summarizeVariant('a'),
    b: summarizeVariant('b'),
    ...describeDeltas(deltas),
    deltas,
    groups,
  };
}

export function pairedUsabilityCodeInput(rows) {
  const pairs = rows.filter(row => row.a.outcome === 'independent' && row.b.outcome === 'independent');
  if (!pairs.length || pairs.length > 30 || pairs.some(row => row.a.seconds > 1000 || row.b.seconds > 2000)) return null;
  const microseconds = (row, key) => Math.round(row[key].seconds * 1_000_000);
  return {
    baseline: pairs.map(row => microseconds(row, 'a')),
    candidate: pairs.map(row => microseconds(row, 'b')),
    unit: 'us',
  };
}

const attempt = (seconds, outcome = 'independent') => ({ seconds, outcome });
export function exampleUsabilityStudy() {
  return {
    schema: 1,
    task: '让排序播放器停在第 3 步',
    criterion: '学习者独立把进度停在第 3 步并准确报出步数',
    versionA: 'A · 仅有进度刻度',
    versionB: 'B · 显示明确的当前步数',
    context: '教学样例。键盘操作，相同测试数组及任务指令。',
    rows: [
      { id:'P01', order:'AB', a:attempt(27), b:attempt(18) },
      { id:'P02', order:'BA', a:attempt(22), b:attempt(17) },
      { id:'P03', order:'AB', a:attempt(19), b:attempt(19) },
      { id:'P04', order:'BA', a:attempt(null, 'incomplete'), b:attempt(31, 'assisted') },
    ],
  };
}
