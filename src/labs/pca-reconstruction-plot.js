const viewport = { left: 64, top: 47, right: 516, bottom: 365 };
const width = viewport.right - viewport.left;
const height = viewport.bottom - viewport.top;
const paper = '#07232e';
const bright = '#fff2dc';
const cyan = '#43ead9';
const green = '#5affaa';
const gold = '#ffc54b';
const stageNames = ['原始', '中心化', '求主轴', '投影', '重建'];
let plotSerial = 0;

const pixel = value => Number(value.toFixed(4));
const number = value => String(Number(value.toFixed(2))).replace('-', '−');
const coordinates = ([x, y]) => '(' + number(x) + ', ' + number(y) + ')';
const subtract = (point, mean) => [point[0] - mean[0], point[1] - mean[1]];

function viewportFor(points) {
  const columns = points.map(([x]) => x);
  const rows = points.map(([, y]) => y);
  const left = Math.min(...columns);
  const right = Math.max(...columns);
  const bottom = Math.min(...rows);
  const top = Math.max(...rows);
  const midX = (left + right) / 2;
  const midY = (top + bottom) / 2;
  const unit = Math.min(width / Math.max(6.6, (right - left) * 1.24),
    height / Math.max(5.35, (top - bottom) * 1.30));
  const xHalf = width / (2 * unit);
  const yHalf = height / (2 * unit);
  return {
    x: value => pixel(viewport.left + width / 2 + (value - midX) * unit),
    y: value => pixel(viewport.top + height / 2 - (value - midY) * unit),
    lowX: midX - xHalf, highX: midX + xHalf, lowY: midY - yHalf, highY: midY + yHalf,
    unit,
  };
}

function gridSvg(frame) {
  const target = Math.max(frame.highX - frame.lowX, frame.highY - frame.lowY) / 8;
  const magnitude = Math.pow(10, Math.floor(Math.log10(target)));
  const step = magnitude * [1, 2, 5, 10].find(value => value * magnitude >= target);
  const ticks = (low, high) => {
    const first = Math.ceil(low / step);
    const last = Math.floor(high / step);
    return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step);
  };
  const { left, right, top, bottom } = viewport;
  const xAxis = ticks(frame.lowX, frame.highX).map(value => {
    const x = frame.x(value);
    return '<path d="M'+x+' '+top+'V'+bottom+'" stroke="#246071"/>'
      + '<path d="M'+x+' '+bottom+'v7" stroke="'+bright+'"/>'
      + '<text x="'+x+'" y="'+(bottom+28)+'" text-anchor="middle">'+number(value)+'</text>';
  }).join('');
  const yAxis = ticks(frame.lowY, frame.highY).map(value => {
    const y = frame.y(value);
    return '<path d="M'+left+' '+y+'H'+right+'" stroke="#246071"/>'
      + '<path d="M'+(left-7)+' '+y+'h7" stroke="'+bright+'"/>'
      + '<text x="'+(left-14)+'" y="'+(y+7)+'" text-anchor="end">'+number(value)+'</text>';
  }).join('');
  const edge = 'M'+left+' '+(top-9)+'V'+bottom+'H'+(right+9);
  return '<g class="pca-plot-grid" fill="'+bright+'" font-size="22" aria-hidden="true">'+xAxis+yAxis
    + '<path d="'+edge+'" fill="none" stroke="'+bright+'" stroke-width="2"/>'
    + '<text x="'+(right+13)+'" y="'+(bottom+7)+'" font-style="italic">x</text>'
    + '<text x="'+(left-11)+'" y="'+(top-12)+'" font-style="italic">y</text></g>';
}

function axisSvg(frame, [x, y], index, kept, id) {
  const reach = (vx, vy) => Math.min(
    vx > 0 ? frame.highX / vx : vx < 0 ? frame.lowX / vx : Infinity,
    vy > 0 ? frame.highY / vy : vy < 0 ? frame.lowY / vy : Infinity);
  const from = -reach(-x, -y);
  const to = reach(x, y) - 9 / frame.unit;
  const color = index === 0 ? green : gold;
  const arrow = id + '-axis-' + index;
  return '<g class="pca-plot-axis pca-plot-axis-'+(index+1)+'" data-pca-axis="'+(index+1)+'">'
    + '<title>第 '+(index+1)+' 主轴'+(kept?'，保留':'，舍去')+'</title>'
    + '<defs><marker id="'+arrow+'" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse">'
    + '<path d="M0 0L8 4L0 8Z" fill="'+color+'"/></marker></defs>'
    + '<line x1="'+frame.x(x*from)+'" y1="'+frame.y(y*from)+'" x2="'+frame.x(x*to)+'" y2="'+frame.y(y*to)
    + '" stroke="'+color+'" stroke-width="'+(index===0?3.4:2.7)+'" marker-end="url(#'+arrow+')"'
    + (kept?'':' stroke-dasharray="8 7"')+'/></g>';
}

