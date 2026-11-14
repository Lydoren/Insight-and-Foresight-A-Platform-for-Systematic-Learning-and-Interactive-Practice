export const nextDataDefinitions = {
  exposureRates: {
    subject: 'data',
    label: '计数与观测时长',
    intro: '跟踪两组设备的累计停顿，比较原始次数和每小时事件率。',
    courseId: 'data-count-rates',
    chapterId: 'data-count-rates-exposure-rate',
    instrument: true,
    frameInterval: 235,
    presets: [['不同观测时长', { hoursA: 10, hoursB: 20, eventsA: 12, eventsB: 18 }], ['相同观测时长', { hoursA: 10, hoursB: 10, eventsA: 12, eventsB: 18 }]],
    fields: [
      ['hoursA', 'A 组观测时长', 2, 24, 1, 10, '小时'],
      ['hoursB', 'B 组观测时长', 2, 24, 1, 20, '小时'],
      ['eventsA', 'A 组事件数', 0, 24, 1, 12, '次'],
      ['eventsB', 'B 组事件数', 0, 24, 1, 18, '次'],
    ],
    formula: '组率=已观测事件数/有效时长。率比=组 A 率/组 B 率。',
    assumption: '示例按设定的总时长与总事件数生成固定事件时刻。播放用相同时间轴展示两组，观测结束后组率保持不变。任一组尚无时长或 B 组尚无事件时，率比显示为未定义。右轴的合并率用两组总计数除以两组累计有效时长，从播放的第 1 小时起绘制。曲线按示例记录计算。',
    guide: '先预测哪组停顿次数多、哪组每小时更频繁。播放到结束后固定读数，再将 B 组时长调为 10 小时，比较率比如何变化。',
    metrics: [['rateA', 'A 组事件率', '次/小时'], ['rateB', 'B 组事件率', '次/小时'], ['ratio', 'A / B 率比']],
  },
};

const totalSteps = 48;
function integer(value, min, max, initial) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, Math.round(parsed))) : initial;
}

function schedule(events, hours, phase) {
  return Array.from({ length: events }, (_, index) =>
    hours * (index + 0.54 + Math.sin(index * 1.9 + phase) * 0.37) / events);
}

function exposureRates(parameters = {}, frame = 0) {
  const hoursA = integer(parameters.hoursA, 2, 24, 10);
  const hoursB = integer(parameters.hoursB, 2, 24, 20);
  const eventsA = integer(parameters.eventsA, 0, 24, 12);
  const eventsB = integer(parameters.eventsB, 0, 24, 18);
  const step = integer(frame, 0, totalSteps, 0);
  const maxHours = Math.max(hoursA, hoursB);
  const time = maxHours * step / totalSteps;
  const timesA = schedule(eventsA, hoursA, 0);
  const timesB = schedule(eventsB, hoursB, 1.5);
  const countA = timesA.filter(event => event <= time).length;
  const countB = timesB.filter(event => event <= time).length;
  const observedA = Math.min(hoursA, time);
  const observedB = Math.min(hoursB, time);
  const rateA = observedA ? countA / observedA : null;
  const rateB = observedB ? countB / observedB : null;
  const ratio = rateA !== null && rateB > 0 ? rateA / rateB : null;
  return { step, totalSteps, maxHours, time, eventsA, eventsB, timesA, timesB, countA, countB,
    hoursA, hoursB, observedA, observedB, rateA, rateB, ratio };
}

const teal = '#176c64';
const copper = '#a65224';
const ink = '#294d42';
const line = (x1, y1, x2, y2, color, extra = '') =>
  '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color + '" ' + extra + '/>';
const label = (x, y, value, color = ink, extra = '') =>
  '<text x="' + x + '" y="' + y + '" fill="' + color + '" font-size="16" ' + extra + '>' + value + '</text>';
const middle = 'text-anchor="middle"';
const number = value => Number(value.toFixed(2)).toString();
const axisColor = '#becdc0';

