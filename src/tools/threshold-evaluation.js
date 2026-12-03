export const thresholdDefault = Object.freeze({
  caseId: 'steady', threshold: 60, fpCost: 1, fnCost: 3, split: 'validation',
});

const groupsInOrder = ['web', 'mail'];
const splits = ['validation', 'test'];
const costLimit = 20;

function ticketRows(prefix, web, mail) {
  return Object.freeze([web, mail].flatMap((scores, index) => scores.map(([score, actual], position) =>
    Object.freeze({ id: prefix + '-' + (index === 0 ? 'W' : 'M') + (position + 1),
      score, actual, group: groupsInOrder[index] }))));
}

// Synthetic scores from a fixed scorer. No fitting step uses these two splits.
const validation = ticketRows('V',
  [[92, 1], [76, 1], [62, 1], [55, 0], [42, 0], [26, 0]],
  [[88, 1], [74, 1], [60, 1], [63, 0], [48, 0], [34, 0]]);

export const thresholdCases = Object.freeze({
  steady: Object.freeze({
    label: '常态测试',
    validation,
    test: ticketRows('S',
      [[92, 1], [73, 1], [58, 1], [64, 0], [40, 0], [32, 0]],
      [[90, 1], [66, 1], [60, 1], [65, 0], [50, 0], [29, 0]]),
  }),
  shift: Object.freeze({
    label: '渠道评分变化',
    validation,
    test: ticketRows('T',
      [[92, 1], [73, 1], [61, 1], [64, 0], [40, 0], [32, 0]],
      [[90, 1], [66, 1], [58, 1], [65, 0], [50, 0], [29, 0]]),
  }),
});

function inputInteger(value, ceiling, field) {
  const number = typeof value === 'string' && /^\d{1,3}$/u.test(value.trim()) ? Number(value) : value;
  if (!Number.isInteger(number) || number < 0 || number > ceiling) {
    throw new RangeError(field + '须为 0 到 ' + ceiling + ' 的整数。');
  }
  return number || 0;
}

export function readThresholdConfig(raw) {
  const { caseId, threshold, fpCost, fnCost, split } = raw ?? {};
  if (typeof caseId !== 'string' || !Object.hasOwn(thresholdCases, caseId) || !splits.includes(split)) {
    throw new RangeError('请选择有效的测试情境和数据划分。');
  }
  return {
    caseId,
    threshold: inputInteger(threshold, 100, '阈值'),
    fpCost: inputInteger(fpCost, costLimit, '误报代价'),
    fnCost: inputInteger(fnCost, costLimit, '漏报代价'),
    split,
  };
}

const countTemplate = () => ({ tp: 0, fp: 0, tn: 0, fn: 0 });
const ratio = (numerator, denominator) => denominator > 0 ? numerator / denominator : null;

function completeMetrics({ tp, fp, tn, fn }, { fpCost, fnCost }) {
  return {
    tp, fp, tn, fn,
    cost: fp * fpCost + fn * fnCost,
    precision: ratio(tp, tp + fp),
    recall: ratio(tp, tp + fn),
    f1: ratio(2 * tp, 2 * tp + fp + fn),
  };
}

function evaluate(rows, config) {
  if (!Array.isArray(rows)) throw new RangeError('请选择有效的工单数据。');
  const counts = countTemplate();
  const groupCounts = new Map(groupsInOrder.map(group => [group, countTemplate()]));
  const outcomes = [];
  for (const row of rows) {
    const { id, score, actual, group } = row ?? {};
    const subgroup = groupCounts.get(group);
    if (typeof id !== 'string' || !id || !Number.isFinite(score) || score < 0 || score > 100 ||
        (actual !== 0 && actual !== 1) || !subgroup) {
      throw new RangeError('工单须有编号、有效分数、实际标签和来源渠道。');
    }
    const predicted = Number(score >= config.threshold);
    const kind = predicted ? (actual ? 'tp' : 'fp') : (actual ? 'fn' : 'tn');
    counts[kind]++;
    subgroup[kind]++;
    outcomes.push({ ...row, predicted, kind });
  }
  return {
    overall: completeMetrics(counts, config),
    groups: [...groupCounts].map(([group, value]) => ({ group, ...completeMetrics(value, config) })),
    outcomes,
  };
}

export function evaluateThreshold(rows, raw = thresholdDefault) {
  return evaluate(rows, readThresholdConfig(raw));
}

export function summarizeThreshold(raw = thresholdDefault) {
  const config = readThresholdConfig(raw);
  const rows = thresholdCases[config.caseId][config.split];
  return { config, rows, ...evaluate(rows, config) };
}

export function recommendThreshold(raw = thresholdDefault) {
  const config = readThresholdConfig(raw);
  const rows = thresholdCases[config.caseId].validation;
  let best = { threshold: 0, cost: Infinity };
  for (let threshold = 100; threshold >= 0; threshold--) {
    const { cost } = evaluate(rows, { ...config, threshold }).overall;
    if (cost < best.cost) best = { threshold, cost };
  }
  return best;
}

export function encodeThresholdReplay(config) {
  return encodeURIComponent(JSON.stringify(readThresholdConfig(config)));
}

export function decodeThresholdReplay(token) {
  if (typeof token !== 'string' || token.length > 512) return null;
  try {
    const config = readThresholdConfig(JSON.parse(decodeURIComponent(token)));
    return encodeThresholdReplay(config) === token ? config : null;
  } catch {
    return null;
  }
}
