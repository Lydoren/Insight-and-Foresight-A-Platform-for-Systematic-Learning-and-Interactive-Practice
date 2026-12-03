export const searchBenchmarkDefault = Object.freeze({
  size: 512, queries: 64, seed: 37, distribution: 'duplicates', targets: 'mixed', pairs: 8,
});

export const searchBenchmarkChoices = Object.freeze({
  size: Object.freeze([128, 512, 2048]),
  queries: Object.freeze([16, 64, 192]),
  distribution: Object.freeze(['duplicates', 'unique']),
  targets: Object.freeze(['mixed', 'hit', 'miss']),
  pairs: Object.freeze([4, 8, 12]),
});

export const searchBenchmarkRepeats = 32;
export const searchBenchmarkWarmupCount = 8;
const durationLimit = 1000000000;
const evidenceTokenLimit = 4096;

function asNumber(value) {
  if (typeof value === 'string' && /^\d{1,6}$/u.test(value.trim())) return Number(value);
  return value;
}

export function readSearchBenchmarkConfig(raw) {
  const fields = raw ?? {};
  const config = {
    size: asNumber(fields.size),
    queries: asNumber(fields.queries),
    seed: asNumber(fields.seed),
    distribution: fields.distribution,
    targets: fields.targets,
    pairs: asNumber(fields.pairs),
  };
  for (const [key, options] of Object.entries(searchBenchmarkChoices)) {
    if (!options.includes(config[key])) throw new RangeError('请选择有效的查找实验条件。');
  }
  if (!Number.isInteger(config.seed) || config.seed < 0 || config.seed > 999999) {
    throw new RangeError('随机种子须为 0 到 999999 的整数。');
  }
  if (config.seed === 0) config.seed = 0;
  return config;
}

function makeWorkload(config) {
  const { size, queries, distribution, seed, targets: mode } = config;
  let state = seed;
  const randomIndex = length => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * length);
  };
  const distinct = distribution === 'unique' ? size : size / 8;
  // Even keys leave a miss between adjacent keys in both distributions.
  const values = Array.from({ length: size }, (_, index) => 2 * (index % distinct));
  for (let index = values.length - 1; index > 0; index--) {
    const other = randomIndex(index + 1);
    [values[index], values[other]] = [values[other], values[index]];
  }
  const targets = Array.from({ length: queries }, (_, index) => {
    const key = 2 * randomIndex(distinct);
    const miss = mode === 'miss' || (mode === 'mixed' && index % 2 === 1);
    return miss ? key + 1 : key;
  });
  return { values, targets };
}

function linearQueries(values, targets) {
  return targets.map(target => {
    for (let index = 0; index < values.length; index++) {
      if (values[index] === target) return index;
    }
    return -1;
  });
}

const recordOrder = (a, b) => a.key - b.key || a.position - b.position;
const keyOrder = (a, b) => a - b;

function buildIndex(values, compare = recordOrder) {
  let records = values.map((key, position) => ({ key, position }));
  let buffer = new Array(records.length);
  for (let width = 1; width < records.length; width *= 2) {
    for (let start = 0; start < records.length; start += 2 * width) {
      const middle = Math.min(start + width, records.length);
      const end = Math.min(start + 2 * width, records.length);
      let left = start;
      let right = middle;
      for (let out = start; out < end; out++) {
        if (right >= end || (left < middle && compare(records[left], records[right]) <= 0)) {
          buffer[out] = records[left++];
        } else {
          buffer[out] = records[right++];
        }
      }
    }
    [records, buffer] = [buffer, records];
  }
  return records;
}

function indexedQueries(records, targets, compare = keyOrder) {
  return targets.map(target => {
    let left = 0;
    let right = records.length;
    while (left < right) {
      const middle = Math.floor((left + right) / 2);
      if (compare(records[middle].key, target) < 0) left = middle + 1;
      else right = middle;
    }
    return left < records.length && compare(records[left].key, target) === 0
      ? records[left].position : -1;
  });
}