function exposureVisual(_parameters, result) {
  const { countA, countB, time, maxHours, observedA, observedB } = result;
  const cap = Math.max(4, Math.ceil(Math.max(result.eventsA, result.eventsB) / 4) * 4);
  const y = count => 276 - count / cap * 192;
  const x = hours => 292 + hours / maxHours * 276;
  const ticks = Array.from({ length: 5 }, (_, index) => {
    const count = index * cap / 4;
    const hour = index * maxHours / 4;
    return line(38, y(count), 218, y(count), axisColor)
      + line(292, y(count), 568, y(count), axisColor)
      + label(25, y(count) + 5, count, ink, 'text-anchor="end"')
      + label(278, y(count) + 5, count, ink, 'text-anchor="end"')
      + line(x(hour), 84, x(hour), 276, axisColor, 'stroke-opacity=".65"')
      + label(x(hour), 298, number(hour), ink, middle);
  }).join('');
  const dots = (count, pos, fill) => Array.from({ length: count }, (_, index) =>
    '<circle cx="' + pos + '" cy="' + y(index + 1) + '" r="5.1" fill="url(#' + fill
    + ')" stroke="' + (fill === 'rateCopper' ? '#8d4d2a' : '#17584e') + '" stroke-width=".5"/>').join('');
  const series = (times, color, dashed = '') => {
    const visible = times.filter(event => event <= time);
    const path = 'M' + x(0) + ' ' + y(0) + visible.map((event, i) =>
      'H' + x(event) + 'V' + y(i + 1)).join('') + 'H' + x(time);
    return '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="3" ' + dashed + '/>'
      + '<circle cx="' + x(time) + '" cy="' + y(visible.length) + '" r="5.5" fill="' + color
      + '" stroke="#fff8e9" stroke-width="1.5"/>';
  };
  const pooled = Array.from({ length: totalSteps }, (_, index) => {
    const hours = (index + 1) * maxHours / totalSteps;
    const observed = Math.min(hours, result.hoursA) + Math.min(hours, result.hoursB);
    const events = result.timesA.filter(event => event <= hours).length + result.timesB.filter(event => event <= hours).length;
    return { hours, rate: events / observed };
  }).filter(point => point.hours >= 1);
  const rateMax = Math.max(1, Math.ceil(Math.max(...pooled.map(point => point.rate))));
  const rateY = rate => 276 - rate / rateMax * 192;
  const visibleRates = pooled.filter(point => point.hours <= time);
  const pooledLine = visibleRates.length
    ? '<polyline points="' + visibleRates.map(({ hours, rate }) => x(hours) + ',' + rateY(rate)).join(' ')
      + '" fill="none" stroke="#486a9a" stroke-width="2.5"/>'
    : '';
  const rateText = (tag, rate) => tag + (rate === null ? '：等待读数' : '：' + number(rate) + ' 次/小时');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 344" role="img" aria-label="已观察 '
    + number(time) + ' 小时。A 组 ' + countA + ' 次，B 组 ' + countB + ' 次。'
    + rateText('A 组事件率', result.rateA) + '，' + rateText('B 组事件率', result.rateB) + '。">'
    + '<defs><radialGradient id="rateTeal" cx=".3" cy=".22" r=".8"><stop stop-color="#a4d7ba"/><stop offset="1" stop-color="#197267"/></radialGradient>'
    + '<radialGradient id="rateCopper" cx=".3" cy=".22" r=".8"><stop stop-color="#f3c48c"/><stop offset="1" stop-color="#a75226"/></radialGradient>'
    + '<linearGradient id="rateSurface" x2="0" y2="1"><stop stop-color="#f9f7ec"/><stop offset="1" stop-color="#e7eee4"/></linearGradient></defs>'
    + '<rect x="0" y="0" width="640" height="344" rx="12" fill="url(#rateSurface)"/>'
    + label(127, 41, '已观测事件', ink, middle + ' font-weight="650"')
    + label(446, 41, '累计事件随时间变化', ink, middle + ' font-weight="650"')
    + line(248, 56, 248, 307, axisColor, 'stroke-opacity=".75"')
    + ticks + line(38, 276, 218, 276, ink) + line(292, 276, 568, 276, ink)
    + line(568, 84, 568, 276, '#486a9a', 'stroke-opacity=".6"')
    + label(576, 89, rateMax, '#486a9a') + label(576, 185, number(rateMax / 2), '#486a9a')
    + label(576, 281, 0, '#486a9a')
    + dots(countA, 89, 'rateTeal') + dots(countB, 165, 'rateCopper')
    + label(89, 299, 'A 组', teal, middle + ' font-weight="650"')
    + label(165, 299, 'B 组', copper, middle + ' font-weight="650"')
    + label(89, 320, number(observedA) + ' h', teal, middle) + label(165, 320, number(observedB) + ' h', copper, middle)
    + line(x(time), 79, x(time), 276, '#75998a', 'stroke-width="2" stroke-dasharray="4 5"')
    + series(result.timesA, teal) + series(result.timesB, copper, 'stroke-dasharray="7 3"') + pooledLine
    + label(445, 324, '累计观测时间（小时）', ink, middle)
    + line(298, 64, 312, 64, teal, 'stroke-width="3"') + label(317, 69, 'A 组', teal)
    + line(369, 64, 383, 64, copper, 'stroke-width="3" stroke-dasharray="6 3"') + label(388, 69, 'B 组', copper)
    + line(441, 64, 455, 64, '#486a9a', 'stroke-width="2.5"') + label(460, 69, '合并率（次/h，右轴）', '#486a9a')
    + '</svg>';
}

export const nextDataModels = { exposureRates };
export const nextDataVisuals = { exposureRates: exposureVisual };
