const networkNodes = {
  s: [60, 116], a: [217, 53], b: [217, 177], c: [399, 53], d: [399, 177], t: [566, 116],
};
const ticksPerPath = 18;

export const mathCsDefinitions = {
  augmentingPaths: {
    subject: 'math',
    label: '增广路与最大流',
    intro: '沿通道发送流量，比较正向加流与反向撤回，最后找出限制吞吐的割。',
    courseId: 'math-network-flow',
    chapterId: 'math-network-flow-augmenting-paths',
    instrument: true,
    frameInterval: 62,
    fields: [['crossCapacity', '交叉边 a→c 容量', 1, 5, 1, 3, ''], ['exitCapacity', '出口 d→t 容量', 2, 7, 1, 5, '']],
    select: ['strategy', '选路方式', [['shortest', '广度优先'], ['cross-first', '先走交叉边']], 'cross-first'],
    presets: [['观察反向撤回', { strategy: 'cross-first', crossCapacity: 3, exitCapacity: 5 }], ['降低出口容量', { strategy: 'shortest', crossCapacity: 3, exitCapacity: 2 }], ['同容量按最短路', { strategy:'shortest', crossCapacity:3, exitCapacity:5 }]],
    metrics: [['value', '当前总流量'], ['cutCapacity', '最小割容量'], ['augmentations', '已完成增广']],
    formula: 'Δ=min(沿路剩余容量)。沿正向剩余弧增加原流量，沿反向剩余弧减少原流量。',
    assumption: '六节点有向网络，整数容量，从零流开始。先走交叉边时第一条路固定为 s→a→c→t；之后在剩余网络中按边数最少选择。亮点表示路径扫描进度，一个完整增广结束后各边同时更新，图上的流量始终守恒。最小割在增广结束后显示。',
    guide: '先运行交叉边方式直到出现虚线反向弧。检查 a→c 流量如何减少，切换为广度优先并确认终值是否相同。',
  },
  imageConvolution: {
    subject: 'cs',
    label: '卷积窗口与像素',
    intro: '沿图像逐个移动窗口，检查输入像素、核权重和有符号输出。',
    courseId: 'cs-image-processing',
    chapterId: 'cs-image-processing-convolution-window',
    instrument: true,
    frameInterval: 132,
    fields: [
      ['contrast', '两区域亮度差', 0, 180, 10, 100, ''],
      ['noise', '样本扰动幅度', 0, 40, 5, 10, ''],
    ],
    select: ['kernel', '使用的卷积核', [['sobel', 'Sobel 横向梯度'], ['smooth', '均值平滑'], ['sharpen', '锐化']], 'sobel'],
    presets: [['有噪声的边缘', { kernel: 'sobel', contrast: 100, noise: 20 }], ['平坦区均值', { kernel: 'smooth', contrast: 0, noise: 0 }], ['同图换用平滑', { kernel:'smooth', contrast:100, noise:20 }]],
    metrics: [['side', '输入边长', '像素'], ['kernelSize', '卷积核边长'], ['current', '当前输出值']],
    formula: 'G[r,c]=∑ᵢ∑ⱼK[i,j]·I[r−i,c−j]。均值核将乘积和再除以 9。',
    assumption: '7×7 合成灰度样本，越界读取最近合法像素。图右显示旋转 180° 后用于相乘的实际权重。按从上到下、每行从左到右扫描，输出独立保存，未计算位置用横线表示。负梯度与超范围值按原运算输出，不提前裁剪。',
    guide: '先跟随窗口横跨亮度边界，比较暗区和边界处输出。再将扰动设为 0 且亮度差设为 0，预测边缘核和均值核各读到什么。',
  },
};

function rounded(value, minimum, maximum, fallback) {
  return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, Math.round(value))) : fallback;
}

function residualSearch(edges, flows) {
  const discovered = new Map([['s', null]]);
  const queue = ['s'];
  for (const node of queue) {
    edges.forEach(({ from, to, capacity }, index) => {
      let next = null;
      let direction = 0;
      if (from === node && flows[index] < capacity) {
        next = to;
        direction = 1;
      } else if (to === node && flows[index] > 0) {
        next = from;
        direction = -1;
      }
      if (next && !discovered.has(next)) {
        queue.push(next);
        discovered.set(next, { edge: index, direction, from: node, to: next });
      }
    });
  }
  const path = [];
  for (let arc = discovered.get('t'); arc; arc = discovered.get(arc.from)) path.unshift(arc);
  return { path, reachable: [...discovered.keys()] };
}

