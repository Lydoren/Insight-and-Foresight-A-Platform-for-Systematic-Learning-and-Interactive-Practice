import { nativeCodingStarters } from './native-coding-exercises.js';
import { check, example, links, starters, withNativeStarters } from './coding-exercise-definition.js';
import { studyServiceCodingExercises } from './coding-study-service.js';
import { delayedLabelMonitor } from './coding-model-monitoring.js';
import { filterReferenceAudit } from './coding-image-verification.js';
import { importStudyTsv } from './coding-first-records.js';
import { priorityQueueAudit } from './coding-structure-verification.js';
import { reconcileCohortGroups } from './coding-cohort-metrics.js';
import { perspectiveUvSample } from './coding-texture-mapping.js';
import { gradientBacktrackStep } from './coding-gradient-backtrack.js';
import { journalValidPrefix } from './coding-journal-valid-prefix.js';
import { packetRouteTrace } from './coding-packet-route-trace.js';
import { verifyBatchSavepoint } from './coding-verify-batch-savepoint.js';
import { arrayByteAddress } from './coding-array-byte-address.js';
import { astarReopen } from './coding-astar-reopen.js';
const clusterInput = (seedIds, ...coordinates) => ({
  points: coordinates.map(([id, x, y]) => ({ id, x, y })),
  seedIds,
});
const cableObservation = (echoMv, farMv, overrides = {}) => ({
  incidentMv: 1000,
  echo: echoMv === null ? null : { mv: echoMv, roundTripNs: 150 },
  speedMmPerNs: 200,
  speedUncertaintyMmPerNs: 10,
  farMv,
  thresholdMv: 800,
  ...overrides,
});
const record = (topic, minutes) => ({ topic, minutes });
const run = (version, seed, result) => ({ version, seed, result });
const timedEvent = (at, action) => ({ at, action });
const campusGraph = (...roads) => ({ edges: roads.map(([a, b, weight]) => ({ a, b, weight })) });
const patrolGraph = (roads, start = 'A', target = 'F') => ({
  edges: roads.map(([a, b]) => [a, b]), start, target,
});
const patrolResult = (visited, path = '') => ({ visited: [...visited], path: [...path] });
const patrolComparison = (breadthVisited, breadthPath, depthVisited, depthPath) => ({
  bfs: patrolResult(breadthVisited, breadthPath),
  dfs: patrolResult(depthVisited, depthPath),
});
const patrolRoads = {
  shorter: ['AB', 'AC', 'BD', 'CE', 'CF', 'DE', 'EF'],
  tie: ['AB', 'AC', 'BD', 'CE', 'DF', 'EF'],
  disconnected: ['AB', 'AC', 'BD', 'CE', 'DE'],
  cycle: ['AB', 'AC', 'BC', 'BD', 'CE', 'DF', 'EF'],
  reverse: ['FE', 'FD', 'EC', 'DB', 'CA', 'BA'],
  complete: ['AB', 'AC', 'AD', 'AE', 'AF', 'BC', 'BD', 'BE', 'BF', 'CD', 'CE', 'CF', 'DE', 'DF', 'EF'],
};
const dispatchInput = (...operations) => ({ operations });
const dispatchArrival = (id, priority) => ({ type: 'push', id, priority });
const dispatchTake = { type: 'pop' };
const parcelInput = (capacity, ...operations) => ({ capacity, operations });
const parcelPut = (key, value) => ({ type: 'put', key, value });
const parcelGet = key => ({ type: 'get', key });
const parcelDelete = key => ({ type: 'delete', key });
const slotResult = (probes, result) => ({ probes, result });
const truthTableInputs = [[0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1],
  [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1]];
const gateComparisonInputs = [[1, 1, 0], [1, 1, 1], [0, 1, 0], [1, 0, 1]];
const truthTableRows = (...rows) => rows.map(([first, output]) => ({ first, output }));
const pipelineInput = (instructions, { forward = true, singlePort = false } = {}) => ({
  forward, singlePort,
  program: instructions.map(([kind, reads, write = null, target = null]) => ({ kind, reads, write, target })),
});
const pipelineExpected = (cycles, completed, { dataStalls = 0, portStalls = 0, flushed = 0 } = {}) => ({
  cycles, retired: completed.length, stalls: dataStalls + portStalls, flushed, dataStalls, portStalls, completed,
});
const pipelineDependency = [['alu',[2,3],1],['load',[1],4],['alu',[4,6],5],['alu',[8,9],7]];
const pipelineBranch = [['load',[1],5],['branch',[5],null,4],['store',[8]],['alu',[10,11],9],
  ['alu',[1,2],3],['alu',[7,8],6]];
const splitAuditRecords = [
  { id: 'A1', group: 'A', label: 0 }, { id: 'A2', group: 'A', label: 0 },
  { id: 'B1', group: 'B', label: 1 }, { id: 'B2', group: 'B', label: 1 },
  { id: 'C1', group: 'C', label: 0 }, { id: 'C2', group: 'C', label: 0 }, { id: 'C3', group: 'C', label: 0 },
  { id: 'D1', group: 'D', label: 1 }, { id: 'D2', group: 'D', label: 1 }, { id: 'D3', group: 'D', label: 1 },
];
const splitAuditTestIds = ['C2', 'C3', 'D2', 'D3'];
const pcaCalibrationPoints = [[5, 3], [1, 3], [3, 4], [3, 2]];
const eliminationExample = [[10,1000,1000],[1000,1000,2000]];
const eliminationLargeFactor = [[1,24000,1],[24000,24000,24000]];
const eliminationInput = (rows, strategy = 'first', digits = 2) => ({ rows, strategy, digits });
const eliminationAnswer = (status, swaps = 0, solution = [], residual = []) => ({ status, solution, residual, swaps });
const bufferInput = (capacity, initial, mode, schedule) => ({ capacity, initial, mode, schedule });
const bufferAnswer = (buffer, phases, { consumed = [], faults = [], owner = -1 } = {}) => ({
  buffer, consumed, faults, owner, phases,
});
const emptyBufferSchedule = [0,0,1,1,2,2,2,0,0,0,1,1,1];
const fullBufferSchedule = [2,2,3,3,0,0,0,2,2,2,3,3,3];
const savedReport = (visible, recovered, ready = false, acknowledged = false) =>
  ({ visible, recovered, ready, acknowledged });
const fifoTrace = [0, 1, 2, 3, 0, 1, 4, 0, 1, 2, 3, 4];
const dnsOldAddress = '192.0.2.10';
const dnsNewAddress = '198.51.100.20';
const dnsInput = (ttl, ...events) => ({ initial: { address: dnsOldAddress, ttl }, events });
const dnsQuery = (at, resolver) => ({ at, kind: 'query', resolver });
const dnsPublish = (at, ttl, address = dnsNewAddress) => ({ at, kind: 'publish', address, ttl });
const dnsAnswer = (at, resolver, address, source, ttl) => ({ at, resolver, address, source, ttl });
const replicaInitial = (committed, x, y, xOnline = true, yOnline = true) => ({
  committed, replicas:{ X:{ applied:x, online:xOnline }, Y:{ applied:y, online:yOnline } },
});
const replicaInput = (policy, initial, ...events) => ({ policy, initial, events });
const replicaCommit = (at, version, own) => ({ at, kind:'commit', version, own });
const replicaApply = (at, replica, version) => ({ at, kind:'apply', replica, version });
const replicaOnline = (at, replica, online) => ({ at, kind:'online', replica, online });
const replicaQuery = (at, preferred) => ({ at, kind:'read', preferred });
const replicaAnswer = (at, preferred, status, required, replica = null, version = null) => ({
  at, preferred, status, replica, version, required,
});
const replicaCatchup = [
  replicaCommit(1, 32, true), replicaQuery(2, 'X'), replicaCommit(3, 33, false),
  replicaApply(3, 'Y', 33), replicaQuery(4, 'X'), replicaApply(5, 'X', 32), replicaQuery(5, 'X'),
];
const summary = (selected, totalMinutes, groups) => ({ selected, totalMinutes, groups });
const group = (topic, minutes, count) => ({ topic, minutes, count });
const timing = (medianDelta, faster, equal, slower) => ({ medianDelta, faster, equal, slower });
const ticketRow = (id, score, actual, group) => ({ id, score, actual, group });
const ticketInput = (threshold, fpCost, fnCost, ...rows) => ({ rows, threshold, fpCost, fnCost });
function ticketReport(overall, web, mail) {
  const counts = ([tp, fp, tn, fn, cost]) => ({ tp, fp, tn, fn, cost });
  return { overall: counts(overall), groups: [{ group: 'web', ...counts(web) }, { group: 'mail', ...counts(mail) }] };
}
const repeatability = (consistentSeeds, conflictingSeeds, needsRepeatSeeds) => ({
  consistentSeeds, conflictingSeeds, needsRepeatSeeds,
});
const cameraGridInput = (mode, vertices, view = {}) => ({
  view: { mode, width: 420, height: 300, focalLength: 420, distance: 6, ...view }, vertices,
});
const clippedTriangle = (vertices, screen, triangles = []) => ({ vertices, screen, triangles });
const depthInput = (width, height, rule, ...fragments) => ({ width, height, rule, fragments });
const depthFragment = (x, y, id, n, d) => ({ x, y, id, depth: [n, d] });
const depthPixel = (id, n, d) => ({ id, depth: n === null ? null : [n, d] });
const diffuseInput = (normal, light, material, strength = 1) => ({ normal, light, material, strength });
const slateAlbedo = [0.25, 0.5, 0.8];
const sensorLogInput = (samples, overrides = {}) => ({
  config: {
    startMs:0, periodMs:20, slotCount:7, toleranceMs:2, adcMax:1023,
    codeA:100, millivoltsA:500, codeB:900, millivoltsB:4500, ...overrides,
  },
  samples,
});