function requireMatches(actual, expected) {
  if (actual.length !== expected.length || actual.some((value, index) => value !== expected[index])) {
    throw new Error('查找结果与实际首个原始下标不一致。');
  }
}

export function prepareSearchBenchmark(raw = searchBenchmarkDefault) {
  const config = readSearchBenchmarkConfig(raw);
  const { values, targets } = makeWorkload(config);
  const firstByKey = new Map();
  for (const [index, key] of values.entries()) {
    if (!firstByKey.has(key)) firstByKey.set(key, index);
  }
  const expected = targets.map(target => firstByKey.get(target) ?? -1);
  const linear = linearQueries(values, targets);
  requireMatches(linear, expected);
  const counts = { linear: linear.reduce((sum, index) => sum + (index < 0 ? values.length : index + 1), 0),
    build: 0, binary: 0 };
  const records = buildIndex(values, (a, b) => {
    counts.build++;
    return recordOrder(a, b);
  });
  const binary = indexedQueries(records, targets, (key, target) => {
    counts.binary++;
    return keyOrder(key, target);
  });
  requireMatches(binary, expected);
  return { config, values, targets, expected, counts, verified: true };
}

function timedBlock(now, run) {
  const results = new Array(searchBenchmarkRepeats);
  const start = now();
  for (let i = 0; i < searchBenchmarkRepeats; i++) results[i] = run(i);
  const end = now();
  const duration = Math.round((end - start) * 1000 / searchBenchmarkRepeats);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start ||
      !Number.isInteger(duration) || duration > durationLimit) {
    throw new RangeError('本次计时读数无效。');
  }
  return { duration, results };
}

export function runSearchBenchmark(raw = searchBenchmarkDefault, now = () => performance.now()) {
  const { config, values, targets, expected } = prepareSearchBenchmark(raw);
  for (let i = 0; i < searchBenchmarkWarmupCount; i++) {
    requireMatches(linearQueries(values, targets), expected);
    requireMatches(indexedQueries(buildIndex(values), targets), expected);
  }
  const timeLinear = () => {
    const { duration, results } = timedBlock(now, () => linearQueries(values, targets));
    for (const answers of results) requireMatches(answers, expected);
    return duration;
  };
  const timeIndexed = () => {
    // Each timed lookup batch uses a separately prepared index of the same data.
    const build = timedBlock(now, () => buildIndex(values));
    const binary = timedBlock(now, i => indexedQueries(build.results[i], targets));
    for (const answers of binary.results) requireMatches(answers, expected);
    return { build: build.duration, binary: binary.duration };
  };

  const rounds = Array.from({ length: config.pairs }, (_, index) => {
    let linear;
    let indexed;
    const order = index % 2 === 0 ? 'AB' : 'BA';
    if (order === 'AB') {
      linear = timeLinear();
      indexed = timeIndexed();
    } else {
      indexed = timeIndexed();
      linear = timeLinear();
    }
    return { order, linear, ...indexed };
  });
  return { config, rounds };
}

export function encodeSearchEvidence(evidence) {
  const config = readSearchBenchmarkConfig(evidence?.config);
  const rounds = evidence?.rounds;
  if (!Array.isArray(rounds) || rounds.length !== config.pairs) {
    throw new RangeError('计时记录的轮数须与实验配对数一致。');
  }
  const validated = Array.from(rounds, (item, index) => {
    const { order, linear, build, binary } = item ?? {};
    const requiredOrder = index % 2 === 0 ? 'AB' : 'BA';
    if (order !== requiredOrder || [linear, build, binary].some(value =>
      !Number.isInteger(value) || value < 0 || value > durationLimit)) {
      throw new RangeError('计时记录须按 AB、BA 交替，时长为有效的整数微秒。');
    }
    return { order, linear, build, binary };
  });
  return encodeURIComponent(JSON.stringify({ config, rounds: validated }));
}

export function decodeSearchEvidence(token) {
  if (typeof token !== 'string' || token.length > evidenceTokenLimit) return null;
  try {
    const evidence = JSON.parse(decodeURIComponent(token));
    return encodeSearchEvidence(evidence) === token ? evidence : null;
  } catch {
    return null;
  }
}
