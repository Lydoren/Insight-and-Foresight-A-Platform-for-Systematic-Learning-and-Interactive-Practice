const framesPerAction = 6;

export const topicsCsDefinitions = {
  expressionTrace: {
    subject: 'cs',
    label: '类型检查与求值轨迹',
    intro: '跟随语法树完成检查与求值，观察类型错误、除零和备用分支的不同结果。',
    courseId: 'cs-language-types',
    chapterId: 'cs-language-types-type-and-runtime-errors',
    instrument: true,
    frameInterval: 58,
    fields: [
      ['x', '条件输入 x', -3, 5, 1, 2, ''],
      ['d', '运行输入 d', -3, 6, 1, 3, ''],
    ],
    select: ['divisor', '公式中的除数', [['numeric', '变量 d'], ['boolean', '常量 true']], 'numeric'],
    presets: [
      ['正常求值', { x: 2, d: 3, divisor: 'numeric' }],
      ['类型错误', { x: 0, d: 3, divisor: 'boolean' }],
      ['运行除零', { x: 2, d: 0, divisor: 'numeric' }],
      ['跳过除法', { x: 0, d: 0, divisor: 'numeric' }],
    ],
    metrics: [
      ['checked', '已检查节点'],
      ['evaluated', '已求值节点'],
      ['issueCount', '已发现问题'],
    ],
    formula: '条件有 Bool 类型且两分支同型时，if 通过检查。运行只进入选中的分支，执行除法时另检验除数不为零。',
    assumption: '教学程序只包含一棵 if 语法树、数字与布尔常量、变量、比较和除法。变量 x、d 均声明为 Num。源式是固定结构，运行输入由滑块给定。规则约定遇到零除数报告运行错误。每次转场只展开一条真实规则。',
    guide: '分别播放「类型错误」「运行除零」「跳过除法」。核对什么时候读取 d，两条分支什么时候被检查或执行。',
  },
};

function makeProgram(useBoolean) {
  const nodes = [
    { id: 'gate', kind: 'if', token: 'if', children: ['comparison','division','fallback'] },
    { id: 'comparison', kind: 'greater', token: '>', children: ['input','zero'] },
    { id: 'division', kind: 'divide', token: '/', children: ['numerator','divisor'] },
    { id: 'fallback', kind: 'number', token: '0', value: 0 },
    { id: 'input', kind: 'name', token: 'x' },
    { id: 'zero', kind: 'number', token: '0', value: 0 },
    { id: 'numerator', kind: 'number', token: '12', value: 12 },
    useBoolean
      ? { id: 'divisor', kind: 'boolean', token: 'true', value: true }
      : { id: 'divisor', kind: 'name', token: 'd' },
  ];
  return Object.fromEntries(nodes.map(node => [node.id, node]));
}

const formatValue = value => typeof value === 'boolean' ? String(value) : String(Number(value.toPrecision(6)));

function deriveTypes(program, actions) {
  function record(node, type, detail, issue = null) {
    actions.push({ stage: 'type', node: node.id, type, detail, issue });
    return type;
  }
  function inspect(id) {
    const node = program[id];
    if (node.kind === 'name') return record(node, 'Num', '声明为 Num，当前不读取 ' + node.token + ' 的值');
    if (node.kind === 'number') return record(node, 'Num', node.token + ' 是数字常量');
    if (node.kind === 'boolean') return record(node, 'Bool', node.token + ' 是布尔常量');
    const [left, right, other] = node.children.map(inspect);
    switch (node.kind) {
      case 'greater':
        return record(node, 'Bool', '两个数字比较，结果为 Bool');
      case 'divide':
        if (right !== 'Num') {
          return record(node, null, '除数需要 Num，实际为 ' + right, { node: 'divisor', label: '除数类型错误' });
        }
        return record(node, 'Num', '两个输入均为 Num');
      case 'if':
        return left === 'Bool' && right && right === other
          ? record(node, right, '条件为 Bool，两个分支同型')
          : record(node, null, '正分支有类型错误，整个表达式停止');
    }
  }
  return inspect('gate');
}

