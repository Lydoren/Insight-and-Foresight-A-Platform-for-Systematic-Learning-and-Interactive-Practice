const integerExerciseIds = ['study-minutes', 'filtered-study-minutes', 'first-sensor-reading'];
export const nativeJsonExerciseIds = Object.freeze([
  'array-byte-address',
  'stable-work-order',
  'campus-route-costs',
  'astar-reopen',
  'graph-route-bfs',
  'graph-route-traversal',
  'project-dependency-order',
  'service-queue',
  'stable-dispatch-queue',
  'parcel-hash-index',
  'knapsack-capacity-limit',
  'camera-grid-projection',
  'near-plane-clip',
  'raster-coverage-audit',
  'depth-buffer-replay',
  'diffuse-lighting',
  'affine-transform-replay',
  'device-occupancy-intervals',
  'logic-gate-trace',
  'audit-cpu-pipeline',
  'direct-cache-trace',
  'page-fault-counter',
  'scheduler-log-metrics',
  'bounded-buffer-wakeup',
  'group-split-audit',
  'pivot-linear-system',
  'sensor-pca-reconstruction',
  'report-save-recovery',
  'study-service-query',
  'study-service-retry',
  'study-service-release',
]);
export const nativeExerciseIds = Object.freeze([...integerExerciseIds, ...nativeJsonExerciseIds]);
export const nativeLanguageFiles = Object.freeze({
  java: Object.freeze({ source: 'Learner.java', adapter: 'Judge.java' }),
  c: Object.freeze({ source: 'learner.c', adapter: 'c-runner.c' }),
  cpp: Object.freeze({ source: 'learner.cpp', adapter: 'cpp-runner.cpp' }),
});

const isMinutes = value => Number.isInteger(value) && value >= 0 && value <= 1440;

export function nativeCaseFormat(exercise) {
  if (nativeJsonExerciseIds.includes(exercise)) return 'json';
  return integerExerciseIds.includes(exercise) ? 'integer' : null;
}

export function nativeFilesFor(exercise, language) {
  const format = nativeCaseFormat(exercise);
  if (!format || !Object.hasOwn(nativeLanguageFiles, language)) return null;
  const files = nativeLanguageFiles[language];
  if (format === 'integer') return { ...files, adapterAsset: files.adapter };
  if (language === 'java') return { ...files, adapterAsset: 'JsonJudge.java' };
  return { source: files.source, adapter: 'json-runner.c', adapterAsset: 'json-runner.c', header: 'shiji-json.h' };
}

const plainObject = value => value !== null && typeof value === 'object'
  && [null, Object.prototype].includes(Object.getPrototypeOf(value));
const jsonText = value => typeof value === 'string' && !/[\uD800-\uDFFF]/u.test(value);

function validJsonValue(value, depth, realInput) {
  if (depth > 64) return false;
  if (value === null || typeof value === 'boolean' || jsonText(value)) return true;
  if (typeof value === 'number') {
    return Number.isFinite(value) && (realInput || !Number.isInteger(value) || Number.isSafeInteger(value));
  }
  if (Array.isArray(value)) {
    const keys = Object.keys(value);
    return keys.length === value.length && keys.every((key, index) =>
      key === String(index) && validJsonValue(value[index], depth + 1, realInput));
  }
  return plainObject(value) && Object.entries(value).every(([key, item]) =>
    jsonText(key) && validJsonValue(item, depth + 1, realInput));
}

export function validNativeJson(value) {
  return validJsonValue(value, 0, false);
}

export function sameNativeJson(result, expected) {
  if (result === expected) return true;
  if (result === null || expected === null || typeof result !== 'object' || typeof expected !== 'object') return false;
  if (Array.isArray(result) !== Array.isArray(expected)) return false;
  const keys = Object.keys(expected);
  return Object.keys(result).length === keys.length && keys.every(key =>
    Object.hasOwn(result, key) && sameNativeJson(result[key], expected[key]));
}

const entries = (value, check, min = 0, max = Infinity) =>
  Array.isArray(value) && value.length >= min && value.length <= max && value.every(check);
const integerIn = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const isSite = value => typeof value === 'string' && /^[A-E]$/u.test(value);
const isTraversalNode = value => typeof value === 'string' && /^[A-F]$/u.test(value);
const positiveReal = value => Number.isFinite(value) && value > 0;
const unitReal = value => Number.isFinite(value) && value >= 0 && value <= 1;
const vector = (value, check = Number.isFinite) => entries(value, check, 3, 3);
const sensorPoint = value => entries(value, coordinate => integerIn(coordinate, -30, 30), 2, 2);
const direction = value => vector(value) && value.some(component => component !== 0);
const realExercises = new Set(['camera-grid-projection','diffuse-lighting']);
const affineOperations = ['scale','rotate','translate'];
const textWithin = (value, min, max) => jsonText(value) && Array.from(value).length >= min
  && Array.from(value).length <= max;

