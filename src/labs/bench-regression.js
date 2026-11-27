import { benchScene, benchText } from './bench-scene.js';

export const definitions = {
  deletedResidual: {
    subject: 'data', label: '留一回归与杠杆值', courseId: 'data-regression', chapterId: 'residual-pattern', instrument: true,
    intro: '取出一个观测，重拟合直线，看它在多大程度上改变了自己的预测。',
    fields: [['spacing','右端与中点的间距',0.5,5,0.5,1,''],['lastY','右端等待时间',1,9,0.5,5,'min']],
    select: ['holdout','留出哪个点',[['0','左端'],['1','中点'],['2','右端']],'2'],
    metrics: [['ordinary','普通残差','min'],['leverage','杠杆值',''],['deleted','留一残差','min']],
    frameInterval: 90,
    formula: '含截距直线的杠杆值 hᵢ=1/n+(xᵢ−x̄)²/Σ(x−x̄)²。删去后仍满秩时，eᵢ,留一=eᵢ/(1−hᵢ)。',
    guide: '先用默认三点核对课上的 1/3 与 2 分钟。固定对照后拉远最右的观测，再把三个点调到同一直线上，比较杠杆与预测误差。',
    assumption: '三个不同负载各有一个观测。两条终态直线均含截距，分别使用三点和余下两点。中间帧连续降低被选点的拟合权重，展示加权最小二乘路径。误差以实际值减预测值计。',
  },
};

const clamp = (value, low, high, initial) => Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : initial;
const fmt = value => Number(value.toFixed(3)).toString();
const prediction = (fit, x) => fit.intercept + fit.slope * x;
function fitLine(points, weights) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const mean = axis => points.reduce((sum, p, i) => sum + weights[i] * p[axis], 0) / total;
  const mx = mean('x'), my = mean('y');
  const spread = points.reduce((sum, p, i) => sum + weights[i] * (p.x - mx) ** 2, 0);
  const cross = points.reduce((sum, p, i) => sum + weights[i] * (p.x - mx) * (p.y - my), 0);
  const slope = cross / spread;
  return { slope, intercept: my - slope * mx, mx, spread };
}

export function deletedResidual(parameters = {}, frame = 0) {
  const spacing = clamp(parameters.spacing, 0.5, 5, 1);
  const y = clamp(parameters.lastY, 1, 9, 5);
  const selection = ['0','1','2'].includes(String(parameters.holdout)) ? Number(parameters.holdout) : 2;
  const points = [{ x: 0, y: 1 }, { x: 1, y: 2 }, { x: 1 + spacing, y }];
  const step = Math.round(clamp(frame, 0, 48, 0));
  const weight = Math.max(0, Math.min(1, (40 - step) / 28));
  const weights = points.map((_, i) => i === selection ? weight : 1);
  const full = fitLine(points, [1,1,1]);
  const current = fitLine(points, weights);
  const selected = points[selection];
  const ordinary = selected.y - prediction(full, selected.x);
  const leverage = 1/3 + (selected.x - full.mx) ** 2 / full.spread;
  const residual = selected.y - prediction(current, selected.x);
  const deleted = weight === 0 ? residual : null;
  const checks = deleted === null ? [] : [{
    label: '留一重拟合与杠杆修正一致', actual: deleted, expected: ordinary / (1 - leverage),
    pass: Math.abs(deleted - ordinary / (1 - leverage)) < 1e-9,
  }];
  const explanation = step < 12 ? '三条观测都参与拟合。比较被选中点的实际值和直线上同一位置的预测。'
    : weight > 0 ? '被选中点的权重正在下降。每一帧都用当前权重重新求解直线。'
    : '该点已完全退出拟合。余下两点确定直线，竖向差值就是它的留一残差。';
  return { step, totalSteps: 48, points, selection, weight, full, current, ordinary, leverage, residual, deleted, checks, explanation };
}

function plot(_parameters, result) {
  const { points, selection, full, current, weight } = result;
  const held = points[selection], maxX = points[2].x;
  // Fix the vertical domain across playback by including both endpoint fits.
  const final = fitLine(points, points.map((_,i) => i === selection ? 0 : 1));
  const ends = [0, maxX].flatMap(x => [prediction(full,x), prediction(final,x)]);
  const minY = Math.min(0, ...ends), maxY = Math.max(...points.map(p => p.y), ...ends) + 0.5;
  const X = x => 362 + 358*x/maxX, Y = y => 362 - 268*(y-minY)/(maxY-minY);
  const line = (x1,y1,x2,y2,style) => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+style+'/>';
  const fit = (f, style) => line(X(0),Y(prediction(f,0)),X(maxX),Y(prediction(f,maxX)),style);
  let drawing = benchText(350,52,'等待时间 / min','font-size="21" font-weight="600"');
  for(let i=0;i<=3;i++){
    const tick=minY+(maxY-minY)*i/3;
    drawing += line(356,Y(tick),739,Y(tick),'stroke="#d4ddd8"') + benchText(347,Y(tick)+6,fmt(tick).replace(/(\.\d).*/, '$1'),'text-anchor="end" font-size="16"');
  }
  drawing += line(355,362,742,362,'stroke="#74817a"') + line(357,83,357,362,'stroke="#74817a"');
  drawing += fit(full,'stroke="#698c88" stroke-width="3" stroke-dasharray="8 5"');
  drawing += fit(current,'stroke="#16746b" stroke-width="4"');
  const hx=X(held.x), hy=Y(held.y), py=Y(prediction(current,held.x));
  drawing += line(hx,hy,hx,py,'stroke="#ab5c3d" stroke-width="4"') + line(hx-7,py,hx+7,py,'stroke="#ab5c3d" stroke-width="3"');
  for (const [i,p] of points.entries()){
    const x=X(p.x),y=Y(p.y);
    drawing += '<circle cx="'+x+'" cy="'+y+'" r="'+(i===selection?8:6)+'" fill="'+(i===selection?'#a55535':'#16746b')+'" stroke="white" stroke-width="2"/>'
      + benchText(x,386,fmt(p.x),'text-anchor="middle" font-size="17"');
  }
  drawing += benchText(738,411,'负载 x','text-anchor="end" font-size="17"')
    + line(360,437,384,437,'stroke="#698c88" stroke-width="3" stroke-dasharray="5 3"')+benchText(389,443,'全样本','font-size="17"')
    + line(480,437,504,437,'stroke="#16746b" stroke-width="4"')+benchText(509,443,weight===0?'留一拟合':'当前拟合','font-size="17"')
    + benchText(753,443,'权重 '+fmt(weight),'text-anchor="end" font-size="17"');
  return benchScene('deletedResidual',{label: '留出第'+(selection+1)+'点，当前权重'+fmt(weight)+'，实际减预测为'+fmt(result.residual)+'分钟',
    kicker: weight===0?'留一残差':'当前残差', value:fmt(result.residual),unit:'min',detail:'第 '+(selection+1)+' 个观测',drawing});
}
export const models = { deletedResidual };
export const visuals = { deletedResidual: plot };
