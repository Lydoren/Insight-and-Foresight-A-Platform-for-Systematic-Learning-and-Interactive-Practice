const defaults = { periodA: 6, periodB: 8, phaseA: 2, phaseB: 6 };

export const topicsMathDefinitions = {
  modularMeet: {
    subject: 'math',
    label: '周期同步与中国剩余定理',
    intro: '拨动两个周期和相位，在时间轴上找两台设备的共同触发。',
    courseId: 'math-number-theory',
    chapterId: 'math-number-theory-synchronized-cycles',
    instrument: true,
    frameInterval: 72,
    fields: [
      ['periodA', '设备 A 周期', 2, 16, 1, defaults.periodA, '分钟'],
      ['phaseA', '设备 A 相位', -15, 15, 1, defaults.phaseA, '分钟'],
      ['periodB', '设备 B 周期', 2, 16, 1, defaults.periodB, '分钟'],
      ['phaseB', '设备 B 相位', -15, 15, 1, defaults.phaseB, '分钟'],
    ],
    presets: [
      ['非互素但同步', {...defaults}],
      ['相位冲突', {...defaults, phaseB:5}],
      ['互素周期', {periodA:5, periodB:7, phaseA:2, phaseB:4}],
    ],
    formula: '令 d=gcd(m,n)。两相位 a、b 能同步，当且仅当 d 整除 b−a。两设备的状态每 L=m×(n/d) 分钟重复。',
    assumption: '每帧推进一个整数分钟。两个周期共用零时刻。输入相位为负或超过周期时，会先换算为标准余数。图中显示当前重复周期，可播放两个周期。触发为瞬时事件。',
    guide: '用 6、8 分钟与相位 2、6 播放，找到首次共同触发。把第二个相位改成 5，先用最大公因数判断，再观察两个指针的状态。',
    metrics: [['divisor','最大公因数'], ['repeatEvery','状态重复间隔','分钟'], ['firstSeen','首次同步','分钟']],
  },
};

function boundedInteger(value, low, high, fallback) {
  return Number.isFinite(value) ? Math.min(high, Math.max(low, Math.round(value))) : fallback;
}

function modulo(value, modulus) {
  return (value % modulus + modulus) % modulus;
}

// Track the coefficient of a along with each remainder b.
function gcdAndCoefficient(a, b) {
  let coefficient = 1, next = 0;
  while (b !== 0) {
    const quotient = Math.floor(a / b);
    [a, b] = [b, a % b];
    [coefficient, next] = [next, coefficient - quotient * next];
  }
  return { divisor:a, coefficient };
}

function triggers(offset, interval, end) {
  const times = [];
  for (let time = offset; time <= end; time += interval) times.push(time);
  return times;
}

function modularMeet(parameters = {}, frame = 0) {
  const periodA = boundedInteger(parameters.periodA, 2, 16, defaults.periodA);
  const periodB = boundedInteger(parameters.periodB, 2, 16, defaults.periodB);
  const phaseA = modulo(boundedInteger(parameters.phaseA, -15, 15, defaults.phaseA), periodA);
  const phaseB = modulo(boundedInteger(parameters.phaseB, -15, 15, defaults.phaseB), periodB);
  const { divisor, coefficient } = gcdAndCoefficient(periodA, periodB);
  const repeatEvery = periodA * (periodB / divisor);
  const totalSteps = repeatEvery * 2;
  const step = boundedInteger(frame, 0, totalSteps, 0);
  const difference = phaseB - phaseA;
  const compatible = difference % divisor === 0;
  const first = compatible ? phaseA + periodA * modulo(difference / divisor * coefficient, periodB / divisor) : null;
  const remainderA = step % periodA, remainderB = step % periodB;
  return {
    step, totalSteps, periodA, periodB, phaseA, phaseB, remainderA, remainderB, divisor, repeatEvery, compatible, first,
    firstSeen: first !== null && first <= step ? first : null,
    onA: remainderA === phaseA, onB: remainderB === phaseB,
    timesA: triggers(phaseA, periodA, totalSteps), timesB: triggers(phaseB, periodB, totalSteps),
    meetings: first === null ? [] : triggers(first, repeatEvery, totalSteps),
  };
}

export const topicsMathModels = { modularMeet };