function evaluate(program, environment, actions) {
  function record(node, value, detail, issue = null, branch = null) {
    actions.push({ stage: 'value', node: node.id, value, detail, issue, branch });
    return value;
  }
  function visit(id) {
    const node = program[id];
    if (node.kind === 'name') return record(node, environment[node.token], node.token + ' = ' + environment[node.token]);
    if (node.kind === 'number') return record(node, node.value, '读取数字常量 ' + node.token);
    switch (node.kind) {
      case 'greater': {
        const [left, right] = node.children.map(visit);
        const value = left > right;
        return record(node, value, left + ' > ' + right + ' 为 ' + formatValue(value));
      }
      case 'divide': {
        const [left, right] = node.children.map(visit);
        if (right === 0) return record(node, null, '已执行除法，除数为 0', { node: 'division', label: '运行时除零' });
        return record(node, left / right, left + ' / ' + right + ' = ' + formatValue(left / right));
      }
      case 'if': {
        const [condition, pass, fallback] = node.children;
        const chose = visit(condition);
        const branch = chose ? pass : fallback;
        actions.push({ stage: 'branch', node: id, branch, detail: chose ? '条件为真，进入正分支' : '条件为假，进入备用分支' });
        const value = visit(branch);
        return value === null ? null : record(node, value, '返回 ' + formatValue(value), null, branch);
      }
    }
  }
  return visit('gate');
}

function bounded(number, min, max, fallback) {
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
}

function expressionTrace(parameters = {}, frame = 0) {
  const x = bounded(parameters.x, -3, 5, 2), d = bounded(parameters.d, -3, 6, 3);
  const program = makeProgram(parameters.divisor === 'boolean');
  const actions = [];
  const inferred = deriveTypes(program, actions);
  if (inferred) evaluate(program, { x, d }, actions);
  const totalSteps = actions.length * framesPerAction;
  const step = bounded(frame, 0, totalSteps, 0);
  const completed = Math.floor(step / framesPerAction);
  const history = actions.slice(0, completed);
  const latest = history.at(-1) ?? null;
  const active = actions[completed] ?? null;
  const types = {}, values = {};
  let checked = 0, evaluated = 0, branch = null, issue = null;
  for (const action of history) {
    if (action.stage === 'type') {
      types[action.node] = action.type;
      checked++;
    } else if (action.stage === 'value' && action.value !== null) {
      values[action.node] = action.value;
      evaluated++;
    }
    if (action.branch) branch = action.branch;
    if (action.issue) issue = { ...action.issue, stage: action.stage, detail: action.detail };
  }
  return {
    step, totalSteps, completed, x, d, program, latest, active, checked, evaluated, branch, types, values, issue, trace: history.slice(-5),
    fraction: (step % framesPerAction) / framesPerAction,
    issueCount: Number(Boolean(issue)),
    resultValue: values.gate ?? null,
  };
}

export const topicsCsModels = { expressionTrace };

const colors = {
  text: '#f0f6fe', muted: '#a4bcce', link: '#619ed4', glow: '#8ecbff', selected: '#b6edff',
  success: '#a8dfcb', warning: '#ffca7c', frame: '#426984',
};

const treePositions = {
  gate: [200, 146],
  comparison: [105, 213],
  division: [199, 213],
  fallback: [316, 213],
  input: [57, 277],
  zero: [126, 277],
  numerator: [197, 277],
  divisor: [267, 277],
};

let drawingScope = 0;
const escapeText = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const text = (x, y, value, size = 15, fill = colors.text, attributes = '') =>
  '<text x="' + x + '" y="' + y + '" fill="' + fill + '" font-size="' + size + '" ' + attributes + '>' + escapeText(value) + '</text>';
const rect = (x, y, width, height, fill, stroke, radius = 5) => '<rect x="' + x + '" y="' + y + '" width="' + width
  + '" height="' + height + '" rx="' + radius + '" fill="' + fill + '" stroke="' + stroke + '"/>';
const mid = 'text-anchor="middle"';
const strong = 'font-weight="700"';
const mono = 'font-family="JetBrains, monospace"';

function materials(scope) {
  return '<defs>'
    + '<linearGradient id="' + scope + '-metal" x2="1" y2="1"><stop stop-color="#536e83"/><stop offset=".29" stop-color="#29435c"/><stop offset=".73" stop-color="#1c344d"/><stop offset="1" stop-color="#375874"/></linearGradient>'
    + '<linearGradient id="' + scope + '-pane" x2=".8" y2="1"><stop stop-color="#1c3349"/><stop offset="1" stop-color="#142434"/></linearGradient>'
    + '<linearGradient id="' + scope + '-node" x2="0" y2="1"><stop stop-color="#3a73a4"/><stop offset="1" stop-color="#173d63"/></linearGradient>'
    + '<linearGradient id="' + scope + '-warning" x2="0" y2="1"><stop stop-color="#83552e"/><stop offset="1" stop-color="#493422"/></linearGradient>'
    + '<pattern id="' + scope + '-grain" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 3h8M0 7h8" stroke="#afc8db" stroke-opacity=".12" stroke-width=".5"/></pattern>'
    + '<filter id="' + scope + '-halo" x="-40%" y="-85%" width="180%" height="270%"><feGaussianBlur stdDeviation="3"/></filter>'
    + '</defs>';
}

