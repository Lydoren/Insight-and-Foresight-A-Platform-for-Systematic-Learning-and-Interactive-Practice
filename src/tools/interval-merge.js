export const intervalExerciseId = 'device-occupancy-intervals';
export const intervalDefaultAppointments = Object.freeze([
  Object.freeze([15,20]), Object.freeze([0,10]), Object.freeze([9,15]),
]);

const minutesPerDay = 1440;
const maxLabRows = 12;
const maxExerciseRows = 48;
const replayRoute = '#/experiments/intervalMerge/replay/';

function validInterval(interval) {
  if (!Array.isArray(interval) || interval.length !== 2) return false;
  const [start,end] = interval;
  return Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start < end && end <= minutesPerDay;
}

function validAppointments(appointments, maxRows) {
  return Array.isArray(appointments) && appointments.length <= maxRows && Array.from(appointments,validInterval).every(Boolean);
}

export function parseAppointments(text) {
  if (typeof text !== 'string') return {error:'请输入预约区间。'};
  const appointments = [];
  for (const [index,line] of text.normalize('NFKC').split(/\r\n?|\n/u).entries()) {
    if (!line.trim()) continue;
    if (appointments.length === maxLabRows) return {error:'实验最多支持 ' + maxLabRows + ' 条预约。'};
    const match = /^(\d{1,4})\s*,\s*(\d{1,4})$/u.exec(line.trim());
    if (!match) return {error:'第 ' + (index + 1) + ' 行请按「开始,结束」输入整数。'};
    const interval = [Number(match[1]),Number(match[2])];
    if (!validInterval(interval)) return {error:'第 ' + (index + 1) + ' 行的时间须在 0 到 1440 之间，且开始早于结束。'};
    appointments.push(interval);
  }
  return {appointments};
}

function repeatedRanges(coverage) {
  const ranges = [];
  let start = null;
  for (let minute=0;minute<coverage.length;minute++) {
    if (coverage[minute] >= 2) start ??= minute;
    else if (start !== null) {
      ranges.push([start,minute]);
      start = null;
    }
  }
  if (start !== null) ranges.push([start,coverage.length]);
  return ranges;
}

export function intervalMergeTrace(appointments = intervalDefaultAppointments) {
  if (!validAppointments(appointments,maxExerciseRows)) return null;
  const original = appointments.map(([start,end],index) => ({index,start,end}));
  const sorted = [...original].sort((left,right) => left.start-right.start || left.index-right.index);
  const coverage = new Uint8Array(minutesPerDay);
  const finished = [];
  let active = null;
  let occupied = 0;
  let overlap = 0;

  function frame(kind, processed, row = null) {
    return {
      kind,processed,row,active:active && [...active],finished:finished.map(range => [...range]),
      occupied,overlap,overlapRanges:repeatedRanges(coverage),
    };
  }

  const frames = [frame('original',0),frame('sorted',0)];
  for (const [index,row] of sorted.entries()) {
    const {start,end} = row;
    let kind;
    if (active === null) {
      kind = 'start';
      active = [start,end];
    } else if (start > active[1]) {
      kind = 'gap';
      finished.push(active);
      active = [start,end];
    } else {
      kind = start === active[1] ? 'touch' : 'overlap';
      active[1] = Math.max(active[1],end);
    }

    // A minute contributes to each total only when it first crosses that total's threshold.
    for (let minute=start;minute<end;minute++) {
      coverage[minute]++;
      if (coverage[minute] === 1) occupied++;
      else if (coverage[minute] === 2) overlap++;
    }
    frames.push(frame(kind,index+1,row));
  }

  if (active !== null) finished.push(active);
  active = null;
  frames.push(frame('complete',sorted.length));
  return {original,sorted,frames,result:{ranges:finished,occupied,overlap}};
}

function intervalToken(appointments, step) {
  if (!validAppointments(appointments,maxLabRows) || !Number.isInteger(step) || step < 0 || step > appointments.length+2) return null;
  const rows = appointments.map(([start,end]) => start + '-' + end).join('_') || 'empty';
  return 'v1.' + step + '.' + rows;
}

export function intervalCodingHref(appointments, step) {
  const token = intervalToken(appointments,step);
  return token ? '#/code/' + intervalExerciseId + '/trace/' + token : null;
}

export function readIntervalReplay(token) {
  if (typeof token !== 'string' || token.length > 5 + 10 * maxLabRows) return null;
  const match = /^v1\.(0|[1-9]\d?)\.(empty|\d{1,4}-\d{1,4}(?:_\d{1,4}-\d{1,4})*)$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [, rawStep, rows] = match;
  const step = Number(rawStep);
  const appointments = rows === 'empty' ? [] : rows.split('_').map(row => row.split('-').map(Number));
  return intervalToken(appointments,step) === token ? {parameters:{appointments},step} : null;
}

export function intervalCodingCase(token) {
  const replay = readIntervalReplay(token);
  if (!replay) return null;
  const { appointments } = replay.parameters;
  return {
    input: {appointments},
    expected: intervalMergeTrace(appointments).result,
    replay: {href:replayRoute + token,label:'回区间合并实验查看离开时的步骤'},
    note: '练习核对整组预约的合并结果、占用分钟和重复预约分钟。返回实验会恢复离开时的步骤。',
  };
}