function augmentingPaths(parameters = {}, frame = 0) {
  const crossCapacity = rounded(parameters.crossCapacity, 1, 5, 3);
  const exitCapacity = rounded(parameters.exitCapacity, 2, 7, 5);
  const useCross = parameters.strategy !== 'shortest';
  const edges = [
    ['s','a',5], ['s','b',4], ['a','d',5], ['a','c',crossCapacity],
    ['b','c',4], ['c','t',4], ['d','t',exitCapacity],
  ].map(([from, to, capacity]) => ({ from, to, capacity }));
  const states = [{ flows: edges.map(() => 0), value: 0 }];
  let search = residualSearch(edges, states[0].flows);
  while (search.path.length) {
    const current = states.at(-1);
    const path = useCross && states.length === 1 ? [0, 3, 5].map(edge => ({
      edge, direction: 1, from: edges[edge].from, to: edges[edge].to,
    })) : search.path;
    const amount = Math.min(...path.map(({ edge, direction }) =>
      direction === 1 ? edges[edge].capacity - current.flows[edge] : current.flows[edge]));
    const flows = [...current.flows];
    path.forEach(({ edge, direction }) => { flows[edge] += direction * amount; });
    states.push({ flows, value: current.value + amount, path, amount });
    search = residualSearch(edges, flows);
  }

  const totalSteps = ticksPerPath * (states.length - 1);
  const step = rounded(frame, 0, totalSteps, 0);
  const augmentations = Math.floor(step / ticksPerPath);
  const finished = step === totalSteps;
  const progress = (step % ticksPerPath) / ticksPerPath;
  const current = states[augmentations];
  const upcoming = states[augmentations + 1];
  const cutCapacity = finished ? edges.reduce((sum, edge) => sum
    + (search.reachable.includes(edge.from) && !search.reachable.includes(edge.to) ? edge.capacity : 0), 0) : null;
  return { step, totalSteps, edges, augmentations, finished, progress, cutCapacity, side: finished ? search.reachable : [],
    flows: current.flows, value: current.value, history: states.slice(0, augmentations + 1).map(({ path, value, amount }) =>
      ({ value, path: path ? [path[0].from, ...path.map(arc => arc.to)].join('→') : '初始', amount: amount ?? 0 })),
    path: upcoming?.path ?? [], amount: upcoming?.amount ?? 0 };
}

const kernels = {
  sobel: { weights: [[1,0,-1],[2,0,-2],[1,0,-1]], denominator: 1 },
  smooth: { weights: [[1,1,1],[1,1,1],[1,1,1]], denominator: 9 },
  sharpen: { weights: [[0,-1,0],[-1,5,-1],[0,-1,0]], denominator: 1 },
};
const imageSide = 7;

function imageConvolution(parameters = {}, frame = 0) {
  const contrast = rounded(parameters.contrast, 0, 180, 100);
  const noise = rounded(parameters.noise, 0, 40, 10);
  const kernel = Object.hasOwn(kernels, parameters.kernel) ? kernels[parameters.kernel] : kernels.sobel;
  const weights = kernel.weights.map(row => [...row].reverse()).reverse();
  const side = imageSide;
  const totalSteps = side * side - 1;
  const step = rounded(frame, 0, totalSteps, 0);
  const clamp = value => Math.min(side - 1, Math.max(0, value));
  const input = Array.from({ length: side }, (_, row) => Array.from({ length: side }, (_, col) => {
    const tone = 32 + (col >= 3 ? contrast : 0);
    const variation = (((row * 13 + col * 7 + row * col * 3) % 11) - 5) / 5;
    return rounded(tone + noise * variation, 0, 255, tone);
  }));
  const windowAt = (row, col) => [-1, 0, 1].map(dr => [-1, 0, 1].map(dc => input[clamp(row + dr)][clamp(col + dc)]));
  const multiply = window => window.map((row, y) => row.map((value, x) => value * weights[y][x]));
  const sum = products => products.flat().reduce((total, value) => total + value, 0);
  const output = input.map((row, y) => row.map((_, x) => y * side + x <= step ? sum(multiply(windowAt(y, x))) / kernel.denominator : null));
  const row = Math.floor(step / side), col = step % side;
  const neighborhood = windowAt(row, col);
  const products = multiply(neighborhood);
  return { side, totalSteps, step, row, col, input, output, weights, neighborhood, products,
    total: sum(products), denominator: kernel.denominator, kernelSize: weights.length, current: output[row][col] };
}