function chip(scope, x, width, label, on, bad) {
  const tone = on ? (bad ? colors.warning : colors.glow) : colors.frame;
  return (on ? '<rect x="' + x + '" y="15" width="' + width + '" height="32" rx="5" fill="none" stroke="' + tone
    + '" stroke-width="2.5" filter="url(#' + scope + '-halo)"/>' : '')
    + rect(x, 15, width, 32, 'url(#' + scope + (on && bad ? '-warning)' : '-node)'), tone)
    + text(x + width / 2, 36, label, 14, on ? colors.text : colors.muted, mid + ' ' + strong);
}

const codeTokens = [
  ['gate','if'], ['input','x'], ['comparison','>'], ['zero','0'], ['gate','then'],
  ['numerator','12'], ['division','/'], ['divisor',null], ['gate','else'], ['fallback','0'],
];
function sourceStrip(result) {
  let x = 30;
  const tokens = codeTokens.map(([node, literal]) => {
    const value = literal ?? result.program[node].token;
    const width = value.length * 9 + 13;
    const error = result.issue?.node === node;
    const active = result.active?.node === node || result.latest?.node === node;
    const draw = (active || error ? rect(x - 5, 57, width - 4, 24, error ? '#6c482a' : '#2a5074', error ? colors.warning : colors.frame, 4) : '')
      + text(x + 1, 74, value, 15, error ? colors.warning : colors.text, mono);
    x += width;
    return draw;
  }).join('');
  return rect(18, 53, 644, 32, '#132639', '#34516a')
    + tokens + text(646, 74, 'x = ' + result.x + '    d = ' + result.d, 14, colors.muted, mono + ' text-anchor="end"');
}

function connectingLines(result) {
  const parentPaths = Object.values(result.program).flatMap(({ id, children = [] }) => children.map(child => [id, child]));
  return parentPaths.map(([id, child]) => {
    const [sx, sy] = treePositions[id], [ex, ey] = treePositions[child];
    const wrongBranch = result.branch && id === 'gate' && child !== 'comparison' && child !== result.branch;
    const traversed = result.branch && child === result.branch;
    const pulse = result.active?.node === id && result.latest?.node === child;
    const path = 'M' + sx + ' ' + (sy + 23) + 'C' + sx + ' ' + (sy + 44) + ' ' + ex + ' ' + (ey - 44) + ' ' + ex + ' ' + (ey - 23);
    const color = pulse || traversed ? colors.glow : colors.link;
    return '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="' + (pulse || traversed ? 2.1 : 1.4)
      + '" stroke-opacity="' + (wrongBranch ? '.27' : '.83') + '"' + (wrongBranch ? ' stroke-dasharray="4 4"' : '') + '/>'
      + (pulse ? '<path d="' + path + '" pathLength="100" fill="none" stroke="#e5f7ff" stroke-width="2.8" stroke-linecap="round"'
        + ' stroke-dasharray="12 200" stroke-dashoffset="' + (-88 * (1 - result.fraction)) + '"/>' : '');
  }).join('');
}

function treeNode(scope, node, result) {
  const [x, y] = treePositions[node.id];
  const kind = result.types[node.id];
  const observed = Object.hasOwn(result.values, node.id);
  const active = result.active?.node === node.id;
  const error = result.issue?.node === node.id;
  const checked = Object.hasOwn(result.types, node.id);
  const skipped = result.branch === 'division' && node.id === 'fallback'
    || result.branch === 'fallback' && ['division','numerator','divisor'].includes(node.id);
  const stroke = error ? colors.warning : active || observed ? colors.glow : checked ? colors.link : colors.frame;
  const width = node.id === 'gate' ? 74 : 62;
  const secondary = error ? (result.issue.stage === 'type' ? '期望 Num' : '除数为零')
    : observed ? formatValue(result.values[node.id]) : skipped ? '跳过' : checked ? (kind ?? '阻塞') : '';
  const titleY = secondary ? y - 3 : y + 5;
  return (active || error ? '<rect x="' + (x - width / 2) + '" y="' + (y - 22) + '" width="' + width + '" height="44" rx="6" fill="none" stroke="'
    + stroke + '" stroke-width="' + (error ? 4 : 2 + 2 * Math.sin(Math.PI * result.fraction)) + '" filter="url(#' + scope + '-halo)"/>' : '')
    + rect(x - width / 2, y - 22, width, 44, 'url(#' + scope + (error ? '-warning)' : '-node)'), stroke, 6)
    + text(x, titleY, node.token, 16, skipped ? colors.muted : colors.text, mid + ' ' + mono + ' ' + strong)
    + (secondary ? text(x, y + 13, secondary, 12, error ? colors.warning : (observed ? colors.success : colors.muted), mid + ' ' + mono) : '');
}