function placement(frame, [x, y]) {
  const px = frame.x(x);
  const py = frame.y(y);
  return ' data-pca-x="'+px+'" data-pca-y="'+py+'" transform="translate('+px+' '+py+')"';
}

function sampleMark(sample, index, frame, centered) {
  const point = centered ? sample.centered : sample.point;
  return '<g class="pca-plot-sample" data-pca-point="'+index+'"'+placement(frame, point)+'>'
    + '<title>训练点 '+(index+1)+' '+coordinates(point)+'</title>'
    + '<circle r="7.5" fill="'+cyan+'" stroke="#b6fff5" stroke-width="1.6"/></g>';
}

function traceLine(from, to, frame, color, width, attrs) {
  return '<line x1="'+frame.x(from[0])+'" y1="'+frame.y(from[1])+'" x2="'+frame.x(to[0])+'" y2="'+frame.y(to[1])
    +'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="3 6" stroke-linecap="round" '+attrs+'/>';
}

function pointLabels(frame, candidates) {
  const occupied = [];
  return candidates.map(({ point: [x, y], label, color }) => {
    const px = frame.x(x);
    const py = frame.y(y);
    const span = [...label].reduce((sum, char) => sum + (char.codePointAt(0)>0x3000 ? 21 : 12), 0);
    const positions = [[px+13,py-11,'start',px+13], [px-13,py-11,'end',px-13-span],
      [px+13,py+23,'start',px+13], [px-13,py+23,'end',px-13-span],
      [px,py-17,'middle',px-span/2], [px,py+26,'middle',px-span/2]];
    for (const [left, base, anchor, boxX] of positions) {
      const top = base - 18;
      const right = boxX + span;
      const bottom = base + 4;
      if (boxX < viewport.left || right > viewport.right || top < viewport.top || bottom > viewport.bottom) continue;
      if (occupied.some(box => right + 3 > box.left && boxX - 3 < box.right && bottom + 3 > box.top && top - 3 < box.bottom)) continue;
      occupied.push({ left: boxX, right, top, bottom });
      return '<text x="'+left+'" y="'+base+'" text-anchor="'+anchor+'" fill="'+color+'">'+label+'</text>';
    }
    return '';
  }).join('');
}

function trainingLabels(training, centered) {
  const labels = new Map();
  for (const sample of training) {
    const point = centered ? sample.centered : sample.point;
    const key = point.join(',');
    const group = labels.get(key);
    if (group) group.count++;
    else labels.set(key, { point, count: 1 });
  }
  if (labels.size > 5) return [];
  return [...labels.values()].map(({ point, count }) => ({
    point, count, label: coordinates(point)+(count>1?' ×'+count:''), color: bright,
  }));
}