const ink = '#304438';
const gold = '#ad7228';
const cream = '#fff5d7';
const sage = '#40715b';
const jade = '#194f3e';
const copper = '#9c5624';
const darkGold = '#73421e';
const chart = { left: 428, right: 692, top: 73, bottom: 247, a: 112, b: 194 };
let nextId = 0;

function text(x, y, content, options = '') {
  return '<text x="' + x + '" y="' + y + '" fill="' + ink + '" font-size="14" ' + options + '>' + content + '</text>';
}

function line(x1, y1, x2, y2, color, options = '') {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2
    + '" stroke="' + color + '" ' + options + '/>';
}

function circle(cx, cy, radius, fill, options = '') {
  return '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="' + fill + '" ' + options + '/>';
}

const centered = 'text-anchor="middle"';
const gradient = (id, key) => 'url(#' + id + '-' + key + ')';

function definitions(id) {
  const linear = (name, x2, y2, stops) => '<linearGradient id="' + id + '-' + name + '" x2="' + x2 + '" y2="' + y2
    + '">' + stops.map(([offset, color]) => '<stop offset="' + offset + '" stop-color="' + color + '"/>').join('') + '</linearGradient>';
  const radial = (name, cx, cy, stops) => '<radialGradient id="' + id + '-' + name + '" cx="' + cx + '" cy="' + cy
    + '" r=".67">' + stops.map(([offset, color]) => '<stop offset="' + offset + '" stop-color="' + color + '"/>').join('') + '</radialGradient>';
  return '<defs>'
    + linear('brass', '.8', '1', [[0,'#fff4cb'], [.22,'#ca9b51'], [.49,'#75401b'], [.64,'#dda756'], [.82,'#815026'], [1,'#fff1ba']])
    + linear('plate', '1', '1', [[0,'#9a9b78'], [.48,'#575c41'], [1,'#363c30']])
    + linear('paper', '.88', '1', [[0,'#f8f5e5'], [1,'#eeead3']])
    + radial('sage', '.36', '.32', [[0,'#c4caa8'], [.7,'#8fa287'], [1,'#4d6a55']])
    + radial('bronze', '.35', '.31', [[0,'#fff0bb'], [.64,'#d6b36b'], [1,'#9c6630']])
    + radial('pin', '.32', '.31', [[0,'#ffffce'], [.36,'#e7bb55'], [.75,'#97601c'], [1,'#5c3918']])
    + radial('jade', '.32', '.31', [[0,'#b6d3a1'], [.36,'#66926b'], [.75,'#2c5a43'], [1,'#1c3b31']])
    + radial('signal', '.5', '.5', [[0,'#e9ae48'], [1,'#f7d783']])
    + '<pattern id="' + id + '-speckle" width="17" height="19" patternUnits="userSpaceOnUse">'
    + circle(2,3,.45,'#f6e7be','opacity=".19"')
    + circle(10,15,.55,'#3c4231','opacity=".20"') + circle(13,5,.35,'#fff8dd','opacity=".24"')
    + circle(5,11,.3,'#fff0bd','opacity=".28"') + '</pattern></defs>';
}

function point(cx, cy, radius, angle) {
  return [cx + radius * Math.sin(angle), cy - radius * Math.cos(angle)];
}

function screw(x, y, id) {
  return circle(x, y + 1.5, 6.2, '#251b10', 'opacity=".55"')
    + circle(x, y, 5.8, gradient(id, 'brass'), 'stroke="#745029" stroke-width=".6"')
    + line(x - 2.1, y - 2.1, x + 2.1, y + 2.1, '#513717', 'stroke-width="1.4" stroke-linecap="round"');
}