function stages(scope, result) {
  const checked = result.checked > 0 || result.active?.stage === 'type';
  const passed = Boolean(result.types.gate);
  const evaluating = passed && Boolean(result.active || result.evaluated);
  const finished = !result.active || Boolean(result.issue);
  return chip(scope, 124, 121, passed ? '类型检查 ✓' : '类型检查', checked, result.issue?.stage === 'type')
    + text(263, 36, '→', 19, colors.muted, mid)
    + chip(scope, 279, 115, '求值', evaluating, result.issue?.stage === 'value')
    + text(412, 36, '→', 19, colors.muted, mid)
    + chip(scope, 429, 99, '结果', finished, Boolean(result.issue));
}

function traceDetails(result) {
  const entries = result.trace.map((event, index) => ({
    event, position: result.completed - result.trace.length + index + 1, current: false,
  }));
  if (result.completed < 4) entries.unshift({ event: { node: 'gate', detail: '构建抽象语法树' }, position: 0, current: false });
  if (result.active) entries.push({ event: result.active, position: result.completed + 1, current: true });
  const display = entries.slice(-5).map(({ event, position, current }, i) => {
    const y = 132 + i * 28;
    const failed = Boolean(event.issue) && !current;
    const displayNode = result.program[event.node].token;
    const blocked = event.stage === 'type' && event.type === null;
    const mark = failed ? '×' : current ? '›' : blocked ? '–' : '✓';
    const stage = current ? (event.stage === 'type' ? '检查 ' : event.stage === 'branch' ? '选择分支' : '求值 ') : '';
    const desc = current ? stage + (event.stage === 'branch' ? '' : displayNode) : event.detail;
    return '<path d="M403 ' + (y + 7) + 'H648" stroke="#38526a" stroke-width=".7"/>'
      + (failed || current ? rect(401, y - 18, 249, 25, failed ? '#573c29' : '#224969', failed ? '#896645' : '#466b88', 4) : '')
      + text(414, y, position, 13, colors.muted, mid + ' ' + mono)
      + text(433, y, mark, 16, failed ? colors.warning : current ? colors.glow : blocked ? colors.muted : colors.success, mid + ' ' + strong)
      + text(448, y, desc, 12.8, failed ? colors.warning : colors.text);
  }).join('');
  const resultLabel = result.issue?.label ?? (result.resultValue === null
    ? (result.branch === 'fallback' ? '进入备用分支' : result.branch === 'division' ? '进入正分支' : '等待结果')
    : '返回 ' + formatValue(result.resultValue));
  const markColor = result.issue ? colors.warning : result.resultValue === null ? colors.muted : colors.success;
  return display + rect(404, 263, 243, 39, result.issue ? '#473423' : '#1b3a50', result.issue ? '#926543' : colors.frame)
    + text(526, 288, resultLabel, 16, markColor, mid + ' ' + strong);
}

function expressionVisual(_parameters, result) {
  const scope = 'expression-trace-' + (++drawingScope);
  const what = result.issue?.label ?? (result.resultValue === null ? '尚未得出结果' : '返回 ' + formatValue(result.resultValue));
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 680 332" role="img" aria-label="'
    + escapeText('已检查 ' + result.checked + ' 个节点，已求值 ' + result.evaluated + ' 个节点。' + what) + '">'
    + materials(scope)
    + rect(1, 1, 678, 330, 'url(#' + scope + '-metal)', '#4d728c', 12)
    + rect(3, 3, 674, 326, 'url(#' + scope + '-grain)', '#648ba5', 10)
    + stages(scope, result)
    + sourceStrip(result)
    + rect(15, 91, 373, 226, 'url(#' + scope + '-pane)', colors.frame, 7)
    + rect(394, 91, 271, 226, 'url(#' + scope + '-pane)', colors.frame, 7)
    + text(30, 117, '抽象语法树', 16, colors.text, strong)
    + connectingLines(result)
    + Object.values(result.program).map(node => treeNode(scope, node, result)).join('')
    + text(410, 113, '检查与运行轨迹', 16, colors.text, strong)
    + '<g transform="translate(0 12)">' + traceDetails(result) + '</g>'
    + '</svg>';
}

export const topicsCsVisuals = { expressionTrace: expressionVisual };