export const codingExercises = [
  {
    id: 'study-minutes',
    title: '统计今天的学习用时',
    level: 'foundation',
    summary: '把多段学习记录合成一个总分钟数，检查空列表和零分钟记录。',
    task: '拾迹分几次完成了今天的学习。编写函数，把每段记录的分钟数加起来，供学习看板显示今日总用时。',
    input: '对象中的 minutes 是整数数组，每个元素代表一段学习记录的分钟数。',
    output: '返回所有记录的总分钟数。列表为空时返回 0。',
    constraints: [
      '数组有 0 到 60 项，每项是 0 到 1440 的整数。',
      '同一用时出现多次时，每一项都需要累计。',
    ],
    pseudocode: ['令合计为 0。', '依次读取每段用时并加到合计。', '读完后返回合计。'],
    hints: [
      '先用三项记录手算，逐行写下循环后的合计。',
      '没有记录时循环不会执行，检查初值是否就是此时的答案。',
    ],
    links: links('cs-programming', 'programming-control', 'k-programming-control', { lab: '#/experiments/studyMinutes' }),
    starters: {
      ...starters('const { minutes } = input;', 'minutes = input["minutes"]'),
      ...nativeCodingStarters['study-minutes'],
    },
    cases: [
      example('三段学习记录', { minutes: [15, 0, 25] }, 40),
      example('今天还没有记录', { minutes: [] }, 0),
      check('两段相同用时', { minutes: [6, 6] }, 12),
      check('只有零分钟', { minutes: [0, 0] }, 0),
      check('包含允许的最大用时', { minutes: [1440, 30, 1] }, 1471),
    ],
  },
  {
    id: 'filtered-study-minutes',
    title: '只累计达到门槛的学习用时',
    level: 'foundation',
    summary: '逐条读取用时，先判断是否达到门槛，再决定是否累计。',
    task: '拾迹的学习看板可以按最低时长查看记录。写一个函数，把达到最低时长的学习记录加起来，给看板显示合计。',
    input: '对象中的 minutes 是整数数组，每项代表一段学习的分钟数。minMinutes 是最低分钟数。',
    output: '返回分钟数大于或等于 minMinutes 的所有记录之和。没有符合条件的记录时返回 0。',
    constraints: [
      'minutes 有 0 到 60 项，每项都是 0 到 1440 的整数。minMinutes 也是 0 到 1440 的整数。',
      '恰好等于最低分钟数的记录也要累计。相同用时出现多次时，每一项都单独判断。',
      '低于门槛时保留之前的累计值。空列表和全部不达标都返回 0。',
    ],
    pseudocode: ['把合计初始化为 0。','逐项拿出分钟数。达到门槛时加入合计。','检查完全部记录后返回合计。'],
    hints: [
      '试试 [15, 0, 25] 和 25 分钟门槛。前两项保持合计不变，最后一项恰好达到门槛。',
      '在循环外初始化与返回。将空列表、相同用时和刚好达到门槛的记录各运行一次来验证。',
    ],
    links: links('cs-programming', 'programming-control', 'k-programming-control', { lab: '#/experiments/studyMinutes' }),
    starters: {
      ...starters('const { minutes, minMinutes } = input;',
        'minutes, min_minutes = input["minutes"], input["minMinutes"]'),
      ...nativeCodingStarters['filtered-study-minutes'],
    },
    cases: [
      example('最后一段刚好达到门槛', {minutes:[15,0,25],minMinutes:25}, 25),
      example('两个相同用时都达到门槛', {minutes:[3,7,8,7],minMinutes:7}, 22),
      check('全部低于门槛包括零分钟', {minutes:[0,1,2],minMinutes:3}, 0),
      check('零门槛保留合法零值和多条记录', {minutes:[0,6,0,6],minMinutes:0}, 12),
      check('空列表直接返回初值', {minutes:[],minMinutes:10}, 0),
      check('最大门槛仍包含等于上限的两项', {minutes:[1439,1440,0,1440],minMinutes:1440}, 2880),
      check('累计完整的 60 项输入', {minutes:Array(60).fill(1440),minMinutes:1440}, 86400),
    ],
  },
  {
    id: 'valid-study-records',
    title: '为学习报告筛选有效记录',
    level: 'foundation',
    summary: '区分字段合法性和筛选条件，避免把文本或空白混入统计。',
    task: '学习记录从多个页面合并，可能有错误类型或空主题。返回有效且达到最低用时的原记录，供下一步汇总。',
    input: '对象包含 records 和 minMinutes。records 是由带 topic、minutes 字段的记录组成的数组。minMinutes 是最低分钟数。',
    output: '返回符合条件的原记录数组，保留输入顺序和字段值。',
    constraints: [
      '主题必须是字符串，去掉两端空白后至少有一个字符。通过校验后将原值放入结果。',
      '用时必须是 0 到 1440 的整数数值。数字字符串、布尔值和小数均不合格。',
      '保留用时大于或等于 minMinutes 的有效记录。该阈值本身是 0 到 1440 的整数。',
    ],
    pseudocode: ['为通过检查的记录建立空列表。', '每行先核对主题和用时类型，再核对用时范围。', '达到阈值时把这条原记录放入列表。'],
    hints: [
      'JavaScript 可以用 Number.isInteger 判断整数。Python 可以用 type(value) is int 排除布尔值。',
      '先验证字段再做大小比较。用 truthy 判断分钟数会误删合法的 0。',
    ],
    links: links('cs-cli-project', 'cs-cli-project-read-json', 'n-cs-cli-project-read-json', { lab: '#/experiments/textBytes' }),
    starters: starters('const { records, minMinutes } = input;', 'records, min_minutes = input["records"], input["minMinutes"]'),
    cases: [
      example('阈值边界与字符串分钟数', { records: [record('算法', 10), record('编程', 0), record('图形', '12'), record('  ', 18)], minMinutes: 10 }, [record('算法', 10)]),
      example('零分钟也可能合格', { records: [record('预习', false), record('复习', 0), record(null, 2)], minMinutes: 0 }, [record('复习', 0)]),
      check('分钟数允许范围', { records: [record('甲', 1441), record('乙', 1440), record('丙', 9.5), record('丁', -1)], minMinutes: 0 }, [record('乙', 1440)]),
      check('保留原来顺序和空格', { records: [record(' 图形 ', 12), record('算法', 18), record('图形', 11)], minMinutes: 12 }, [record(' 图形 ', 12), record('算法', 18)]),
      check('空列表', { records: [], minMinutes: 0 }, []),
    ],
  },
  {
    id: 'utf8-byte-budget',
    title: '核算文本文件的 UTF-8 字节数',
    level: 'foundation',
    summary: '保留字符原来的码点顺序，计算写入文件时每项占几字节。',
    task: '学习日志需要在保存前显示 UTF-8 文件大小。遍历原文字，按 Unicode 标量值的范围计算每项的字节数，并求总数。文件直接写入原有文字，字节数从第一个字符累计。',
    input: '对象中的 text 是 Unicode 文本。输入的每个码点都是有效的 Unicode 标量值。',
    output: '返回 { perScalar, totalBytes }。perScalar 是按原顺序排列的字节宽度数组，totalBytes 是累计的字节数。',
    constraints: [
      '文字包含 0 到 100 个 Unicode 标量。空文字返回空数组和 0 字节。',
      'UTF-8 的字节宽度分界在 U+007F、U+07FF 和 U+FFFF。超过最后一个分界用四字节。',
      '保留原字形所对应的全部码点。预组合重音和字母后接组合重音分别按各自的码点计算。',
    ],
    pseudocode: ['建立字节宽度列表，令累计值为 0。', '从头读取一个完整的 Unicode 标量，按数值所属范围得到字节宽度。', '把宽度依次放入列表，并加到累计值。'],
    hints: [
      'JavaScript 用 for…of 遍历文本，再用 character.codePointAt(0) 取数值。Python 遍历文本时可用 ord(character)。',
      '从最小的宽度范围开始判断。U+007F 恰好用一字节，紧邻的 U+0080 用二字节。',
    ],
    links: links('cs-computer-use', 'cs-computer-use-editor', 'n-cs-computer-use-editor',
      { lab: '#/experiments/textBytes/from/n-cs-computer-use-editor' }),
    starters: starters('const { text } = input;', 'text = input["text"]'),
    cases: [
      example('字母、汉字与表情', { text: 'A汉😀' }, { perScalar: [1, 3, 4], totalBytes: 8 }),
      example('两种重音写法', { text: 'ée\u0301' }, { perScalar: [2, 1, 2], totalBytes: 5 }),
      check('空文本', { text: '' }, { perScalar: [], totalBytes: 0 }),
      check('纯英文文件名', { text: 'cat.txt' }, { perScalar: [1, 1, 1, 1, 1, 1, 1], totalBytes: 7 }),
      check('一字节与二字节的分界', { text: String.fromCodePoint(0x7f, 0x80) }, { perScalar: [1, 2], totalBytes: 3 }),
      check('二字节与三字节的分界', { text: String.fromCodePoint(0x7ff, 0x800) }, { perScalar: [2, 3], totalBytes: 5 }),
      check('三字节与四字节的分界', { text: String.fromCodePoint(0xffff, 0x10000) }, { perScalar: [3, 4], totalBytes: 7 }),
    ],
  },
  {
    id: 'first-sensor-reading',
    title: '定位第一条相同的传感器读数',
    level: 'algorithms',
    summary: '用二分查找处理重复值、空输入和未命中。',
    task: '采样仪已经按读数从小到大排列了记录，并保留相同读数的原顺序。定位第一条等于目标的记录，供界面跳到它对应的时间。',
    input: '对象包含 readings 和 target。readings 是从小到大排列的整数数组，target 是目标读数。',
    output: '返回第一个等于目标的下标，从 0 开始计数。没有命中的项时返回 -1。',
    constraints: [
      '数组可以为空，允许负读数和重复值。',
      '尝试用二分查找。遇到相等的中点时，左边仍可能有相同读数。测试核对返回值。',
    ],
    pseudocode: ['把候选区间设为从 0 到数组长度，右端不包含。', '若中点的读数小于目标，把左端改为中点后一位。否则把右端改为中点。', '区间合拢后确认下标有效且对应读数等于目标。'],
    hints: [
      '可以先找第一个大于或等于目标的位置，再检查它是否正好匹配。',
      '右边界最初是数组长度。边界最后可能停在数组以外，读值前先判断。',
    ],
    links: links('cs-algorithms', 'binary-search', 'k-binary-search', { lab: '#/experiments/binary' }),
    starters: {
      ...starters('const { readings, target } = input;', 'readings, target = input["readings"], input["target"]'),
      ...nativeCodingStarters['first-sensor-reading'],
    },
    cases: [
      example('重复目标读数', { readings: [1, 3, 3, 3, 8], target: 3 }, 1),
      example('目标夹在两条记录之间', { readings: [1, 4, 8], target: 5 }, -1),
      check('最左端重复', { readings: [-7, -7, -3, 0], target: -7 }, 0),
      check('最右端命中', { readings: [1, 4, 8], target: 8 }, 2),
      check('空输入', { readings: [], target: 2 }, -1),
      check('目标大于全部读数', { readings: [1, 1, 2], target: 3 }, -1),
    ],
  },
  arrayByteAddress,
  {
    id: 'stable-work-order',
    title: '按优先级稳定整理工单',
    level: 'algorithms',
    summary: '保留同优先级工单的到达顺序，并对照插入排序与归并排序的轨迹。',
    task: '实验室收到一批报修工单。待办列表需要先显示优先级数字较小的工单。优先级相同时，让先到的工单继续排在前面。',
    input: '对象包含 orders 数组，数组顺序就是到达顺序。每张工单都含有唯一的字符串 id 和整数 priority。',
    output: '返回排序后的工单 id 数组。按 priority 从小到大排列，同优先级按原到达顺序排列。',
    constraints: [
      '输入可以是空列表。优先级可为负数、零或正数，工单编号排列与到达先后无关。',
      '练习可手写插入排序或归并排序。测试会比较完整的工单编号序列。',
    ],
    pseudocode: [
      '按到达顺序读取下一张工单。',
      '在已排序列表中从末尾向前找位置，向右移动优先级数字比它大的工单。',
      '遇到优先级数字小于或等于它的工单就停，把新工单放在后面。',
      '全部工单安放后，按结果顺序取出每张工单的 id。',
    ],
    hints: [
      '插入排序向左移动当前工单时，用严格的大于条件。',
      '归并相邻两段时，优先级相等就先取左段，因为左段工单先到。',
    ],
    links: links('cs-algorithm-design', 'cs-algorithm-design-divide-and-merge', 'n-cs-algorithm-design-divide-and-merge',
      { lab: '#/algorithm-workbench/sort' }),
    starters: withNativeStarters('stable-work-order', 'const { orders } = input;', 'orders = input["orders"]'),
    cases: [
      example('同优先级按到达顺序', { orders: [{ id: 'Z9', priority: 4 }, { id: 'K3', priority: 1 },
        { id: 'A2', priority: 4 }, { id: 'B1', priority: 1 }] }, ['K3', 'B1', 'Z9', 'A2']),
      example('负数与零优先级', { orders: [{ id: 'P6', priority: 0 }, { id: 'M2', priority: -3 },
        { id: 'A8', priority: -3 }, { id: 'F4', priority: 3 }] }, ['M2', 'A8', 'P6', 'F4']),
      check('空工单列表', { orders: [] }, []),
      check('全部同优先级', { orders: [{ id: 'C2', priority: 1 }, { id: 'B1', priority: 1 },
        { id: 'C1', priority: 1 }, { id: 'A9', priority: 1 }] }, ['C2', 'B1', 'C1', 'A9']),
      check('逆序优先级', { orders: [{ id: 'A1', priority: 99 }, { id: 'B2', priority: 0 },
        { id: 'C3', priority: -99 }] }, ['C3', 'B2', 'A1']),
      check('相同优先级分布在两半', { orders: [{ id: 'Q3', priority: 2 }, { id: 'R9', priority: 4 },
        { id: 'D3', priority: 0 }, { id: 'G4', priority: 2 }, { id: 'B5', priority: 4 },
        { id: 'X2', priority: 0 }] }, ['D3', 'X2', 'Q3', 'G4', 'R9', 'B5']),
      check('单张工单', { orders: [{ id: 'T6', priority: -1 }] }, ['T6']),
    ],
  },
  {
    id: 'campus-route-costs',
    title: '比较校园小车的两种选路指标',
    level: 'algorithms',
    summary: '在同一张无向图上求出最少经过道路条数和最低行驶成本。',
    task: '校园小车要从仓库 A 到收件点 E。控制台需要分别显示最少经过几条道路和最低行驶成本。两项估计各自选择合适的路线。',
    input: '对象包含 edges 数组。每项 {a, b, weight} 表示一条可双向通行的道路。a、b 是 A 至 E 中的不同地点，weight 为 0 至 99 的整数。',
    output: '返回对象 {fewestHops, leastCost}。fewestHops 是从 A 到 E 的最少道路条数，leastCost 是最低道路权重和。E 不可达时，两项均为 null。',
    constraints: [
      '全图有 1 至 10 条道路，同一对地点至多出现一次。输入中的 a、b 可按任意顺序列出。',
      '起点固定为 A，终点固定为 E。只需返回两个数值。存在多条并列最优路线时，结果仍然唯一。',
    ],
    pseudocode: [
      '为每条道路登记两个方向，得到各地点的邻接表。',
      '用先进先出的队列从 A 按层访问，把第一次抵达某地点的层数记为最少道路条数。',
      '另起一轮计算，从 A 将成本记为 0，反复确定暂定成本最低的地点。',
      '检查从刚确定的地点出发的每条道路，用更低的总成本更新邻居。E 被确定或再无可达地点时，返回两个指标。',
    ],
    hints: [
      '第一次发现 E 时，广度优先搜索已经得到其最少道路条数。求最低成本时，要等 E 成为暂定成本最低且尚未确定的地点。',
      '顶点只有五个，求最低成本可以每轮扫描这五个顶点。用显式的缺失值表示不可达，因为成本为 0 的路线也可能存在。',
    ],
    links: links('cs-graphs', 'cs-graphs-5', 'n-cs-graphs-5', { lab: '#/algorithm-workbench/path' }),
    starters: withNativeStarters('campus-route-costs', 'const { edges } = input;', 'edges = input["edges"]'),
    cases: [
      example('少走道路的路线成本更高', campusGraph(['A', 'B', 9], ['B', 'E', 6], ['A', 'C', 2], ['C', 'D', 2], ['D', 'E', 3]),
        { fewestHops: 2, leastCost: 7 }),
      example('收件点在另一个连通分量', campusGraph(['A', 'B', 4], ['C', 'E', 3]),
        { fewestHops: null, leastCost: null }),
      check('两条路线同为最低成本', campusGraph(['A', 'E', 7], ['A', 'B', 2], ['B', 'E', 5], ['A', 'C', 1], ['C', 'D', 1], ['D', 'E', 8]),
        { fewestHops: 1, leastCost: 7 }),
      check('松弛后更新暂定成本', campusGraph(['A', 'E', 12], ['A', 'B', 9], ['A', 'C', 1], ['B', 'C', 1], ['B', 'E', 2]),
        { fewestHops: 1, leastCost: 4 }),
      check('免费道路可以连出零成本路线', campusGraph(['A', 'B', 0], ['B', 'C', 0], ['C', 'E', 0], ['A', 'E', 8]),
        { fewestHops: 1, leastCost: 0 }),
      check('道路端点逆序输入', campusGraph(['D', 'A', 2], ['E', 'D', 3]),
        { fewestHops: 2, leastCost: 5 }),
    ],
  },
  astarReopen,
  {
    id: 'service-queue',
    title: '模拟打印任务排队',
    level: 'algorithms',
    summary: '用先进先出规则处理交错的入队、服务与空队列事件。',
    task: '实验室的一台打印机每次只领取一项任务。按顺序回放事件，找出每次领取到了哪个任务，以及最终还剩下哪些任务。',
    input: '对象中的 commands 是事件数组。["join", "任务号"] 表示任务到达，["serve"] 表示打印机尝试领取一项。',
    output: '返回对象 {served, waiting}。served 记录每次领取的任务号，空队列时记 null。waiting 记录最后还在队里的任务号。',
    constraints: [
      '初始队列为空，输入只包含这两种事件。',
      '新任务进入队尾，领取取出队首。waiting 的第一项是下一次最先领取的任务。',
    ],
    pseudocode: ['建立等待队列与领取记录。', '到达事件把任务号放到队尾。', '领取事件把队首移出并记入结果。没有队首时记录 null。'],
    hints: [
      '按事件来处理，一次领取只取出一个任务。',
      '检查调用空队列时的返回。正确处理空领取后，下一个到达事件仍要正常入队。',
    ],
    links: links('cs-sequences', 'cs-sequences-6', 'n-cs-sequences-6', { lab: '#/experiments/queueFeedback' }),
    starters: withNativeStarters('service-queue', 'const { commands } = input;', 'commands = input["commands"]'),
    cases: [
      example('两项到达后领取一项', { commands: [['join', 'A'], ['join', 'B'], ['serve']] }, { served: ['A'], waiting: ['B'] }),
      example('在空队列尝试领取', { commands: [['serve'], ['join', '图表'], ['serve'], ['serve']] }, { served: [null, '图表', null], waiting: [] }),
      check('入队和服务交错', { commands: [['join', 'A'], ['join', 'B'], ['serve'], ['join', 'C'], ['serve'], ['join', 'D']] }, { served: ['A', 'B'], waiting: ['C', 'D'] }),
      check('只有等待任务', { commands: [['join', 'R13'], ['join', 'R1']] }, { served: [], waiting: ['R13', 'R1'] }),
      check('没有事件', { commands: [] }, { served: [], waiting: [] }),
    ],
  },
  {
    id: 'graph-route-bfs',
    title: '为巡检小车找最少经过路段的路线',
    level: 'algorithms',
    summary: '用队列逐层搜索，分别记录检查顺序和小车要走的路线。',
    task: '巡检小车要从一个站点去另一个站点，每条通道按一段计算。用广度优先搜索找出经过路段最少的一条路线，并留下检查顺序，便于和实验回放核对。',
    input: '对象包含 edges、start 和 target。站点固定为 A 至 F。edges 的每项是两个不同站点，例如 ["A", "C"]，代表一条双向通道。',
    output: '返回 {visited, path}。visited 记录从队首取出站点的顺序，包含起点和已到达的目标。path 从起点到目标，包含两端，无法到达时为 []。',
    constraints: [
      'edges 可有 0 至 15 条通道，每对站点至多一条。输入边的顺序和每项两个端点的先后可以任意排列。',
      '按站点字母顺序查看邻居，首次入队时就标记并保留前驱。取出目标时立即停止。',
      '起点等于目标时，visited 和 path 各包含这个站点。',
    ],
    pseudocode: [
      '为 A 至 F 建立邻接表，把每条边加入两个方向，并对每个站点的邻居按字母顺序排列。',
      '把起点标记为已发现并放进队列。每次取出队首，把它追加到 visited。',
      '如果取出的是目标，沿前驱回到起点并反转这条路线。否则为每个尚未发现的邻居记录前驱并入队。',
      '如果队列用尽仍没有取出目标，保留已检查顺序并返回空路线。',
    ],
    hints: [
      '在两条分支汇合时，已入队的站点可能还没有被取出。保留它第一次入队的前驱。',
      '先用实验回放核对默认场景，再把输入通道的顺序全部反过来。两次结果应相同。',
    ],
    links: links('cs-graphs', 'cs-graphs-2', 'n-cs-graphs-2', { lab: '#/computer-visual/traversal/shorter' }),
    starters: withNativeStarters('graph-route-bfs', 'const { edges, start, target } = input;',
      'edges, start, target = input["edges"], input["start"], input["target"]'),
    cases: [
      example('两条走法中选更短的一条', patrolGraph(patrolRoads.shorter), patrolResult('ABCDEF', 'ACF')),
      example('同层站点按字母顺序先后入队', patrolGraph(patrolRoads.tie), patrolResult('ABCDEF', 'ABDF')),
      check('目标断开，队列用尽后停止', patrolGraph(patrolRoads.disconnected), patrolResult('ABCDE')),
      check('有环时保留首次入队的前驱', patrolGraph(patrolRoads.cycle), patrolResult('ABCDEF', 'ABDF')),
      check('边顺序与端点顺序颠倒，路线仍一致', patrolGraph(patrolRoads.reverse), patrolResult('ABCDEF', 'ABDF')),
      check('起点就是目标时不继续扩展', patrolGraph(['DA', 'BF'], 'D', 'D'), patrolResult('D', 'D')),
      check('空通道清单仍能检查起点', patrolGraph([], 'B', 'F'), patrolResult('B')),
      check('全连通时取出目标即停', patrolGraph(patrolRoads.complete, 'F', 'A'), patrolResult('FA', 'FA')),
    ],
  },
  {
    id: 'graph-route-traversal',
    title: '比较两种图搜索的检查顺序和路线',
    level: 'algorithms',
    summary: '给 BFS 和 DFS 使用同一张巡检图，对照队列、递归分支和两条返回路线。',
    task: '巡检控制台要并排显示两种寻找目标的方法。对同一张图分别实现逐层扩展的 BFS 和沿分支深入的 DFS，返回各自实际检查的站点与找到的路线。',
    input: '对象包含 edges、start 和 target。站点固定为 A 至 F。edges 的每项有两个不同站点，代表一条双向通道。',
    output: '返回 {bfs, dfs}。两项都包含 visited 和 path 数组。visited 记录 BFS 出队或 DFS 进入站点的顺序。path 包含起点和目标，无法到达时为 []。',
    constraints: [
      'edges 有 0 至 15 条边，每对站点至多一条。输入边和每条边的端点顺序可以任意排列。两种搜索都按字母顺序查看邻居。',
      'BFS 首次入队时标记，取出时记录 visited。DFS 进入站点时标记并记录 visited，沿当前分支深入，回溯后才进入下一分支。',
      '选中目标就停止当前搜索。起点等于目标时，两种搜索都只访问起点，路线也只有这一个站点。',
    ],
    pseudocode: [
      '保存同一份有序邻接表，分别为两次搜索创建访问记录。不要共用已发现或已访问的状态。',
      'BFS 用队列扩展站点，记录首次入队的前驱。取出目标后回溯前驱得到路线。',
      'DFS 进入一个未访问站点就标记，按邻居顺序继续深入。保存当前分支；到达目标时返回分支路径，并停止其余搜索。',
      '任一搜索耗尽候选后仍未到达目标，就给它保留 visited 并返回空 path。',
    ],
    hints: [
      '对照有环图。BFS 可能已经发现了一个候选，而 DFS 仍会从当前分支率先进入这个站点。',
      'DFS 回退时从当前路线移出站点，但保留它在 visited 中的记录。提前停止时，尚未访问的候选也不写入 visited。',
    ],
    links: links('cs-graphs', 'cs-graphs-3', 'n-cs-graphs-3', { lab: '#/computer-visual/traversal/shorter' }),
    starters: withNativeStarters('graph-route-traversal', 'const { edges, start, target } = input;',
      'edges, start, target = input["edges"], input["start"], input["target"]'),
    cases: [
      example('逐层搜索与沿分支深入得到不同路线', patrolGraph(patrolRoads.shorter), patrolComparison('ABCDEF', 'ACF', 'ABDECF', 'ABDECF')),
      example('有环时两种搜索都只访问每个站点一次', patrolGraph(patrolRoads.cycle), patrolComparison('ABCDEF', 'ABDF', 'ABCEF', 'ABCEF')),
      check('路线可以相同，检查顺序仍然不同', patrolGraph(patrolRoads.tie), patrolComparison('ABCDEF', 'ABDF', 'ABDF', 'ABDF')),
      check('无法到达时仍保留各自的检查顺序', patrolGraph(patrolRoads.disconnected), patrolComparison('ABCDE', '', 'ABDEC', '')),
      check('输入顺序颠倒后仍按字母顺序探索', patrolGraph(patrolRoads.reverse), patrolComparison('ABCDEF', 'ABDF', 'ABDF', 'ABDF')),
      check('起点是目标，两边直接完成', patrolGraph(['DA', 'BF'], 'D', 'D'), patrolComparison('D', 'D', 'D', 'D')),
      check('空通道清单无法到达其他站点', patrolGraph([], 'B', 'F'), patrolComparison('B', '', 'B', '')),
      check('选中目标后两边都不再访问候选', patrolGraph(patrolRoads.complete, 'F', 'A'), patrolComparison('FA', 'FA', 'FA', 'FA')),
    ],
  },
  {
    id: 'project-dependency-order',
    title: '安排项目任务顺序',
    level: 'algorithms',
    summary: '逐项挑出前置条件已经满足的任务。项目卡住时，找出一条闭合依赖链。',
    task: '整理项目的采集、清洗、核对和发布流程。每步从当前可以开始的任务中取编号最小的一项。若还有任务卡住，列出它们，再沿依赖边指出一条环。',
    input: '对象包含 count 和 edges。任务编号为 0 到 count−1。edges 的每一项 [a,b] 表示完成 a 后才能开始 b。',
    output: '返回 {order, blocked, cycle}。order 是实际完成顺序，blocked 是按编号升序排列的未完成任务；cycle 是一条首尾编号相同的有向环。全部完成时，blocked 和 cycle 均为 []。',
    constraints: [
      'count 是 1 到 8 的整数。两端都必须是合法编号，每条有向边至多出现一次，允许任务依赖自己。',
      '每轮都从当前入度为 0 的未完成任务中选编号最小者。完成一项后，立即更新其后继的入度。',
      '卡住后，只在剩余任务中搜索。按编号升序选 DFS 起点，也按升序访问后继。用遇到的第一条指向当前路径的回边，截出从被指回的任务到当前任务的片段，再重复被指回的编号闭合环。',
    ],
    pseudocode: [
      '建立后继表和入度数组，将每个后继列表按编号排序。',
      '找当前编号最小的零入度任务，记录到 order，并把它所有后继的入度减一。重复直到找不到可做任务。',
      '把尚未完成的任务按编号写入 blocked。若仍有任务，依次从未访问的剩余任务开始深度搜索。',
      '保存当前 DFS 路径。遇到指向路径中任务的边，截取环并停止。若某任务依赖自己，环就是 [v,v]。',
    ],
    hints: [
      '每轮从编号 0 起扫描即可。新解锁的任务可能比此前已经就绪的任务更小。',
      '分别标记正在当前路径中与已搜索完的任务。能构成当前环的回边指向当前路径。',
    ],
    links: links('cs-graphs', 'cs-graphs-4', 'n-cs-graphs-4', { lab: '#/experiments/dependencyOrder' }),
    starters: withNativeStarters('project-dependency-order', 'const { count, edges } = input;', 'count, edges = input["count"], input["edges"]'),
    cases: [
      example('交付前完成所有前置任务',
        { count:6, edges:[[0,2],[1,2],[2,3],[2,4],[3,5],[4,5]] },
        { order:[0,1,2,3,4,5], blocked:[], cycle:[] }),
      example('循环依赖阻塞后续任务',
        { count:6, edges:[[0,2],[1,2],[2,3],[2,4],[3,5],[4,5],[4,2]] },
        { order:[0,1], blocked:[2,3,4,5], cycle:[2,4,2] }),
      check('新解锁的低编号优先于已经就绪的高编号',
        { count:4, edges:[[1,0],[0,2]] }, { order:[1,0,2,3], blocked:[], cycle:[] }),
      check('有环时仍完成其他独立任务',
        { count:6, edges:[[0,1],[1,2],[2,1],[2,3],[4,5]] },
        { order:[0,4,5], blocked:[1,2,3], cycle:[1,2,1] }),
      check('自环和它阻塞的后续任务分别记录',
        { count:4, edges:[[0,0],[0,2],[1,3]] }, { order:[1,3], blocked:[0,2], cycle:[0,0] }),
      check('依赖边乱序时仍以首条回边截取实际环',
        { count:7, edges:[[5,1],[4,5],[2,6],[4,3],[1,3],[3,4]] },
        { order:[0,2,6], blocked:[1,3,4,5], cycle:[3,4,3] }),
      check('八项任务可以完全独立',
        { count:8, edges:[] }, { order:[0,1,2,3,4,5,6,7], blocked:[], cycle:[] }),
    ],
  },
  {
    id: 'stable-dispatch-queue',
    title: '按优先级领取实验室任务',
    level: 'algorithms',
    summary: '处理交错的任务到达和领取。同优先级时，先到的任务先领取。',
    task: '实验室收到设备巡检和报修任务。每次有人领取任务时，需要从当前等待列表中选择优先级数字最小的任务。数字相同时，先提交的任务先领取。',
    input: '对象包含 operations 数组。{type: "push", id, priority} 表示任务到达，{type: "pop"} 表示尝试领取任务。',
    output: '返回每次领取的结果，按发生顺序组成数组。有任务时写入编号，队列为空时写入 null。只到达而无人领取时返回空数组。',
    constraints: [
      '初始队列为空。有 1 至 18 次操作，任一时刻最多有 7 个任务等待。优先级是 −99 至 99 的整数。',
      '任务编号为 1 至 3 位，以大写英文字母开头，其余位可用大写英文字母或数字。等待中的编号各不相同，任务被取走后可再次使用这个编号。',
    ],
    pseudocode: [
      '依次处理事件，给每次到达记录一个递增的序号。',
      '选择任务时先比较优先级数字。数字相同，再比较这一次入队的序号。',
      '处理领取事件时，从等待列表中取出最优任务并记录编号。没有等待任务时记录 null。',
    ],
    hints: [
      '可以先用数组扫描等待列表，再改用二叉最小堆。两种方法要遵循同一个比较规则。',
      '用编号查找任务与按到达顺序选择是两件事。编号重新入队时，记录的是本次到达顺序。',
    ],
    links: links('cs-trees', 'cs-trees-5', 'n-cs-trees-5', { lab: '#/experiments/priorityQueue' }),
    starters: withNativeStarters('stable-dispatch-queue', 'const { operations } = input;', 'operations = input["operations"]'),
    cases: [
      example('后来的紧急任务先领取，同级仍按到达顺序', dispatchInput(
        dispatchArrival('Z3', 2), dispatchArrival('A4', 2), dispatchArrival('U1', -2),
        dispatchTake, dispatchTake, dispatchTake), ['U1', 'Z3', 'A4']),
      example('空队列可继续接收零优先级任务', dispatchInput(
        dispatchTake, dispatchArrival('K1', 0), dispatchTake, dispatchTake), [null, 'K1', null]),
      check('复用编号时以本次到达顺序为准', dispatchInput(
        dispatchArrival('R1', -1), dispatchTake, dispatchArrival('R2', 4), dispatchArrival('R1', 4),
        dispatchTake, dispatchTake), ['R1', 'R2', 'R1']),
      check('连续取走堆顶后保持同级顺序', dispatchInput(
        dispatchArrival('M1', 3), dispatchArrival('Z9', 3), dispatchArrival('A4', 3), dispatchArrival('U4', -10),
        dispatchTake, dispatchTake, dispatchTake, dispatchTake), ['U4', 'M1', 'Z9', 'A4']),
      check('负数、零和正数交错领取', dispatchInput(
        dispatchArrival('W1', 99), dispatchArrival('Z1', 0), dispatchArrival('N1', -99), dispatchTake,
        dispatchArrival('N2', -1), dispatchTake, dispatchTake, dispatchTake), ['N1', 'N2', 'Z1', 'W1']),
      check('只有入队操作', dispatchInput(dispatchArrival('A1', 13), dispatchArrival('B1', 1)), []),
      check('七个同级任务依次领取', dispatchInput(
        dispatchArrival('M7', 3), dispatchArrival('K6', 3), dispatchArrival('J5', 3), dispatchArrival('H4', 3),
        dispatchArrival('F3', 3), dispatchArrival('D2', 3), dispatchArrival('B1', 3),
        dispatchTake, dispatchTake, dispatchTake, dispatchTake, dispatchTake, dispatchTake, dispatchTake
      ), ['M7', 'K6', 'J5', 'H4', 'F3', 'D2', 'B1']),
    ],
  },
  {
    id: 'parcel-hash-index',
    title: '实现快递柜取件码索引',
    level: 'algorithms',
    summary: '用线性探查处理写入、查询和删除，逐次核对返回结果及检查过的槽数。',
    task: '快递柜用取件码查储物格编号。不同取件码可能从同一个槽开始探查。实现索引，使取件码在冲突、更新和删除后仍能查到正确的储物格。',
    input: 'capacity 是槽数。operations 按发生顺序列出操作。每项有 type 和整数 key，写入操作 put 还带储物格编号 value，例如 A12。get 查询，delete 删除。',
    output: '返回与操作顺序一致的数组。每项 {probes, result} 中 probes 是实际检查的槽数。put 返回从 0 开始的写入槽号，写不进去时返回 null。get 返回储物格编号或 null。delete 返回 true 或 false。',
    constraints: [
      '容量为 3 至 11，含 1 至 18 项操作。取件码是 −999 至 999 的整数，储物格编号由一个大写英文字母和一至两位数字组成。',
      '初始所有槽从未使用。遇到冲突时每次向右移动一个槽，越过末尾后回到槽 0，每项操作最多检查一整圈。',
      '删除保留标记。只有确认取件码不存在后才能把新键写进第一个可用位置。键已存在时在原槽更新。',
    ],
    pseudocode: [
      '把取件码对槽数取模，得到 0 至 capacity−1 的起点。',
      '逐槽探查。检查一个槽就加一次计数，记住第一个曾删除的槽，遇到匹配的键立即处理。',
      '遇到从未使用的槽或完成整圈后结束。未找到的查询返回 null，未找到的删除返回 false。',
      '未找到的写入优先复用记下的槽，其次使用从未使用的槽。两个位置都没有时返回 null。',
    ],
    hints: [
      'JavaScript 中负数的余数仍可能为负，用 ((key % capacity) + capacity) % capacity 归到槽号范围。',
      '删除标记会被后续探查经过。若后面还有相同取件码，写入应更新它，否则会留下两份记录。',
    ],
    links: links('cs-trees', 'cs-trees-hash-tombstones', 'n-cs-trees-hash-tombstones', { lab: '#/experiments/hashIndex' }),
    starters: withNativeStarters('parcel-hash-index',
      'const { capacity, operations } = input;', 'capacity, operations = input["capacity"], input["operations"]'),
    cases: [
      example('负数键从表尾绕回槽 0', parcelInput(5,
        parcelPut(-1, 'A12'), parcelPut(4, 'B14'), parcelGet(4), parcelGet(-1), parcelDelete(4), parcelGet(4)
      ), [slotResult(1, 4), slotResult(2, 0), slotResult(2, 'B14'), slotResult(1, 'A12'), slotResult(2, true), slotResult(3, null)]),
      example('越过删除标记更新原槽', parcelInput(5,
        parcelPut(1, 'A17'), parcelPut(6, 'B27'), parcelDelete(1), parcelGet(6), parcelPut(6, 'C33'), parcelPut(11, 'D25'), parcelGet(6)
      ), [slotResult(1, 1), slotResult(2, 2), slotResult(1, true), slotResult(2, 'B27'), slotResult(2, 2), slotResult(3, 1), slotResult(2, 'C33')]),
      check('空表查询和删除只探查一次', parcelInput(5,
        parcelGet(-2), parcelDelete(-2), parcelPut(-2, 'A9'), parcelGet(-2)
      ), [slotResult(1, null), slotResult(1, false), slotResult(1, 3), slotResult(1, 'A9')]),
      check('满表找不到新键仍可更新旧键', parcelInput(3,
        parcelPut(0, 'A4'), parcelPut(1, 'B7'), parcelPut(2, 'C9'), parcelGet(3), parcelPut(3, 'D8'), parcelDelete(3), parcelPut(1, 'D12'), parcelGet(1)
      ), [slotResult(1, 0), slotResult(1, 1), slotResult(1, 2), slotResult(3, null), slotResult(3, null), slotResult(3, false), slotResult(1, 1), slotResult(1, 'D12')]),
      check('没有未使用槽时整圈探查后仍能复用', parcelInput(3,
        parcelPut(0, 'A4'), parcelPut(3, 'B7'), parcelPut(6, 'C9'), parcelDelete(3), parcelPut(9, 'D12'), parcelGet(9), parcelGet(3)
      ), [slotResult(1, 0), slotResult(2, 1), slotResult(3, 2), slotResult(2, true), slotResult(3, 1), slotResult(2, 'D12'), slotResult(3, null)]),
      check('多个删除标记优先复用先遇到的一个', parcelInput(5,
        parcelPut(4, 'A11'), parcelPut(9, 'B12'), parcelPut(14, 'C14'), parcelDelete(4), parcelDelete(9), parcelPut(19, 'D15'), parcelGet(14), parcelDelete(19)
      ), [slotResult(1, 4), slotResult(2, 0), slotResult(3, 1), slotResult(1, true), slotResult(2, true), slotResult(4, 4), slotResult(3, 'C14'), slotResult(1, true)]),
    ],
  },
  {
    id: 'quantize-sensor-reading',
    title: '编码带饱和标志的定点读数',
    level: 'systems',
    summary: '用整数商和余数精确区分中点，检查定点编码和饱和状态。',
    task: '观测台按指定字长保存经过校正的传感器偏移。将一个有理数按二进制定点格式编码。先取最近的整数档位，中点取偶，再把超界整数夹到补码范围。',
    input: '对象包含 width、fractionalBits、numerator、denominator，表示字长、小数位数，以及精确读数的分子和分母。',
    output: '返回 { raw, signed, saturated }。raw 是位串按无符号读取的整数，signed 是实际写入的补码整数，saturated 表示舍入后的整数是否被端点夹取。',
    constraints: [
      'width 为 3 到 12，fractionalBits 为 0 到 width−1，两者都为整数。绝对分子最多 1000000，分母为 1 到 1000000 的整数。',
      '只在舍入后的整数低于 −2^(width−1) 或高于 2^(width−1)−1 时标记饱和。恰好等于端点不算饱和。',
      '返回的是编码整数。实际读数可以用 signed 除以 2^fractionalBits 复算。',
    ],
    pseudocode: ['将分子的绝对值乘以 2^fractionalBits，用正分母求非负整数商和余数。', '若两倍余数超过分母，或恰好相等且当前商为奇数，将商增加 1。', '还原符号，夹取到可表示范围。比较夹取前后的整数，再把负数转换成同位宽的无符号编码。'],
    hints: [
      '比较整数 2×余数和分母即可判断中点，无需给浮点结果指定近似阈值。',
      '负的补码整数加 2^width 得到位串的无符号编码。JavaScript 的幂运算是 **，^ 表示按位异或。',
    ],
    links: links('cs-machine-numbers', 'cs-machine-numbers-sensor-record-case', 'n-cs-machine-numbers-sensor-record-case', {
      lab: '#/experiments/embeddedSampling/from/n-cs-machine-numbers-sensor-record-case',
    }),
    starters: starters('const { width, fractionalBits, numerator, denominator } = input;',
      'width, fractional_bits = input["width"], input["fractionalBits"]\n    numerator, denominator = input["numerator"], input["denominator"]'),
    cases: [
      example('负半档取偶', { width: 8, fractionalBits: 4, numerator: -9, denominator: 32 }, { raw: 252, signed: -4, saturated: false }),
      example('超出正端饱和', { width: 8, fractionalBits: 4, numerator: 8, denominator: 1 }, { raw: 127, signed: 127, saturated: true }),
      check('恰好到最低端点', { width: 8, fractionalBits: 4, numerator: -8, denominator: 1 }, { raw: 128, signed: -128, saturated: false }),
      check('负中点舍入进范围', { width: 8, fractionalBits: 4, numerator: -257, denominator: 32 }, { raw: 128, signed: -128, saturated: false }),
      check('负中点舍入后仍越界', { width: 8, fractionalBits: 4, numerator: -259, denominator: 32 }, { raw: 128, signed: -128, saturated: true }),
      check('正中点舍入后越过边界', { width: 8, fractionalBits: 4, numerator: 255, denominator: 32 }, { raw: 127, signed: 127, saturated: true }),
      check('正半档向更远离零的偶数', { width: 8, fractionalBits: 4, numerator: 3, denominator: 32 }, { raw: 2, signed: 2, saturated: false }),
      check('正半档向更靠近零的偶数', { width: 8, fractionalBits: 4, numerator: 253, denominator: 32 }, { raw: 126, signed: 126, saturated: false }),
      check('一般分母仍用整数确定舍入', { width: 6, fractionalBits: 2, numerator: 2, denominator: 3 }, { raw: 3, signed: 3, saturated: false }),
    ],
  },
  {
    id: 'cable-echo-check',
    title: '复算传感器电缆的回波与接收验收',
    level: 'systems',
    summary: '用同一份双端记录计算反射点距离，分别检查回波和接收门槛。',
    task: '为传感器线缆的台架测试编写记录审核函数。近端已经识别出入射和首个回波，远端已取得峰值。输出名义距离和只考虑速度变化的距离范围，并给出两个独立的验收判断。',
    input: 'incidentMv 是正的入射峰值（mV）。echo 为 null，或包含首个回波往返时差 roundTripNs 和带符号的峰值 mv。mv 和远端峰值 farMv 都写成 [分子, 分母] 毫伏，分母为正。speedMmPerNs、speedUncertaintyMmPerNs 是名义速度和速度误差（mm/ns），thresholdMv 是远端门槛（mV）。',
    output: '返回 {distanceMm, distanceRangeMm, reflectionPermille, echoPass, farPass}。前两项为毫米整数和 [下限, 上限]。reflectionPermille 是带符号的回波/入射幅值比的千分比。无回波时前三项都为 null。',
    constraints: [
      '速度和往返时差均为正整数，速度误差为 0 到名义速度之间的整数。对速度、速度减误差和速度加误差分别计算时差乘速度再除以 2。距离和带符号千分比最后使用 floor(数值 + 0.5) 舍入。',
      '回波绝对幅值严格小于入射的 5% 才算通过。远端峰值大于或等于门槛即通过。使用整数分数对比，避免先舍入读数。',
      '理想匹配样例用 echo = null 表示模型生成零回波。回波项通过，远端仍独立判断。真实仪器若看不到可分辨回波，应随记录报告探测条件。',
    ],
    pseudocode: [
      '将远端电压的分子与门槛乘分母比较，取得远端结果。若无回波，在这一条记录里把距离、区间和反射比留空。',
      '有回波时，将往返时差分别乘速度的名义、下限和上限值，各除以 2 后舍入为整数毫米。',
      '用回波分子除以分母与入射峰值的乘积，得到反射比。独立检查 20 × 绝对分子 < 入射峰值 × 分母，再舍入反射千分比。',
    ],
    hints: [
      '延迟和距离要区分单程与往返。换算时若用 mm/ns 和 ns，结果就是 mm。',
      '精确 5% 未通过，低于 5% 的数值即使千分比舍入成 50，仍能通过。',
      '无回波的样例可能远端峰值不足，两个布尔值要分别保留。',
    ],
    links: links('physics-transmission-lines', 'physics-transmission-lines-sensor-cable-check',
      'n-physics-transmission-lines-sensor-cable-check', { lab: '#/experiments/cableEcho/from/n-physics-transmission-lines-sensor-cable-check' }),
    starters: starters('const { incidentMv, echo, speedMmPerNs, speedUncertaintyMmPerNs, farMv, thresholdMv } = input;',
      'incident_mv, echo, far_mv = input["incidentMv"], input["echo"], input["farMv"]'),
    cases: [
      example('15 米线路的正回波', cableObservation([200,1], [1200,1]),
        { distanceMm:15000, distanceRangeMm:[14250,15750], reflectionPermille:200, echoPass:false, farPass:true }),
      example('匹配端无回波，远端峰值仍不足', cableObservation(null, [600,1], { incidentMv:600 }),
        { distanceMm:null, distanceRangeMm:null, reflectionPermille:null, echoPass:true, farPass:false }),
      check('回波恰好达到 5%，远端恰好达到门槛', cableObservation([-50,1], [950,1], { thresholdMv:950 }),
        { distanceMm:15000, distanceRangeMm:[14250,15750], reflectionPermille:-50, echoPass:false, farPass:true }),
      check('回波千分比显示为 50，精确幅值仍低于 5%', cableObservation([499,10], [10499,10], { thresholdMv:1050 }),
        { distanceMm:15000, distanceRangeMm:[14250,15750], reflectionPermille:50, echoPass:true, farPass:false }),
      check('负回波千分比在半格向较大整数舍入', cableObservation([-103,2], [1897,2], { thresholdMv:949 }),
        { distanceMm:15000, distanceRangeMm:[14250,15750], reflectionPermille:-51, echoPass:false, farPass:false }),
      check('按整数毫米保留名义、下限和上限', cableObservation([300,1], [1300,1], {
        echo: { mv:[300,1], roundTripNs:151 }, speedMmPerNs:201,
      }), { distanceMm:15176, distanceRangeMm:[14421,15931], reflectionPermille:300, echoPass:false, farPass:true }),
    ],
  },
  {
    id: 'sensor-log-audit',
    title: '核对传感器日志中的掉样与标定值',
    level: 'systems',
    summary: '将时间戳与采样计划对齐，处理重复行，给保留的 ADC 码换算毫伏。',
    task: '温室记录器应定时采样，实际日志却有缺行、时间偏差和重复。按采样计划审核原始记录，指出未收到样本的时刻，并为有效读数复算电压。',
    input: 'config 含首个计划时刻 startMs、采样周期 periodMs、计划条数 slotCount、允许误差 toleranceMs、ADC 上限 adcMax，以及两组两点标定参数 codeA、millivoltsA、codeB、millivoltsB。samples 是按原始日志顺序给出的 [实际毫秒, ADC 码]。',
    output: '返回 {missing, accepted, statuses}。missing 按计划顺序列出缺样时刻。accepted 按计划顺序列出 [计划毫秒, 实际毫秒, ADC 码, 标定毫伏]。statuses 按原始行顺序记录 kept、duplicate、off-grid、outside 或 out-of-range。',
    constraints: [
      '每个计划时刻等于 startMs 加上下标乘 periodMs。允许误差包含边界，并严格小于半个周期。输入可以乱序、重复或为空。',
      '码值超过 adcMax 的行记为 out-of-range。其余行超出首尾计划加减误差的范围时记为 outside；落在范围内但离最近的计划时刻仍过远时记为 off-grid。',
      '一个计划位只能保留一行。优先选择时间差绝对值最小的行，其次选实际时刻更早的行。仍相同时保留原日志里更靠前的行，其余记为 duplicate。',
      '标定使用两点直线，可在参考码范围外按同一公式外推。对标定的有符号毫伏用 floor(值 + 0.5) 舍入，负半格也向较大的整数靠拢。',
    ],
    pseudocode: [
      '建立计划采样时刻和每个计划位的候选记录。按原始顺序检查码值、首尾范围与最近计划位的距离。',
      '按时间差、实际时间、原行顺序比较候选。替换候选时将原先的那一行标记为重复。',
      '扫描计划位。空位记为缺样，已有样本就用 ADC 码计算标定毫伏，并记录原始读数。',
    ],
    hints: [
      '都离计划时刻 1 ms 的 19 ms 和 21 ms，应该保留 19 ms，与两条记录谁先出现在日志中无关。',
      '两点标定用 millivoltsA + (adc − codeA) × (millivoltsB − millivoltsA) / (codeB − codeA)。两组标定点的码值可以倒序。',
      '不要把缺样当成 ADC 码为零。零码读数可以保留，缺样在输出中只列计划时刻。',
    ],
    links: links('cs-embedded', 'cs-embedded-greenhouse-logger-case', 'n-cs-embedded-greenhouse-logger-case', { lab: '#/computer-studio/project/sensor' }),
    starters: starters('const { config, samples } = input;', 'config, samples = input["config"], input["samples"]'),
    cases: [
      example('温室日志同时含缺样、重复、越界与正常读数', sensorLogInput(
        [[0,100],[19,200],[21,202],[42,300],[80,950],[91,350],[99,1024],[120,600],[140,700]]
      ), {
        missing:[60,100],
        accepted:[[0,0,100,500],[20,19,200,1000],[40,42,300,1500],[80,80,950,4750],[120,120,600,3000]],
        statuses:['kept','kept','duplicate','kept','kept','off-grid','out-of-range','kept','outside'],
      }),
      example('等距保留更早时刻，同刻保留原先一行', sensorLogInput(
        [[12,120],[8,80],[20,200],[20,201]], {startMs:10,periodMs:10,slotCount:2}
      ), {missing:[],accepted:[[10,8,80,400],[20,20,200,1000]],statuses:['duplicate','kept','kept','duplicate']}),
      check('乱序中更近的样本替换旧候选', sensorLogInput(
        [[103,101],[100,110],[97,120],[119,200],[120,210],[139,220],[130,230]], {startMs:100,slotCount:3,toleranceMs:3}
      ), {
        missing:[], accepted:[[100,100,110,550],[120,120,210,1050],[140,139,220,1100]],
        statuses:['duplicate','kept','duplicate','duplicate','kept','kept','off-grid'],
      }),
      check('误差包含边界且超码值优先判定', sensorLogInput(
        [[17,1024],[33,100],[18,0],[32,1023],[28,65]], {startMs:20,periodMs:10,slotCount:2}
      ), {missing:[],accepted:[[20,18,0,0],[30,28,65,325]],statuses:['out-of-range','outside','kept','duplicate','kept']}),
      check('零误差只接受计划时刻', sensorLogInput(
        [[5,100],[6,110],[13,200],[8,0],[11,600]], {startMs:5,periodMs:3,slotCount:3,toleranceMs:0}
      ), {
        missing:[],accepted:[[5,5,100,500],[8,8,0,0],[11,11,600,3000]],
        statuses:['kept','off-grid','outside','kept','kept'],
      }),
      check('有符号标定中的负半格与正半格', sensorLogInput(
        [[0,0],[20,1],[40,3]], {slotCount:3,adcMax:4,codeA:0,millivoltsA:-1,codeB:4,millivoltsB:1}
      ), {missing:[],accepted:[[0,0,0,-1],[20,20,1,0],[40,40,3,1]],statuses:['kept','kept','kept']}),
      check('码值与标定点倒序，斜率仍可为负', sensorLogInput(
        [[40,900],[0,0],[20,1023]], {slotCount:3,codeA:900,millivoltsA:-700,codeB:100,millivoltsB:100}
      ), {missing:[],accepted:[[0,0,0,200],[20,20,1023,-823],[40,40,900,-700]],statuses:['kept','kept','kept']}),
      check('没有收到任何样本', sensorLogInput([], {startMs:100,slotCount:2}),
        {missing:[100,120],accepted:[],statuses:[]}),
    ],
  },
  {
    id: 'report-retries',
    title: '安排报告发送的重试时间',
    level: 'systems',
    summary: '根据确认和超时生成发送时间线，检查次数上限与停止条件。',
    task: '学习看板需要把一份报告交给服务。用给定的成功确认与超时记录模拟发送，计算每次尝试开始的时刻，便于说明用户等待了多久。',
    input: '对象包含 baseDelay、maxAttempts 和 results。前两项分别是基础等待秒数和最多发送次数，results 是每次尝试的结果数组。',
    output: '返回对象 {sentAt, delivered}。sentAt 保存实际发送时刻，delivered 表示是否收到确认。',
    constraints: [
      '第一次发送在第 0 秒，最大尝试次数包含第一次。',
      'results 至少有 maxAttempts 项，每项是 "ack" 或 "timeout"。收到 ack 就停止，忽略余下结果。',
      '第 1、2、3 次连续超时后的等待间隔依次是 baseDelay、2 × baseDelay、4 × baseDelay，后续继续翻倍。',
      'baseDelay 是 1 到 30 的整数，maxAttempts 是 1 到 8 的整数。',
    ],
    pseudocode: ['从时刻 0 开始，初始等待间隔取 baseDelay。', '记录本次发送时刻。收到确认就返回成功。', '还可重试时，把当前等待加到时刻，并把下一次的等待翻倍。', '尝试耗尽时返回失败与已记录的时刻。'],
    hints: [
      '已知等待间隔，不等于已知发送时刻。时刻需要在上次发送时间上累加。',
      '失败后的额外等待不算一次发送。把记录时刻这一步放在检查结果之前。',
    ],
    links: links('cs-protocols', 'network-reliability', 'a-network-reliability', { lab: '#/experiments/retry' }),
    starters: starters('const { baseDelay, maxAttempts, results } = input;', 'base_delay, max_attempts, results = input["baseDelay"], input["maxAttempts"], input["results"]'),
    cases: [
      example('两次超时后确认', { baseDelay: 2, maxAttempts: 4, results: ['timeout', 'timeout', 'ack', 'timeout'] }, { sentAt: [0, 2, 6], delivered: true }),
      example('第一次即确认', { baseDelay: 3, maxAttempts: 2, results: ['ack', 'timeout'] }, { sentAt: [0], delivered: true }),
      check('尝试耗尽', { baseDelay: 1, maxAttempts: 4, results: ['timeout', 'timeout', 'timeout', 'timeout', 'ack'] }, { sentAt: [0, 1, 3, 7], delivered: false }),
      check('只允许一次发送', { baseDelay: 30, maxAttempts: 1, results: ['timeout'] }, { sentAt: [0], delivered: false }),
      check('最后一次恰好确认', { baseDelay: 5, maxAttempts: 3, results: ['timeout', 'timeout', 'ack'] }, { sentAt: [0, 5, 15], delivered: true }),
    ],
  },
  {
    id: 'device-occupancy-intervals',
    title: '核对设备预约的占用与重叠时间',
    level: 'foundation',
    summary: '合并半开区间，分别核算设备被预约的时长和有冲突的时长。',
    task: '根据一整天的预约记录整理实际占用时段。重复或重叠的预约只占用同一台设备，核算冲突时，每分钟即使同时有三条以上预约，也只计一次。',
    input: 'appointments 是预约列表，每项为 [start, end]。时间以当天零点后的整数分钟表示，起点计入预约，终点不计入。',
    output: '返回 {ranges, occupied, overlap}。ranges 按起点排序，包含合并后的区间。occupied 是被至少一条预约覆盖的分钟数，overlap 是被至少两条预约覆盖的分钟数。',
    constraints: [
      '允许 0 至 48 条预约。起点和终点都是 0 至 1440 的整数，且起点小于终点。1440 表示下一天的零点。',
      '输入可能乱序，也可能有相同的预约。若需要排序，先复制列表，保留原记录顺序。',
      '合并相交或紧邻的预约。两个区间只有终点和起点重合时，占用连续，该交界不增加重叠时长。',
      '没有预约时 ranges 为空，occupied 和 overlap 都为 0。',
    ],
    pseudocode: [
      '整理起止时刻，或逐分钟统计有多少条预约覆盖当前分钟。',
      '逐段累加并发数至少为 1 的时长。把相邻的占用段连接起来，整理出合并后的 ranges。',
      '另计并发数至少为 2 的时长。同一段只累加一次，得到 overlap。',
    ],
    hints: [
      '[9,15) 占 9 至 14 这六个整分钟。与 [15,20) 相接时两段能合并，15 不会被两段同时覆盖。',
      '三条记录同时占用一分钟时，原预约时长之和会计三次。结果中的 overlap 在这一分钟只增加 1。',
    ],
    links: links('cs-program-design', 'cs-program-design-interval-case', 'n-cs-program-design-interval-case', {
      lab: '#/experiments/intervalMerge/from/n-cs-program-design-interval-case',
    }),
    starters: withNativeStarters('device-occupancy-intervals',
      'const { appointments } = input;', 'appointments = input["appointments"]'),
    cases: [
      example('三条乱序预约合成一个时段', { appointments: [[15, 20], [0, 10], [9, 15]] },
        { ranges: [[0, 20]], occupied: 20, overlap: 1 }),
      example('三重覆盖只计一次重叠时间', { appointments: [[2, 8], [0, 10], [4, 6]] },
        { ranges: [[0, 10]], occupied: 10, overlap: 6 }),
      check('保留空档，只合并邻接区间', { appointments: [[35, 40], [8, 10], [1, 4], [4, 6]] },
        { ranges: [[1, 6], [8, 10], [35, 40]], occupied: 12, overlap: 0 }),
      check('零点到次日零点只接续不重叠', { appointments: [[1439, 1440], [0, 1], [1, 1439]] },
        { ranges: [[0, 1440]], occupied: 1440, overlap: 0 }),
      check('重复预约计作两条记录', { appointments: [[100, 110], [100, 110], [108, 113]] },
        { ranges: [[100, 113]], occupied: 13, overlap: 10 }),
      check('空预约列表', { appointments: [] }, { ranges: [], occupied: 0, overlap: 0 }),
    ],
  },
  {
    id: 'logic-gate-trace',
    title: '逐行复算组合逻辑的真值表',
    level: 'foundation',
    summary: '保留每行的中间信号与输出，用相同的三个输入比较 AND、OR 和 XOR。',
    task: '给组合电路写一个真值表核对程序。先把 A 和 B 送入指定的逻辑门，再将该门的结果与 C 做异或。记录两级信号，方便对照实验定位哪一层出现差异。',
    input: '对象包含 gate 和 inputs。gate 为 AND（与）、OR（或）或 XOR（异或）。inputs 按给定顺序保存每一行的三个整数 [A, B, C]。',
    output: '返回按输入顺序排列的数组 [{first, output}, ...]。first 是 A 通过指定逻辑门与 B 组合的结果，output 等于 first 与 C 的异或。两项都写成整数 0 或 1。',
    constraints: [
      'inputs 可以为空，最多 24 行。每行恰好包含三个整数 0 或 1。',
      '只有两个输入都是 1 时 AND 为 1，至少一个为 1 时 OR 为 1，两个输入不同时 XOR 为 1。',
      'C 只参与第二级计算。保留输入先后顺序和重复行，没有输入时返回空数组。',
    ],
    pseudocode: [
      '为输出准备一个空数组，按顺序读取每一行的 A、B、C。',
      '根据 gate 计算 A 与 B 的中间信号 first，再判断 first 与 C 是否不同。',
      '把中间信号和输出组成一行追加到数组，直到处理完所有输入。',
    ],
    hints: [
      '先试 110。选 OR 时 first 为 1，选 XOR 时 first 为 0。',
      '第一级是 1、C 也是 1 时，第二级异或结果为 0。',
    ],
    links: links('cs-digital', 'digital-logic', 'a-digital-logic', {
      lab: '#/experiments/gates/from/a-digital-logic',
    }),
    starters: withNativeStarters('logic-gate-trace',
      'const { gate, inputs } = input;', 'gate, inputs = input["gate"], input["inputs"]'),
    cases: [
      example('与门的完整真值表', { gate: 'AND', inputs: truthTableInputs },
        truthTableRows([0, 0], [0, 1], [0, 0], [0, 1], [0, 0], [0, 1], [1, 1], [1, 0])),
      example('同组输入用或门', { gate: 'OR', inputs: gateComparisonInputs },
        truthTableRows([1, 1], [1, 0], [1, 1], [1, 0])),
      example('同组输入换异或门', { gate: 'XOR', inputs: gateComparisonInputs },
        truthTableRows([0, 0], [0, 1], [1, 1], [1, 0])),
      check('输入顺序与重复行', { gate: 'XOR', inputs: [[0, 1, 1], [1, 1, 0], [0, 1, 1], [0, 0, 1], [1, 1, 0]] },
        truthTableRows([1, 0], [0, 0], [1, 0], [0, 1], [0, 0])),
      check('没有输入就没有结果', { gate: 'OR', inputs: [] }, []),
      check('完整记录允许 24 行', { gate: 'OR', inputs: [...truthTableInputs, ...truthTableInputs, ...truthTableInputs] },
        Array.from({ length: 3 }, () => truthTableRows([0, 0], [0, 1], [1, 1], [1, 0], [1, 1], [1, 0], [1, 1], [1, 0])).flat()),
    ],
  },
  {
    id: 'audit-cpu-pipeline',
    title: '核对五级流水线',
    level: 'systems',
    summary: '逐拍推进五级流水线，分别核对数据停顿、共享端口停顿和实际作废的指令。',
    task: '为处理器实验写一个时序核对程序。给定指令的读写寄存器和分支目标，追踪 IF 取指、ID 译码、EX 执行、MEM 访存、WB 写回，并返回实际退休的指令。',
    input: 'forward 为 true 时开启转发，singlePort 为 true 时取指与访存共享端口。program 按顺序列出指令，每条含 kind、reads、write、target。',
    output: '返回 {cycles, retired, stalls, flushed, dataStalls, portStalls, completed}。cycles 是取入首条指令至最后一次退休的拍数。completed 按退休顺序记录原指令编号，编号从 0 起。retired 是其长度。stalls 是两种停顿之和，flushed 是实际作废的指令条数。',
    constraints: [
      'program 有 1 到 8 条指令。kind 为 alu、load、store 或 branch。reads 是最多含两个寄存器编号的数组，编号为 0 到 15 的整数。',
      'alu 和 load 的 write 为寄存器编号，store 和 branch 的 write 为 null。target 通常为 null。只有 branch 可以指定目标，目标至少比本条的编号大 2，且仍在表内。',
      'ID 要读寄存器时，先查 EX，再查 MEM，找到最近的写入者。开启转发时，EX 或 MEM 的 alu 和 MEM 的 load 都可向下一拍的 EX 提供数据。关闭转发时，ID 等待 EX 或 MEM 的写入者，WB 同拍可读。',
      '数据冲突冻结 IF，使 ID 保留当前指令，下一拍 EX 留空。共享端口时，MEM 的 load 或 store 也会阻止尚有下一条指令的 IF。若两个原因同拍发生，计一次数据停顿。',
      '有目标的分支在 EX 确定跳转。本拍先按冲突决定 IF，再作废本拍 ID 和 IF 中实际存在的年轻指令。下一拍从目标取指，冲刷这一拍只统计作废条数。',
    ],
    pseudocode: [
      '五个阶段从空状态开始，取指位置从 0 开始。每拍先把上一拍的 MEM、EX 送入本拍 WB、MEM。',
      '若上一拍阻塞 ID，让本拍 EX 为空并保留原 ID。其余情况由旧 ID 进入 EX、旧 IF 进入 ID。',
      '检查新的 ID 的数据依赖和本拍 MEM 是否占用端口。条件允许时把下一条指令送入 IF，再将取指位置加一。',
      '把实际到达 WB 的指令编号写入 completed。若 EX 的分支给出了目标，冲刷 ID/IF、清除等待状态并把取指位置改为目标。其余拍按数据优先的规则计停顿。',
      '没有后续需要取指，且 IF、ID、EX、MEM 均为空时结束。最后一条到达 WB 的指令也计入。',
    ],
    hints: [
      '用指令编号记录阶段状态，另外用 null 表示空槽。寄存器 0 和指令序号 0 都是有效数字。',
      '先手推四条独立指令。再打开共享端口，核对 MEM 使用端口时是否还有指令在等着取入。',
      '分支跳转时检查 ID 和 IF 有没有实际指令。即使已经顺序取入目标指令，目标也要在冲刷后重新取入。',
    ],
    links: links('cs-architecture', 'cs-architecture-5', 'n-cs-architecture-5', { lab: '#/experiments/pipelineCycle' }),
    starters: withNativeStarters('audit-cpu-pipeline', 'const { forward, singlePort, program } = input;',
      'forward, single_port, program = input["forward"], input["singlePort"], input["program"]'),
    cases: [
      example('转发后仍有一拍读后即用停顿', pipelineInput(pipelineDependency),
        pipelineExpected(9,[0,1,2,3],{dataStalls:1})),
      example('已取入的两条错误路径指令作废', pipelineInput(pipelineBranch),
        pipelineExpected(11,[0,1,4,5],{dataStalls:1,flushed:2})),
      example('共享端口让独立指令的取指延后',
        pipelineInput([['load',[2],1],['alu',[4,5],3],['alu',[7,8],6],['alu',[11,12],10]],{singlePort:true}),
        pipelineExpected(9,[0,1,2,3],{portStalls:1})),
      check('关闭转发时等待写回同拍', pipelineInput(pipelineDependency,{forward:false}),
        pipelineExpected(12,[0,1,2,3],{dataStalls:4})),
      check('同一拍的数据与端口冲突只计数据停顿',
        pipelineInput([['store',[]],['load',[],1],['alu',[1],2],['alu',[],3]],{singlePort:true}),
        pipelineExpected(10,[0,1,2,3],{dataStalls:1,portStalls:1})),
      check('共享端口在跳转拍挡住 IF，只作废实际进入 ID 的指令',
        pipelineInput([['store',[8]],['branch',[],null,4],['alu',[],2],['alu',[],3],['alu',[],4]],{singlePort:true}),
        pipelineExpected(9,[0,1,4],{flushed:1})),
      check('读寄存器 0 时等待最近的写入者',
        pipelineInput([['alu',[],0],['load',[],0],['alu',[0],2]]),
        pipelineExpected(8,[0,1,2],{dataStalls:1})),
      check('程序末尾访存时没有下一条取指',
        pipelineInput([['store',[15]],['load',[0],15]],{forward:false,singlePort:true}),
        pipelineExpected(6,[0,1])),
      check('提前取过的跳转目标在冲刷后重新取入',
        pipelineInput([['branch',[],null,2],['store',[0]],['alu',[],15]]),
        pipelineExpected(8,[0,2],{flushed:2})),
      check('目标为 null 的分支沿顺序推进',
        pipelineInput([['load',[1],5],['branch',[5]],['store',[8]],['alu',[10,11],9]]),
        pipelineExpected(9,[0,1,2,3],{dataStalls:1})),
    ],
  },
  {
    id: 'direct-cache-trace',
    title: '复算四行缓存的命中与替换',
    level: 'systems',
    summary: '把每个字节地址拆成标签、行索引和偏移，找出重复读取仍然未命中的原因。',
    task: '同一份读地址记录在两种缓存行大小下出现了不同的命中次数。实现四行直接映射缓存，逐次核对每条读取是命中、调入还是替换。',
    input: '对象含 lineBytes 和 addresses。lineBytes 是 2、4 或 8。addresses 是按读取顺序排列的字节地址数组。',
    output: '返回 {accesses, rows, hits, misses}。accesses 的每项包含 {tag, row, offset, outcome}。rows 按行索引顺序保存最后的四个标签，空行写 null。hits 和 misses 是命中与未命中的次数。',
    constraints: [
      '地址为 0 到 63 的整数，最多 64 条，可以为空。四行缓存初始全为空。',
      '块号是地址整除行字节数，行索引是块号除以 4 的余数。标签是块号整除 4，偏移是地址除以行字节数的余数。',
      '同一行已有相同标签时结果为 hit。空行首次使用为 fill，已有其他标签时为 replace。fill 和 replace 都算未命中，并将标签写入该行。',
      '逐条处理并保持输入顺序。标签 0 有效，空访问的四行均为 null，命中与未命中均为 0。',
    ],
    pseudocode: [
      '用四个空槽记录缓存行，准备命中计数和访问记录。',
      '按原顺序拆分地址，在对应行比较旧标签，记录本次状态。',
      '需要调入或替换时更新该行。完成后返回访问记录、四行标签和计数。',
    ],
    hints: [
      '按四字节行读取 0 和 16，它们的块号不同，行索引都是 0。',
      '先判定旧行状态，再更新标签。否则每条读取看起来都会命中。',
    ],
    links: links('cs-memory', 'cs-memory-4', 'n-cs-memory-4', {
      lab: '#/experiments/cacheAddress/from/n-cs-memory-4',
    }),
    starters: withNativeStarters('direct-cache-trace',
      'const { lineBytes, addresses } = input;', 'line_bytes, addresses = input["lineBytes"], input["addresses"]'),
    cases: [
      example('四字节行中反复替换', { lineBytes: 4, addresses: [0, 16, 0, 16, 0, 16, 0, 16] }, {
        accesses: [{ tag: 0, row: 0, offset: 0, outcome: 'fill' },
          ...[1, 0, 1, 0, 1, 0, 1].map(tag => ({ tag, row: 0, offset: 0, outcome: 'replace' }))],
        rows: [1, null, null, null], hits: 0, misses: 8,
      }),
      example('八字节行中两个块各占一行', { lineBytes: 8, addresses: [0, 16, 0, 16, 0, 16, 0, 16] }, {
        accesses: [{ tag: 0, row: 0, offset: 0, outcome: 'fill' }, { tag: 0, row: 2, offset: 0, outcome: 'fill' },
          ...[0, 2, 0, 2, 0, 2].map(row => ({ tag: 0, row, offset: 0, outcome: 'hit' }))],
        rows: [0, null, 0, null], hits: 6, misses: 2,
      }),
      check('不同行内偏移共享一个块', { lineBytes: 4, addresses: [4, 5, 7, 7, 4] }, {
        accesses: [{ tag: 0, row: 1, offset: 0, outcome: 'fill' },
          ...[1, 3, 3, 0].map(offset => ({ tag: 0, row: 1, offset, outcome: 'hit' }))],
        rows: [null, 0, null, null], hits: 4, misses: 1,
      }),
      check('替换后再次读取旧标签', { lineBytes: 2, addresses: [0, 1, 8, 9, 1] }, {
        accesses: [
          { tag: 0, row: 0, offset: 0, outcome: 'fill' },
          { tag: 0, row: 0, offset: 1, outcome: 'hit' },
          { tag: 1, row: 0, offset: 0, outcome: 'replace' },
          { tag: 1, row: 0, offset: 1, outcome: 'hit' },
          { tag: 0, row: 0, offset: 1, outcome: 'replace' },
        ],
        rows: [0, null, null, null], hits: 2, misses: 3,
      }),
      check('最高地址与标签 0 争用末行', { lineBytes: 2, addresses: [62, 63, 6, 63] }, {
        accesses: [
          { tag: 7, row: 3, offset: 0, outcome: 'fill' },
          { tag: 7, row: 3, offset: 1, outcome: 'hit' },
          { tag: 0, row: 3, offset: 0, outcome: 'replace' },
          { tag: 7, row: 3, offset: 1, outcome: 'replace' },
        ],
        rows: [null, null, null, 7], hits: 1, misses: 3,
      }),
      check('没有读取时四行都是空的', { lineBytes: 8, addresses: [] }, {
        accesses: [], rows: [null, null, null, null], hits: 0, misses: 0,
      }),
    ],
  },
  {
    id: 'dns-cache-replay',
    title: '复算域名切换后的缓存应答',
    level: 'systems',
    summary: '重放两个解析器的查询记录，判断何时仍返回旧地址、何时获取新地址。',
    task: '网站迁移后，有人先看到新地址，有人仍得到旧地址。根据给定的权威记录和查询顺序，复算每次返回的地址、来源和剩余 TTL。',
    input: 'initial 提供同一域名的初始权威记录 {address, ttl}。events 为事件数组。kind 为 publish 时另有 at、address、ttl。kind 为 query 时另有 at、resolver。',
    output: '按日志中的查询顺序返回 [{at, resolver, address, source, ttl}]。source 为 cache 或 authority，ttl 表示这次应答时可复用的剩余秒数。发布事件不产生应答。',
    constraints: [
      '解析器 A 和 B 起初各有一份空缓存。日志按时刻非降序提供，同一秒的事件按数组顺序执行。',
      '时刻与 TTL 都以非负整数秒计。缓存仅在查询时刻小于到期时刻时有效。',
      '命中时沿用原到期时刻。发布权威记录只改变后续向权威查询取得的应答；已有缓存按原时刻到期。',
      'TTL 为 0 时只用来回应当前查询，即使同一秒立即再问也需要重新读取权威记录。没有查询时返回空数组。',
    ],
    pseudocode: [
      '维护一份当前权威记录，以及 A、B 各自的缓存地址和到期时刻。',
      '按原顺序读取事件。发布时更新权威记录。查询时查看对应解析器的缓存。',
      '如果缓存有效，返回缓存地址和到期时刻减当前时刻的秒数，否则返回权威记录，并用查询时刻加当前 TTL 得出新的到期时刻。',
    ],
    hints: [
      '发布新记录不会替换解析器里仍有效的旧记录。分别记录两份缓存的到期时间。',
      '用大于号判断缓存到期时刻是否晚于当前查询时刻。到期的那一秒已不能再用旧记录。',
    ],
    links: links('cs-protocols', 'network-dns-cutover', 'a-network-dns-cutover', { lab: '#/experiments/dnsCache' }),
    starters: starters('const { initial, events } = input;',
      'initial, events = input["initial"], input["events"]'),
    cases: [
      example('两个缓存先后换到新地址', dnsInput(30,
        dnsQuery(0, 'A'), dnsQuery(8, 'B'), dnsPublish(10, 60), dnsQuery(29, 'A'),
        dnsQuery(30, 'A'), dnsQuery(31, 'B'), dnsQuery(38, 'B'), dnsQuery(40, 'A')
      ), [
        dnsAnswer(0, 'A', dnsOldAddress, 'authority', 30), dnsAnswer(8, 'B', dnsOldAddress, 'authority', 30),
        dnsAnswer(29, 'A', dnsOldAddress, 'cache', 1), dnsAnswer(30, 'A', dnsNewAddress, 'authority', 60),
        dnsAnswer(31, 'B', dnsOldAddress, 'cache', 7), dnsAnswer(38, 'B', dnsNewAddress, 'authority', 60),
        dnsAnswer(40, 'A', dnsNewAddress, 'cache', 50),
      ]),
      example('同一秒先查旧地址，再发布新地址', dnsInput(0,
        dnsQuery(5, 'A'), dnsPublish(5, 4), dnsQuery(5, 'A'), dnsQuery(5, 'B')
      ), [
        dnsAnswer(5, 'A', dnsOldAddress, 'authority', 0), dnsAnswer(5, 'A', dnsNewAddress, 'authority', 4),
        dnsAnswer(5, 'B', dnsNewAddress, 'authority', 4),
      ]),
      check('降低权威 TTL 后两边仍各有自己的到期点', dnsInput(20,
        dnsQuery(0, 'A'), dnsPublish(5, 2), dnsQuery(6, 'A'), dnsQuery(6, 'B'),
        dnsQuery(7, 'B'), dnsQuery(8, 'B'), dnsQuery(19, 'A'), dnsQuery(20, 'A')
      ), [
        dnsAnswer(0, 'A', dnsOldAddress, 'authority', 20), dnsAnswer(6, 'A', dnsOldAddress, 'cache', 14),
        dnsAnswer(6, 'B', dnsNewAddress, 'authority', 2), dnsAnswer(7, 'B', dnsNewAddress, 'cache', 1),
        dnsAnswer(8, 'B', dnsNewAddress, 'authority', 2), dnsAnswer(19, 'A', dnsOldAddress, 'cache', 1),
        dnsAnswer(20, 'A', dnsNewAddress, 'authority', 2),
      ]),
      check('发布零 TTL 后重复查询仍读取权威记录', dnsInput(2,
        dnsQuery(0, 'A'), dnsPublish(1, 0), dnsQuery(1, 'A'), dnsQuery(1, 'B'),
        dnsQuery(1, 'B'), dnsQuery(2, 'A')
      ), [
        dnsAnswer(0, 'A', dnsOldAddress, 'authority', 2), dnsAnswer(1, 'A', dnsOldAddress, 'cache', 1),
        dnsAnswer(1, 'B', dnsNewAddress, 'authority', 0), dnsAnswer(1, 'B', dnsNewAddress, 'authority', 0),
        dnsAnswer(2, 'A', dnsNewAddress, 'authority', 0),
      ]),
      check('同秒命中保持 TTL，另一解析器独立查询', dnsInput(4,
        dnsQuery(0, 'A'), dnsQuery(0, 'A'), dnsQuery(0, 'B'), dnsQuery(4, 'A')
      ), [
        dnsAnswer(0, 'A', dnsOldAddress, 'authority', 4), dnsAnswer(0, 'A', dnsOldAddress, 'cache', 4),
        dnsAnswer(0, 'B', dnsOldAddress, 'authority', 4), dnsAnswer(4, 'A', dnsOldAddress, 'authority', 4),
      ]),
      check('同秒连续发布后采用最后一次记录', dnsInput(300,
        dnsPublish(0, 180), dnsPublish(0, 60, dnsOldAddress), dnsQuery(0, 'B'), dnsQuery(1, 'B')
      ), [
        dnsAnswer(0, 'B', dnsOldAddress, 'authority', 60), dnsAnswer(1, 'B', dnsOldAddress, 'cache', 59),
      ]),
      check('只发布记录，没有应答', dnsInput(300, dnsPublish(10, 30)), []),
      check('空日志', dnsInput(0), []),
    ],
  },
  {
    id: 'page-fault-counter',
    title: '统计 FIFO 页框缺页',
    level: 'systems',
    summary: '模拟虚拟内存页替换，比较不同页框容量的缺页次数与淘汰顺序。',
    task: '根据一份依次访问的虚页编号，模拟先进先出（FIFO）页替换。统计缺页，并写出每次页框已满时淘汰了哪一页。',
    input: '对象中的 capacity 是可用页框数，pages 是访问顺序中的虚页编号。所有页框起初为空。',
    output: '返回对象 {faults, evicted}。faults 是缺页次数，evicted 按淘汰发生的顺序记录虚页编号。',
    constraints: [
      'capacity 是 1 到 8 的整数。pages 可以为空，最多有 60 项。页号为 0 到 31 的整数。',
      '访问已驻留的页属于命中，维持原装入次序。访问未驻留的页计一次缺页。',
      '缺页时先用空页框。页框全满时，先淘汰最早装入且仍驻留的页，再装入当前页。只有实际淘汰时才向 evicted 添加一项。',
    ],
    pseudocode: [
      '把驻留页按装入次序放在队列里，队首最早装入。开始时队列和淘汰记录都为空。',
      '逐项查看虚页。已在队列中就继续处理下一项。否则把缺页次数加一。',
      '如果队列已满，移出队首并记录页号。将新页放到队尾。',
    ],
    hints: [
      '访问序列 0、1、0、2 在两个页框内运行时，第 3 次访问命中页 0，第 4 次仍然淘汰页 0。对比最近最少使用（LRU）的结果。',
      '最初装入空页框也计为缺页。淘汰页号可能是 0，检查淘汰依据时看页框容量。',
    ],
    links: links('cs-os', 'cs-os-working-set', 'n-cs-os-working-set', {
      lab: '#/experiments/virtualMemoryTrace/from/n-cs-os-working-set',
    }),
    starters: withNativeStarters('page-fault-counter',
      'const { capacity, pages } = input;', 'capacity, pages = input["capacity"], input["pages"]'),
    cases: [
      example('三个页框', { capacity: 3, pages: fifoTrace }, { faults: 9, evicted: [0, 1, 2, 3, 0, 1] }),
      example('同一序列用四个页框', { capacity: 4, pages: fifoTrace }, { faults: 10, evicted: [0, 1, 2, 3, 4, 0] }),
      check('命中保留装入次序', { capacity: 2, pages: [0, 1, 0, 2, 0] }, { faults: 4, evicted: [0, 1] }),
      check('没有访问', { capacity: 3, pages: [] }, { faults: 0, evicted: [] }),
      check('空页框可直接装入', { capacity: 3, pages: [4, 4, 2, 0, 2] }, { faults: 3, evicted: [] }),
      check('一个页框有多次重复访问', { capacity: 1, pages: [3, 3, 0, 3, 0, 0] }, { faults: 4, evicted: [3, 0, 3] }),
    ],
  },
  {
    id: 'scheduler-log-metrics',
    title: '从调度日志核算任务用时',
    level: 'systems',
    summary: '从时间片回放计算首次响应时间、周转时间和实际 CPU 用时。',
    task: '读取单核调度留下的完整日志，核算每个任务从到达到首次运行、从到达到完成，以及实际占用 CPU 的时间。',
    input: 'jobs 是任务列表，每项含 id 和 arrival。runs 是运行片段，每项含 id、start 和 end。所有时间均为非负整数毫秒，最大值为 9,007,199,254,740,991。',
    output: '按 jobs 的原有顺序返回 [{id, response, turnaround, cpu}]。响应时间为首次片段的 start 减到达时刻，周转时间为最后片段的 end 减到达时刻，CPU 用时为该任务各运行片段的 end 减 start 之和。',
    constraints: [
      'jobs 的 id 是唯一非空字符串。每个运行片段都属于已列任务，且运行时刻不早于该任务到达。',
      '运行片段按时间排列，start 小于 end，各段互不重叠。某一段的 end 可以等于下一段的 start。',
      '每个已列任务都有至少一个运行片段，最后一个片段的 end 就是任务的完成时刻。日志中省略了 CPU 空闲片段。jobs 和 runs 均为空时返回空数组。',
    ],
    pseudocode: [
      '为每个任务准备首次开始、最后结束和 CPU 用时三个记录。',
      '依次读片段。第一次遇到任务时记录 start；每次更新最后结束时间，并累加片段长度。',
      '按 jobs 顺序输出。将首次开始和最后结束分别减去该任务的 arrival。',
    ],
    hints: [
      '首次开始时刻可能是 0。用尚未记录的专用值来判断首次运行。',
      '同一任务会分多段运行。周转时间包括各段间隔；CPU 用时只合计该任务真正运行的片段。',
    ],
    links: links('cs-os', 'cs-os-cpu-scheduling', 'n-cs-os-cpu-scheduling', {
      lab: '#/experiments/scheduler/from/n-cs-os-cpu-scheduling',
    }),
    starters: withNativeStarters('scheduler-log-metrics',
      'const { jobs, runs } = input;', 'jobs, runs = input["jobs"], input["runs"]'),
    cases: [
      example('本章两毫秒时间片轮转', {
        jobs: [{ id: 'A', arrival: 0 }, { id: 'B', arrival: 0 }, { id: 'C', arrival: 0 }],
        runs: [
          { id: 'A', start: 0, end: 2 }, { id: 'B', start: 2, end: 4 },
          { id: 'C', start: 4, end: 5 }, { id: 'A', start: 5, end: 6 },
        ],
      }, [
        { id: 'A', response: 0, turnaround: 6, cpu: 3 },
        { id: 'B', response: 2, turnaround: 4, cpu: 2 },
        { id: 'C', response: 4, turnaround: 5, cpu: 1 },
      ]),
      example('不同到达时刻与空闲间隔', {
        jobs: [{ id: 'B', arrival: 5 }, { id: 'A', arrival: 2 }],
        runs: [{ id: 'A', start: 2, end: 3 }, { id: 'B', start: 5, end: 6 }, { id: 'A', start: 7, end: 9 }],
      }, [
        { id: 'B', response: 0, turnaround: 1, cpu: 1 },
        { id: 'A', response: 0, turnaround: 7, cpu: 3 },
      ]),
      check('单个任务分相邻两段运行', {
        jobs: [{ id: '独立任务', arrival: 7 }],
        runs: [{ id: '独立任务', start: 7, end: 9 }, { id: '独立任务', start: 9, end: 11 }],
      }, [{ id: '独立任务', response: 0, turnaround: 4, cpu: 4 }]),
      check('非零到达仍需等待', {
        jobs: [{ id: 'A', arrival: 3 }, { id: 'B', arrival: 6 }],
        runs: [{ id: 'A', start: 3, end: 8 }, { id: 'B', start: 8, end: 9 }],
      }, [
        { id: 'A', response: 0, turnaround: 5, cpu: 5 },
        { id: 'B', response: 2, turnaround: 3, cpu: 1 },
      ]),
      check('数字任务名保留声明次序', {
        jobs: [{ id: '10', arrival: 0 }, { id: '2', arrival: 0 }],
        runs: [{ id: '2', start: 0, end: 1 }, { id: '10', start: 1, end: 3 }],
      }, [
        { id: '10', response: 1, turnaround: 3, cpu: 2 },
        { id: '2', response: 0, turnaround: 1, cpu: 1 },
      ]),
      check('空日志', { jobs: [], runs: [] }, []),
    ],
  },
  {
    id: 'bounded-buffer-wakeup',
    title: '复算缓冲区的等待与唤醒',
    level: 'systems',
    summary: '逐步推进生产者和消费者，核对持锁、通知、醒后重检与空取或满写。',
    task: '为有界缓冲区编写调度复算函数。按时间表推进两个消费者和两个生产者，比较醒后用 while 重检与用 if 只初检的结果。',
    input: '对象含 capacity、initial、mode、schedule。capacity 是 1 到 4 的整数。initial 按队首到队尾给出 0 到 20 的整数，长度不超过容量。mode 为 while 或 if。schedule 有 0 到 26 个整数，0、1 表示消费者 A、B，2、3 表示生产者 P、Q。',
    output: '返回 {buffer, consumed, faults, owner, phases}。buffer 按队首到队尾排列。consumed 按发生次序记录 [线程编号, 取出的值]。faults 按发生次序记录 [从 1 起的调度步号, 线程编号]。owner 是持锁线程编号，锁空时为 −1。phases 按 A、B、P、Q 排列，保存四个阶段编号。',
    constraints: [
      '阶段 0 表示待锁，1 表示持锁初检，2 表示条件睡眠，3 表示已通知待重获锁，4 表示醒后持锁，5 表示本次操作结束待释放。起初四个线程均在阶段 0，锁空。',
      '每个调度步只推进所选线程。阶段 0 或 3 只有在锁空时才能获得锁，并分别进入 1 或 4。阶段 2 无动作。阶段 5 释放锁并回到 0。',
      '消费者需要队列非空，生产者需要还有空位。阶段 1 初检，阶段 4 选择 while 时重检。条件不成立就释放锁并进入阶段 2。选择 if 时，阶段 4 直接尝试操作，条件不成立就记录错误，保留队列和锁并进入阶段 5。',
      '成功取值移出队首。成功写值追加到队尾。首个新值取初始最大值加 1，初始队列为空时从 1 开始，每次成功写入后加 1。任一操作成功后，把对侧所有阶段 2 的线程移到阶段 3，当前线程进入阶段 5 并继续持锁。',
    ],
    pseudocode: [
      '复制初始队列，初始化锁、阶段、下一个生产值以及两个记录数组。',
      '逐步读取线程编号，只按当前阶段执行一次。先处理取锁、睡眠和释放三个分支。',
      '进入持锁操作时，先据队列长度判断能否继续。选择继续等待、记录错误或完成操作。',
      '成功操作后只通知对侧睡眠线程。遍历完时间表，直接返回最后一步的状态，可以仍有线程持锁。',
    ],
    hints: [
      '获锁和操作是两个调度步，通知和重获锁也是两件事。',
      '写入或取出成功时可能同时通知两人。拿到锁更早的线程可能先消耗空位或数据。',
      '无动作的调度仍有步号。空取或满写记录错误后仍等下一次被选中才释放锁。',
    ],
    links: links('cs-concurrent', 'cs-concurrent-bounded-buffer', 'n-cs-concurrent-bounded-buffer', {
      lab: '#/experiments/boundedBuffer',
    }),
    starters: withNativeStarters('bounded-buffer-wakeup', 'const { capacity, initial, mode, schedule } = input;',
      'capacity, initial, mode, schedule = input["capacity"], input["initial"], input["mode"], input["schedule"]'),
    cases: [
      example('两个消费者被唤醒，后来者发现队列又空了', bufferInput(1, [], 'while', emptyBufferSchedule),
        bufferAnswer([], [0,2,0,0], { consumed: [[0,1]] })),
      example('相同空队列调度改用 if，记录一次空取', bufferInput(1, [], 'if', emptyBufferSchedule),
        bufferAnswer([], [0,0,0,0], { consumed: [[0,1]], faults: [[12,1]] })),
      example('两个生产者被唤醒，后来者发现队列又满了', bufferInput(1, [7], 'while', fullBufferSchedule),
        bufferAnswer([8], [0,0,0,2], { consumed: [[0,7]] })),
      example('相同满队列调度改用 if，记录一次满写', bufferInput(1, [7], 'if', fullBufferSchedule),
        bufferAnswer([8], [0,0,0,0], { consumed: [[0,7]], faults: [[12,3]] })),
      check('没有调度时保留全部初始值', bufferInput(4, [0,20,0,20], 'while', []),
        bufferAnswer([0,20,0,20], [0,0,0,0])),
      check('另一线程尝试获锁时不能推进', bufferInput(2, [], 'if', [2,0]),
        bufferAnswer([], [0,0,1,0], { owner: 2 })),
      check('写入完成后还持有锁', bufferInput(3, [], 'while', [2,2]),
        bufferAnswer([1], [0,0,5,0], { owner: 2 })),
      check('生产者通知了两个消费者，但暂未释放锁', bufferInput(1, [], 'while', [0,0,1,1,2,2]),
        bufferAnswer([1], [3,3,5,0], { owner: 2 })),
      check('醒来的消费者刚重获锁，还未取值', bufferInput(1, [], 'while', [0,0,2,2,2,0]),
        bufferAnswer([1], [4,0,0,0], { owner: 0 })),
      check('睡眠中的线程被选中时不推进', bufferInput(1, [], 'while', [0,0,0,3,0]),
        bufferAnswer([], [2,0,0,1], { owner: 3 })),
      check('保留重复值，并按先进先出顺序取值', bufferInput(4, [4,0,4], 'while', [1,0,1,1,0,0,0]),
        bufferAnswer([4], [0,0,0,0], { consumed: [[1,4],[0,0]] })),
      check('新值在初始最大值之后递增', bufferInput(3, [20,0], 'while', [3,3,3,1,1,1,2,2]),
        bufferAnswer([0,21,22], [0,0,5,0], { owner: 2, consumed: [[1,20]] })),
      check('在 26 步内重现两次空取', bufferInput(1, [], 'if', [...emptyBufferSchedule,...emptyBufferSchedule]),
        bufferAnswer([], [0,0,0,0], { consumed: [[0,1],[0,2]], faults: [[12,1],[25,1]] })),
      check('发生错误的线程仍持锁，其他线程只能等待', bufferInput(1, [], 'if', [...emptyBufferSchedule.slice(0,-1),2]),
        bufferAnswer([], [0,5,0,0], { owner: 1, consumed: [[0,1]], faults: [[12,1]] })),
      check('被唤醒后仍有数据，可以成功取值', bufferInput(1, [], 'if', [1,1,3,3,3,1,1,1]),
        bufferAnswer([], [0,0,0,0], { consumed: [[1,1]] })),
    ],
  },
  {
    id: 'expression-stack-machine',
    title: '执行表达式栈指令',
    level: 'systems',
    summary: '实现表达式栈机，执行编译后的中间表示，核对栈顶、取值顺序和有限算术结果。',
    task: '编译器已经把表达式转成栈指令。请从空栈开始，依次执行指令并返回最终结果。用分支分派每种操作，用栈保存中间值。',
    input: 'instructions 是按执行顺序排列的 {op, arg?} 列表。PUSH 的 arg 是数值，LOAD 的 arg 是变量名。bindings 保存变量名对应的数值。',
    output: '所有指令执行完成后，栈中只剩一个数。返回对象 {value}。',
    constraints: [
      '程序含 1 到 120 条合法指令。PUSH 将常量压栈，LOAD 取绑定值压栈。NEG 弹出一个数并将其相反数压栈。',
      'ADD、SUB、MUL、DIV 先弹出右操作数，再弹出左操作数，分别把左加右、左减右、左乘右、左除右的结果压栈。',
      '每个 LOAD 的变量均有绑定，栈中始终有供当前指令取用的值。DIV 的右操作数非零，所有输入与结果都是有限数。',
    ],
    pseudocode: [
      '建一个空栈，将列表尾端作为栈顶。',
      '遍历指令。遇到常量或变量就压入对应数值，遇到一元运算就取栈顶再压回结果。',
      '遇到二元运算时依次取右、左操作数，计算后压回。读完指令，返回唯一剩余的值。',
    ],
    hints: [
      'PUSH 8、PUSH 2、DIV 的结果是 4。先弹出的 2 属于除号右边。',
      '变量绑定可以是 0。用绑定表读取数值后也要照常压栈。',
      'Python 可在 PUSH 和 LOAD 时用 float 转换数值，与实验使用的 JavaScript 数值模型一致。除法使用 /。',
    ],
    links: links('cs-compilers', 'cs-compilers-4', 'n-cs-compilers-4', {
      lab: '#/experiments/compilerTrace/from/n-cs-compilers-4',
    }),
    starters: starters('const { instructions, bindings } = input;',
      'instructions, bindings = input["instructions"], input["bindings"]'),
    cases: [
      example('先算乘积再相加', {
        instructions: [{ op: 'PUSH', arg: 2 }, { op: 'PUSH', arg: 3 }, { op: 'PUSH', arg: 4 }, { op: 'MUL' }, { op: 'ADD' }],
        bindings: {},
      }, { value: 14 }),
      example('读取变量、取负与除法', {
        instructions: [{ op: 'LOAD', arg: 'x' }, { op: 'PUSH', arg: 7 }, { op: 'SUB' },
          { op: 'NEG' }, { op: 'PUSH', arg: 2 }, { op: 'DIV' }],
        bindings: { x: 2 },
      }, { value: 2.5 }),
      check('变量为零仍然入栈', {
        instructions: [{ op: 'LOAD', arg: 'total' }, { op: 'PUSH', arg: 4 }, { op: 'ADD' }],
        bindings: { total: 0 },
      }, { value: 4 }),
      check('除法保留小数', {
        instructions: [{ op: 'PUSH', arg: 1 }, { op: 'PUSH', arg: 3 }, { op: 'DIV' }],
        bindings: {},
      }, { value: 1 / 3 }),
      check('小数乘法与减法顺序', {
        instructions: [{ op: 'PUSH', arg: 0.5 }, { op: 'PUSH', arg: 8 }, { op: 'MUL' },
          { op: 'PUSH', arg: 6 }, { op: 'SUB' }],
        bindings: {},
      }, { value: -2 }),
      check('折叠后只剩一条指令', {
        instructions: [{ op: 'PUSH', arg: -2.5 }],
        bindings: {},
      }, { value: -2.5 }),
    ],
  },
  {
    id: 'snapshot-visible-value',
    title: '计算快照可见的版本',
    level: 'systems',
    summary: '从已提交的版本历史中求每个事务快照可见的版本和值。',
    task: '两个会话在不同时间读取同一行数据。根据这行已经提交的历史，计算每次读取在各自的快照中能看到哪一个版本。',
    input: 'versions 是同一行的版本列表。commit 是逻辑提交序号，value 是该行的整数值，例如库存件数或以分计的余额。snapshots 是每次读取采用的快照序号。',
    output: '按 snapshots 的原顺序返回数组。每次读取返回提交序号不大于该快照的最新版本 {commit, value}，没有可见版本时返回 null。',
    constraints: [
      '提交和快照序号均为非负整数。版本的提交序号唯一，版本清单可以乱序。',
      '版本清单只含已经提交的数据。恰好在快照序号上的版本可见。',
      '两个列表都可以为空。记录的值可以为零，快照序号可以重复。',
    ],
    pseudocode: [
      '按输入顺序读取一个快照。开始时还没有可见版本。',
      '遍历历史。仅考察提交序号小于或等于快照序号的版本，在其中保留提交序号最大的版本。',
      '将找到的版本或空值加入结果，再处理下一次读取。',
    ],
    hints: [
      '快照序号规定的是可见的提交边界。版本记录在输入中的前后位置不代表提交顺序。',
      '同一个值可能在不同提交中出现。比较 commit 可以定位准确的版本，value 为 0 时也能返回版本。',
    ],
    links: links('cs-database', 'database-transaction', 'k-database-transaction', {
      lab: '#/experiments/transactionReplay/from/k-database-transaction',
    }),
    starters: starters('const { versions, snapshots } = input;',
      'versions, snapshots = input["versions"], input["snapshots"]'),
    cases: [
      example('同一读视图反复看到旧余额', {
        versions: [{ commit: 0, value: 10000 }, { commit: 2, value: 7000 }, { commit: 4, value: 5500 }],
        snapshots: [1, 4, 2, 1],
      }, [
        { commit: 0, value: 10000 }, { commit: 4, value: 5500 },
        { commit: 2, value: 7000 }, { commit: 0, value: 10000 },
      ]),
      example('按提交序号查找乱序历史', {
        versions: [{ commit: 5, value: 8000 }, { commit: 2, value: 9500 }, { commit: 3, value: 9200 }],
        snapshots: [0, 3, 6, 2],
      }, [null, { commit: 3, value: 9200 }, { commit: 5, value: 8000 }, { commit: 2, value: 9500 }]),
      check('余额相同也要返回正确版本', {
        versions: [{ commit: 1, value: 3000 }, { commit: 4, value: 3000 }, { commit: 2, value: 2000 }],
        snapshots: [4, 1, 3],
      }, [{ commit: 4, value: 3000 }, { commit: 1, value: 3000 }, { commit: 2, value: 2000 }]),
      check('余额为零的版本仍可见', {
        versions: [{ commit: 0, value: 500 }, { commit: 1, value: 0 }], snapshots: [1],
      }, [{ commit: 1, value: 0 }]),
      check('没有已提交历史', { versions: [], snapshots: [0, 8] }, [null, null]),
      check('没有读视图', { versions: [{ commit: 0, value: 200 }], snapshots: [] }, []),
    ],
  },
  {
    id: 'replica-read-replay',
    title: '从应用版本选择可读副本',
    level: 'systems',
    summary: '逐条处理提交、应用和上下线事件，核对读取、等待与不可用。',
    task: '器材借用成功后，前台根据所选策略读取同一分区的状态。重放事件日志，为每次查询记录可读副本和它已应用的版本；必要时明确返回等待或不可用。',
    input: 'policy 为 nearby、own 或 session。initial.committed 是分区提交版本。initial.replicas 的 X 和 Y 各有 applied 和 online。events 逐项含 at、kind。commit 另有 version、own，apply 另有 replica、version，online 另有 replica、online，read 另有 preferred。',
    output: '按日志顺序返回每条 read 的 {at, preferred, status, replica, version, required}。status 为 read、wait 或 unavailable。读不到时 replica 与 version 是 null，无会话版本下限时 required 是 null。',
    constraints: [
      '初始没有本会话的成功写入和读取记录。最多提供 24 个事件，按非负整数时刻排列，同一时刻按数组顺序执行。',
      '提交版本每次加 1。own 为 true 说明本会话的写入成功。单独的 apply 事件更新在线副本，其版本非降且不超过已提交版本。',
      'nearby 允许旧读。own 要求应用版本至少达到本会话最后成功写入。session 还要求至少达到本会话此前成功读取的最高版本。',
      '先看首选副本，再试另一台。两台均离线返回 unavailable，仍有在线副本但版本不足返回 wait。失败不会改变本会话读取记录。',
    ],
    pseudocode: [
      '记录两台副本的在线状态和应用版本。保存本会话最后成功写入，以及成功读取的最高版本。',
      '按顺序处理事件。commit 和 apply 分开处理，online 只改变是否可读，不重置应用进度。',
      '读取前按策略算 required。依次试首选和备用，判断在线并且应用版本已达下限。记录本次查询依据的下限。',
      '选到可读副本就返回其应用版本，并更新会话读记录。选不到时根据在线情况给出状态。',
    ],
    hints: [
      '分区已提交到版本 33，副本可能仍只应用到 31。比较的是应用版本和本次会话下限。',
      '两台均满足时仍选择首选副本。把版本 0 当成有效读数，和 null 区分开。',
      '用读到 33 后再读只能看到 32 的对照，核对 own 与 session 有什么不同。',
    ],
    links: links('cs-distributed', 'cs-distributed-read-guarantees', 'n-cs-distributed-read-guarantees', { lab: '#/experiments/replicaRead' }),
    starters: starters('const { policy, initial, events } = input;',
      'policy, initial, events = input["policy"], input["initial"], input["events"]'),
    cases: [
      example('允许旧读时优先使用在线的首选副本', replicaInput('nearby', replicaInitial(31, 31, 31),
        replicaCommit(1, 32, true), replicaApply(2, 'Y', 32), replicaQuery(2, 'X'),
        replicaOnline(3, 'X', false), replicaQuery(3, 'X')
      ), [
        replicaAnswer(2, 'X', 'read', null, 'X', 31),
        replicaAnswer(3, 'X', 'read', null, 'Y', 32),
      ]),
      example('读己之写先等待，再切换，恰好到下限即可读', replicaInput('own', replicaInitial(31, 31, 31),
        ...replicaCatchup
      ), [
        replicaAnswer(2, 'X', 'wait', 32), replicaAnswer(4, 'X', 'read', 32, 'Y', 33),
        replicaAnswer(5, 'X', 'read', 32, 'X', 32),
      ]),
      check('会话读到 33 后保持读取下限', replicaInput('session', replicaInitial(31, 31, 31),
        ...replicaCatchup, replicaOnline(6, 'Y', false), replicaQuery(6, 'X'),
        replicaApply(7, 'X', 33), replicaQuery(7, 'X')
      ), [
        replicaAnswer(2, 'X', 'wait', 32), replicaAnswer(4, 'X', 'read', 32, 'Y', 33),
        replicaAnswer(5, 'X', 'read', 33, 'Y', 33), replicaAnswer(6, 'X', 'wait', 33),
        replicaAnswer(7, 'X', 'read', 33, 'X', 33),
      ]),
      check('全部离线、部分恢复后等待，再追到所需版本', replicaInput('own', replicaInitial(31, 31, 31),
        replicaCommit(1, 32, true), replicaOnline(2, 'X', false), replicaOnline(2, 'Y', false),
        replicaQuery(2, 'X'), replicaOnline(3, 'Y', true), replicaQuery(3, 'X'),
        replicaApply(4, 'Y', 32), replicaQuery(4, 'X')
      ), [
        replicaAnswer(2, 'X', 'unavailable', 32), replicaAnswer(3, 'X', 'wait', 32),
        replicaAnswer(4, 'X', 'read', 32, 'Y', 32),
      ]),
      check('另一会话提交不产生自己的读取下限', replicaInput('own', replicaInitial(31, 31, 31),
        replicaCommit(1, 32, false), replicaApply(1, 'X', 32), replicaQuery(1, 'Y'),
        replicaCommit(2, 33, true), replicaQuery(2, 'Y')
      ), [replicaAnswer(1, 'Y', 'read', null, 'Y', 31), replicaAnswer(2, 'Y', 'wait', 33)]),
      check('同一时刻先读再应用，再读才达到写入下限', replicaInput('own', replicaInitial(0, 0, 0),
        replicaQuery(0, 'X'), replicaCommit(1, 1, true), replicaQuery(1, 'X'),
        replicaApply(1, 'X', 1), replicaQuery(1, 'X')
      ), [
        replicaAnswer(0, 'X', 'read', null, 'X', 0), replicaAnswer(1, 'X', 'wait', 1),
        replicaAnswer(1, 'X', 'read', 1, 'X', 1),
      ]),
      check('无己写的会话仍会保留已读版本', replicaInput('session', replicaInitial(33, 31, 33),
        replicaQuery(0, 'Y'), replicaOnline(1, 'Y', false), replicaQuery(1, 'X'),
        replicaOnline(2, 'Y', true), replicaQuery(2, 'X')
      ), [
        replicaAnswer(0, 'Y', 'read', null, 'Y', 33), replicaAnswer(1, 'X', 'wait', 33),
        replicaAnswer(2, 'X', 'read', 33, 'Y', 33),
      ]),
      check('只提交和应用时没有读取报告', replicaInput('session', replicaInitial(31, 31, 31),
        replicaCommit(1, 32, true), replicaApply(1, 'X', 32)
      ), []),
      check('空日志', replicaInput('nearby', replicaInitial(0, 0, 0)), []),
    ],
  },
  {
    id: 'topic-report',
    title: '交付可核对的分主题学习报告',
    level: 'research',
    summary: '按指定阈值分组计数与汇总，让报告每一层都能独立核对。',
    task: '为学习看板实现统计函数。先筛掉低于最低用时的记录，用同一个筛选结果计算保留数、总用时和每个主题的小计。',
    input: '对象包含 records 和 minMinutes。records 已通过校验，每条记录的 topic 是非空标签，minutes 是 0 到 1440 的整数。',
    output: '返回对象 {selected, totalMinutes, groups}。selected 是保留条数，totalMinutes 是保留记录的总分钟数，groups 是元素为 {topic, minutes, count} 的数组。',
    constraints: [
      'minMinutes 是 0 到 1440 的整数，达到阈值的记录应保留。',
      '按同一主题首次通过筛选的顺序排列 groups。主题标签按原字符串分组。',
      '没有符合条件的记录时，selected 和 totalMinutes 均为 0，groups 为空。',
    ],
    pseudocode: ['从空分组和两个零计数开始。', '逐条筛选。通过的记录同时计入总计和对应主题。', '按首次出现顺序输出主题，核对主题小计的总和是否等于报告的总计。'],
    hints: [
      '用 JavaScript 的 Map 或 Python 的 dict 存储主题，用单独的列表记录首次通过筛选的主题顺序。',
      '主题的第一个有效记录可能恰好是 0 分钟。判断主题是否存在时请检查键，而非用时的真值。',
    ],
    links: links('cs-cli-project', 'cs-cli-project-aggregate', 'n-cs-cli-project-aggregate', { project: '#/project/dashboard' }),
    starters: starters('const { records, minMinutes } = input;', 'records, min_minutes = input["records"], input["minMinutes"]'),
    cases: [
      example('筛选和分组使用同一条件', { records: [record('算法', 25), record('编程', 10), record('算法', 5), record('编程', 0)], minMinutes: 10 }, summary(2, 35, [group('算法', 25, 1), group('编程', 10, 1)])),
      example('保留零分钟主题', { records: [record('复习', 0), record('图形', 4), record('复习', 2)], minMinutes: 0 }, summary(3, 6, [group('复习', 2, 2), group('图形', 4, 1)])),
      check('顺序取首次通过筛选', { records: [record('甲', 1), record('乙', 5), record('甲', 8), record('乙', 5)], minMinutes: 5 }, summary(3, 18, [group('乙', 10, 2), group('甲', 8, 1)])),
      check('全低于阈值', { records: [record('算法', 3), record('编程', 7)], minMinutes: 8 }, summary(0, 0, [])),
      check('数字标签不按数值重新排列', { records: [record('10', 15), record('2', 8), record('10', 2)], minMinutes: 0 }, summary(3, 25, [group('10', 17, 2), group('2', 8, 1)])),
    ],
  },
  {
    id: 'paired-timing',
    title: '计算同批输入的配对性能差',
    level: 'research',
    summary: '按输入配对比较基线与新实现，用有符号差值和中位数避免只看最好一次。',
    task: '用同一批样本分别运行基线和候选实现。对每个样本计算候选用时减基线用时，并报告方向与中位差，为后续性能复查留下可重算的数据。',
    input: '对象中的 baseline 和 candidate 是长度相同且非空的整数数组。相同下标对应同一轮配对的输入。unit 为 "us" 时，两列单位都是微秒。省略 unit 时用毫秒。',
    output: '返回对象 {medianDelta, faster, equal, slower}。medianDelta 沿用输入单位。后面三项分别是候选更快、同样快、更慢的样本数。',
    constraints: [
      '配对差值 = candidate[i] − baseline[i]，负数表示候选更快。',
      '把所有配对差值从小到大排列。奇数项取中间值，偶数项取中间两项的算术平均值。',
      '每组有 1 到 30 个样本。毫秒用时为 0 到 100000 的整数。微秒计时中，基线最多 1000000000，候选的准备与查询合计最多 2000000000。所有输入用时均为非负整数。中位差可以有半个单位。',
    ],
    pseudocode: ['按相同下标计算配对差值，一边记录负、零、正三种数量。', '将差值按数值升序排列。', '根据差值数量的奇偶计算中位差。'],
    hints: [
      '先配对再排序。分别排序两列用时会破坏样本对应关系。',
      'JavaScript 的 Array.sort 默认按字符串排序，数字需要显式提供比较函数。',
      '查找实验的一轮把顺序查找总耗时作为基线。候选耗时包括对同一批数据排序和完成全部二分查找。',
      '中位差和方向计数描述这批样本。它们没有给出显著性或泛化保证。',
    ],
    links: links('cs-research-methods', 'cs-research-methods-measurement', 'n-cs-research-methods-measurement', {
      lab: '#/experiments/searchBenchmark',
    }),
    starters: starters('const { baseline, candidate } = input;', 'baseline, candidate = input["baseline"], input["candidate"]'),
    cases: [
      example('三次得到更快、持平和更慢', { baseline: [11, 14, 21], candidate: [9, 14, 25] }, timing(0, 1, 1, 1)),
      example('偶数项可能有半毫秒', { baseline: [8, 12, 15, 20], candidate: [6, 11, 15, 27] }, timing(-0.5, 2, 1, 1)),
      check('基线与候选的排序次序不同', { baseline: [70, 12, 22], candidate: [1, 63, 19] }, timing(-3, 2, 0, 1)),
      check('单个零值', { baseline: [0], candidate: [0] }, timing(0, 0, 1, 0)),
      check('数值大于十与负值并存', { baseline: [5, 5, 5], candidate: [2, 7, 17] }, timing(2, 1, 0, 2)),
      check('微秒合计上界和半微秒中位差', {
        baseline: [400000, 999999999, 50, 1000000000], candidate: [399999, 2000000000, 50, 999999997], unit: 'us',
      }, timing(-0.5, 2, 1, 1)),
      check('较大的配对差仍保留半微秒', {
        baseline: [0, 0], candidate: [1999999998, 1999999999], unit: 'us',
      }, timing(1999999998.5, 0, 0, 2)),
    ],
  },
  {
    id: 'report-save-recovery',
    title: '复算报告落盘与中断恢复',
    level: 'systems',
    summary: '逐步比较直接覆盖与同目录替换，核对读者所见、重启后可能保留的内容和确认时机。',
    task: '一份已可靠保存的旧报告等待更新。请重放指定的写入方法，在给定步骤之后模拟中断。输出中断前以正式文件名读取的版本、重启后的候选结果，以及新报告是否已具备确认条件、程序是否已返回成功。',
    input: 'method 为 overwrite（直接覆盖）或 replace（同目录临时文件替换）。stop 是从 0 起的整数，表示完成到哪一步。0 表示仅有已可靠保存的旧报告；overwrite 可取 0 到 5，replace 可取 0 到 6。',
    output: '返回 {visible, recovered, ready, acknowledged}。visible 是中断前正式文件名的内容。recovered 是可能的恢复内容数组，按 old（旧报告）、empty（空文件）、partial（只写了前一段）、new（完整的新报告）的顺序列出，无重复。ready 表示现在可以确认新报告已持久化；acknowledged 表示已完成返回成功的步骤。',
    constraints: [
      '直接覆盖按步骤执行截断、写前一段、写完整、同步正式文件、返回成功。同步前，已出现过的内容都有可能保留。同步文件后，候选只剩 new。',
      '同目录替换依次创建暂存文件、写完整、同步暂存文件、重命名替换、同步目录、返回成功。重命名前正式文件仍是 old；重命名后到同步目录前，读者看到 new，恢复候选为 old 与 new；同步目录后只剩 new。',
      '练习只考虑一种受控恢复模型。假设初始旧报告可靠、同步调用成功、同一目录内替换且没有其他写入者。真实恢复结果受文件系统、存储设备与具体故障影响。',
    ],
    pseudocode: [
      '将正式文件内容、恢复候选和返回成功标记分别初始化。',
      '按方法取出操作序列。只处理到 stop 指定的那一步。',
      '直接覆盖时累积同步前出现过的内容。同目录替换时，用重命名改变在线所见，用同步目录确定恢复候选。',
      '当完整新报告是唯一恢复候选时置 ready。仅在执行返回步骤后置 acknowledged。',
    ],
    hints: [
      '先从重命名刚完成的案例手算。读者已经能读到 new，此时目录还没有同步。',
      '同步完成和向调用者返回成功是两个连续步骤。若在它们之间中断，报告已保住，调用者仍未收到成功。',
    ],
    links: links('cs-file-systems', 'cs-file-systems-cache-and-flush', 'n-cs-file-systems-cache-and-flush', {
      lab: '#/experiments/reportSave/from/n-cs-file-systems-cache-and-flush',
    }),
    starters: withNativeStarters('report-save-recovery', 'const { method, stop } = input;',
      'method, stop = input["method"], input["stop"]'),
    cases: [
      example('直接覆盖刚写入第一段', { method: 'overwrite', stop: 2 },
        savedReport('partial', ['old', 'empty', 'partial'])),
      example('临时文件已替换，目录尚未同步', { method: 'replace', stop: 4 },
        savedReport('new', ['old', 'new'])),
      check('覆盖前的已保存报告', { method: 'overwrite', stop: 0 }, savedReport('old', ['old'])),
      check('截断还没开始写', { method: 'overwrite', stop: 1 }, savedReport('empty', ['old', 'empty'])),
      check('覆盖已写完整但尚未同步', { method: 'overwrite', stop: 3 },
        savedReport('new', ['old', 'empty', 'partial', 'new'])),
      check('覆盖已持久化但尚未回执', { method: 'overwrite', stop: 4 }, savedReport('new', ['new'], true)),
      check('覆盖已返回成功', { method: 'overwrite', stop: 5 }, savedReport('new', ['new'], true, true)),
      check('替换流程开始前', { method: 'replace', stop: 0 }, savedReport('old', ['old'])),
      check('刚创建临时文件', { method: 'replace', stop: 1 }, savedReport('old', ['old'])),
      check('暂存完整但还没同步', { method: 'replace', stop: 2 }, savedReport('old', ['old'])),
      check('临时文件已经同步', { method: 'replace', stop: 3 }, savedReport('old', ['old'])),
      check('目录已同步但尚未回执', { method: 'replace', stop: 5 }, savedReport('new', ['new'], true)),
      check('替换已返回成功', { method: 'replace', stop: 6 }, savedReport('new', ['new'], true, true)),
    ],
  },
  {
    id: 'pivot-linear-system',
    title: '带部分主元求解线性方程组',
    level: 'research',
    summary: '用同一增广矩阵比较消元策略和舍入精度，再用原始方程逐行核对残差。',
    task: '为数值线性代数实验编写求解函数。逐列选主元并消元，根据工作矩阵判断解的情况。若得到唯一解，回代后用原来的系数与右端核对每一行。',
    input: '对象含 rows、strategy、digits。rows 是 2×3 或 3×4 的增广矩阵，最后一列是右端。每项用千分单位记录，1000 表示 1。strategy 为 first（首个非零）或 largest（绝对值最大）。digits 为 2 或 3。',
    output: '返回 {status, solution, residual, swaps}。status 为 unique、infinite、none 或 overflow。solution 按原列顺序给出整数千分单位。residual 按原行顺序返回 A×x−b 的整数百万分单位。非 unique 时两组数组均为空。swaps 记录实际交换行的次数。',
    constraints: [
      '输入项是 −24000 到 24000 的整数。两位小数保留到 10 个千分单位，三位小数保留到 1 个千分单位。先量化整张输入矩阵，此后的每次乘法和除法都使用相同精度。正负数遇到半格均远离零。',
      '只从当前列尚未用作主元的行里选择非零项。largest 按绝对值比较，同幅值选前面的行。选中其他行时交换整行，包括右端。',
      '用量化后的 factor = entry×1000÷pivot 消去本列。明确把该位置置零，再依次用右侧各项减去量化后的 factor×主元行对应项÷1000，加减直接做整数运算。',
      '出现全零系数而右端非零的行时返回 none。其余情况中，主元少于未知量数返回 infinite。主元足够时从末行回代，每项先量化乘积，再逐项相减，最后量化除以主元的商。',
      '任一量化结果或相减后的工作数值绝对值超过 30000000 时，立即返回 overflow，并保留此前实际发生的行交换。残差用原始系数计算，不再舍入。',
    ],
    pseudocode: [
      '保存原始整数矩阵，并按 digits 建立独立工作矩阵。记录当前待放主元的行号。',
      '按列找候选。当前列无候选时继续下一列。有候选时按策略选主元，交换整行，用它消去下面各行，再把主元行号加一。',
      '根据矛盾行与主元总数判断解的类型。唯一解从末行回代，每一步都检查工作值的绝对值上限。',
      '对每一条原始方程计算 ∑ A[i][j]×solution[j]−1000×b[i]，返回不再量化的整数残差。',
    ],
    hints: [
      '在整数域比较余数的两倍与网格分母，半格时向大幅值一侧取整。先确定结果符号，注意负数的半格。',
      '工作矩阵的行顺序可以改变，残差仍按原来的行顺序。这里采用 A×x−b，前置课程的 b−A×x 和它符号相反，两者的绝对值相同。',
      'Java、C 和 C++ 用 64 位整数保存乘法中间值。例如，先算 factor×主元行项，再除以 1000 并量化。',
    ],
    links: links('math-numerical-linear', 'math-numerical-linear-pivoted-elimination',
      'n-math-numerical-linear-pivoted-elimination', { lab: '#/experiments/gaussianElimination' }),
    starters: withNativeStarters('pivot-linear-system', 'const { rows, strategy, digits } = input;',
      'rows, strategy, digits = input["rows"], input["strategy"], input["digits"]'),
    cases: [
      example('首个非零主元下的近似解与残差',
        eliminationInput(eliminationExample), eliminationAnswer('unique',0,[1000,990],[0,-10000])),
      example('同一矩阵换用绝对值最大的主元',
        eliminationInput(eliminationExample,'largest'), eliminationAnswer('unique',1,[1010,990],[100,0])),
      example('三元方程同幅值主元选前一行',
        eliminationInput([[0,1000,1000,3000],[1000,0,1000,2000],[-1000,2000,0,3000]],'largest',3),
        eliminationAnswer('unique',2,[1000,2000,1000],[0,0,0])),
      check('原始输入遇正负半格，残差使用原值',
        eliminationInput([[-1005,0,1505],[0,1000,-1005]],'largest'),
        eliminationAnswer('unique',0,[-1500,-1010],[2500,-5000])),
      check('回代的正负半格都远离零',
        eliminationInput([[2000,0,-1010],[0,2000,1010]]),
        eliminationAnswer('unique',0,[-510,510],[-10000,10000])),
      check('量化后的约束重复，仍有自由变量',
        eliminationInput([[1000,1000,2000],[1000,1004,2004]]), eliminationAnswer('infinite')),
      check('量化后的系数全零，右端仍非零',
        eliminationInput([[1000,1000,2000],[1000,1004,2005]]), eliminationAnswer('none')),
      check('小主元放大倍数使乘积超限',
        eliminationInput(eliminationLargeFactor,'first',3), eliminationAnswer('overflow')),
      check('相同输入换大主元可继续求解',
        eliminationInput(eliminationLargeFactor,'largest',3), eliminationAnswer('unique',1,[1000,0],[0,0])),
      check('乘积到达上限时允许继续',
        eliminationInput([[1,-24000,0],[1250,-24000,0]],'first',3), eliminationAnswer('unique',0,[0,0],[0,0])),
      check('乘积尚在范围内，更新矩阵时超限',
        eliminationInput([[1,-24000,0],[1250,24000,0]],'first',3), eliminationAnswer('overflow')),
      check('回代阶段的商超出上限',
        eliminationInput([[1,-1,24000],[0,1,24000]],'first',3), eliminationAnswer('overflow')),
      check('首列换行后出现溢出，保留交换次数',
        eliminationInput([[0,20000,1000,1],[1,-24000,0,0],[1250,24000,0,0]],'first',3),
        eliminationAnswer('overflow',1)),
      check('合法的工作值可以产生较大的百万分单位残差',
        eliminationInput([[5,-14,0,24000],[0,5,-14,24000],[0,0,5,24000]]),
        eliminationAnswer('unique',0,[7200000,4800000,2400000],[-55200000,-33600000,-12000000])),
    ],
  },
  {
    id: 'sensor-pca-reconstruction',
    title: '双传感器主成分重建',
    level: 'research',
    summary: '用训练点拟合主成分，重建另一个固定观测并核对丢失的信息。',
    task: '两路传感器的读数可以一起记录。尝试用一个主成分保存合成读数，再与保留两个成分的重建对照，报告训练误差及探针点的损失。',
    input: 'points 是训练坐标，probe 为单独评价的探针点。components 表示保留 1 或 2 个主成分。ddof 为 0 或 1，协方差分母为 n − ddof。',
    output: '返回 {mean1000, covariance1000, axis1000, eigenvalues1000, varianceRatio1000, trainMse1000, probe}。axis1000 只保存第一轴，eigenvalues1000 按从大到小排列。probe 为 {scores1000, reconstructed1000, error1000}，scores 的长度等于 components。',
    constraints: [
      '训练点为 2 至 12 个，可以重复。每个训练点与探针点都由两个 −30 至 30 的整数坐标组成。探针点只参与投影与评价。',
      '各轴都为单位向量。第一轴取最大特征值的方向，使横分量为正。横分量为 0 时取 (0,1)。',
      '交叉协方差为 0 时，第一轴沿方差较大的坐标轴。两个方差相等时约定取 (1,0)。若第一轴为 (vx,vy)，第二轴为 (−vy,vx)。',
      '训练误差是所有重建平方距离的和除以 n，探针误差是单点平方距离。保留两个轴时重建等于原坐标，误差为 0。',
      '解释方差比例是保留特征值之和除以总特征值。总方差为 0 时返回 null。所有带 1000 的字段在最终输出时按 floor(值×1000 + 0.5 + 1e−9) 转成整数，中间过程保留精度。',
    ],
    pseudocode: [
      '只用训练点求坐标均值。减去均值后，累加坐标平方与乘积，再除以 n − ddof 得到协方差。',
      '找最大特征值的单位方向，按约定统一符号，再旋转得到第二轴。用相应轴和去均值点的点积计算得分。',
      '将保留轴按各自得分相加，再加回均值。分别报告保留方差比例、训练点平均误差和探针点结果。',
    ],
    hints: [
      '设协方差矩阵的两条对角线值为 a、d，交叉项为 b，最大特征值为 (a + d + sqrt((a − d)² + 4b²)) / 2。',
      'b 不为 0 时，可以先取 (b, 最大特征值 − a) 再归一化，并按约定统一符号。',
      '比较 ddof 为 0 和 1 的结果。改变分母会改变特征值，按 n 计算的训练重建误差保持一致。',
    ],
    links: links('data-dimension', 'data-dimension-reconstruction', 'n-data-dimension-reconstruction', {
      lab: '#/experiments/pca/from/n-data-dimension-reconstruction',
    }),
    starters: withNativeStarters('sensor-pca-reconstruction', 'const { points, probe, components, ddof } = input;',
      'points, probe = input["points"], input["probe"]\n    components, ddof = input["components"], input["ddof"]'),
    cases: [
      example('课堂测点与单轴重建', { points: pcaCalibrationPoints, probe: [5, 5], components: 1, ddof: 0 }, {
        mean1000: [3000, 3000], covariance1000: [[2000, 0], [0, 500]], axis1000: [1000, 0],
        eigenvalues1000: [2000, 500], varianceRatio1000: 800, trainMse1000: 500,
        probe: { scores1000: [2000], reconstructed1000: [5000, 3000], error1000: 4000 },
      }),
      example('样本分母改变特征值，保留重建误差的定义', {
        points: pcaCalibrationPoints, probe: [1, 2], components: 1, ddof: 1,
      }, {
        mean1000: [3000, 3000], covariance1000: [[2667, 0], [0, 667]], axis1000: [1000, 0],
        eigenvalues1000: [2667, 667], varianceRatio1000: 800, trainMse1000: 500,
        probe: { scores1000: [-2000], reconstructed1000: [1000, 3000], error1000: 1000 },
      }),
      check('竖直第一轴与完整重建', {
        points: [[-1, 0], [1, 0], [0, 3], [0, -3]], probe: [2, -4], components: 2, ddof: 0,
      }, {
        mean1000: [0, 0], covariance1000: [[500, 0], [0, 4500]], axis1000: [0, 1000],
        eigenvalues1000: [4500, 500], varianceRatio1000: 1000, trainMse1000: 0,
        probe: { scores1000: [-4000, -2000], reconstructed1000: [2000, -4000], error1000: 0 },
      }),
      check('负协方差与有符号投影', {
        points: [[-2, 2], [0, 0], [2, -2], [1, 1]], probe: [-1, 3], components: 1, ddof: 0,
      }, {
        mean1000: [250, 250], covariance1000: [[2188, -1812], [-1812, 2188]], axis1000: [707, -707],
        eigenvalues1000: [4000, 375], varianceRatio1000: 914, trainMse1000: 375,
        probe: { scores1000: [-2828], reconstructed1000: [-1750, 2250], error1000: 1125 },
      }),
      check('方差相同时选固定第一轴', {
        points: [[-1, -1], [1, -1], [-1, 1], [1, 1]], probe: [-3, 2], components: 1, ddof: 0,
      }, {
        mean1000: [0, 0], covariance1000: [[1000, 0], [0, 1000]], axis1000: [1000, 0],
        eigenvalues1000: [1000, 1000], varianceRatio1000: 500, trainMse1000: 1000,
        probe: { scores1000: [-3000], reconstructed1000: [-3000, 0], error1000: 4000 },
      }),
      check('训练点重合时方差比例无定义', { points: [[-3, 2], [-3, 2]], probe: [-6, 6], components: 1, ddof: 0 }, {
        mean1000: [-3000, 2000], covariance1000: [[0, 0], [0, 0]], axis1000: [1000, 0],
        eigenvalues1000: [0, 0], varianceRatio1000: null, trainMse1000: 0,
        probe: { scores1000: [-3000], reconstructed1000: [-6000, 2000], error1000: 16000 },
      }),
    ],
  },
  {
    id: 'group-split-audit',
    title: '核对分组划分与同组泄漏',
    level: 'research',
    summary: '固定测试记录，核对训练时见过哪些对象、怎样改变预测与正确条数。',
    task: '同一台设备可能留下多条记录。如果其中一条用于训练，另一条用于测试，靠记住设备标签也能得到高分。实现一个核对程序，按给定的训练和测试编号复算这条记忆规则，并列出在两边都出现的对象。',
    input: 'records 是记录列表，每项有字符串 id、对象组名 group 和二元标签 label。train 与 test 分别保存记录编号，fallback 为遇到未见对象时的预测标签。',
    output: '返回 {sharedGroups, predictions, correct, tested}。按测试记录的顺序返回预测。sharedGroups 只记录训练和测试都有的对象，每组只列一次，依它首次出现在 test 中的顺序排列。correct 是正确预测条数，tested 是测试条数。',
    constraints: [
      '最多 48 条记录。记录编号唯一，组名可以重复，同组所有记录的 label 必须一致。编号和组名非空，最多 24 个 UTF-16 代码单元，也可以使用中文。',
      '训练和测试编号必须来自 records，两边合计每个编号最多出现一次。允许保留未使用记录，训练和测试可分别为空。',
      'label 和 fallback 都是整数 0 或 1。训练时见过的对象用训练标签预测，训练中没出现的对象使用 fallback。',
      '只用训练记录记忆组标签。测试中的真实标签只用于最后核对，不能用来决定预测。',
    ],
    pseudocode: [
      '建立记录编号到记录的索引，再从训练编号建立对象到训练标签的表。',
      '按 test 的顺序取记录。查到对象时使用训练标签，并在第一次遇到该组时记下组名，否则使用 fallback。',
      '逐条保存预测，并和相应测试标签比较。最后返回共享组、预测及计数。',
    ],
    hints: [
      '训练标签为 0 也表示见过这个组。查询前判断组是否存在，避免把 0 当成未见。',
      '固定测试编号，再改训练划分才能解释结果差异。两边都空时返回两个空数组和两个 0。',
    ],
    links: links('data-validation', 'validation-folds', 'a-validation-folds', {
      lab: '#/experiments/groupedValidation/from/a-validation-folds',
    }),
    starters: withNativeStarters('group-split-audit', 'const { records, train, test, fallback } = input;',
      'records, train, test, fallback = input["records"], input["train"], input["test"], input["fallback"]'),
    cases: [
      example('同一测试集按记录划分', {
        records: splitAuditRecords, train: ['A1', 'B1', 'C1', 'D1'], test: splitAuditTestIds, fallback: 0,
      }, { sharedGroups: ['C', 'D'], predictions: [0, 0, 1, 1], correct: 4, tested: 4 }),
      example('同一测试集按对象划分', {
        records: splitAuditRecords, train: ['A1', 'A2', 'B1', 'B2'], test: splitAuditTestIds, fallback: 0,
      }, { sharedGroups: [], predictions: [0, 0, 0, 0], correct: 2, tested: 4 }),
      check('混排测试保持共享组首次出现的顺序', {
        records: [
          { id: '北站训练', group: '北站', label: 0 }, { id: '南站训练', group: '南站🧪', label: 1 },
          { id: '北站第二', group: '北站', label: 0 }, { id: '南站第二', group: '南站🧪', label: 1 },
          { id: '南站第三', group: '南站🧪', label: 1 }, { id: '新站', group: '西站', label: 0 },
          { id: '保留', group: '西站', label: 0 },
        ],
        train: ['北站训练', '南站训练'], test: ['南站第二', '新站', '北站第二', '南站第三'], fallback: 1,
      }, { sharedGroups: ['南站🧪', '北站'], predictions: [1, 1, 0, 1], correct: 3, tested: 4 }),
      check('训练为空时每条都用回退标签', {
        records: [{ id: 'P1', group: 'P', label: 1 }, { id: 'Q1', group: 'Q', label: 0 }],
        train: [], test: ['Q1', 'P1'], fallback: 1,
      }, { sharedGroups: [], predictions: [1, 1], correct: 1, tested: 2 }),
      check('没有测试记录时没有可核对的预测', {
        records: [{ id: 'A1', group: 'A', label: 0 }],
        train: ['A1'], test: [], fallback: 1,
      }, { sharedGroups: [], predictions: [], correct: 0, tested: 0 }),
      check('完全没有记录', { records: [], train: [], test: [], fallback: 0 },
        { sharedGroups: [], predictions: [], correct: 0, tested: 0 }),
    ],
  },
  {
    id: 'ticket-threshold-audit',
    title: '核算工单阈值与渠道误判成本',
    level: 'research',
    summary: '逐条应用给定阈值，汇总整体和各渠道的四类计数与误判成本。',
    task: '运维团队用分数判断工单是否紧急。根据给定阈值检查每条工单的预测，汇总网页和邮件两个渠道的误报、漏报与处理成本。',
    input: 'rows 包含工单记录。每条有 id、score、actual 和 group。score 为 0 至 100 的分数，actual 为 1 时确实紧急，为 0 时不紧急。group 为 web 或 mail。另有 threshold、fpCost、fnCost。',
    output: '返回对象 {overall, groups}。overall 含 tp、fp、tn、fn、cost。groups 中每项多一个 group 字段，顺序固定为 web、mail。',
    constraints: [
      'threshold 也是 0 至 100 的整数。fpCost 和 fnCost 是每次误报与漏报的成本，取 0 至 20 的整数。',
      'score 大于或等于 threshold 就判为紧急。分数与阈值相等的工单也记入预测紧急。',
      '网页或邮件渠道没有工单时，仍返回该渠道，四类计数与成本均为 0。',
      'cost = fp × fpCost + fn × fnCost。整体成本等于两个渠道成本之和。',
    ],
    pseudocode: [
      '先把整体、网页和邮件的四类计数设为 0。',
      '逐行比较分数与阈值，再和实际标签一起判定 TP、FP、TN 或 FN。',
      '为整体和该行所属渠道各加一次计数。最后分别用误报数、漏报数计算三份成本。',
    ],
    hints: [
      '预测紧急且实际不紧急是误报 FP。预测不紧急但实际紧急是漏报 FN。',
      '初始化两个渠道的计数，即使某个渠道在输入中一次也没出现。工单先后顺序不会影响汇总。',
    ],
    links: links('data-evaluation', 'data-evaluation-5', 'n-data-evaluation-5', { lab: '#/experiments/thresholdEvaluation' }),
    starters: starters('const { rows, threshold, fpCost, fnCost } = input;',
      'rows, threshold = input["rows"], input["threshold"]\n    fp_cost, fn_cost = input["fpCost"], input["fnCost"]'),
    cases: [
      example('边界分数和两个渠道交错', ticketInput(50, 3, 7,
        ticketRow('M1', 50, 1, 'mail'), ticketRow('W1', 49.9, 1, 'web'), ticketRow('W2', 50, 0, 'web'),
        ticketRow('M2', 40, 0, 'mail'), ticketRow('W3', 60, 1, 'web'), ticketRow('M3', 80, 0, 'mail')
      ), ticketReport([2, 2, 1, 1, 13], [1, 1, 0, 1, 10], [1, 1, 1, 0, 3])),
      example('只有邮件工单也返回网页渠道', ticketInput(75, 5, 4,
        ticketRow('M1', 100, 0, 'mail'), ticketRow('M2', 75, 1, 'mail'), ticketRow('M3', 74, 1, 'mail')
      ), ticketReport([1, 1, 0, 1, 9], [0, 0, 0, 0, 0], [1, 1, 0, 1, 9])),
      check('阈值为 0 时零分也判为紧急', ticketInput(0, 2, 4,
        ticketRow('W0', 0, 0, 'web'), ticketRow('M0', 0, 1, 'mail'),
        ticketRow('W1', 100, 1, 'web'), ticketRow('M1', 78, 0, 'mail')
      ), ticketReport([2, 2, 0, 0, 4], [1, 1, 0, 0, 2], [1, 1, 0, 0, 2])),
      check('阈值为 100 时只有满分判为紧急', ticketInput(100, 3, 9,
        ticketRow('W1', 100, 1, 'web'), ticketRow('W2', 99, 1, 'web'),
        ticketRow('M1', 100, 0, 'mail'), ticketRow('M2', 99, 0, 'mail')
      ), ticketReport([1, 1, 1, 1, 12], [1, 0, 0, 1, 9], [0, 1, 1, 0, 3])),
      check('相同错误数可以产生不同成本', ticketInput(60, 10, 1,
        ticketRow('W1', 80, 0, 'web'), ticketRow('W2', 85, 0, 'web'), ticketRow('M1', 35, 1, 'mail'),
        ticketRow('M2', 47, 1, 'mail'), ticketRow('M3', 20, 0, 'mail')
      ), ticketReport([0, 2, 1, 2, 22], [0, 2, 0, 0, 20], [0, 0, 1, 2, 2])),
      check('没有工单时三份计数都为零', ticketInput(50, 2, 5),
        ticketReport([0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0])),
      check('成本为零仍要记录这类误判', ticketInput(50, 20, 0,
        ticketRow('W1', 49, 1, 'web'), ticketRow('M1', 50, 0, 'mail')
      ), ticketReport([0, 1, 0, 1, 20], [0, 0, 0, 1, 0], [0, 1, 0, 0, 20])),
    ],
  },
  {
    id: 'three-way-config-merge',
    title: '找出配置文件的合并冲突',
    level: 'systems',
    summary: '对照共同版本和两条分支，合并能自动处理的文件，列出需要人工确认的文件。',
    task: '团队分别修改了学习报告的导出配置。实现一个三方比较工具，生成可自动合并的文件清单和冲突清单，供评审者逐项检查。',
    input: '对象包含 base、current 和 incoming，分别来自共同版本、当前分支和待合并分支。每个快照都以文件名为键，以文件内容字符串为值。',
    output: '返回 {files, conflicts}。files 保留自动合并后仍存在的文件及其内容。conflicts 是按文件名字典序排列的字符串数组。冲突文件不放进 files。',
    constraints: [
      '每个快照都可以为空。所有快照合计至多涉及 40 个不同文件名。文件名由小写英文字母开头，可含数字或连字符，以 .txt 结尾。',
      '没有对应的键表示文件不存在。空字符串是有效的文件内容。原有文件在某条分支缺失，表示这条分支删除了文件。',
      '每次比较整个文件。两边把同一个文件改成不同内容，或者一边删除、另一边修改时，交给人工处理。',
    ],
    pseudocode: [
      '取三个快照的文件名并集，按字典序遍历。用一个区别于字符串的值表示文件不存在。',
      '两条分支内容相同就采用该值。否则如果一边与共同版本相同，就采用另一边的值。',
      '两边都与共同版本不同，且相互也不同，将文件名加入 conflicts。结果采用缺失值时，从 files 省略该文件。',
    ],
    hints: [
      '比较三份完整快照。添加和删除可以用同一套规则处理。',
      '先检查删掉空文件的情况。不能通过内容是否为空来判断它在某个快照里是否存在。',
      '回实验逐文件核对。代码需要报告冲突，最终保留哪一侧由用户决定。',
    ],
    links: links('cs-engineering', 'testing-branch-merge', 'n-testing-branch-merge', { lab: '#/experiments/gitMerge' }),
    starters: starters('const { base, current, incoming } = input;',
      'base, current, incoming = input["base"], input["current"], input["incoming"]'),
    cases: [
      example('两条分支各修改一个文件', {
        base: { 'page-size.txt': '20', 'report-format.txt': 'json' },
        current: { 'page-size.txt': '60', 'report-format.txt': 'json' },
        incoming: { 'page-size.txt': '20', 'report-format.txt': 'csv' },
      }, { files: { 'page-size.txt': '60', 'report-format.txt': 'csv' }, conflicts: [] }),
      example('两条分支把每页条数改成不同值', {
        base: { 'page-size.txt': '20', 'report-format.txt': 'json' },
        current: { 'page-size.txt': '40', 'report-format.txt': 'json' },
        incoming: { 'page-size.txt': '60', 'report-format.txt': 'json' },
      }, { files: { 'report-format.txt': 'json' }, conflicts: ['page-size.txt'] }),
      check('一边删除、另一边没改', {
        base: { 'old-title.txt': '旧标题', 'template.txt': '' },
        current: { 'template.txt': '' },
        incoming: { 'old-title.txt': '旧标题', 'template.txt': '' },
      }, { files: { 'template.txt': '' }, conflicts: [] }),
      check('两边分别新增文件，也共同新增了相同内容的文件', {
        base: {},
        current: { 'layout.txt': 'a4', 'footer.txt': '' },
        incoming: { 'colors.txt': 'gold', 'footer.txt': '' },
      }, { files: { 'colors.txt': 'gold', 'footer.txt': '', 'layout.txt': 'a4' }, conflicts: [] }),
      check('两边同样改动、同样删除', {
        base: { 'obsolete.txt': 'legacy', 'sort-order.txt': 'asc', 'report-format.txt': 'json' },
        current: { 'sort-order.txt': 'desc', 'report-format.txt': 'json' },
        incoming: { 'sort-order.txt': 'desc', 'report-format.txt': 'json' },
      }, { files: { 'report-format.txt': 'json', 'sort-order.txt': 'desc' }, conflicts: [] }),
      check('新增同名、两种删改冲突，按文件名返回', {
        base: { 'zebra.txt': 'old', 'ant.txt': '' },
        current: { 'zebra.txt': 'updated', 'bee.txt': '' },
        incoming: { 'ant.txt': 'new', 'bee.txt': 'spring' },
      }, { files: {}, conflicts: ['ant.txt', 'bee.txt', 'zebra.txt'] }),
      check('没有文件可合并', { base: {}, current: {}, incoming: {} }, { files: {}, conflicts: [] }),
    ],
  },
  {
    id: 'affine-transform-replay',
    title: '重放点与方向的二维变换',
    level: 'algorithms',
    summary: '按照指定顺序缩放、旋转和平移，对照点与方向在每一步的坐标。',
    task: '展览编辑器要通过三个动作移动展签的顶点和它的方向。编写一个函数记录两个坐标在每一步的变化，帮助编辑器找出动作顺序导致差异的位置。',
    input: '对象包含二维点 point、二维方向 direction、两轴缩放 scale、转角 turn、平移 translation 和执行顺序 order。每组坐标与缩放都用两项数组表示。',
    output: '返回 {steps}。steps 是四项数组，每项为 {point: [x, y], direction: [x, y]}。第 0 项记录输入，之后逐项记录 order 中每次操作的结果。',
    constraints: [
      'point、direction 与 translation 的每个分量是 −6 到 6 的整数，scale 的每个分量是 −3 到 3 的整数，允许负数和零。输出保留计算所得整数，即使超出输入范围。',
      'turn 的取值 −1、0、1、2 分别是顺时针 90°、不旋转、逆时针 90° 和转半圈。坐标系中 x 向右、y 向上，旋转中心是原点。',
      'order 以执行顺序各列出一次 scale、rotate、translate，六种排列都合法。',
      '缩放和旋转作用于点与方向。平移仅给点加 translation。两个坐标即使在某个操作后没有变化，也要保留该步骤。',
    ],
    pseudocode: [
      '先保存一份初始坐标，再按 order 逐项读取操作。',
      '缩放时各分量乘以自己的系数。旋转时依据 turn 用旧的两项同时计算新的两项。平移时为点的两个分量分别加上平移量。',
      '每一步都保存独立的点与方向坐标，返回初始状态和后续三个状态。',
    ],
    hints: [
      '点的齐次分量 w = 1，方向的 w = 0。平移量乘以 w，于是方向保持原样。',
      '逆时针 90° 得到 (−y, x)，顺时针 90° 得到 (y, −x)。用临时变量保留旧坐标。',
      '不要把中间步骤指向同一个会继续修改的数组。先核对平移前后的方向，再用零缩放检查合并的坐标。',
    ],
    links: links('cs-graphics', 'cs-graphics-homogeneous-transforms', 'n-cs-graphics-homogeneous-transforms', {
      lab: '#/experiments/affine2D/from/n-cs-graphics-homogeneous-transforms',
    }),
    starters: withNativeStarters('affine-transform-replay', 'const { point, direction, scale, turn, translation, order } = input;',
      'point, direction = input["point"], input["direction"]\n    scale, turn = input["scale"], input["turn"]\n    translation, order = input["translation"], input["order"]'),
    cases: [
      example('先缩放，再旋转，最后平移', {
        point: [1, 2], direction: [1, 2], scale: [2, 2], turn: 1, translation: [3, 1], order: ['scale', 'rotate', 'translate'],
      }, { steps: [
        { point: [1, 2], direction: [1, 2] }, { point: [2, 4], direction: [2, 4] },
        { point: [-4, 2], direction: [-4, 2] }, { point: [-1, 3], direction: [-4, 2] },
      ] }),
      example('同组输入改为先平移', {
        point: [1, 2], direction: [1, 2], scale: [2, 2], turn: 1, translation: [3, 1], order: ['translate', 'scale', 'rotate'],
      }, { steps: [
        { point: [1, 2], direction: [1, 2] }, { point: [4, 3], direction: [1, 2] },
        { point: [8, 6], direction: [2, 4] }, { point: [-6, 8], direction: [-4, 2] },
      ] }),
      check('横向压扁后顺时针旋转', {
        point: [-2, 3], direction: [3, -2], scale: [0, 2], turn: -1, translation: [-1, 4], order: ['scale', 'rotate', 'translate'],
      }, { steps: [
        { point: [-2, 3], direction: [3, -2] }, { point: [0, 6], direction: [0, -4] },
        { point: [6, 0], direction: [-4, 0] }, { point: [5, 4], direction: [-4, 0] },
      ] }),
      check('镜像后平移，再转半圈', {
        point: [2, -3], direction: [-1, 2], scale: [-1, 1], turn: 2, translation: [0, -2], order: ['scale', 'translate', 'rotate'],
      }, { steps: [
        { point: [2, -3], direction: [-1, 2] }, { point: [-2, -3], direction: [1, 2] },
        { point: [-2, -5], direction: [1, 2] }, { point: [2, 5], direction: [-1, -2] },
      ] }),
      check('先旋转再按不同系数缩放', {
        point: [-4, 1], direction: [0, 2], scale: [3, -2], turn: 1, translation: [-6, 0], order: ['rotate', 'scale', 'translate'],
      }, { steps: [
        { point: [-4, 1], direction: [0, 2] }, { point: [-1, -4], direction: [-2, 0] },
        { point: [-3, 8], direction: [-6, 0] }, { point: [-9, 8], direction: [-6, 0] },
      ] }),
      check('初始零方向和三次恒等变换', {
        point: [-6, 6], direction: [0, 0], scale: [1, 1], turn: 0, translation: [0, 0], order: ['rotate', 'translate', 'scale'],
      }, { steps: [
        { point: [-6, 6], direction: [0, 0] }, { point: [-6, 6], direction: [0, 0] },
        { point: [-6, 6], direction: [0, 0] }, { point: [-6, 6], direction: [0, 0] },
      ] }),
      check('两轴最后都缩放为零', {
        point: [6, -5], direction: [-6, 6], scale: [0, 0], turn: 2, translation: [-6, 6], order: ['translate', 'rotate', 'scale'],
      }, { steps: [
        { point: [6, -5], direction: [-6, 6] }, { point: [0, 1], direction: [-6, 6] },
        { point: [0, -1], direction: [6, -6] }, { point: [0, 0], direction: [0, 0] },
      ] }),
      check('保留超出输入范围的中间与末帧坐标', {
        point: [0, -6], direction: [1, 0], scale: [3, -3], turn: -1, translation: [-6, -6], order: ['rotate', 'translate', 'scale'],
      }, { steps: [
        { point: [0, -6], direction: [1, 0] }, { point: [-6, 0], direction: [0, -1] },
        { point: [-12, -6], direction: [0, -1] }, { point: [-36, 18], direction: [0, 3] },
      ] }),
    ],
  },
  {
    id: 'camera-grid-projection',
    title: '用代码算出三维模型在屏幕上的落点',
    level: 'algorithms',
    summary: '把相机坐标投到二维网格。比较透视深度、正交比例和屏外落点。',
    task: '为拾迹的空间计算实验写一个投影核对函数。给定相机坐标与视口条件，依次算出每个顶点的二维网格落点。把同组数据带回实验查看图形与读数。',
    input: '对象包含 view 和 vertices。view 提供 mode、width、height、focalLength 和 distance。vertices 按原顺序给出顶点，每项有字符串 id 和三项数组 camera = [x, y, d]。',
    output: '返回同顺序的对象数组，每项为 {id, grid}。grid 是 [横坐标千分格, 纵坐标千分格] 两个整数。被近处裁剪的顶点返回 grid: null。',
    constraints: [
      '顶点共有 0 到 8 个。相机坐标有限，视口宽高、焦距和相机距离为正数。',
      '深度 d 小于或等于 0.1 时，两种投影都裁剪该点。',
      '视口四边的网格坐标范围是 0 至 3。允许顶点移出可见区，保留屏外落点。',
      '仅在最后用 floor(网格值 × 1000 + 0.5) 换算成整数，让各语言采用相同的舍入规则。',
    ],
    pseudocode: [
      '按原顺序处理各顶点。先判断深度是否被裁剪，被裁剪的点保留 id 并记录 null。',
      '透视模式用深度 d 作为分母，正交模式用固定距离 distance。用 focalLength 除以该分母得到比例。',
      '像素横坐标为 width / 2 + x × 比例。像素纵坐标为 height / 2 − y × 比例。',
      '网格横坐标为像素横坐标 / width × 3。网格纵坐标为 3 − 像素纵坐标 / height × 3。分别换算成整数并保留 id。',
    ],
    hints: [
      '像素坐标的纵轴向下，实验网格的纵轴向上。逐步检查这两次换算。',
      '先核对深度为 3 与 6 的两个点。两点的 x、y 相同，正交读数相同，透视读数不同。',
      '最终整数除以一千可核对实验读数。C 用 <math.h> 的 floor，C++ 用 <cmath> 的 std::floor。直接转整数会截断负数。',
    ],
    links: links('cs-graphics', 'cs-graphics-projection', 'n-cs-graphics-projection', { lab: '#/spatial-computing' }),
    starters: withNativeStarters('camera-grid-projection', 'const { view, vertices } = input;',
      'view, vertices = input["view"], input["vertices"]'),
    cases: [
      example('透视下相同横纵位置随深度变化', cameraGridInput('perspective', [
        { id:'A', camera:[1, 0.5, 3] }, { id:'B', camera:[1, 0.5, 6] },
      ]), [{ id:'A', grid:[2500,2200] }, { id:'B', grid:[2000,1850] }]),
      example('正交下两个深度共用相同比例', cameraGridInput('orthographic', [
        { id:'A', camera:[1, 0.5, 3] }, { id:'B', camera:[1, 0.5, 6] },
      ]), [{ id:'A', grid:[2000,1850] }, { id:'B', grid:[2000,1850] }]),
      check('近裁剪边界与网格轴向', cameraGridInput('orthographic', [
        { id:'D', camera:[0, 0, 0.1] }, { id:'F', camera:[-1, -0.5, 0.11] }, { id:'B', camera:[0, 0, -2] },
      ]), [{ id:'D', grid:null }, { id:'F', grid:[1000,1150] }, { id:'B', grid:null }]),
      check('场景两侧的屏外点均保留', cameraGridInput('perspective', [
        { id:'C', camera:[3, 1.5, 3] }, { id:'A', camera:[-3, -1.5, 3] },
      ]), [{ id:'C', grid:[4500,3600] }, { id:'A', grid:[-1500,-600] }]),
      check('非正方形视口的横纵分母分别计算', cameraGridInput('perspective', [
        { id:'B', camera:[1, 1, 4] },
      ], { width:100, height:200, focalLength:60, distance:3 }), [{ id:'B', grid:[1950,1725] }]),
      check('空场景', cameraGridInput('perspective', []), []),
    ],
  },
  {
    id: 'near-plane-clip',
    title: '裁剪跨越近面的三角形',
    level: 'algorithms',
    summary: '沿边求与近面的交点，保留精确坐标，再投影并拆成可光栅化的三角形。',
    task: '相机前的一块三角面跨过了近裁剪面。编写函数，沿三条边找交点，保留深度满足 z ≥ near 的点，再算它们的投影坐标。沿输出多边形的边序生成三角形供下一阶段使用。',
    input: '对象含 near 和 vertices。near 是 1 到 6 的整数。vertices 依次保存 A、B、C 三个相机坐标点，每点为 [x,y,z]。x、y 为 −12 到 12 的整数，z 为 −8 到 16 的整数。',
    output: '返回 {vertices, screen, triangles}。vertices 是裁剪后的三维顶点，每项为 [x1000,y1000,z1000]。screen 与其逐点对应，保存 [xOverZ1000,yOverZ1000]。triangles 每项使用三个从 0 起的顶点索引。',
    constraints: [
      '按 A→B、B→C、C→A 检查各边。仅当一端 z < near、另一端 z > near 时，先加入交点。再判断边终点，z ≥ near 的终点加入。恰好在近面上的顶点按终点规则处理。',
      '按精确三维坐标去重，保留每点第一次出现的位置。即使不同三维顶点投影在同一处，也保留这些三维点。',
      '三维坐标和投影都在最后转换成整数千分单位。乘以 1000 后按最近整数取整，正负半格都远离零。投影用精确 x/z 和 y/z。',
      '原始三个点共线，或裁剪后少于三个点时，triangles 为空。其余情况以输出的第一点为扇形顶点，按顺序生成 [0,1,2]，四边形还会生成 [0,2,3]。',
    ],
    pseudocode: [
      '对每条严格跨面的边计算 t=(near−zA)/(zB−zA)，再算 A+t(B−A)。把交点保存为有理坐标。',
      '按交点、保留终点的次序追加，优先比较精确三维坐标。可用分子交叉相乘核对两分数是否相同。',
      '用裁剪后各点的精确坐标直接计算投影。直到构造输出时，再分别舍入三维坐标与投影。',
      '用原始三维边向量 (B−A) 和 (C−A) 的叉积判断是否共线。满足分片条件时，连接第 0 点和每对相邻的后续顶点。',
    ],
    hints: [
      '保持各精确点的分母为正。若三个分量用同一个分母，算 x/z 时可直接用两个分子相除。',
      '用顶点 0 开始枚举原边，遇到保留的边终点才追加。因此三个点全在保留侧时，输出顺序是 B、C、A。',
      '把符号与绝对值分开处理。若 2 倍余数至少等于分母，将绝对值的整数商加一。',
    ],
    links: links('cs-graphics', 'cs-graphics-near-clipping', 'n-cs-graphics-near-clipping', {
      lab: '#/experiments/nearClipping',
    }),
    starters: withNativeStarters('near-plane-clip', 'const { near, vertices } = input;',
      'near, vertices = input["near"], input["vertices"]'),
    cases: [
      example('一个原顶点低于近面深度，裁出四边形', { near:2, vertices:[[-3,-2,1], [4,-2,6], [-2,4,5]] },
        clippedTriangle([[-1600,-2000,2000], [4000,-2000,6000], [-2000,4000,5000], [-2750,-500,2000]], [[-800,-1000], [667,-333], [-400,800], [-1375,-250]], [[0,1,2], [0,2,3]])),
      example('只保留一个原顶点，补出两条边的交点', { near:3, vertices:[[-4,-2,1], [4,-2,2], [0,4,6]] },
        clippedTriangle([[3000,-500,3000], [0,4000,6000], [-2400,400,3000]], [[1000,-167], [0,667], [-800,133]], [[0,1,2]])),
      example('三个原顶点都在保留侧，沿边从终点 B 写起', { near:1, vertices:[[-3,1,3], [3,0,5], [0,4,8]] },
        clippedTriangle([[3000,0,5000], [0,4000,8000], [-3000,1000,3000]], [[600,0], [0,500], [-1000,333]], [[0,1,2]])),
      check('三个顶点的深度都小于近面', { near:6, vertices:[[0,0,-8], [4,1,0], [-3,12,5]] },
        clippedTriangle([], [])),
      check('三个顶点恰好在近面上', { near:2, vertices:[[0,0,2], [2,0,2], [0,2,2]] },
        clippedTriangle([[2000,0,2000], [0,2000,2000], [0,0,2000]], [[1000,0], [0,1000], [0,0]], [[0,1,2]])),
      check('一个顶点在近面上，并保留另一条边的交点', { near:2, vertices:[[0,0,2], [-4,0,1], [0,4,4]] },
        clippedTriangle([[-2667,1333,2000], [0,4000,4000], [0,0,2000]], [[-1333,667], [0,1000], [0,0]], [[0,1,2]])),
      check('两个贴面点和一个被裁点只留下线段', { near:2, vertices:[[-6,0,2], [6,0,2], [0,6,-2]] },
        clippedTriangle([[6000,0,2000], [-6000,0,2000]], [[3000,0], [-3000,0]])),
      check('只留下一个贴面点', { near:2, vertices:[[-3,3,2], [2,4,1], [1,-4,0]] },
        clippedTriangle([[-3000,3000,2000]], [[-1500,1500]])),
      check('重复原顶点只记录第一次', { near:2, vertices:[[0,0,2], [0,0,2], [6,0,3]] },
        clippedTriangle([[0,0,2000], [6000,0,3000]], [[0,0], [2000,0]])),
      check('共线输入在两个方向得到同一精确交点', { near:2, vertices:[[-4,-2,1], [0,0,3], [4,2,5]] },
        clippedTriangle([[-2000,-1000,2000], [0,0,3000], [4000,2000,5000]], [[-1000,-500], [0,0], [800,400]])),
      check('两点在同一观察射线上仍是不同三维点', { near:2, vertices:[[1,0,2], [2,0,4], [0,0,4]] },
        clippedTriangle([[2000,0,4000], [0,0,4000], [1000,0,2000]], [[500,0], [0,0], [500,0]], [[0,1,2]])),
      check('交点先舍入会改变投影最后一位', { near:2, vertices:[[0,0,-1], [3,-1,15], [-3,1,15]] },
        clippedTriangle([[563,-188,2000], [3000,-1000,15000], [-3000,1000,15000], [-563,188,2000]], [[281,-94], [200,-67], [-200,67], [-281,94]], [[0,1,2], [0,2,3]])),
      check('投影的正负半格都远离零', { near:2, vertices:[[0,0,1], [1,-1,9], [-1,1,9]] },
        clippedTriangle([[125,-125,2000], [1000,-1000,9000], [-1000,1000,9000], [-125,125,2000]], [[63,-63], [111,-111], [-111,111], [-63,63]], [[0,1,2], [0,2,3]])),
      check('边界深度与最大横纵坐标', { near:6, vertices:[[12,-12,-8], [-12,12,16], [12,12,6]] },
        clippedTriangle([[-2000,2000,6000], [-12000,12000,16000], [12000,12000,6000]], [[-333,333], [-750,750], [2000,2000]], [[0,1,2]])),
    ],
  },
  {
    id: 'depth-buffer-replay',
    title: '逐像素比较深度并决定遮挡',
    level: 'algorithms',
    summary: '重放软件渲染器的片元序列，对照最终颜色、深度和每次写入的结果。',
    task: '场景里的两块不透明表面覆盖了相同的像素。为软件渲染器写一个深度缓冲复算函数，按绘制顺序判断哪个片元能改变画面。',
    input: 'width 和 height 是画布宽高。fragments 按绘制顺序给出片元。每项有整数坐标 x、y、字符串物体编号 id 和分数深度 depth = [n, d]。rule 可为 less、lequal 或 off。',
    output: '返回 {pixels, passed, rejected}。pixels 从左到右、从上到下铺平。空格为 null，已绘制格为 {id, depth}。通过和拒绝按片元次数统计。',
    constraints: [
      '画布宽高为 1 到 16。x 与 y 从 0 开始，片元均在范围内。序列可以为空，最多 512 项。',
      '深度越小越近。分子 n 为 0 到 1000000，分母 d 为 1 到 1000000。输出要把写入的深度约成最简分数，零写为 [0, 1]。',
      'less 接受严格更近的片元；lequal 也接受同深的片元。空格的第一个片元直接通过。',
      'off 让每个片元直接写入 id，像素的 depth 保持 null。拒绝的片元不改变像素。无论哪种规则，每次通过都计一次 passed。',
    ],
    pseudocode: [
      '建立 width × height 个空格。片元对应的下标是 y × width + x。',
      '按输入顺序处理。对同一格的两个深度，用两个分子分别乘对方分母，比较这两个整数。',
      '按规则决定是否写入。通过时放入 id 和约分后的深度，关闭测试时只写 id 并让深度为 null。未通过只累计 rejected。',
    ],
    hints: [
      '分数 1/2 和 2/4 的写法不同，但交叉乘积相等。写入后用分子与分母的最大公因数约分。',
      '交叉乘积可达一万亿。Java 用 long，C 或 C++ 用 int64_t，避免在 32 位整数中完成乘法。',
      '像素输出有三个情况。未覆盖是 null；通过测试后有物体和深度；关闭测试时有物体而深度为 null。',
      '将远近两个物体换序。没有同深的像素仍显示同一个物体，实际写入次数可以不同。',
    ],
    links: links('cs-graphics', 'cs-graphics-depth-and-color', 'n-cs-graphics-depth-and-color', { lab: '#/experiments/depthBuffer' }),
    starters: withNativeStarters('depth-buffer-replay', 'const { width, height, rule, fragments } = input;',
      'width, height = input["width"], input["height"]\n    rule, fragments = input["rule"], input["fragments"]'),
    cases: [
      example('两个表面交叉，左右两格分别显示不同物体', depthInput(2, 1, 'less',
        depthFragment(0, 0, 'A', 7, 10), depthFragment(1, 0, 'A', 3, 10),
        depthFragment(0, 0, 'B', 1, 10), depthFragment(1, 0, 'B', 8, 10)
      ), { pixels: [depthPixel('B', 1, 10), depthPixel('A', 3, 10)], passed: 3, rejected: 1 }),
      example('远层先写入，近层替换', depthInput(1, 1, 'less',
        depthFragment(0, 0, 'A', 7, 10), depthFragment(0, 0, 'B', 3, 10)
      ), { pixels: [depthPixel('B', 3, 10)], passed: 2, rejected: 0 }),
      check('近层先写入，最终像素与前例相同', depthInput(1, 1, 'less',
        depthFragment(0, 0, 'B', 3, 10), depthFragment(0, 0, 'A', 7, 10)
      ), { pixels: [depthPixel('B', 3, 10)], passed: 1, rejected: 1 }),
      check('非方形画布按行展开，保留空格与零深度', depthInput(3, 2, 'less',
        depthFragment(0, 0, 'A', 7, 10), depthFragment(2, 0, 'A', 4, 5),
        depthFragment(0, 1, 'A', 3, 10), depthFragment(0, 0, 'B', 3, 10),
        depthFragment(2, 1, 'B', 0, 3)
      ), { pixels: [depthPixel('B', 3, 10), null, depthPixel('A', 4, 5),
        depthPixel('A', 3, 10), null, depthPixel('B', 0, 1)], passed: 5, rejected: 0 }),
      check('严格更近时同深保留先到的片元', depthInput(1, 1, 'less',
        depthFragment(0, 0, 'A', 2, 4), depthFragment(0, 0, 'B', 1, 2)
      ), { pixels: [depthPixel('A', 1, 2)], passed: 1, rejected: 1 }),
      check('允许同深时后到的片元也可写入', depthInput(1, 1, 'lequal',
        depthFragment(0, 0, 'A', 1, 2), depthFragment(0, 0, 'B', 2, 4)
      ), { pixels: [depthPixel('B', 1, 2)], passed: 2, rejected: 0 }),
      check('关闭深度测试时远层也能覆盖，深度仍为空', depthInput(2, 1, 'off',
        depthFragment(0, 0, 'A', 3, 10), depthFragment(0, 0, 'B', 7, 10)
      ), { pixels: [depthPixel('B', null), null], passed: 2, rejected: 0 }),
      check('两个零深度相等，零深度不是空格', depthInput(1, 1, 'less',
        depthFragment(0, 0, 'A', 0, 3), depthFragment(0, 0, 'B', 0, 7),
        depthFragment(0, 0, 'B', 1, 1000000)
      ), { pixels: [depthPixel('A', 0, 1)], passed: 1, rejected: 2 }),
      check('较大的分子仍可能表示更近的深度', depthInput(1, 1, 'less',
        depthFragment(0, 0, 'A', 3, 6), depthFragment(0, 0, 'B', 4, 10)
      ), { pixels: [depthPixel('B', 2, 5)], passed: 2, rejected: 0 }),
      check('空片元序列保留背景', depthInput(2, 2, 'lequal'),
        { pixels: [null, null, null, null], passed: 0, rejected: 0 }),
    ],
  },
  {
    id: 'diffuse-lighting',
    title: '从表面法向算出漫反射颜色',
    level: 'algorithms',
    summary: '归一化法向与光线方向，计算线性 RGB，再编码为屏幕颜色。',
    task: '为简化的软件渲染器编写墙面着色函数。给定一块平面的法向、指向光源的方向、材质底色和光强系数，算出漫反射后的颜色。',
    input: 'normal 和 light 是非零三维向量，分量为有限数。material 是材质的线性 RGB，三个分量均在 0 到 1 之间。strength 是 0 到 1 的光强系数。',
    output: '返回 {linearMilli, rgb}。linearMilli 是各线性分量按千分刻度舍入后的整数，rgb 是编码后的三个 0 到 255 的 sRGB 字节。',
    constraints: [
      '先将两个向量各自归一化，再取点积。将余弦限制在 0 到 1，再乘光强作为漫反射系数。',
      '每个线性分量 c 等于材质对应分量乘漫反射系数。c ≤ 0.0031308 时编码为 12.92 × c，否则为 1.055 × c^(1/2.4) − 0.055。',
      '用 floor(1000 × c + 0.5) 得到线性千分刻度，用 floor(255 × 编码分量 + 0.5) 得到字节。在线性运算和颜色编码完成后再分别舍入。',
    ],
    pseudocode: [
      '分别将向量各分量除以自身最大的绝对分量，再求长度并归一化。这样可以稳定地处理尺度悬殊的输入。',
      '逐分量相乘后求和。将点积限制在 0 到 1，乘光强得到表面明暗系数。',
      '依次乘材质的红、绿、蓝线性分量。分别计算线性千分刻度和 sRGB 字节。',
    ],
    hints: [
      'light 指向光源。背光时原点积为负，应把漫反射系数限制为零。',
      '用 3-4-5 三角形核对斜照。把输入向量整体乘一个正数，照明结果应保持相同。',
      'C 的 <math.h> 和 C++ 的 <cmath> 提供平方根和乘幂函数。用浮点除法计算 1/2.4，并用 floor 实现题设的舍入。',
      'sRGB 编码使用完整的线性分量。先把线性值舍入到千分刻度，再编码，会改变接近黑色的字节。',
    ],
    links: links('cs-graphics', 'cs-graphics-diffuse-lighting', 'n-cs-graphics-diffuse-lighting', { lab: '#/experiments/diffuseLighting' }),
    starters: withNativeStarters('diffuse-lighting', 'const { normal, light, material, strength } = input;',
      'normal, light = input["normal"], input["light"]\n    material, strength = input["material"], input["strength"]'),
    cases: [
      example('正面全强度照射', diffuseInput([0,0,1], [0,0,1], slateAlbedo),
        { linearMilli:[250,500,800], rgb:[137,188,231] }),
      example('法向与光线夹角 60 度', diffuseInput([1,1,0], [1,0,1], slateAlbedo),
        { linearMilli:[125,250,400], rgb:[99,137,170] }),
      check('背照截断到零', diffuseInput([0,0,1], [0,0,-2], slateAlbedo),
        { linearMilli:[0,0,0], rgb:[0,0,0] }),
      check('垂直于法向的光不产生漫反射', diffuseInput([0,0,1], [1,0,0], slateAlbedo),
        { linearMilli:[0,0,0], rgb:[0,0,0] }),
      check('改变两个方向向量的长度仍是 60 度', diffuseInput([14,14,0], [0.5,0,0.5], slateAlbedo),
        { linearMilli:[125,250,400], rgb:[99,137,170] }),
      check('斜照叠加半强度光', diffuseInput([0,0,1], [0,3,4], [1,0.5,0.25], 0.5),
        { linearMilli:[400,200,100], rgb:[170,124,89] }),
      check('尺度差异悬殊仍能算出相同颜色', diffuseInput([0,0,1e-200], [0,3e200,4e200], [1,0.5,0.25], 0.5),
        { linearMilli:[400,200,100], rgb:[170,124,89] }),
      check('近黑色测试 sRGB 分段', diffuseInput([0,0,1], [0,0,1], [0.001,0.0031308,0.01]),
        { linearMilli:[1,3,10], rgb:[3,10,25] }),
      check('半格向上舍入，编码使用舍入前的线性分量', diffuseInput([0,0,1], [0,0,1], [0.0005,0.0015,0.0025]),
        { linearMilli:[1,2,3], rgb:[2,5,8] }),
      check('光强为零', diffuseInput([0,0,1], [0,0,1], [1,1,1], 0),
        { linearMilli:[0,0,0], rgb:[0,0,0] }),
    ],
  },
  {
    id: 'kmeans-iteration',
    title: '给传感器读数分组并更新质心',
    level: 'algorithms',
    summary: '实现 K-means 的一轮分配与更新，核对等距、空簇与坐标舍入。',
    task: '实验室记录同一标尺上的两项传感器读数，每条记录对应一个二维点。编写函数完成一次分组，用各组均值更新质心，供巡检界面标记和比较。',
    input: 'points 是有序的点列表。每项含唯一编号 id 和整数坐标 x、y。seedIds 依次列出用作初始质心的点编号，组号从 0 开始。',
    output: '返回 {labels, centersMilli}。labels 按原始点顺序列出各点的组号。centersMilli 按 seedIds 顺序列出更新后的质心，每项为 [x 的千分刻度, y 的千分刻度]。',
    constraints: [
      '共有 2 到 24 个点，坐标为 −18 到 18 的整数。seedIds 包含 2 或 3 个互不相同的已有编号。不同点可以有相同坐标。',
      '对每个点计算它到各个初始质心的平方距离。若有多个质心同样近，分给组号最小的质心。',
      '全部分配完成后，再逐组计算各坐标的平均值。没有分到点的组保留原质心。',
      '只执行一轮，完成质心更新后返回。输出每个坐标时，用 floor(1000 × 坐标 + 0.5) 转为整数。',
    ],
    pseudocode: [
      '依 seedIds 的顺序找到每个初始质心，为各组准备 x、y 的总和以及点数。',
      '保持初始质心固定。对每个点从组号 0 开始找最近质心，只在平方距离严格更小时改选，记下组号并累计该组的坐标。',
      '有成员的组用坐标总和除以点数，空簇继续使用其初始质心。将每个新坐标转为规定的千分刻度。',
    ],
    hints: [
      '比较平方距离即可。组号取决于 seedIds 的位置，点编号只用于查找。',
      '若一边分配一边改质心，后面的点可能得到不同组号。先记录分配结果再更新。',
    ],
    links: links('data-clustering', 'clustering-kmeans', 'x-clustering-kmeans', { lab: '#/experiments/kmeans/from/x-clustering-kmeans' }),
    starters: starters('const { points, seedIds } = input;', 'points, seed_ids = input["points"], input["seedIds"]'),
    cases: [
      example('两组传感器记录', clusterInput(['A','D'], ['A',0,0], ['B',2,0], ['C',3,2], ['D',8,4], ['E',8,2]),
        { labels:[0,0,0,1,1], centersMilli:[[1667,667],[8000,3000]] }),
      example('等距时按初始质心的次序选组', clusterInput(['B','A'], ['A',0,0], ['B',4,0], ['C',2,0], ['D',4,2]),
        { labels:[1,0,0,0], centersMilli:[[3333,667],[0,0]] }),
      check('重合的初始质心留下空簇', clusterInput(['A','E','C'], ['A',0,0], ['E',0,0], ['B',2,0], ['C',4,0], ['D',6,0]),
        { labels:[0,0,0,2,2], centersMilli:[[667,0],[0,0],[5000,0]] }),
      check('分配期间质心保持不动', clusterInput(['A','B'], ['A',0,0], ['B',8,0], ['C',4,0], ['D',5,0]),
        { labels:[0,1,0,1], centersMilli:[[2000,0],[6500,0]] }),
      check('每组一个点时质心保持原位', clusterInput(['C','A','B'], ['A',1,1], ['B',3,5], ['C',5,2]),
        { labels:[1,2,0], centersMilli:[[5000,2000],[1000,1000],[3000,5000]] }),
    ],
  },
  {
    id: 'raster-coverage-audit',
    title: '用代码核对像素覆盖与重复绘制',
    level: 'research',
    summary: '逐格对齐参照掩码和三角形归属记录，分开统计位置差异和重复归属。',
    task: '为拾迹的光栅化实验编写质量检查函数。给定一组像素的预期覆盖状态与实际归属次数，输出可以复算交并比的计数，并报告漏画、额外覆盖和重复。',
    input: '对象包含 reference 和 hits 两个等长数组，均按同一网格的行顺序排列。reference 的每项是 0 或 1，hits 的每项是 0 到 8 的整数。',
    output: '返回对象 {shared, missing, extra, repeated, union}，依次表示共同覆盖、漏画、额外覆盖、重复覆盖、并集中的格数。',
    constraints: [
      '两个数组可以同时为空。每个数组最多 64 项。',
      '实际归属次数大于 0 即有覆盖。大于 1 即有重复，同一格只计入一次 repeated。',
      '同一格可同时符合额外覆盖与重复覆盖。并集计数只看是否至少一侧覆盖。',
      '报告保留整数计数，便于在并集为 0 时由调用者决定如何处理交并比。',
    ],
    pseudocode: [
      '先把五个计数设为 0。遍历两个数组的相同下标，分别判断预期和实际是否覆盖。',
      '若两侧都覆盖就累计共同覆盖，若只在一侧覆盖就累计漏画或额外覆盖。',
      '独立检查实际归属次数是否超过 1，再用共同覆盖加漏画与额外覆盖得到并集。',
    ],
    hints: [
      '先处理四格样例。共同覆盖和并集相同时，重复覆盖仍可能大于 0。',
      '实际归属次数是 3 时只增加一个重复格，避免把多出来的两次操作当成两格。',
    ],
    links: links('cs-graphics-evaluation', 'cs-graphics-evaluation-coverage-audit', 'n-cs-graphics-evaluation-coverage-audit', {
      lab: '#/experiments/triangleRaster/from/n-cs-graphics-evaluation-coverage-audit',
    }),
    starters: withNativeStarters('raster-coverage-audit', 'const { reference, hits } = input;',
      'reference, hits = input["reference"], input["hits"]'),
    cases: [
      example('共享边双重归属', { reference: [1, 1, 1, 1], hits: [1, 2, 2, 1] }, { shared: 4, missing: 0, extra: 0, repeated: 2, union: 4 }),
      example('共享边落空', { reference: [1, 1, 1, 1], hits: [1, 0, 0, 1] }, { shared: 2, missing: 2, extra: 0, repeated: 0, union: 4 }),
      check('额外像素也能重复覆盖', { reference: [1, 0, 1, 0], hits: [0, 3, 1, 0] }, { shared: 1, missing: 1, extra: 1, repeated: 1, union: 3 }),
      check('没有任何像素可比较', { reference: [], hits: [] }, { shared: 0, missing: 0, extra: 0, repeated: 0, union: 0 }),
      check('含背景且完全一致', { reference: [0, 1, 1, 0], hits: [0, 1, 1, 0] }, { shared: 2, missing: 0, extra: 0, repeated: 0, union: 2 }),
    ],
  },
  {
    id: 'replay-pickup-deadline',
    title: '用记录时钟复跑图书取书预约',
    level: 'research',
    summary: '只依据输入时间推进预约，核对截止毫秒与同刻事件的次序。',
    task: '为图书馆写一个预约回放函数。书已为一名读者保留，可在截止前取书或取消。在任一事件到达时先检查是否已经到期，再处理当前动作。每步记录新状态，供验收和复跑。',
    input: '对象包含 expiresAt 和 events。expiresAt 是大于 0 的截止时间，events 的每项包含 at 和 action。at 是从本次保留开始算的相对毫秒，action 为 inspect、pickup 或 cancel。',
    output: '返回字符串数组，依次表示每个事件处理后的状态。状态取 held（保留）、picked-up（已取）、cancelled（已取消）或 expired（已过期）。',
    constraints: [
      '初始状态为 held。输入最多 32 个事件，时间非递减。同一时间的事件按输入顺序处理，无需重新排序。',
      '状态为 held 时，若事件 at ≥ expiresAt，先转为 expired，该事件无法再取书或取消。时间直接取自日志。',
      '未到期的 held 状态接受 pickup 或 cancel。inspect 只触发时间检查。',
      'picked-up、cancelled 和 expired 在这份单次预约模型中是终态。后续事件仍要输出当前状态。',
    ],
    pseudocode: [
      '设当前状态为 held，建立空轨迹。依次读入事件的时间与动作。',
      '若当前为 held，优先比较截止时间，再检查是否请求取书或取消。',
      '把每次处理后的状态附到轨迹。遍历完后返回完整轨迹。',
    ],
    hints: [
      '请分别测试截止前一毫秒和截止那一毫秒发生的取书动作。',
      '把先取消、先取书写成两个同刻用例，用终态核对日志顺序有没有丢失。',
    ],
    links: links('cs-software-design', 'cs-software-design-workflow-verification', 'n-cs-software-design-workflow-verification', {
      lab: '#/experiments/stateWorkflow/from/n-cs-software-design-workflow-verification',
    }),
    starters: starters('const { expiresAt, events } = input;', 'expires_at, events = input["expiresAt"], input["events"]'),
    cases: [
      example('截止前一毫秒取书', { expiresAt: 10, events: [timedEvent(0, 'inspect'), timedEvent(9, 'pickup'), timedEvent(10, 'inspect'), timedEvent(11, 'cancel')] },
        ['held', 'picked-up', 'picked-up', 'picked-up']),
      example('截止毫秒到期先于取书', { expiresAt: 10, events: [timedEvent(9, 'inspect'), timedEvent(10, 'pickup'), timedEvent(10, 'cancel')] },
        ['held', 'expired', 'expired']),
      check('同刻先取消', { expiresAt: 10, events: [timedEvent(4, 'cancel'), timedEvent(4, 'pickup'), timedEvent(100, 'inspect')] },
        ['cancelled', 'cancelled', 'cancelled']),
      check('同刻先取书', { expiresAt: 10, events: [timedEvent(4, 'pickup'), timedEvent(4, 'cancel')] },
        ['picked-up', 'picked-up']),
      check('首条记录在截止后', { expiresAt: 10, events: [timedEvent(11, 'inspect')] }, ['expired']),
      check('没有观测事件', { expiresAt: 10, events: [] }, []),
    ],
  },
  {
    id: 'first-replay-divergence',
    title: '定位两条预约轨迹的首次偏离',
    level: 'research',
    summary: '找出参考与候选在第几条事件后开始分歧，保留缺失和多余步骤。',
    task: '候选实现也许在中途到期过晚，却与参考实现得到相同的最终状态。编写轨迹对照函数，输出两份记录的第一次不同，便于开发者直接回到那条事件。',
    input: '对象包含 reference 和 candidate，分别是同一事件序列下期望与实际的预约状态数组。每个数组有 0 到 32 项，允许长度不同。状态与预约回放题使用相同四个字符串。',
    output: '有偏离时返回对象 {index, expected, actual}。index 从 0 开始，expected 和 actual 是该步状态，缺项写 null。两份记录完全一致时返回 null。',
    constraints: [
      '按原始顺序从第 0 步检查。出现第一处不一致后即可返回。',
      '较短记录用完时仍需检查较长记录的第一处额外事件，包括其中一个数组为空的情况。',
      '即使末尾的状态相同，也要报告更早的偏离。输入数组保持原样。',
    ],
    pseudocode: [
      '从共同的第一步开始，比到两份记录中较长的长度。',
      '读该位置的两个状态，若索引超界就用 null 表示缺项。',
      '状态不同时返回该索引和两项状态。没有偏离则返回 null。',
    ],
    hints: [
      '用一组末尾重合的轨迹核对实现。返回的是第一次分歧，无需用计数概括整段。',
      '区分返回 null 与某侧缺项的结果对象。后者仍有需要核对的事件位置。',
    ],
    links: links('cs-engineering', 'testing-reproduction', 'k-testing-reproduction'),
    starters: starters('const { reference, candidate } = input;', 'reference, candidate = input["reference"], input["candidate"]'),
    cases: [
      example('末态相同但中途到期过晚', { reference: ['held', 'expired', 'expired'], candidate: ['held', 'held', 'expired'] },
        { index: 1, expected: 'expired', actual: 'held' }),
      example('最后一条轨迹丢失', { reference: ['held', 'picked-up'], candidate: ['held'] },
        { index: 1, expected: 'picked-up', actual: null }),
      check('候选写入额外状态', { reference: [], candidate: ['held'] },
        { index: 0, expected: null, actual: 'held' }),
      check('第一个状态就不同', { reference: ['cancelled'], candidate: ['picked-up'] },
        { index: 0, expected: 'cancelled', actual: 'picked-up' }),
      check('完整轨迹完全一致', { reference: ['held', 'expired'], candidate: ['held', 'expired'] }, null),
      check('都没有观测事件', { reference: [], candidate: [] }, null),
    ],
  },
  {
    id: 'audit-repeatability',
    title: '复查同版本同种子的重复运行',
    level: 'research',
    summary: '按版本与种子核对重跑结果，区分可复核、冲突和样本不足。',
    task: '整理同伴提交的重跑日志。同一实验版本使用同一随机种子时，预期会得到相同的整数结果。找出仍需重跑的输入和结果已经冲突的输入。',
    input: '对象包含 referenceVersion 和 runs。每条运行记录有 version、seed、result 三个字段。seed 与 result 是整数，version 是字符串。',
    output: '返回对象 {consistentSeeds, conflictingSeeds, needsRepeatSeeds}。每项是种子数组，按该种子在所选版本中首次出现的顺序排列。',
    constraints: [
      '只纳入 version 等于 referenceVersion 的记录。同一种子在其他版本的结果不参与比较。',
      '单次运行归入 needsRepeatSeeds。至少运行两次且所有结果一致，才进入 consistentSeeds。出现任意不同结果则进入 conflictingSeeds。',
      '同一个种子只能进入一个分类。没有目标版本记录时，三个数组都为空。',
    ],
    pseudocode: ['先按指定版本筛选记录。', '用列表记录种子首次出现的顺序。为每个种子记录第一次结果、运行次数与是否曾出现不同结果。', '遍历顺序列表，把种子分到互斥的三个类别。'],
    hints: [
      '先过滤版本再建立分组，避免拿不同软件版本的结果判断复现失败。',
      '读到一次相等结果不能消除之前发现的冲突。最后才按全部记录分类。',
      '运行一次还无法确认能不能复现。结果相同也只说明这些输入下的重跑一致。',
    ],
    links: links('cs-research-methods', 'cs-research-methods-reproduction', 'n-cs-research-methods-reproduction', {
      lab: '#/reproduce',
    }),
    starters: starters('const { referenceVersion, runs } = input;', 'reference_version, runs = input["referenceVersion"], input["runs"]'),
    cases: [
      example('同时出现三种结果', { referenceVersion: 'v2', runs: [run('v1', 7, 9), run('v2', 7, 0), run('v2', 3, 5), run('v2', 7, 0), run('v2', 8, 12), run('v2', 3, 4)] }, repeatability([7], [3], [8])),
      example('没有所选版本的记录', { referenceVersion: 'v3', runs: [run('v2', 6, 3)] }, repeatability([], [], [])),
      check('后续相等不能覆盖先前冲突', { referenceVersion: 'v1', runs: [run('v1', 5, 9), run('v1', 5, 7), run('v1', 5, 9)] }, repeatability([], [5], [])),
      check('每类按本版本首次出现顺序', { referenceVersion: 'v1', runs: [run('v2', 1, 4), run('v1', 9, 4), run('v1', 1, 7), run('v1', 1, 7), run('v1', 9, 4), run('v1', 5, 0), run('v1', 2, 2)] }, repeatability([9, 1], [], [5, 2])),
      check('其他版本的一条不能算作重跑', { referenceVersion: 'v2', runs: [run('v1', 8, 1), run('v2', 8, 2)] }, repeatability([], [], [8])),
    ],
  },
  {
    id: 'knapsack-capacity-limit',
    title: '为限重工具清单挑选物品',
    level: 'algorithms',
    summary: '每件工具最多可选一次，用容量状态核对能装下的最大价值。',
    task: '观测台只能接收总重量不超过容量的工具。实现一个函数，读取设备清单并给出可行组合的最高价值，供装载前检查。',
    input: '对象包含整数 capacity 和数组 items。items 每项是对象，含整数 weight 和 value，分别表示重量和价值。',
    output: '返回能获得的最大总价值。空清单、零容量、没有物品可装时均返回 0。',
    constraints: [
      'capacity 在 0 到 160 之间，最多 20 件物品。weight 在 1 到 160 之间，value 在 0 到 99 之间。',
      '每条输入记录是一项独立可选的物品，重量和价值相同的记录也各占一件。',
      '总重量可以等于容量，也可以低于容量。只输出最大价值，不修改输入清单。',
    ],
    pseudocode: [
      '为 0 到容量上限的每个位置保留最优值。尚未放入物品时全是 0。',
      '逐件读入物品，只从上一轮读取不选分支与扣除当前重量后的选择分支。若复用一行，容量必须倒序更新。',
      '返回容量上限所在的值，用独立穷举核查一两个小输入。',
    ],
    hints: [
      '先测试只有一件重 2、值 5 的工具和容量 4。结果是 5。',
      '保持两件重量、价值相同的工具为两条记录。容量够装两件时可以同时选。',
    ],
    links: links('cs-algorithm-design', 'cs-algorithm-design-rolling-capacity', 'n-cs-algorithm-design-rolling-capacity', {
      lab: '#/experiments/knapsack/from/n-cs-algorithm-design-rolling-capacity',
    }),
    starters: withNativeStarters('knapsack-capacity-limit',
      'const { capacity, items } = input;', 'capacity, items = input["capacity"], input["items"]'),
    cases: [
      example('两件合装优于最高单件价值', { capacity: 5, items: [{ weight: 4, value: 7 }, { weight: 3, value: 6 }, { weight: 2, value: 4 }] }, 10),
      example('一件工具只能选一次', { capacity: 4, items: [{ weight: 2, value: 5 }] }, 5),
      check('两件工具属性相同', { capacity: 4, items: [{ weight: 2, value: 5 }, { weight: 2, value: 5 }] }, 10),
      check('工具清单为空', { capacity: 10, items: [] }, 0),
      check('工具齐全但没有可用容量', { capacity: 0, items: [{ weight: 2, value: 5 }, { weight: 1, value: 1 }] }, 0),
      check('允许留出剩余容量', { capacity: 6, items: [{ weight: 4, value: 9 }, { weight: 4, value: 7 }] }, 9),
      check('价值密度最高者无法组成最优组', { capacity: 4, items: [{ weight: 3, value: 7 }, { weight: 2, value: 4 }, { weight: 2, value: 4 }] }, 8),
    ],
  },
  {
    id: 'parallel-reduction-rounds',
    title: '复算分区汇总的归约排程',
    level: 'systems',
    summary: '保留每层的中间和，用有限的工人核对轮数与空闲槽。',
    task: '巡检服务按分区提交整数计数，漏报时可能只收到奇数项。写一个排程复核函数，让同伴可以逐层核对所有分区是否都进入总和。',
    input: '对象含 values 和 workers。values 有 0 到 16 项，每项是 −20 到 20 的整数。workers 是 1 到 8 的整数。',
    output: '返回 {levels, work, rounds, idleSlots, sum}。levels 从原始输入行开始，依次记录每层的值。work 是加法次数，rounds 是排程轮数，idleSlots 是累计空闲槽，sum 是最终和。',
    constraints: [
      '每层从左向右合并相邻两项。末项落单时原样放在下一层末尾，传递不计为加法。',
      '一轮每名工人最多处理一对。一层所有对子都完成后才能处理下一层，没有分配到加法的槽计为空闲。',
      '空输入保留原始空行，和为 0。单项输入的和就是该值。两种情况都没有加法或排程轮次。保留输入数组。',
    ],
    pseudocode: [
      '复制输入为第一行。当前行还有两项或更多时，建立下一行。',
      '从左到右填入成对项的和。当前行有落单项时，在新行末尾写入原值。',
      '数出本层加法，再将对子数除以工人数并向上取整；累加工作量与轮次。',
      '以总轮次乘工人数减去已用加法槽。最后一行为空时，返回约定的零总和。',
    ],
    hints: [
      '输入 [5,2,8] 的下一行是 [7,8]。直接丢弃末项会得到错误的汇总。',
      '输入 [0,0] 也要做一次加法；排程只取决于项数和工人数。',
    ],
    links: links('cs-parallel', 'cs-parallel-worker-utilization', 'n-cs-parallel-worker-utilization', {
      lab: '#/experiments/parallelReduction/from/n-cs-parallel-worker-utilization',
    }),
    starters: starters('const { values, workers } = input;', 'values, workers = input["values"], input["workers"]'),
    cases: [
      example('七项、两名工人', { values: [2, 4, 1, 3, 5, 2, 4], workers: 2 }, {
        levels: [[2, 4, 1, 3, 5, 2, 4], [6, 4, 7, 4], [10, 11], [21]], work: 6, rounds: 4, idleSlots: 2, sum: 21,
      }),
      example('八项、两名工人', { values: [2, 4, 1, 3, 5, 2, 4, 1], workers: 2 }, {
        levels: [[2, 4, 1, 3, 5, 2, 4, 1], [6, 4, 7, 5], [10, 12], [22]], work: 7, rounds: 4, idleSlots: 1, sum: 22,
      }),
      check('两层都传递落单项', { values: [9, -4, 0, 3, -8], workers: 1 }, {
        levels: [[9, -4, 0, 3, -8], [5, 3, -8], [8, -8], [0]], work: 4, rounds: 4, idleSlots: 0, sum: 0,
      }),
      check('工人比对子多', { values: [2, -3, -4], workers: 8 }, {
        levels: [[2, -3, -4], [-1, -4], [-5]], work: 2, rounds: 2, idleSlots: 14, sum: -5,
      }),
      check('没有收到分区', { values: [], workers: 4 }, {
        levels: [[]], work: 0, rounds: 0, idleSlots: 0, sum: 0,
      }),
      check('只收到一个负值', { values: [-6], workers: 8 }, {
        levels: [[-6]], work: 0, rounds: 0, idleSlots: 0, sum: -6,
      }),
    ],
  },
  ...studyServiceCodingExercises,
  delayedLabelMonitor,
  filterReferenceAudit,
  importStudyTsv,
  priorityQueueAudit,
  reconcileCohortGroups,
  perspectiveUvSample,
  gradientBacktrackStep,
  journalValidPrefix,
  packetRouteTrace,
  verifyBatchSavepoint,
];
