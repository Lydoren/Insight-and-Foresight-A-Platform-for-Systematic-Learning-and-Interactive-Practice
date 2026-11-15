const scenarioLabels = {
  mixed: '综合验收',
  routine: '常规借还',
  conflict: '读者与阶段冲突',
  retry: '同号重试与回执',
};

const scenarioEvents = {
  mixed: [
    ['hold', '甲', 'K1'], ['pickup', '乙', 'K2'], ['pickup', '甲', 'K3'],
    ['pickup', '甲', 'K3'], ['return', '甲', 'K4'], ['hold', '乙', 'K5'],
  ],
  routine: [
    ['hold', '甲', 'K1'], ['pickup', '甲', 'K2'], ['return', '甲', 'K3'],
    ['hold', '乙', 'K4'], ['cancel', '乙', 'K5'], ['hold', '甲', 'K6'],
  ],
  conflict: [
    ['hold', '甲', 'K1'], ['hold', '乙', 'K2'], ['cancel', '乙', 'K3'],
    ['cancel', '甲', 'K4'], ['return', '甲', 'K5'], ['hold', '乙', 'K6'],
  ],
  retry: [
    ['hold', '甲', 'K1'], ['pickup', '甲', 'K2'], ['pickup', '甲', 'K2'],
    ['cancel', '甲', 'K2'], ['return', '甲', 'K3'], ['pickup', '甲', 'K2'],
  ],
};
const stageLabels = { shelf: '在架', reserved: '保留', borrowed: '借出' };
const operations = {
  hold: { label: '预约', from: 'shelf', to: 'reserved' },
  pickup: { label: '取书', from: 'reserved', to: 'borrowed' },
  cancel: { label: '取消', from: 'reserved', to: 'shelf' },
  return: { label: '归还', from: 'borrowed', to: 'shelf' },
};
const outcomeLabels = { accepted: '接受', denied: '拒绝', replays: '重放' };
const reasonLabels = {
  stage: '当前阶段不允许',
  reader: '读者不匹配',
  key: '标识已绑定其他请求',
};

const framesPerRequest = 10;
const requestMaximum = Math.max(...Object.values(scenarioEvents).map(events => events.length));

export const methodsCsDefinitions = {
  stateWorkflow: {
    subject: 'cs',
    label: '借阅状态与约束检查',
    intro: '播放借还请求，核对状态改变、拒绝原因和重复回执。',
    courseId: 'cs-software-design',
    chapterId: 'cs-software-design-workflow-verification',
    instrument: true,
    frameInterval: 76,
    fields: [['limit', '处理请求数', 1, requestMaximum, 1, requestMaximum, '条']],
    select: ['scenario', '演示轨迹', Object.entries(scenarioLabels), 'mixed'],
    presets: [
      ['常规借还', { scenario: 'routine', limit: requestMaximum }],
      ['核对拒绝', { scenario: 'conflict', limit: requestMaximum }],
      ['回执重放', { scenario: 'retry', limit: requestMaximum }],
      ['综合验收', { scenario: 'mixed', limit: requestMaximum }],
    ],
    metrics: [['accepted', '已接受', '条'], ['denied', '已拒绝', '条'], ['replays', '回执重放', '条']],
    formula: '接受只在合法转移时改变状态。拒绝保留旧状态。已有标识且内容相同时返回原回执，业务记录不增加。',
    assumption: '模拟一本书与两位化名读者。请求按给定顺序到达。新标识的接受或拒绝结果都会保留为回执。同标识异内容的冲突不覆盖原记录。帧进度用于说明一次判断，不表示通信延迟。',
    guide: '先播放综合验收，记录乙取书被拒时的读者。再播放回执重放，核对最后一条返回旧取书回执时，书为什么仍在架。',
  },
};

function runRequest(state, event, receipts) {
  const [action, reader, key] = event;
  const receipt = receipts.get(key);
  if (receipt) {
    return receipt.action === action && receipt.reader === reader
      ? { category: 'replays', reason: receipt.reason, after: state, original: receipt.category }
      : { category: 'denied', reason: 'key', after: state };
  }
  const rule = operations[action];
  let reason = null;
  if (state.phase !== rule.from) reason = 'stage';
  else if (state.reader !== null && reader !== state.reader) reason = 'reader';
  const result = reason
    ? { category: 'denied', reason, after: state }
    : { category: 'accepted', reason: null, after: { phase: rule.to, reader: rule.to === 'shelf' ? null : reader } };
  receipts.set(key, { action, reader, category: result.category, reason: result.reason });
  return result;
}

