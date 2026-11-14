const series = [
  [-4, 1, 0, -3, 1, 2, -1], [2, 0, -2, 0, 3, -1, 2],
  [0, -3, 2, 4, -1, -2, -2], [4, 1, -1, 2, 0, 2, -3],
  [1, 4, 0, -2, -3, 3, 2], [0, 1, 4, 2, -2, -4, 1],
  [3, -2, 1, 0, 2, -1, 4], [-1, 3, 0, -4, 1, 3, 0],
].flat();
const season = [-14, -9, -3, -6, 2, 24, 18];
const initialOrigin = 14;

export const deepenDataDefinitions = {
  seasonalBacktest: {
    subject: 'data',
    label: '滚动回测与季节性基线',
    intro: '每前进一步重做一次预测，比较同一批目标上的两种基线。',
    courseId: 'data-seasonal-forecasting',
    chapterId: 'data-seasonal-forecasting-rolling-origin',
    instrument: true,
    frameInterval: 155,
    fields: [
      ['horizon', '预测距离', 1, 10, 1, 1, '天'],
      ['strength', '周内波动强度', 0, 2, 0.25, 1, '倍'],
      ['trend', '每周趋势', -4, 8, 1, 2, '人/周'],
    ],
    presets: [['周周期明显', { strength: 1.5, trend: 0 }], ['无季节趋势上升', { strength: 0, trend: 6 }], ['跨周预测', { horizon: 9, strength: 1, trend: 2 }]],
    formula: '朴素：ŷₒ₊ₕ=yₒ；季节朴素：ŷₒ₊ₕ=yₒ₊ₕ₋₇⌈h/7⌉。MAE=平均绝对误差。',
    assumption: '数据为 56 天教学案例，周周期固定为 7，叠加可调趋势、周内波动与固定扰动。从第 15 天结束后开始预测。每次只能读取原点及以前的数据，目标日实际值只用于回测评分。显示的未来片段只为展示回测误差。两种方法比较相同原点和距离，误差图刻度根据整次回放固定。',
    guide: '将周期强度设为 1.5、趋势设为 0，播到结束后固定读数。再切换至无季节且趋势上涨的情况，观察哪个基线的读数先变化，并解释为什么。',
    metrics: [['seasonalMAE', '季节基线 MAE', '人'], ['naiveMAE', '朴素基线 MAE', '人'], ['relativeGain', '季节基线改进', '%']],
  },
};