function studyServiceReleaseInput({ version, checks, observations }) {
  const name = value => textWithin(value, 1, 40);
  const status = value => integerIn(value, 100, 599);
  const validVersion = value => textWithin(value, 1, 40);
  const isCheck = item => plainObject(item) && name(item.name) && status(item.status);
  return validVersion(version) && entries(checks, isCheck, 1, 12)
    && new Set(checks.map(item => item.name)).size === checks.length
    && entries(observations, item => isCheck(item) && validVersion(item.version), 0, 40);
}

function affineInput({point,direction,scale,turn,translation,order}) {
  const pairIn = (pair, limit) => entries(pair, value=>integerIn(value,-limit,limit), 2,2);
  return pairIn(point,6) && pairIn(direction,6) && pairIn(scale,3) && pairIn(translation,6)
    && integerIn(turn,-1,2) && entries(order,key=>affineOperations.includes(key),3,3)
    && new Set(order).size===3;
}

function cameraGridInput({ view, vertices }) {
  return plainObject(view) && ['perspective','orthographic'].includes(view.mode)
    && [view.width, view.height, view.focalLength, view.distance].every(positiveReal)
    && entries(vertices, item => plainObject(item) && jsonText(item.id) && vector(item.camera), 0, 8);
}

function depthBufferInput({ width, height, rule, fragments }) {
  return integerIn(width,1,16) && integerIn(height,1,16) && ['less','lequal','off'].includes(rule)
    && entries(fragments, item => plainObject(item) && integerIn(item.x,0,width-1) && integerIn(item.y,0,height-1)
      && jsonText(item.id) && Array.isArray(item.depth) && item.depth.length === 2
      && integerIn(item.depth[0],0,1000000) && integerIn(item.depth[1],1,1000000), 0, 512);
}

function graphRouteInput({ edges, start, target }) {
  return isTraversalNode(start) && isTraversalNode(target)
    && entries(edges, edge => Array.isArray(edge) && edge.length === 2
      && edge.every(isTraversalNode) && edge[0] !== edge[1], 0, 15)
    && new Set(edges.map(([a, b]) => a < b ? a + b : b + a)).size === edges.length;
}

function dependencyOrderInput({ count, edges }) {
  const isTask = value => integerIn(value, 0, count - 1);
  return integerIn(count, 1, 8) && entries(edges, edge => entries(edge, isTask, 2, 2), 0, count * count)
    && new Set(edges.map(([from, to]) => from * count + to)).size === edges.length;
}

function pipelineInput({ forward, singlePort, program }) {
  const register = value => integerIn(value, 0, 15);
  return typeof forward === 'boolean' && typeof singlePort === 'boolean'
    && entries(program, (instruction, index) => {
      if (!plainObject(instruction)) return false;
      const { kind, reads, write, target } = instruction;
      if (!['alu','load','store','branch'].includes(kind) || !entries(reads, register, 0, 2)) return false;
      if (kind === 'alu' || kind === 'load') return register(write) && target === null;
      return write === null && (target === null || kind === 'branch' && integerIn(target, index+2, program.length-1));
    }, 1, 8);
}

function dispatchInput(operations) {
  const waiting = new Map();
  return entries(operations, item => {
    if (!plainObject(item)) return false;
    if (item.type === 'pop') {
      const next = [...waiting.entries()].reduce((best, candidate) =>
        best === null || candidate[1] < best[1] ? candidate : best, null);
      if (next) waiting.delete(next[0]);
      return true;
    }
    if (item.type !== 'push' || typeof item.id !== 'string' || !/^[A-Z][A-Z0-9]{0,2}$/u.test(item.id)
      || !integerIn(item.priority, -99, 99) || waiting.has(item.id) || waiting.size === 7) return false;
    waiting.set(item.id, item.priority);
    return true;
  }, 1, 18);
}