function dial(id, cx, name, period, phase, value, active, toner, color, handKey) {
  const cy = 157, radius = 79, angle = Math.PI * 2 / period;
  const [targetX,targetY] = point(cx, cy, 70, angle * phase);
  const end = point(cx, cy, 62, angle * value);
  const back = point(cx, cy, 10, angle * value + Math.PI);
  const dialName = name + '（' + period + ' 分钟）';

  const engravedRings = Array.from({ length: 29 }, (_, index) =>
    circle(cx, cy, 28 + index * 1.48, 'none', 'stroke="#fbefc5" stroke-width=".45" opacity="' + (index % 3 === 0 ? .12 : .06) + '"')
  ).join('');
  const marks = Array.from({ length: period }, (_, index) => {
    const outer = point(cx, cy, 75, angle * index);
    const inner = point(cx, cy, 69, angle * index);
    const label = point(cx, cy, 53, angle * index);
    return line(...inner, ...outer, '#493d29', 'stroke-width="1.2" stroke-linecap="round"')
      + text(label[0], label[1] + 5.5, index, centered + ' style="font-size:15px;font-weight:650;fill:#302e24"');
  }).join('');
  return '<g aria-hidden="true">'
    + '<rect x="' + (cx-54) + '" y="32" width="108" height="29" rx="3" fill="#252a20" opacity=".6"/>'
    + '<rect x="' + (cx-54) + '" y="29" width="108" height="28" rx="3" fill="' + gradient(id,'brass') + '" stroke="#f8d882" stroke-width=".6"/>'
    + '<rect x="' + (cx-51) + '" y="32" width="102" height="22" rx="2" fill="#e7cca0" stroke="#856132" stroke-width=".8"/>'
    + text(cx, 48, dialName, centered + ' style="font-weight:680;fill:#382c1c"')
    + circle(cx, cy + 4, 87, '#25251a', 'opacity=".7"')
    + circle(cx, cy, 87, gradient(id,'brass'), 'stroke="#614619" stroke-width="1.5"')
    + circle(cx, cy, 82, '#342c20', 'stroke="#f2d29a" stroke-width="1.2"')
    + circle(cx, cy, radius, gradient(id,toner), 'stroke="#f3dca7" stroke-width="1.2"')
    + engravedRings + marks
    + (active ? circle(targetX,targetY,9,cream,'opacity=".70"') : '')
    + circle(targetX,targetY,active?4.8:3.6,active?'#f9dc7e':color,'stroke="#332b1c" stroke-width="1"')
    + line(back[0],back[1]+2,end[0],end[1]+2,'#211f19','stroke-width="7" stroke-linecap="round" opacity=".47"')
    + line(...back,...end,gradient(id,handKey),'stroke-width="6" stroke-linecap="round"')
    + line(cx,cy,end[0],end[1],active?cream:'#fff8d2','stroke-width="1" stroke-linecap="round" opacity=".76"')
    + circle(cx,cy,9,gradient(id,'brass'),'stroke="#584b2c" stroke-width="1.2"')
    + circle(cx,cy,5.4,gradient(id,'pin'),'stroke="#41361d" stroke-width="1"')
    + circle(cx-1.7,cy-1.8,1.5,'#fff4cb','opacity=".85"')
    + '</g>';
}

function instrument(id, result) {
  return '<rect x="10" y="27" width="389" height="252" rx="11" fill="#392b1c" opacity=".19"/>'
    + '<rect x="8" y="18" width="389" height="255" rx="11" fill="' + gradient(id,'brass') + '" stroke="#6f4d23" stroke-width="1.6"/>'
    + '<rect x="13" y="23" width="379" height="245" rx="7" fill="' + gradient(id,'plate') + '" stroke="#f3d087" stroke-width="1.15"/>'
    + '<rect x="14" y="24" width="377" height="243" rx="6" fill="' + gradient(id,'speckle') + '"/>'
    + [[21,30],[383,30],[21,260],[383,260]].map(([x,y]) => screw(x,y,id)).join('')
    + dial(id,103,'A',result.periodA,result.phaseA,result.remainderA,result.onA,'sage',jade,'brass')
    + dial(id,302,'B',result.periodB,result.phaseB,result.remainderB,result.onB,'bronze',darkGold,'jade');
}

function timeTicks(interval) {
  const unit = [1,2,3,4,5,6,8,10,12,15,20,24,30,40,48,60,80].find(value => interval / value <= 6) || 80;
  const ticks = [0];
  for (let next = unit; next <= interval - unit * .68; next += unit) ticks.push(next);
  ticks.push(interval);
  return ticks;
}