function clamp(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function seasonalBacktest(parameters = {}, frame = 0) {
  const horizon = Math.round(clamp(parameters.horizon, 1, 10, 1));
  const trend = clamp(parameters.trend, -4, 8, 2);
  const strength = clamp(parameters.strength, 0, 2, 1);
  const values = series.map((noise, day) =>
    Math.round(95 + trend * day / 7 + strength * season[day % 7] + noise));
  const totalSteps = values.length - 1 - horizon - initialOrigin;
  const step = Math.round(clamp(frame, 0, totalSteps, 0));
  const origin = initialOrigin + step;
  const frames = Array.from({ length: totalSteps + 1 }, (_, i) => {
    const at = initialOrigin + i, target = at + horizon;
    const previous = target - 7 * Math.ceil(horizon / 7);
    const actual = values[target], naive = values[at], seasonal = values[previous];
    return { origin: at, target, previous, actual, naive, seasonal, error: actual - seasonal };
  });
  const maxError = Math.max(5, Math.ceil(Math.max(...frames.map(point => Math.abs(point.error))) / 5) * 5);
  const points = frames.slice(0, step + 1);
  const mae = field => points.reduce((sum, point) => sum + Math.abs(point.actual - point[field]), 0) / points.length;
  const seasonalMAE = mae('seasonal'), naiveMAE = mae('naive');
  const relativeGain = naiveMAE ? (naiveMAE - seasonalMAE) / naiveMAE : null;
  return { step, totalSteps, values, origin, horizon, points, maxError, seasonalMAE, naiveMAE, relativeGain };
}

const teal = '#215f55';
const copper = '#a95326';
const ink = '#28433c';
const paper = '#f5f1e5';
const grid = '#c4cec0';
const text = (x,y,value,extra='') => '<text x="'+x+'" y="'+y+'" fill="'+ink+'" font-size="15" '+extra+'>'+value+'</text>';
const line = (x1,y1,x2,y2,color,extra='') => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" '+extra+'/>';
const mid = 'text-anchor="middle"';
let sceneCount = 0;

function backtestVisual(_parameters, result) {
  const id = 'rolling-' + ++sceneCount;
  const { values, origin, points, horizon } = result;
  const current = points.at(-1);
  const from = 46, to = 605;
  const min = Math.floor(Math.min(...values) / 20) * 20;
  const max = Math.ceil(Math.max(...values) / 20) * 20;
  const x = index => from + index * (to - from) / (values.length - 1);
  const y = value => 225 - (value - min) * 158 / (max - min);
  const { maxError } = result;
  const yError = error => 302 - error / maxError * 24;
  const observed = values.slice(0, origin + 1).map((value, index) => x(index) + ',' + y(value));
  const verification = values.slice(origin, current.target + 1).map((value, index) => x(origin + index) + ',' + y(value));
  const predicted = points.map(point => x(point.target) + ',' + y(point.seasonal));
  const ticks = Array.from({ length: (max - min) / 20 + 1 }, (_, i) => min + i * 20).map(value =>
    line(from,y(value),to,y(value),grid) + text(40,y(value)+4,value,'text-anchor="end"')).join('');
  const times = [0,7,14,21,28,35,42,49,55].map(index =>
    line(x(index),65,x(index),225,grid) + text(x(index),247,index + 1,mid)).join('');
  const bars = points.map(point => {
    const height = Math.abs(yError(point.error) - yError(0));
    return '<rect x="'+(x(point.target)-2)+'" y="'+Math.min(yError(point.error),yError(0))+'" width="4" height="'+height+'" fill="'+(point.error < 0 ? teal : copper)+'" rx="1"/>';
  }).join('');
  const poly = (coordinates, color, extra='') => '<polyline points="'+coordinates.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.8" stroke-linejoin="round" '+extra+'/>';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 350" role="img" aria-label="第 '+(origin+1)+' 天生成 '+horizon+' 天后预测；季节基线 '+current.seasonal+' 人，朴素基线 '+current.naive+' 人，目标实际 '+current.actual+' 人。">'
    + '<defs><linearGradient id="'+id+'-paper" x2=".6" y2="1"><stop stop-color="#fbf7ec"/><stop offset="1" stop-color="#e8eee3"/></linearGradient>'
    + '<radialGradient id="'+id+'-cursor" cx=".28" cy=".23" r=".78"><stop stop-color="#fff0b7"/><stop offset=".52" stop-color="#d9a256"/><stop offset="1" stop-color="#905323"/></radialGradient></defs>'
    + '<rect width="640" height="350" rx="12" fill="url(#'+id+'-paper)"/>'
    + '<rect x="'+x(origin)+'" y="65" width="'+(x(current.target)-x(origin))+'" height="160" fill="#e3c49b" opacity=".46"/>'
    + ticks + times + line(from,225,to,225,ink)
    + line(52,39,72,39,teal,'stroke-width="3"') + text(78,44,'客流（人）')
    + line(190,39,210,39,copper,'stroke-width="3"') + text(216,44,'季节预测')
    + line(342,39,362,39,'#69776c','stroke-width="2" stroke-dasharray="4 3"') + text(368,44,'留出片段（评分）')
    + text(606,265,'天','text-anchor="end"')
    + poly(observed,teal) + poly(verification,'#69776c','stroke-dasharray="4 3"')
    + poly(predicted,copper,'stroke-linecap="round"')
    + line(x(origin),57,x(origin),218,'#ae702d','stroke-width="2"')
    + '<circle cx="'+x(origin)+'" cy="'+y(values[origin])+'" r="6" fill="url(#'+id+'-cursor)" stroke="#8d592d"/>'
    + '<circle cx="'+x(current.target)+'" cy="'+y(current.seasonal)+'" r="5" fill="'+copper+'" stroke="'+paper+'" stroke-width="1.5"/>'
    + '<rect x="'+Math.min(567,Math.max(48,x(origin)-28))+'" y="53" width="59" height="21" rx="4" fill="#f2dec5"/>'
    + text(Math.min(596,Math.max(77,x(origin)+1)),69,'原点 '+(origin+1),mid)
    + text(52,266,'季节预测误差（人）')
    + [-maxError, 0, maxError].map(error => line(from,yError(error),to,yError(error),grid)
      + text(40,yError(error)+4,error,'text-anchor="end"')).join('') + bars + '</svg>';
}

export const deepenDataModels = { seasonalBacktest };
export const deepenDataVisuals = { seasonalBacktest: backtestVisual };
