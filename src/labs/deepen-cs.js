const failurePoints = [
  ['before-data', '新数据落盘前', 0],
  ['before-commit', '日志写完、提交前', 3],
  ['after-commit', '提交后、检查点前', 4],
  ['during-checkpoint', '检查点只写回位图', 5],
  ['after-checkpoint', '检查点完成、日志未回收', 6],
  ['none', '完整写入，无断电', 7],
];

export const deepenCsDefinitions = {
  journalingRecovery: {
    subject: 'cs',
    label: '日志回放与断电恢复',
    intro: '跟踪一次文件追加，选择断电时刻，比较日志、索引节点与分配位图如何恢复。',
    courseId: 'cs-file-systems',
    chapterId: 'cs-file-systems-journal-replay',
    fields: [['writeMs', '单步写盘时间', 80, 200, 20, 120, 'ms']],
    select: ['failure', '断电时刻', failurePoints.map(([key, label]) => [key, label]), 'during-checkpoint'],
    instrument: true,
    frameInterval: 67,
    presets: [['提交前断电', { failure: 'before-commit' }], ['检查点中断', { failure: 'during-checkpoint' }], ['提交后断电', { failure: 'after-commit' }]],
    formula: '文件数据先落盘，随后写入日志的位图和索引节点副本，最后持久化提交标记。',
    assumption: '教学卷的文件已有 1 个 4 KiB 数据块。本次只追加一个全新块 42，日志含两个元数据目标映像和一个提交标记。每步操作在结束时原子持久化，断电只发生在操作边界。重启时有提交才覆盖目标映像，重放结束后回收日志。应用缓存、设备重排、破损块和并发事务不在模型内。',
    guide: '先检查“提交前断电”，看数据在盘上但文件长度仍为 4 KiB。再选择“检查点中断”，逐步观察恢复前后两处元数据，比较一致性问题数和文件长度。',
    metrics: [
      ['journalRecords', '本次写成的日志块', '块'],
      ['inodeSizeKiB', '磁盘索引节点的文件长度', 'KiB'],
      ['violations', '当前元数据不一致数', '处'],
    ],
  },
};

const writes = ['data', 'logBitmap', 'logInode', 'commit', 'homeBitmap', 'homeInode', 'clear'];
const replay = ['power', 'inspect', 'redoBitmap', 'redoInode', 'reclaim'];
const discard = ['power', 'inspect', 'discard'];
const frameMs = 20;

function integer(value, min, max, fallback) {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, Math.round(number))) : fallback;
}

function journalingRecovery(parameters = {}, frame = 0) {
  const writeMs = frameMs * Math.round(integer(parameters.writeMs, 80, 200, 120) / frameMs);
  const [failure, failureLabel, count] = failurePoints.find(([key]) => key === parameters.failure) ?? failurePoints[3];
  const events = failure === 'none' ? writes : [...writes.slice(0, count), ...(count >= 4 ? replay : discard)];
  const ticks = writeMs / frameMs;
  const totalSteps = ticks * events.length;
  const step = integer(frame, 0, totalSteps, 0);
  const completed = events.slice(0, Math.floor(step / ticks));
  const nextEvent = events[completed.length] ?? null;
  const previousEvent = completed.at(-1) ?? null;
  const progress = (step % ticks) / ticks;
  const has = event => completed.includes(event);
  const dataDurable = has('data');
  const loggedBitmap = has('logBitmap');
  const loggedInode = has('logInode');
  const committed = has('commit');
  const homeBitmap = has('homeBitmap') || has('redoBitmap');
  const homeInode = has('homeInode') || has('redoInode');
  const journalFreed = has('clear') || has('reclaim') || has('discard');
  const journalRecords = Number(loggedBitmap) + Number(loggedInode) + Number(committed);
  const inodeSizeKiB = homeInode ? 8 : 4;
  const violations = Number(homeBitmap !== homeInode);
  return {
    step, totalSteps, failure, failureLabel, time: step * frameMs, previousEvent, nextEvent, progress,
    dataDurable, loggedBitmap, loggedInode, committed, homeBitmap, homeInode, journalFreed, journalRecords, inodeSizeKiB, violations,
    interrupted: has('power'), inspected: has('inspect'), finished: step === totalSteps,
  };
}

export const deepenCsModels = { journalingRecovery };

const sourceRows = [
  ['文件内容', '新数据块 42', 'data'],
  ['分配信息', '将块 42 标为已用', 'logBitmap'],
  ['索引节点', '增加映射和长度', 'logInode'],
];

