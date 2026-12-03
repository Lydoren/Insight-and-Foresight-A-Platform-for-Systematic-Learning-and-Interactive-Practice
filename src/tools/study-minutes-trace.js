const recordLimit = 60;
const minuteLimit = 1440;
const defaults = {
  task: 'total',
  minutes: [15, 0, 25],
  minimum: 0,
  variant: 'correct',
};

function validMinutes(value) {
  return Number.isInteger(value) && value >= 0 && value <= minuteLimit;
}

function normalizeStudyMinutes(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const prototype = Object.getPrototypeOf(raw);
  if (prototype !== Object.prototype && prototype !== null) return null;
  const { task = defaults.task, minutes = defaults.minutes, minimum = defaults.minimum, variant = defaults.variant } = raw;
  if (task !== 'total' && task !== 'filtered') return null;
  if (variant !== 'correct' && variant !== 'reset') return null;
  if (!validMinutes(minimum) || !Array.isArray(minutes) || minutes.length > recordLimit) return null;
  const copied = Array.from(minutes, value => value === 0 ? 0 : value);
  if (!copied.every(validMinutes)) return null;

  return { task, minutes: copied, minimum: task === 'filtered' ? minimum || 0 : 0, variant };
}

function sourceLines({ task, variant }) {
  const lines = [];
  const line = (id, pseudocode, javascript, python) => lines.push({ id, pseudocode, javascript, python });

  line('call', '接收学习记录', 'function solve(input) {', 'def solve(input):');
  line('initTotal', '  合计 = 0', '  let total = 0;', '    total = 0');
  line('initIndex', '  下标 = 0，当前用时为空', '  let index = 0, item = null;', '    index, item = 0, None');
  line('guard', '  当 下标 < 记录数', '  while (index < input.minutes.length) {', '    while index < len(input["minutes"]):');
  line('read', '    当前用时 = 记录[下标]', '    item = input.minutes[index];', '        item = input["minutes"][index]');
  if (variant === 'reset') {
    line('reset', '    合计 = 0', '    total = 0;', '        total = 0');
  }
  if (task === 'filtered') {
    line('checkMinimum', '    如果 当前用时 ≥ 最低用时', '    if (item >= input.minMinutes) {', '        if item >= input["minMinutes"]:');
    line('add', '      合计 = 合计 + 当前用时', '      total = total + item;', '            total = total + item');
    line('endMinimum', '', '    }', '');
  } else {
    line('add', '    合计 = 合计 + 当前用时', '    total = total + item;', '        total = total + item');
  }
  line('advance', '    下标 = 下标 + 1', '    index = index + 1;', '        index = index + 1');
  line('endLoop', '', '  }', '');
  line('return', '  返回合计', '  return total;', '    return total');
  line('endCall', '', '}', '');

  return lines;
}

export function studyMinutesPlan(raw = {}) {
  const config = normalizeStudyMinutes(raw);
  if (!config) return null;

  const { task, minutes, minimum, variant } = config;
  const frames = [];
  let state = { index: null, item: null, total: null, result: null };
  function step(line, changes = {}, condition = null, operands) {
    const before = { ...state };
    state = { ...state, ...changes };
    const frame = { line, before, after: state, condition, next: null };
    if (operands) frame.operands = operands;
    frames.push(frame);
  }

  step('call');
  step('initTotal', { total: 0 });
  step('initIndex', { index: 0 });
  while (true) {
    const pending = state.index < minutes.length;
    step('guard', {}, pending, [state.index, minutes.length]);
    if (!pending) break;

    step('read', { item: minutes[state.index] });
    if (variant === 'reset') step('reset', { total: 0 });

    let accepted = true;
    if (task === 'filtered') {
      accepted = state.item >= minimum;
      step('checkMinimum', {}, accepted, [state.item, minimum]);
    }
    if (accepted) step('add', { total: state.total + state.item });
    step('advance', { index: state.index + 1 });
  }
  step('return', { result: state.total });
  for (let index = 0; index + 1 < frames.length; index++) {
    frames[index].next = frames[index + 1].line;
  }

  return { config, lines: sourceLines(config), frames, result: state.result };
}

export function encodeStudyMinutesConfig(raw) {
  const config = normalizeStudyMinutes(raw);
  if (!config) return null;
  const task = config.task === 'total' ? 't' : 'f';
  const variant = config.variant === 'correct' ? 'c' : 'r';
  const data = config.minutes.length ? config.minutes.map(value => value.toString(36)).join('-') : '-';
  return 'v1.' + task + variant + '.' + config.minimum.toString(36) + '.' + data;
}

export function decodeStudyMinutesConfig(token) {
  if (typeof token !== 'string' || token.length > 250) return null;
  const parts = /^v1\.([tf])([cr])\.([0-9a-z]{1,3})\.(-|[0-9a-z]{1,3}(?:-[0-9a-z]{1,3}){0,59})$/u.exec(token);
  if (!parts || parts[0] !== token) return null;
  const [, task, variant, minimum, data] = parts;
  const config = normalizeStudyMinutes({
    task: task === 't' ? 'total' : 'filtered',
    variant: variant === 'c' ? 'correct' : 'reset',
    minimum: Number.parseInt(minimum, 36),
    minutes: data === '-' ? [] : data.split('-').map(value => Number.parseInt(value, 36)),
  });
  return config && encodeStudyMinutesConfig(config) === token ? config : null;
}
