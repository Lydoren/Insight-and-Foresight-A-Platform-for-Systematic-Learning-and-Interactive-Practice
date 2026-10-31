/** Deterministic teaching models. Units and assumptions are exposed in the UI. */
function finite(value, name, min = -Infinity, max = Infinity) {
  if (!Number.isFinite(value) || value < min || value > max) throw new RangeError(`${name}超出有效范围`);
  return value;
}
function integer(value, name, min, max) { finite(value, name, min, max); if (!Number.isInteger(value)) throw new RangeError(`${name}必须为整数`); return value; }
export function integral({ upper = 2, count = 8, method = 'left' } = {}) {
  finite(upper, '积分上界', .1, 10); integer(count, '分割数', 1, 1000);
  if (!['left', 'middle', 'right'].includes(method)) throw new RangeError('未知取样方法');
  const width = upper / count, offset = { left: 0, middle: .5, right: 1 }[method];
  const rectangles = Array.from({ length: count }, (_, i) => ({ x: i * width, width, height: ((i + offset) * width) ** 2 }));
  const approximate = rectangles.reduce((sum, r) => sum + r.width * r.height, 0), exact = upper ** 3 / 3;
  return { rectangles, approximate, exact, error: Math.abs(exact - approximate), count };
}
export function descent({ start = -3, rate = .2, steps = 8 } = {}) {
  finite(start, '初值', -10, 10); finite(rate, '学习率', .01, 1.2); integer(steps, '迭代次数', 0, 20);
  const points = [{ x: start, y: (start - 3) ** 2 }];
  for (let i = 0; i < steps; i++) { const x = points.at(-1).x - rate * 2 * (points.at(-1).x - 3); points.push({ x, y: (x - 3) ** 2 }); }
  return { points, x: points.at(-1).x, loss: points.at(-1).y, distance: Math.abs(points.at(-1).x - 3), convergent: rate < 1 };
}
export function stack({ count = 5, removals = 2, mode = 'stack' } = {}) {
  integer(count, '加入数量', 1, 8); integer(removals, '取出数量', 0, 8);
  if (!['stack', 'queue'].includes(mode)) throw new RangeError('未知结构');
  const added = Array.from({ length: count }, (_, i) => i + 1), remaining = [...added], removed = [];
  for (let i = 0; i < Math.min(removals, count); i++) removed.push(mode === 'stack' ? remaining.pop() : remaining.shift());
  return { added, remaining, removed, size: remaining.length, emptyOperations: Math.max(0, removals - count), next: remaining.length ? (mode === 'stack' ? remaining.at(-1) : remaining[0]) : null };
}
export const BFS_EDGES = Object.freeze([[0,1],[0,2],[0,4],[1,2],[1,3],[2,3],[2,5],[3,5],[4,5]].map(Object.freeze));
export function bfs({ start = 0, target = 5, step = 6 } = {}) {
  integer(start, '起点', 0, 5); integer(target, '终点', 0, 5); integer(step, '步骤', 0, 6);
  const adjacent = Array.from({ length: 6 }, () => []);
  BFS_EDGES.forEach(([a,b]) => { adjacent[a].push(b); adjacent[b].push(a); });
  adjacent.forEach(a => a.sort((x,y) => x-y));
  const queue = [start], discovered = [start], visited = [], parents = { [start]: null }, frames = [{ queue: [...queue], visited: [], discovered: [...discovered], current: null }];
  while (queue.length) {
    const current = queue.shift(); visited.push(current);
    adjacent[current].forEach(n => { if (!discovered.includes(n)) { discovered.push(n); parents[n] = current; queue.push(n); } });
    frames.push({ queue: [...queue], visited: [...visited], discovered: [...discovered], current });
  }
  const frame = frames[Math.min(step, frames.length - 1)], path = [];
  if (frame.visited.includes(target)) { let cursor = target; while (cursor !== null) { path.unshift(cursor); cursor = parents[cursor]; } }
  return { ...frame, path, distance: path.length ? path.length - 1 : null, step, totalSteps: frames.length - 1 };
}
export const HASH_KEYS = Object.freeze([12,25,37,14,28,41]);
export function hash({ capacity = 7 } = {}) {
  integer(capacity, '桶数量', 3, 13);
  const buckets = Array.from({ length: capacity }, () => []);
  HASH_KEYS.forEach(key => buckets[key % capacity].push(key));
  return { buckets, collisions: buckets.reduce((sum, b) => sum + Math.max(0,b.length - 1), 0), load: HASH_KEYS.length / capacity, longest: Math.max(...buckets.map(b => b.length)) };
}
export function scheduler({ quantum = 2, mode = 'round-robin' } = {}) {
  integer(quantum, '时间片', 1, 6); if (!['round-robin','fcfs'].includes(mode)) throw new RangeError('未知调度策略');
  const durations = [4,2,5], remaining = [...durations], completion = [0,0,0], timeline = []; let time = 0;
  while (remaining.some(n => n > 0)) for (let p = 0; p < 3; p++) if (remaining[p]) {
    const duration = mode === 'fcfs' ? remaining[p] : Math.min(quantum, remaining[p]);
    timeline.push({ process: p, start: time, end: time + duration }); time += duration; remaining[p] -= duration;
    if (!remaining[p]) completion[p] = time;
  }
  const waiting = completion.map((n,i) => n - durations[i]);
  return { timeline, completion, waiting, meanWaiting: waiting.reduce((a,b) => a+b,0)/3, switches: timeline.slice(1).filter((slice,index)=>slice.process!==timeline[index].process).length, duration: time };
}
export function projectile({ speed = 20, angle = 45, gravity = 9.8, fraction = .5 } = {}) {
  finite(speed,'初速度',1,50);finite(angle,'发射角',1,89);finite(gravity,'重力加速度',.1,30);finite(fraction,'时间比例',0,1);
  const radians=angle*Math.PI/180, vx=speed*Math.cos(radians), vy=speed*Math.sin(radians), duration=2*vy/gravity;
  const point=t=>({x:vx*t,y:Math.max(0,vy*t-gravity*t*t/2)});
  return { range:vx*duration,height:vy*vy/(2*gravity),duration,position:point(duration*fraction),points:Array.from({length:81},(_,i)=>point(duration*i/80)) };
}
export function lens({ focal = 15, distance = 30 } = {}) {
  finite(focal,'焦距',1,50);finite(distance,'物距',1,100);
  if (Math.abs(distance-focal)<1e-9) return { imageDistance:null,magnification:null,real:null,kind:'出射光平行，不成有限位置的像' };
  const imageDistance=focal*distance/(distance-focal),magnification=-imageDistance/distance;
  return {imageDistance,magnification,real:imageDistance>0,kind:imageDistance>0?'倒立实像':'正立虚像'};
}
export function cooling({ initial = 90, ambient = 20, rate = .05, time = 20 } = {}) {
  finite(initial,'初温',0,150);finite(ambient,'环境温度',-20,80);finite(rate,'冷却系数',.001,1);finite(time,'时间',0,120);
  const temperature=t=>ambient+(initial-ambient)*Math.exp(-rate*t);
  return {temperature:temperature(time),difference:temperature(time)-ambient,halfLife:Math.log(2)/rate,points:Array.from({length:61},(_,i)=>({x:i,y:temperature(i)}))};
}
export const HISTOGRAM_VALUES = Object.freeze([12,16,18,20,21,22,23,24,25,27,28,30,31,32,33,35,37,40,44,49,52,60,63,70]);
export function histogram({ bins = 6 } = {}) {
  integer(bins,'分箱数',2,12);const min=10,max=70,width=(max-min)/bins,counts=Array(bins).fill(0);
  HISTOGRAM_VALUES.forEach(v=>counts[Math.min(bins-1,Math.floor((v-min)/width))]++);
  return {min,max,width,counts,count:HISTOGRAM_VALUES.length,peak:Math.max(...counts)};
}
export function confidence({ mean = 50, sigma = 10, count = 25, level = 95 } = {}) {
  finite(mean,'样本均值',-100,100);finite(sigma,'已知总体标准差',.1,50);integer(count,'样本量',2,1000);
  const z={90:1.6448536269514722,95:1.959963984540054,99:2.5758293035489004}[level];if(!z)throw new RangeError('未知置信水平');
  const standardError=sigma/Math.sqrt(count),margin=z*standardError;
  return {lower:mean-margin,upper:mean+margin,width:2*margin,standardError,z};
}
export function outlier({ value = 40 } = {}) {
  finite(value,'新观测',0,100);const values=[8,9,10,11,12,value],ordered=[...values].sort((a,b)=>a-b),mean=values.reduce((a,b)=>a+b,0)/values.length,median=(ordered[2]+ordered[3])/2;
  return {values,mean,median,meanShift:mean-10,medianShift:median-10};
}
export const CLASSIFICATION_DATA = Object.freeze([[.05,0],[.12,0],[.2,0],[.35,1],[.42,0],[.48,0],[.52,1],[.61,1],[.68,1],[.76,1],[.88,1],[.93,0]].map(Object.freeze));
export function confusion({ threshold = .5 } = {}) {
  finite(threshold,'分类阈值',0,1);let tp=0,fp=0,tn=0,fn=0;
  CLASSIFICATION_DATA.forEach(([score,actual])=>{if(score>=threshold){if(actual)tp++;else fp++;}else if(actual)fn++;else tn++;});
  return {tp,fp,tn,fn,accuracy:(tp+tn)/12,precision:tp+fp?tp/(tp+fp):null,recall:tp/(tp+fn)};
}
export const extensionModels = Object.freeze({integral,descent,stack,bfs,hash,scheduler,projectile,lens,cooling,histogram,confidence,outlier,confusion});