function pulseRow(id, times, start, end, result, mapX, y, color) {
  return times.filter(time => time >= start && time <= end).map(time => {
    const x = mapX(time);
    const current = time === result.step;
    const seen = time <= result.step;
    const attrs = 'stroke="' + (seen ? color : '#9b9f85') + '" stroke-width="' + (current ? 2 : 1.1) + '"';
    return line(x, y, x, y - (current ? 17 : 12), seen ? color : '#a2a78f',
      'opacity="' + (seen ? .78 : .45) + '" stroke-width="' + (current ? 2 : 1) + '"')
      + (current ? circle(x,y,10,gradient(id,'signal'),'opacity=".54"') : '')
      + circle(x, y, current ? 5.5 : 4.1, seen ? color : '#eeeedc', attrs);
  }).join('');
}

function timeline(id, result) {
  const start = result.step > result.repeatEvery ? result.repeatEvery : 0;
  const end = start + result.repeatEvery;
  const x = time => chart.left + (time - start) / result.repeatEvery * (chart.right - chart.left);
  const current = x(result.step);
  const shown = result.onA && result.onB;
  const status = shown ? '两台同时触发' : !result.compatible ? '相位冲突，无同步时刻'
    : result.firstSeen === null ? '尚未同步' : '首次同步 · ' + result.firstSeen + ' 分钟';
  const verticalGrid = timeTicks(result.repeatEvery).map(offset => {
    const xpos = x(start + offset);
    return line(xpos, chart.top, xpos, chart.bottom, '#c7ceba', 'stroke-width=".8"')
      + text(xpos, chart.bottom + 19, start + offset, centered + ' style="font-size:12px"');
  }).join('');
  const horizontalGrid = [73,92,131,149,175,213,231].map(y =>
    line(chart.left,y,chart.right,y,'#cbd2c0','stroke-width=".7"')).join('');
  const marks = result.meetings.filter(time => time >= start && time <= end && time <= result.step).map(time =>
    line(x(time),chart.a,x(time),chart.b,gold,'stroke-width="2" stroke-dasharray="3 3"')).join('');
  return text(chart.left, 40, '触发时间轴', 'style="font-size:17px;font-weight:700"')
    + text(chart.right, 40, 't = ' + result.step + ' 分钟', 'text-anchor="end" style="font-size:14px;font-weight:650"')
    + verticalGrid + horizontalGrid
    + line(chart.left, chart.a, chart.right, chart.a, '#799480', 'stroke-width="1.4"')
    + line(chart.left, chart.b, chart.right, chart.b, '#a89370', 'stroke-width="1.4"')
    + line(chart.left, chart.bottom, chart.right, chart.bottom, '#6e856f', 'stroke-width="1.1"')
    + text(chart.left + 4, 67, 'A · 余 ' + result.phaseA + '（模 ' + result.periodA + '）', 'style="font-weight:630"')
    + text(chart.left + 4, 167, 'B · 余 ' + result.phaseB + '（模 ' + result.periodB + '）', 'style="font-weight:630"')
    + marks
    + line(current, chart.top, current, chart.bottom, gold, 'stroke-width="' + (shown ? 2.4 : 1.3) + '"')
    + circle(current,chart.top,3.8,gradient(id,'pin'),'stroke="#83551d" stroke-width=".7"')
    + pulseRow(id,result.timesA,start,end,result,x,chart.a,jade)
    + pulseRow(id,result.timesB,start,end,result,x,chart.b,copper)
    + (shown ? [chart.a,chart.b].map(y => circle(current,y,8,'none','stroke="#e8ac48" stroke-width="2"')).join('') : '')
    + text(chart.left, 297, status, 'style="font-size:15px;font-weight:650;fill:' + (shown ? darkGold : ink) + '"');
}

function modularVisual(_parameters, result) {
  const id = 'cycles-' + (++nextId);
  const status = !result.compatible ? '相位冲突，无共同触发'
    : result.firstSeen === null ? '尚未出现共同触发' : '首次共同触发在 ' + result.firstSeen + ' 分钟';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 714 310" role="img" aria-label="第 '
    + result.step + ' 分钟，设备 A 余 ' + result.remainderA + '，设备 B 余 ' + result.remainderB + '，' + status + '。" data-modular-scene>'
    + definitions(id) + '<rect width="714" height="310" rx="9" fill="' + gradient(id,'paper') + '"/>'
    + '<rect width="714" height="310" rx="9" fill="' + gradient(id,'speckle') + '" opacity=".44"/>'
    + instrument(id,result) + timeline(id,result) + '</svg>';
}

export const topicsMathVisuals = { modularMeet: modularVisual };