export const mathCsModels = { augmentingPaths, imageConvolution };

let instance = 0;
const esc = value => String(value).replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
const fmt = value => Number(value.toFixed(2)).toString();
const centered = 'text-anchor="middle" dominant-baseline="middle"';
const text = (x,y,value,fill='#173c34',size=14,attributes='') =>
  '<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+size+'" '+attributes+'>'+esc(value)+'</text>';
const line = (x,y,endX,endY,stroke,width=1,attributes='') =>
  '<line x1="'+x+'" y1="'+y+'" x2="'+endX+'" y2="'+endY+'" stroke="'+stroke+'" stroke-width="'+width+'" '+attributes+'/>';

const edgeLabelOffsets = [[-8,-11],[-7,15],[12,-12],[0,-12],[3,13],[8,-12],[7,15]];
function segment(from, to, inset=21) {
  const [ax, ay] = networkNodes[from], [bx, by] = networkNodes[to];
  const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
  return { x: ax + inset * dx / length, y: ay + inset * dy / length,
    endX: bx - (inset + 3) * dx / length, endY: by - (inset + 3) * dy / length };
}

function networkVisual(_parameters, result) {
  const { edges, flows, side, history, path, progress, finished } = result;
  const id = 'flow-' + ++instance;
  const ink = '#234839', accent = '#327356', gold = '#bd671e';
  const directions = path.map(arc => arc.direction);
  const arrow = name => 'marker-end="url(#'+id+'-'+name+')"';
  const selected = Object.fromEntries(path.map(arc => [arc.edge, arc.direction]));
  const cut = edge => finished && side.includes(edge.from) && !side.includes(edge.to);
  const networkLines = edges.map((edge, index) => {
    const { x,y,endX,endY } = segment(edge.from,edge.to);
    const [offsetX,offsetY] = edgeLabelOffsets[index];
    const labelX = (x+endX)/2+offsetX, labelY = (y+endY)/2+offsetY;
    const active = selected[index] === 1;
    const stroke = active ? gold : cut(edge) ? '#a84b29' : flows[index] > 0 ? accent : '#69876b';
    return line(x,y,endX,endY,stroke,active ? 4.5 : cut(edge) ? 3.5 : 2.5,arrow(active ? 'gold' : cut(edge) ? 'cut' : 'arrow'))
      + '<rect x="'+(labelX-15)+'" y="'+(labelY-9)+'" width="30" height="18" rx="4" fill="#f7f7e8"/>'
      + text(labelX,labelY,flows[index]+'/'+edge.capacity,ink,13,centered+' font-weight="650"');
  }).join('');
  const highlights = path.map((arc, index) => {
    const { x,y,endX,endY } = segment(arc.from,arc.to);
    const reverse = arc.direction === -1;
    const height = reverse ? -31 : 0;
    const midX = (x+endX)/2, midY = (y+endY)/2+height;
    const pathShape = reverse ? '<path d="M'+x+' '+y+'Q'+midX+' '+midY+' '+endX+' '+endY+'" fill="none" stroke="#a24728" stroke-width="4" stroke-dasharray="7 5" '+arrow('cut')+'/>' : '';
    const part = Math.min(1,Math.max(0,progress * path.length - index));
    const beads = part > 0 ? Array.from({ length: 8 }, (_, bead) => {
      const t = part * (1 - bead / 10), opposite = 1 - t;
      const cx = opposite ** 2 * x + 2 * opposite * t * midX + t ** 2 * endX;
      const cy = opposite ** 2 * y + 2 * opposite * t * midY + t ** 2 * endY;
      return '<circle cx="'+fmt(cx)+'" cy="'+fmt(cy)+'" r="'+(bead === 0 ? 5.8 : 3.1)+'" opacity="'+(1-bead*0.08)+'" fill="url(#'+id+'-bead)"/>';
    }).join('') : '';
    return pathShape + beads;
  }).join('');
  const nodes = Object.entries(networkNodes).map(([key,[x,y]]) =>
    '<ellipse cx="'+x+'" cy="'+(y+20)+'" rx="21" ry="7" fill="#213d31" opacity=".18"/>'
    + '<circle cx="'+x+'" cy="'+y+'" r="21" fill="url(#'+id+'-'+(side.includes(key) || !finished ? 'node' : 'neutral')+')" stroke="#567861" stroke-width="1.5"/>'
    + '<circle cx="'+x+'" cy="'+y+'" r="18" fill="none" stroke="#e6f2d8" stroke-opacity=".72"/>'
    + text(x,y+1,key,side.includes(key) || !finished ? '#fffef3' : '#18392e',22,centered+' font-weight="700"')).join('');
  const route = path.length ? [path[0].from,...path.map(arc => arc.to)].join(' → ') : '';
  const status = finished ? '增广完成，浅色点在汇侧，红边跨割'
    : directions.includes(-1) ? '当前路线 '+route+' · 虚线表示撤回 · Δ='+result.amount
    : '当前路线 '+route+' · 瓶颈 Δ='+result.amount;
  const visibleHistory = history.slice(-4);
  const table = ['增广路','增量','总流量'].map((label,i) => text(36,262+i*24,label,'#275340',13,'font-weight="650"')).join('')
    + visibleHistory.map(({ path: previousPath,amount,value },index) => {
      const x = 146 + 80 * index;
      return line(x-39,247,x-39,322,'#bbceba')
        + text(x,261,previousPath,ink,12,centered + (previousPath.length > 7 ? ' textLength="68" lengthAdjust="spacingAndGlyphs"' : ''))
        + text(x,286,amount,ink,14,centered)
        + text(x,311,value,ink,14,centered+' font-weight="700"');
    }).join('');
  const chartX = index => 455 + 140 * index / Math.max(1,result.totalSteps/ticksPerPath);
  const chartY = value => 328 - 70 * value / 9;
  const chartPoints = history.map(({ value },index) => chartX(index)+','+chartY(value));
  const chart = line(455,257,455,328,'#8ba78e') + line(455,328,606,328,'#8ba78e')
    + text(458,251,'总流量',ink,12)
    + '<polygon points="'+('455,328 '+chartPoints.join(' ')+' '+chartX(history.length-1)+',328')+'" fill="#ace0b0" opacity=".6"/>'
    + '<polyline points="'+chartPoints.join(' ')+'" fill="none" stroke="'+accent+'" stroke-width="2.4"/>'
    + history.map(({value},index) => '<circle cx="'+chartX(index)+'" cy="'+chartY(value)+'" r="3.6" fill="'+accent+'"/>').join('');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 350" role="img" aria-label="'+esc(status+'，累计流量 '+result.value)+'">'
    + '<defs><linearGradient id="'+id+'-paper" x2="1" y2="1"><stop stop-color="#eef2df"/><stop offset="1" stop-color="#d7e5ce"/></linearGradient>'
    + '<pattern id="'+id+'-grid" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M17 0H0V17" fill="none" stroke="#719679" opacity=".15"/></pattern>'
    + '<radialGradient id="'+id+'-node" cx=".31" cy=".25" r=".79"><stop stop-color="#aad3a0"/><stop offset=".55" stop-color="#467f55"/><stop offset="1" stop-color="#163b2d"/></radialGradient>'
    + '<radialGradient id="'+id+'-neutral" cx=".28" cy=".24" r=".79"><stop stop-color="#f2f4e5"/><stop offset="1" stop-color="#729078"/></radialGradient>'
    + '<radialGradient id="'+id+'-bead" cx=".25" cy=".25" r=".75"><stop stop-color="#fff1a3"/><stop offset=".55" stop-color="#f4a247"/><stop offset="1" stop-color="#aa4c16"/></radialGradient>'
    + [['arrow','#69876b'],['gold',gold],['cut','#a24728']].map(([name,color]) =>
      '<marker id="'+id+'-'+name+'" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8Z" fill="'+color+'"/></marker>').join('')
    + '</defs><rect width="640" height="350" rx="12" fill="url(#'+id+'-paper)"/>'
    + '<rect x="14" y="12" width="612" height="220" rx="8" fill="url(#'+id+'-grid)"/>'
    + networkLines+highlights+nodes+text(26,226,status,ink,15,'font-weight="650"')
    + line(27,239,613,239,'#adc3ac')+table+chart+'</svg>';
}