function schedulerLogInput({ jobs, runs }) {
  const isTime = value => Number.isSafeInteger(value) && value >= 0;
  const arrivals = new Map();
  if (!entries(jobs, job => {
    if (!plainObject(job) || !jsonText(job.id) || job.id.length === 0
      || !isTime(job.arrival) || arrivals.has(job.id)) return false;
    arrivals.set(job.id, job.arrival);
    return true;
  })) return false;

  const seen = new Set();
  let previousEnd = 0;
  const valid = entries(runs, run => {
    if (!plainObject(run) || !arrivals.has(run.id) || !isTime(run.start) || !isTime(run.end)
      || run.start < arrivals.get(run.id) || run.start < previousEnd || run.start >= run.end) return false;
    previousEnd = run.end;
    seen.add(run.id);
    return true;
  });
  return valid && seen.size === arrivals.size;
}

function groupSplitInput({ records, train, test, fallback }) {
  const isLabel = value => value === 0 || value === 1;
  const isName = value => jsonText(value) && value.length > 0 && value.length <= 24;
  const unusedIds = new Set();
  const labels = new Map();
  const validRecords = entries(records, row => {
    if (!plainObject(row) || !isName(row.id) || !isName(row.group) || !isLabel(row.label)
      || unusedIds.has(row.id) || (labels.has(row.group) && labels.get(row.group) !== row.label)) return false;
    unusedIds.add(row.id);
    labels.set(row.group, row.label);
    return true;
  }, 0, 48);
  return isLabel(fallback) && validRecords && entries(train, id => unusedIds.delete(id))
    && entries(test, id => unusedIds.delete(id));
}

const jsonInputs = {
  'array-byte-address': ({ base, width, length, indices }) => integerIn(base, 0, 1000000)
    && integerIn(width, 1, 64) && integerIn(length, 0, 1000000)
    && entries(indices, index => integerIn(index, -1000000, 1000000), 0, 128),
  'stable-work-order': ({ orders }) => entries(orders, item =>
    plainObject(item) && jsonText(item.id) && Number.isSafeInteger(item.priority))
    && new Set(orders.map(item => item.id)).size === orders.length,
  'campus-route-costs': ({ edges }) => entries(edges, item =>
    plainObject(item) && isSite(item.a) && isSite(item.b) && item.a !== item.b && integerIn(item.weight, 0, 99), 1, 10)
    && new Set(edges.map(({ a, b }) => a < b ? a + b : b + a)).size === edges.length,
  'graph-route-bfs': graphRouteInput,
  'astar-reopen': ({ network, estimate }) => (network === 'campus' || network === 'blocked')
    && integerIn(estimate, 0, 6),
  'graph-route-traversal': graphRouteInput,
  'project-dependency-order': dependencyOrderInput,
  'service-queue': ({ commands }) => entries(commands, command => Array.isArray(command)
    && (command[0] === 'join' && command.length === 2 && jsonText(command[1])
      || command[0] === 'serve' && command.length === 1)),
  'stable-dispatch-queue': ({ operations }) => dispatchInput(operations),
  'parcel-hash-index': ({ capacity, operations }) => integerIn(capacity, 3, 11) && entries(operations, item =>
    plainObject(item) && integerIn(item.key, -999, 999)
    && (item.type === 'get' || item.type === 'delete'
      || item.type === 'put' && typeof item.value === 'string' && /^[A-Z][0-9]{1,2}$/u.test(item.value)), 1, 18),
  'knapsack-capacity-limit': ({ capacity, items }) => integerIn(capacity, 0, 160) && entries(items, item =>
    plainObject(item) && integerIn(item.weight, 1, 160) && integerIn(item.value, 0, 99), 0, 20),
  'camera-grid-projection': cameraGridInput,
  'near-plane-clip': ({ near, vertices }) => integerIn(near,1,6)
    && entries(vertices, vertex => entries(vertex, (value, axis) =>
      axis === 2 ? integerIn(value,-8,16) : integerIn(value,-12,12), 3, 3), 3, 3),
  'raster-coverage-audit': ({ reference, hits }) => entries(reference, value => value === 0 || value === 1, 0, 64)
    && entries(hits, value => integerIn(value,0,8), reference.length, reference.length),
  'depth-buffer-replay': depthBufferInput,
  'diffuse-lighting': ({ normal, light, material, strength }) => direction(normal) && direction(light)
    && vector(material, unitReal) && unitReal(strength),
  'affine-transform-replay': affineInput,
  'device-occupancy-intervals': ({ appointments }) => entries(appointments, interval =>
    entries(interval, value => integerIn(value, 0, 1440), 2, 2) && interval[0] < interval[1], 0, 48),
  'logic-gate-trace': ({ gate, inputs }) => ['AND', 'OR', 'XOR'].includes(gate)
    && entries(inputs, row => entries(row, bit => bit === 0 || bit === 1, 3, 3), 0, 24),
  'audit-cpu-pipeline': pipelineInput,
  'direct-cache-trace': ({ lineBytes, addresses }) => [2, 4, 8].includes(lineBytes)
    && entries(addresses, value => integerIn(value, 0, 63), 0, 64),
  'page-fault-counter': ({ capacity, pages }) => integerIn(capacity, 1, 8)
    && entries(pages, value => integerIn(value, 0, 31), 0, 60),
  'scheduler-log-metrics': schedulerLogInput,
  'bounded-buffer-wakeup': ({ capacity, initial, mode, schedule }) => integerIn(capacity,1,4)
    && Array.isArray(initial) && initial.length <= capacity && [...initial].every(value => integerIn(value,0,20))
    && (mode === 'while' || mode === 'if') && Array.isArray(schedule) && schedule.length <= 26
    && [...schedule].every(actor => integerIn(actor,0,3)),
  'group-split-audit': groupSplitInput,
  'pivot-linear-system': ({ rows, strategy, digits }) => ['first','largest'].includes(strategy) && (digits === 2 || digits === 3)
    && entries(rows, row => entries(row, value => integerIn(value,-24000,24000), rows.length+1, rows.length+1), 2, 3),
  'sensor-pca-reconstruction': ({ points, probe, components, ddof }) => entries(points, sensorPoint, 2, 12)
    && sensorPoint(probe) && (components === 1 || components === 2) && (ddof === 0 || ddof === 1),
  'report-save-recovery': ({ method, stop }) => (method === 'overwrite' && integerIn(stop, 0, 5))
    || (method === 'replace' && integerIn(stop, 0, 6)),
  'study-service-query': ({ records, query }) => textWithin(query, 0, 120)
    && entries(records, item => plainObject(item) && textWithin(item.task, 0, 120)
      && integerIn(item.minutes, 1, 1440), 0, 30),
  'study-service-retry': ({ requests }) => entries(requests, item => plainObject(item)
    && textWithin(item.key, 1, 30) && textWithin(item.task, 0, 160) && Number.isSafeInteger(item.minutes), 0, 30),
  'study-service-release': studyServiceReleaseInput,
};