const journalCards = [
  ['#1', '位图', 'logBitmap'],
  ['#2', '节点', 'logInode'],
  ['#3', '提交', 'commit'],
];

const eventText = {
  data: '先把新文件内容写到块 42。',
  logBitmap: '把修改后的位图映像写入日志。',
  logInode: '把修改后的索引节点映像写入日志。',
  commit: '记录持久化提交标记。',
  homeBitmap: '检查点将位图映像写回原位置。',
  homeInode: '检查点将索引节点映像写回原位置。',
  clear: '检查点全部完成，可以回收日志。',
  power: '模拟断电，内存中的工作状态丢失。',
  inspect: '重启后核对持久日志与提交标记。',
  redoBitmap: '重放已提交的位图映像。',
  redoInode: '重放已提交的索引节点映像。',
  reclaim: '两处元数据都已重放，可回收日志。',
  discard: '此次追加无有效提交，丢弃残留日志。',
};

const tracerPaths = {
  data: [[165, 128], [187, 128], [187, 96], [487, 96], [487, 126], [510, 126]],
  logBitmap: [[166, 196], [195, 196], [195, 174], [237, 174]],
  logInode: [[166, 248], [198, 248], [198, 204], [306, 204]],
  commit: [[347, 167], [379, 167], [408, 167]],
  homeBitmap: [[408, 173], [475, 173], [510, 173]],
  homeInode: [[408, 200], [475, 200], [475, 230], [510, 230]],
  inspect: [[485, 271], [445, 271], [445, 232], [415, 232]],
  redoBitmap: [[245, 211], [245, 257], [468, 257], [468, 173], [510, 173]],
  redoInode: [[325, 213], [325, 267], [480, 267], [480, 230], [510, 230]],
};

function traceD(points) {
  return points.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join('');
}

function movingPoint(points, progress) {
  const segments = points.slice(1).map(([x, y], index) => Math.hypot(x - points[index][0], y - points[index][1]));
  let remaining = segments.reduce((sum, length) => sum + length, 0) * progress;
  for (const [index, length] of segments.entries()) {
    if (remaining <= length) {
      const [x, y] = points[index];
      const [endX, endY] = points[index + 1];
      return [x + remaining / length * (endX - x), y + remaining / length * (endY - y)];
    }
    remaining -= length;
  }
  return points.at(-1);
}

let sceneNumber = 0;
const material = (id, name) => 'url(#' + id + '-' + name + ')';
const label = (x, y, content, size = 16, fill = '#19334a', weight = 600, anchor = 'middle') =>
  '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="' + weight + '" fill="' + fill
    + '" text-anchor="' + anchor + '">' + content + '</text>';

function palette(id) {
  return '<defs>'
    + '<linearGradient id="' + id + '-steel" x1="0" x2=".45" y1="0" y2="1"><stop stop-color="#dbe4e7"/><stop offset=".05" stop-color="#7f8891"/><stop offset=".35" stop-color="#c6cdd0"/><stop offset=".7" stop-color="#b1b9ba"/><stop offset="1" stop-color="#727f88"/></linearGradient>'
    + '<linearGradient id="' + id + '-nickel" x1="0" x2=".6" y1="0" y2="1"><stop stop-color="#fff2d8"/><stop offset=".33" stop-color="#b7a58c"/><stop offset=".57" stop-color="#faf0d3"/><stop offset="1" stop-color="#776e61"/></linearGradient>'
    + '<linearGradient id="' + id + '-cerulean" x2=".2" y2="1"><stop stop-color="#7dc4e3"/><stop offset=".34" stop-color="#36769f"/><stop offset="1" stop-color="#12374f"/></linearGradient>'
    + '<linearGradient id="' + id + '-idle" x2=".25" y2="1"><stop stop-color="#eaf1f0"/><stop offset="1" stop-color="#91aec0"/></linearGradient>'
    + '<linearGradient id="' + id + '-brass" x2=".15" y2="1"><stop stop-color="#fff5d3"/><stop offset=".55" stop-color="#e1bd85"/><stop offset="1" stop-color="#ae7a49"/></linearGradient>'
    + '<linearGradient id="' + id + '-active" x2=".1" y2="1"><stop stop-color="#80ce72"/><stop offset=".45" stop-color="#337944"/><stop offset="1" stop-color="#174a2d"/></linearGradient>'
    + '<linearGradient id="' + id + '-copper" x2=".3" y2="1"><stop stop-color="#fce3ad"/><stop offset=".45" stop-color="#be7642"/><stop offset=".74" stop-color="#e5a66c"/><stop offset="1" stop-color="#834724"/></linearGradient>'
    + '<filter id="' + id + '-shadow" x="-20%" width="140%" y="-20%" height="150%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#193342" flood-opacity=".24"/></filter>'
    + '</defs>';
}