const imageCell = 24, imageTop = 62, leftStart = 33, rightStart = 239;
const drawCell = (x,y,fill,stroke,value,ink,fontSize=12) => '<rect x="'+x+'" y="'+y+'" width="'+imageCell+'" height="'+imageCell+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1"/>'
  + text(x+imageCell/2,y+imageCell/2+0.5,value,ink,fontSize,centered+' font-weight="650"');
const imageTone = value => 'rgb('+[value,value,value].join(',')+')';

function convolutionVisual(_parameters, result) {
  const id = 'convolution-' + ++instance;
  const { input, output, row:r, col:c, weights, neighborhood, denominator } = result;
  const blue = '#234d6e', gray = '#385d6e', gold = '#a25b1e', axis = '#8daab7';
  const inputGrid = input.flatMap((row,y) => row.map((value,x) => {
    const inside = Math.abs(y-r) <= 1 && Math.abs(x-c) <= 1;
    return drawCell(leftStart+x*imageCell,imageTop+y*imageCell,inside ? '#bedafb' : imageTone(145 + Math.round(value/255*100)),
      inside ? '#659ac1' : axis,value,'#19374b');
  })).join('');
  const outputGrid = output.flatMap((row,y) => row.map((value,x) => {
    const current = y === r && x === c;
    const fill = current ? '#f6d58d' : value === null ? '#e8eef0' : value < 0 ? '#dce8f2' : '#eef4f0';
    return drawCell(rightStart+x*imageCell,imageTop+y*imageCell,fill,current ? gold : axis,value === null ? '—' : fmt(value),
      current ? '#6c4418' : value === null ? '#617680' : blue,value !== null && Math.abs(value)>99 && value%1!==0 ? 9 : 12);
  })).join('');
  const weightsGrid = weights.flatMap((row,y) => row.map((value,x) => drawCell(
    478+x*imageCell,imageTop+28+y*imageCell,'url(#'+id+'-tile)',axis,value,blue
  ))).join('');
  const firstX = Math.max(0,c-1), firstY = Math.max(0,r-1);
  const w = Math.min(6,c+1) - firstX + 1, h = Math.min(6,r+1) - firstY + 1;
  const focus = '<rect x="'+(leftStart+firstX*imageCell)+'" y="'+(imageTop+firstY*imageCell)+'" width="'+(w*imageCell)+'" height="'+(h*imageCell)+'" fill="none" stroke="#346eaa" stroke-width="3"/>'
    + '<rect x="'+(rightStart+c*imageCell)+'" y="'+(imageTop+r*imageCell)+'" width="'+imageCell+'" height="'+imageCell+'" fill="none" stroke="'+gold+'" stroke-width="2.5"/>';
  const terms = neighborhood.map((value,y) => value.map((sample,x) => sample+'×'+(weights[y][x] < 0 ? '('+weights[y][x]+')' : weights[y][x])).join(' + '));
  const formula = terms.map((term,i) => text(51,286+i*19,term,gray,13)).join('');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 350" role="img" aria-label="'+esc('第 '+(r+1)+' 行第 '+(c+1)+' 列，输出 '+fmt(result.current)+'，已完成 '+(result.step+1)+' 个像素')+'">'
    + '<defs><linearGradient id="'+id+'-paper" y2="1" x2="1"><stop stop-color="#f0f6fa"/><stop offset="1" stop-color="#dae7eb"/></linearGradient>'
    + '<linearGradient id="'+id+'-tile" y2="1" x2="0"><stop stop-color="#fbfbfa"/><stop offset="1" stop-color="#d3e3ed"/></linearGradient>'
    + '<filter id="'+id+'-shadow" x="-10%" y="-10%" width="130%" height="135%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#28566b" flood-opacity=".3"/></filter></defs>'
    + '<rect width="640" height="350" rx="12" fill="url(#'+id+'-paper)"/>'
    + text(117,35,'输入像素（7×7）',blue,17,centered+' font-weight="700"')
    + text(323,35,'输出像素（7×7）',blue,17,centered+' font-weight="700"')
    + text(514,67,'参与相乘的核',blue,15,centered+' font-weight="700"')
    + '<g filter="url(#'+id+'-shadow)">'+inputGrid+outputGrid+weightsGrid+'</g>'+focus
    + text(514,184,'除数 '+denominator,gray,14,centered)
    + text(514,210,'复制边缘',gray,14,centered)
    + line(35,249,605,249,'#aac2ca')
    + text(36,268,'第 '+(r+1)+' 行 · 第 '+(c+1)+' 列',blue,14,'font-weight="700"')+formula
    + text(435,298,'乘积和 '+result.total,gray,15)
    + text(435,321,'输出 '+fmt(result.current),gold,21,'font-weight="700"')
    + '</svg>';
}

export const mathCsVisuals = { augmentingPaths: networkVisual, imageConvolution: convolutionVisual };