export function readNativeCaseInput(exercise, input) {
  const format = nativeCaseFormat(exercise);
  if (!format || !input || typeof input !== 'object' || Array.isArray(input)) return null;
  if (format === 'json') {
    if (!validJsonValue(input, 0, realExercises.has(exercise)) || !jsonInputs[exercise](input)) return null;
    const json = JSON.stringify(input);
    const withinLimit = exercise === 'depth-buffer-replay'
      ? new TextEncoder().encode(json).length < 180024 : json.length <= 12000;
    return withinLimit ? { json } : null;
  }
  const search = exercise === 'first-sensor-reading';
  const values = search ? input.readings : input.minutes;
  if (!Array.isArray(values) || values.length > (search ? 10000 : 60)) return null;
  if (search) {
    if (!Number.isSafeInteger(input.target)) return null;
    for (const [index, value] of values.entries()) {
      if (!Number.isSafeInteger(value) || (index > 0 && value < values[index - 1])) return null;
    }
    return { values: [...values], bound: input.target };
  }
  const bound = exercise === 'filtered-study-minutes' ? input.minMinutes : 0;
  if (!isMinutes(bound) || ![...values].every(isMinutes)) return null;
  return { values: [...values], bound };
}

export function encodeNativeCaseInput(exercise, input) {
  const data = readNativeCaseInput(exercise, input);
  if (!data) return null;
  if (nativeCaseFormat(exercise) === 'json') return data.json + '\n';
  return data.values.length + ' ' + data.bound + '\n' + data.values.join(' ') + '\n';
}

export function copyNativeCase(exercise, item) {
  if (!item || typeof item.label !== 'string' || !item.label.trim()) return null;
  const data = readNativeCaseInput(exercise, item.input);
  if (!data) return null;
  const structured = nativeCaseFormat(exercise) === 'json';
  const validExpected = structured ? validNativeJson : Number.isSafeInteger;
  if (item.expected !== undefined && !validExpected(item.expected)) return null;
  const input = structured ? JSON.parse(data.json)
    : exercise === 'first-sensor-reading' ? { readings: data.values, target: data.bound }
    : exercise === 'filtered-study-minutes' ? { minutes: data.values, minMinutes: data.bound }
      : { minutes: data.values };
  return {
    label: item.label,
    input,
    ...(item.expected === undefined ? {} : { expected: structured ? JSON.parse(JSON.stringify(item.expected)) : item.expected }),
    ...(typeof item.example === 'boolean' ? { example: item.example } : {}),
  };
}