function boundedWhole(value, fallback, minimum, maximum) {
  return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, Math.round(value))) : fallback;
}

function stateWorkflow(parameters = {}, frame = 0) {
  const scenario = Object.hasOwn(scenarioEvents, parameters.scenario) ? parameters.scenario : 'mixed';
  const events = scenarioEvents[scenario];
  const limit = boundedWhole(parameters.limit, events.length, 1, events.length);
  const totalSteps = limit * framesPerRequest;
  const step = boundedWhole(frame, 0, 0, totalSteps);
  const completed = Math.floor(step / framesPerRequest);
  const progress = (step % framesPerRequest) / framesPerRequest;
  const receipts = new Map();
  const rows = [];
  let state = { phase: 'shelf', reader: null };
  const counts = { accepted: 0, denied: 0, replays: 0 };
  for (const event of events.slice(0, completed)) {
    const before = state;
    const result = runRequest(state, event, receipts);
    state = result.after;
    counts[result.category] += 1;
    rows.push({ event, before, ...result });
  }
  const active = completed < limit ? events[completed] : null;
  const preview = active ? runRequest(state, active, new Map(receipts)) : null;
  return { scenario, limit, step, totalSteps, completed, progress, state, rows, active, preview, ...counts };
}

export const methodsCsModels = { stateWorkflow };

const board = { x: 15, y: 19, width: 527, height: 386 };
const nodes = {
  shelf: { x: 126, y: 261, dark: '#23674f', light: '#9ff3ad' },
  reserved: { x: 278, y: 146, dark: '#94612a', light: '#ffdd8a' },
  borrowed: { x: 428, y: 261, dark: '#923d2c', light: '#f5b080' },
};
const tracks = {
  hold: { points: [[155,222],[176,179],[210,167],[232,159]], label: [183,181] },
  pickup: { points: [[324,156],[362,158],[400,183],[413,218]], label: [375,155] },
  cancel: { points: [[239,180],[220,213],[183,221],[167,239]], label: [225,227] },
  return: { points: [[388,290],[329,347],[230,352],[164,290]], label: [278,361] },
};
const outcomeInk = { accepted: '#276249', denied: '#9b3f31', replays: '#4a568f' };
const receiptTint = { accepted: '#e8f0dc', denied: '#f8e2d5', replays: '#e5ebf3' };
const textCenter = 'text-anchor="middle"';
const brass = '#f8d591';
let visualCounter = 0;

function svgText(x, y, text, size, fill, attributes = '') {
  return '<text x="' + x + '" y="' + y + '" fill="' + fill
    + '" font-size="' + size + '" ' + attributes + '>' + text + '</text>';
}

function pointAt(points, t) {
  const rest = 1 - t;
  return [0, 1].map(axis => rest ** 3 * points[0][axis]
    + 3 * rest ** 2 * t * points[1][axis]
    + 3 * rest * t ** 2 * points[2][axis] + t ** 3 * points[3][axis]);
}

function screw(x, y, id) {
  return '<circle cx="'+x+'" cy="'+y+'" r="7" fill="url(#'+id+'-brass)" stroke="#422f20"/>'
    +'<path d="M '+(x-3)+' '+(y+3)+' l 6 -6" stroke="#583e22" stroke-width="1.7"/>';
}