const screw = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#f5dfae" stroke="#715234"/>'
  + '<path d="M' + (x - 1.8) + ' ' + (y + 1.5) + 'l3.6 -3" stroke="#626763" stroke-width="1.1"/>';

function plaque(id, x, y, width, height, title, subtitle) {
  return '<g filter="' + material(id, 'shadow') + '"><rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height
    + '" rx="7" fill="' + material(id, 'brass') + '" stroke="#866744"/>'
    + label(x + width / 2, y + (subtitle ? 18 : 20), title, 16, '#342b22', 700)
    + (subtitle ? label(x + width / 2, y + 34, subtitle, 12, '#514434') : '') + '</g>';
}

function statusRow(id, x, y, title, subtitle, highlighted, index) {
  const color = highlighted ? '#fff' : '#203b4e';
  return '<g filter="' + material(id, 'shadow') + '"><rect x="' + x + '" y="' + y
    + '" width="138" height="45" rx="7" fill="' + material(id, highlighted ? 'cerulean' : 'idle') + '" stroke="#627d8d"/>'
    + '<rect x="' + (x + 10) + '" y="' + (y + 12) + '" width="20" height="20" rx="4" fill="none" stroke="' + color + '"/>'
    + label(x + 20, y + 27, index + 1, 12, color)
    + label(x + 41, y + 18, title, 15, color, 750, 'start')
    + label(x + 41, y + 34, subtitle, 12, color, 500, 'start') + '</g>';
}

function logTile(id, x, number, title, event, result) {
  const persisted = result[event === 'logBitmap' ? 'loggedBitmap' : event === 'logInode' ? 'loggedInode' : 'committed'];
  const active = result.nextEvent === event;
  const color = persisted || active ? '#f8fcff' : '#193b51';
  const fill = result.journalFreed ? 'idle' : event === 'commit' && persisted ? 'active' : persisted || active ? 'cerulean' : 'idle';
  return '<g filter="' + material(id, 'shadow') + '">'
    + '<rect x="' + x + '" y="139" width="64" height="98" rx="7" fill="' + material(id, fill) + '" stroke="'
    + (active ? '#f5bb57' : '#536e7e') + '" stroke-width="' + (active ? 3 : 1) + '"/>'
    + '<path d="M' + (x + 6) + ' 146h52" opacity=".65" stroke="#f9efdb" stroke-width="1.2"/>'
    + label(x + 32, 165, number, 17, color) + label(x + 32, 191, title, 18, color, 750)
    + label(x + 32, 217, result.journalFreed ? '已回收' : persisted ? '已落盘' : active ? '写入中' : '待写入',
      12, result.journalFreed ? '#193b51' : color, 650) + '</g>';
}

function drive(id, result) {
  const filename = '文件 ' + result.inodeSizeKiB + ' KiB';
  const allocation = result.homeBitmap ? '块 42 · 已分配' : '块 42 · 空闲';
  const disks = [218, 191, 164, 137].map(y => '<path d="M507 ' + y + 'v18c0 33 113 33 113 0v-18Z" fill="'
    + material(id, 'nickel') + '" stroke="#6b685f"/><ellipse cx="563.5" cy="' + y
    + '" rx="56.5" ry="19" fill="' + material(id, 'nickel') + '" stroke="#868272"/>').join('');
  const detail = (y, message, tint) => '<rect x="499" y="' + y
    + '" width="128" height="26" rx="6" fill="' + tint + '" stroke="#768a77"/>'
    + label(563, y + 18, message, 14, '#254234', 750);
  return '<g filter="' + material(id, 'shadow') + '">' + disks
    + '<ellipse cx="563" cy="136" rx="41" ry="14" fill="none" stroke="#f0ddbe" opacity=".75"/>'
    + '<ellipse cx="563" cy="136" rx="12" ry="4" fill="#716859" stroke="#f1deba"/>'
    + detail(163, result.dataDurable ? '新数据 · 已落盘' : '新数据 · 待写入', result.dataDurable ? '#e0efbc' : '#e8e9de')
    + detail(194, allocation, result.homeBitmap ? '#e0efbc' : '#e8e9de')
    + detail(225, filename, result.homeInode ? '#e0efbc' : '#e8e9de') + '</g>';
}