export function pcaPlot(input, result, step) {
  if (!input || !result || !Number.isInteger(step) || step < 0 || step >= stageNames.length) return '';
  const id = 'pca-plot-' + (++plotSerial);
  const centered = step >= 1;
  const showAxes = step >= 2;
  const showProjection = step >= 3;
  const showResidual = step === 4;
  const { training, probe, mean, axes } = result;
  const probePoint = centered ? probe.centered : probe.point;
  const projectedProbe = subtract(probe.reconstructed, mean);
  const all = [...training, probe];
  const points = centered
    ? [...all.map(sample => sample.centered), ...all.map(sample => subtract(sample.reconstructed, mean))]
    : all.map(sample => sample.point);
  const frame = viewportFor([[0, 0], ...points]);
  const distinct = probe.squaredError > 1e-18;
  const title = '主成分投影与重建 · ' + stageNames[step];
  const equalVariance = result.eigenvalues[0] === result.eigenvalues[1] ? '两轴方差相同，按约定取横轴为第一主轴。' : '';
  const description = [
    training.length+' 个青色训练点和一个紫色探针，探针不参与拟合。',
    '用训练均值 '+coordinates(mean)+' 中心化样本，均值位于坐标原点。',
    '从共同原点画出两条主轴。'+(input.components===1?'第二主轴虚线表示舍去。':'两条实线主轴都保留。')+equalVariance,
    '探针投影到保留的主轴，空心圆所在的中心化坐标为 '+coordinates(projectedProbe)+'。',
    '探针重建点的中心化坐标为 '+coordinates(projectedProbe)
      + '。'+(distinct?'虚线连接探针与重建点，残差长度为 '+number(Math.sqrt(probe.squaredError))+'。':'探针与重建点重合，残差为 0。'),
  ][step];
  const lines = showAxes ? axes.map((axis, index) => axisSvg(frame, axis, index, index<input.components, id)).join('') : '';
  const projection = showProjection ? training.map(sample => {
    if (sample.squaredError <= 1e-18) return '';
    const point = subtract(sample.reconstructed, mean);
    return traceLine(sample.centered, point, frame, '#44a99e', 1.8, 'opacity=".65"')
      + '<circle cx="'+frame.x(point[0])+'" cy="'+frame.y(point[1])+'" r="4" fill="'+paper+'" stroke="#71cbbe" stroke-width="1.9"/>';
  }).join('') : '';
  const residual = showProjection && distinct ? traceLine(probePoint, projectedProbe, frame,
    showResidual ? bright : '#eac1fa', showResidual ? 3 : 2.2,
    showResidual ? 'data-pca-residual=""' : 'class="pca-plot-projection"') : '';
  const meanMark = step === 1
    ? '<g class="pca-plot-mean" data-pca-mean=""'+placement(frame, [0, 0])+'><title>训练均值移动到 (0, 0)</title>'
      + '<path d="M-6 0H6M0 -6V6" stroke="'+bright+'" stroke-width="2.2"/></g>' : '';
  const samples = training.map((sample, index) => sampleMark(sample, index, frame, centered)).join('');
  const probeDiamond = '<g class="pca-plot-probe" data-pca-point="probe"'+placement(frame, probePoint)+'>'
    + '<title>未参与拟合的探针 '+coordinates(probePoint)+'</title>'
    + '<path d="M0 -10L10 0L0 10L-10 0Z" fill="#d775e9" stroke="'+gold+'" stroke-width="3.1"/></g>';
  const reconstructed = showProjection ? '<g class="pca-plot-reconstructed" data-pca-reconstruction=""'+placement(frame, projectedProbe)+'>'
    + '<title>'+(showResidual?'重建点':'投影点')+'，中心化坐标 '+coordinates(projectedProbe)+'</title>'
    + '<circle r="'+(distinct?10:15)+'" fill="none" stroke="'+gold+'" stroke-width="3.4"/></g>' : '';
  const labels = [{ point: probePoint, label: coordinates(probePoint), color: bright }];
  if (showProjection && distinct) labels.push({ point: projectedProbe, label: coordinates(projectedProbe), color: gold });
  if (step === 1) labels.push({ point: [0, 0], label: '均值 (0, 0)', color: bright });
  if (showResidual && distinct) {
    const midpoint = probePoint.map((value, index) => (value + projectedProbe[index]) / 2);
    labels.push({ point: midpoint, label: '残差 '+number(Math.sqrt(probe.squaredError)), color: bright });
  }
  labels.push(...trainingLabels(training, centered).filter(({ point, count }) =>
    count > 1 || !showProjection || Math.hypot(point[0]-projectedProbe[0], point[1]-projectedProbe[1]) > 1e-9));
  return '<svg class="pca-plot" data-pca-plot="" data-pca-stage="'+step+'" viewBox="0 0 560 415" xmlns="http://www.w3.org/2000/svg" role="img"'
    + ' aria-labelledby="'+id+'-title" aria-describedby="'+id+'-description">'
    + '<title id="'+id+'-title">'+title+'</title><desc id="'+id+'-description">'+description+'</desc>'
    + '<rect width="560" height="415" rx="12" fill="'+paper+'"/>'
    + '<text x="'+(viewport.left+13)+'" y="29" fill="'+bright+'" font-size="23" font-weight="700">'
    + (centered?'中心化坐标':'原始坐标')+'</text>'+gridSvg(frame)+lines+projection+residual+meanMark
    + samples+probeDiamond+reconstructed+'<g class="pca-plot-labels" fill="'+bright+'" font-size="21" font-weight="600"'
    + ' stroke="'+paper+'" stroke-width="4" stroke-linejoin="round" paint-order="stroke" aria-hidden="true">'
    + pointLabels(frame, labels)+'</g></svg>';
}