function frameDefinitions(id) {
  return '<defs>'
    +'<linearGradient id="'+id+'-paper" x2="1" y2="1"><stop stop-color="#fcf7e7"/><stop offset="1" stop-color="#e8dec1"/></linearGradient>'
    +'<linearGradient id="'+id+'-brass" x1="0" x2="1" y2="1"><stop stop-color="#796143"/><stop offset=".19" stop-color="#ffe1a0"/><stop offset=".37" stop-color="#a87d43"/><stop offset=".61" stop-color="#f7cc84"/><stop offset="1" stop-color="#705131"/></linearGradient>'
    +'<linearGradient id="'+id+'-plate"><stop stop-color="#b38a4e"/><stop offset=".27" stop-color="#f3cf8e"/><stop offset="1" stop-color="#b69359"/></linearGradient>'
    +'<radialGradient id="'+id+'-board" cx=".46" cy=".29" r=".77"><stop stop-color="#264155"/><stop offset="1" stop-color="#10202d"/></radialGradient>'
    +'<pattern id="'+id+'-grain" patternUnits="userSpaceOnUse" width="19" height="17"><path d="M0 1h8M5 10h11M17 2h2M1 16h4" stroke="#e2dcbf" stroke-opacity=".10" stroke-width=".65"/><path d="M1 5h9M12 15h7M17 7h2" stroke="#050b13" stroke-opacity=".28"/></pattern>'
    +'<marker id="'+id+'-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10L2.5 5Z" fill="#e8bb73"/></marker>'
    +Object.entries(nodes).map(([key, node]) => '<radialGradient id="'+id+'-'+key+'" cx=".40" cy=".31" r=".69"><stop stop-color="'+node.light+'"/><stop offset=".78" stop-color="'+node.dark+'"/><stop offset="1" stop-color="#232927"/></radialGradient>').join('')
    +'</defs>';
}

function renderBoard(id) {
  const { x, y, width, height } = board;
  return '<rect x="'+x+'" y="'+(y+5)+'" width="'+width+'" height="'+height+'" rx="27" fill="#5b4a35" opacity=".25"/>'
    +'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" rx="26" fill="url(#'+id+'-brass)" stroke="#4b3821" stroke-width="1.3"/>'
    +'<rect x="21" y="25" width="515" height="374" rx="21" fill="#233442" stroke="#fcde99" stroke-width="1.5"/>'
    +'<rect x="27" y="31" width="503" height="362" rx="18" fill="url(#'+id+'-board)" stroke="#5b899d" stroke-width="1.3"/>'
    +'<rect x="30" y="34" width="497" height="356" rx="15" fill="url(#'+id+'-grain)"/>'
    +'<path d="M161 43H397L402 49V75L397 80H161L155 75V49Z" fill="url(#'+id+'-plate)" stroke="#664b2c" stroke-width="2"/>'
    +'<path d="M164 46H394L399 50V74L394 77H164L159 74V50Z" fill="none" stroke="#ffe7ac" stroke-width=".8"/>'
    +svgText(279,69,'借阅状态机',23,'#2a2618',textCenter+' font-weight="750" letter-spacing="2"')
    +screw(47,48,id)+screw(511,48,id)+screw(47,376,id)+screw(511,376,id);
}

function renderTracks(result, id) {
  const live = result.active && result.progress > 0 ? result.preview : null;
  const latest = result.rows.at(-1);
  return Object.entries(tracks).map(([key, { points, label }]) => {
    const directed = result.active?.[0] === key && live?.category === 'accepted';
    const justCommitted = result.progress < .25 && latest?.event[0] === key && latest.category === 'accepted';
    const emphasis = directed || justCommitted;
    const curve = 'M '+points[0].join(' ')+' C '+points.slice(1).map(point=>point.join(' ')).join(' ');
    const [x, y] = directed ? pointAt(points, result.progress) : [0,0];
    return '<path d="'+curve+'" fill="none" stroke="'+(emphasis ? '#ffe2a0' : '#ccab6d')+'" stroke-width="'+(emphasis ? 4 : 2.4)
      +'" marker-end="url(#'+id+'-arrow)" data-path="'+key+'" data-energized="'+Boolean(emphasis)+'"/>'
      +svgText(label[0],label[1],operations[key].label,18,emphasis ? '#fff0c8' : '#ebdab6',textCenter+' font-weight="660"')
      +(directed ? '<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="10" fill="#ffd076" opacity=".26"/><circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="4.3" fill="#fff2c4" stroke="#cf872d" data-request-pulse/>' : '');
  }).join('');
}