function traces(id, result) {
  const mainTraces = [tracerPaths.data, tracerPaths.logBitmap, tracerPaths.logInode, tracerPaths.homeBitmap, tracerPaths.homeInode]
    .map(points => '<path d="' + traceD(points) + '" stroke="' + material(id, 'copper')
      + '" fill="none" stroke-width="4" stroke-linejoin="round"/>').join('');
  const current = tracerPaths[result.nextEvent];
  if (!current) return mainTraces;
  const [x, y] = movingPoint(current, result.progress);
  return mainTraces + '<path d="' + traceD(current)
    + '" stroke="#fff0b7" fill="none" stroke-width="3" stroke-dasharray="5 5" stroke-linejoin="round"/>'
    + '<circle cx="' + x + '" cy="' + y + '" r="11" fill="#ffd579" opacity=".31"/><circle cx="' + x + '" cy="' + y
    + '" r="6" fill="#e48b40" stroke="#fff4b8" stroke-width="2.2"/>';
}

function phases(id, result) {
  const phase = result.interrupted || result.nextEvent === 'power' ? 2 : result.nextEvent === 'data' ? 0 : 1;
  const captions = ['1  写盘准备', '2  日志与检查点', '3  重启与恢复'];
  return captions.map((caption, index) => {
    const x = 24 + index * 209;
    const color = phase === index && !result.finished ? '#dbeabf' : '#e4e9e7';
    return '<rect x="' + x + '" y="280" width="176" height="27" rx="13.5" fill="' + color
      + '" stroke="#7e948a"/>' + label(x + 88, 298.5, caption, 14, '#2f473d', 650)
      + (index < 2 ? '<path d="M' + (x + 180) + ' 293h23l-6 -4m6 4l-6 4" stroke="'
        + material(id, 'copper') + '" stroke-width="2" fill="none"/>' : '');
  }).join('');
}

function recoveryVisual(_parameters, result) {
  const id = 'journal-workbench-' + (++sceneNumber);
  const status = result.finished ? (result.interrupted
    ? result.committed ? '已按日志重放，文件长度恢复为 8 KiB。' : '追加未提交，文件保留 4 KiB。'
    : '完整写入，检查点完成，文件长度 8 KiB。') : eventText[result.nextEvent];
  const outage = result.nextEvent === 'power';
  const aria = '日志回放与断电恢复。' + status + '当前长度 ' + result.inodeSizeKiB + ' KiB，结构不一致 '
    + result.violations + ' 处。';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 352" role="img" aria-label="' + aria + '">'
    + palette(id) + '<rect x="5" y="33" width="630" height="285" rx="19" fill="' + material(id, 'steel') + '" stroke="#647580"/>'
    + '<rect x="13" y="41" width="614" height="269" rx="14" fill="none" stroke="#f5f4ec" stroke-opacity=".66"/>'
    + '<rect x="218" y="119" width="239" height="131" rx="9" fill="#526678" stroke="' + material(id, 'nickel') + '" stroke-width="3"/>'
    + traces(id, result)
    + plaque(id, 24, 14, 142, 44, '源操作', '追加 4 KiB')
    + plaque(id, 256, 59, 159, 30, '日志 · 顺序持久化')
    + plaque(id, 495, 14, 132, 44, '目标存储', '磁盘上的当前状态')
    + sourceRows.map(([title, detail, event], index) => statusRow(id, 24, 107 + 56 * index, title, detail, result.nextEvent === event, index)).join('')
    + journalCards.map(([number, title, event], index) => logTile(id, 229 + 77 * index, number, title, event, result)).join('')
    + drive(id, result) + phases(id, result)
    + [[18, 49], [621, 49], [18, 307], [621, 307], [227, 128], [448, 128], [227, 241], [448, 241]].map(([x,y]) => screw(x,y)).join('')
    + (outage ? '<rect x="16" y="48" width="608" height="259" rx="13" fill="#f5d49c" opacity="'
      + (.12 + .24 * Math.sin(Math.PI * result.progress)).toFixed(3) + '" pointer-events="none"/>'
      : '')
    + label(320, 341, status, 16, outage ? '#8f4e23' : '#274357', 700)
    + '</svg>';
}

export const deepenCsVisuals = { journalingRecovery: recoveryVisual };