function renderNodes(result, id) {
  return Object.entries(nodes).map(([key, node]) => {
    const isActive = result.state.phase === key;
    const { x, y, light } = node;
    return '<g data-phase="'+key+'" data-active="'+isActive+'">'
      +(isActive ? '<circle cx="'+x+'" cy="'+y+'" r="57" fill="'+light+'" opacity=".09"/><circle cx="'+x+'" cy="'+y+'" r="51" fill="'+light+'" opacity=".17"/>' : '')
      +'<circle cx="'+x+'" cy="'+(y+4)+'" r="45" fill="#090f17" opacity=".62"/>'
      +'<circle cx="'+x+'" cy="'+y+'" r="43" fill="url(#'+id+'-brass)" stroke="'+(isActive ? light : '#91764f')+'" stroke-width="'+(isActive ? 2.3 : 1)+'"/>'
      +'<circle cx="'+x+'" cy="'+y+'" r="37.5" fill="url(#'+id+'-'+key+')" stroke="#ffdf9d" stroke-width="1.2"/>'
      +'<path d="M '+(x-29)+' '+(y-10)+' q 12 -25 35 -22" fill="none" stroke="#ffffe4" opacity=".35" stroke-width="2" stroke-linecap="round"/>'
      +svgText(x,y+8,stageLabels[key],25,'#172425',textCenter+' font-weight="800"')
      +(isActive && result.state.reader ? svgText(x,y+73,'读者 '+result.state.reader,17,'#fff1ca',textCenter+' font-weight="680"') : '')
      +'</g>';
  }).join('');
}

function renderLedger(result) {
  const { rows, active, progress, completed, limit } = result;
  const edge = 557, width = 268, inset = 574;
  const field = active ? active[2] + ' · ' + active[1] + operations[active[0]].label : '已处理 ' + completed + ' / ' + limit + ' 条';
  const focused = rows.at(-1);
  const detail = !focused ? ''
    : focused.category === 'replays' ? '重放原' + outcomeLabels[focused.original] + '回执，状态保留'
    : focused.category === 'denied' ? reasonLabels[focused.reason] + '，状态保留'
    : '当前 · ' + stageLabels[result.state.phase] + (result.state.reader ? ' · ' + result.state.reader : '');
  const recordRows = rows.map((row, i) => {
    const base = 148 + i * 34, [action, reader, key] = row.event, tint = receiptTint[row.category], ink = outcomeInk[row.category];
    return '<g data-receipt="'+row.category+'"><rect x="573" y="'+(base-16)+'" width="237" height="30" rx="4" fill="'+tint+'" opacity="'+(i === rows.length - 1 ? 1 : .67)+'"/>'
      +svgText(583,base+4,key+' · '+reader+operations[action].label,17,'#2a392e','font-weight="580"')
      +svgText(798,base+4,outcomeLabels[row.category],17,ink,'text-anchor="end" font-weight="740"')+'</g>';
  }).join('');
  const examinedWidth = (width - 40) * progress;
  return '<rect x="'+edge+'" y="20" width="'+width+'" height="386" rx="12" fill="#faf3df" stroke="#b6a681"/>'
    +svgText(inset,53,'请求回执',22,'#2a392e','font-weight="730"')
    +'<rect x="'+inset+'" y="66" width="'+(width-34)+'" height="41" rx="6" fill="#ede6cf" stroke="#d1c3a1"/>'
    +svgText(inset+10,91,field,18,'#2a392e','font-weight="690" data-active-request')
    +(active && progress > 0 ? '<rect x="'+(inset+3)+'" y="102" width="'+examinedWidth.toFixed(2)+'" height="3" rx="1.5" fill="#aa7a3b"/>' : '')
    +recordRows
    +(rows.length ? '<line x1="'+inset+'" y1="349" x2="808" y2="349" stroke="#c0b799"/>'
      +svgText(inset+2,382,detail,16,outcomeInk[focused.category],'font-weight="610" data-latest-receipt') : '');
}

function stateWorkflowVisual(_parameters, result) {
  const id = 'library-workbench-' + (++visualCounter);
  const status = stageLabels[result.state.phase] + (result.state.reader ? '，读者 ' + result.state.reader : '');
  const description = '借阅状态机，当前 ' + status + '。已接受 ' + result.accepted + ' 条，已拒绝 ' + result.denied
    + ' 条，回执重放 ' + result.replays + ' 条。';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 840 425" role="img" aria-label="'+description+'" data-state-workflow>'
    +frameDefinitions(id)+'<rect width="840" height="425" rx="14" fill="url(#'+id+'-paper)"/>'
    +renderBoard(id)+renderTracks(result,id)+renderNodes(result,id)+renderLedger(result)+'</svg>';
}

export const methodsCsVisuals = { stateWorkflow: stateWorkflowVisual };
