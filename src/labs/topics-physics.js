const lightSpeed = 0.299792458; // m/ns
const totalSteps = 72;

export const topicsPhysicsDefinitions = {
  lightClock: {
    subject: 'physics',
    label: '双参考系光钟',
    intro: '观察同一个光脉冲在随钟系和实验室系中的往返光路。',
    courseId: 'physics-special-relativity',
    chapterId: 'physics-special-relativity-light-clock',
    instrument: true,
    frameInterval: 59,
    fields: [
      ['beta', '相对速度 v/c', 0, 0.9, 0.05, 0.6, ''],
      ['gap', '镜间距离', 0.3, 1.2, 0.1, 0.6, 'm'],
    ],
    presets: [
      ['静止对照', { beta: 0, gap: 0.6 }],
      ['以 0.60c 运动', { beta: 0.6, gap: 0.6 }],
      ['以 0.80c 运动', { beta: 0.8, gap: 0.6 }],
    ],
    metrics: [['properTime', '随钟系已用时间', 'ns'], ['labTime', '实验室已用时间', 'ns'], ['gamma', '洛伦兹因子 γ']],
    formula: 'γ=1/√(1−β²)，一次往返的 Δτ=2h/c，实验室的 Δt=γΔτ。两侧描绘同一组光路事件。',
    assumption: '光钟在真空中沿 x 方向匀速运动，上下镜距 h 恒定。两边采用同一长度比例。脉冲的实验室水平速率为 v，竖直速率的大小为 c/γ。外壳为示意，坐标上的亮点只表示对应事件；真实光速为 0.299792458 m/ns。',
    guide: '在上镜反射处暂停，比较两侧从发出到反射的坐标时间。然后播放到返回下镜，核对一次往返的实验室时间与固有时间之比。',
  },
};

function clampNumber(value, fallback, min, max) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

function lightClock(parameters = {}, frame = 0) {
  const beta = clampNumber(parameters.beta, 0.6, 0, 0.9);
  const gap = clampNumber(parameters.gap, 0.6, 0.3, 1.2);
  const step = Math.round(clampNumber(frame, 0, 0, totalSteps));
  const fraction = step / totalSteps;
  const c = lightSpeed;
  const gamma = 1 / Math.sqrt(1 - beta ** 2);
  const properPeriod = 2 * gap / c;
  const labPeriod = properPeriod * gamma;
  const properTime = fraction * properPeriod;
  const labTime = fraction * labPeriod;
  const labEndX = beta * c * labPeriod;
  const labX = beta * c * labTime;
  const height = 2 * gap * Math.min(fraction, 1 - fraction);
  const signal = step === 0 ? '在下镜发出' : step === totalSteps / 2 ? '到达上镜'
    : step === totalSteps ? '返回下镜' : fraction < 0.5 ? '向上飞行' : '向下飞行';
  return {
    step, totalSteps, beta, gap, fraction, gamma, c, properPeriod, labPeriod, properTime, labTime,
    labX, labEndX, height, signal, restPath: properTime * c, labPath: labTime * c,
  };
}

export const topicsPhysicsModels = { lightClock };

const color = {
  ink: '#293d36',
  grid: '#b7c5bc',
  cyan: '#006f75',
};
let instance = 0;

const fmt = (value, precision = 2) => Number(value.toFixed(precision)).toString();
const line = (x1,y1,x2,y2,attributes) => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attributes+'/>';
const text = (x,y,label,attributes = '') => '<text x="'+x+'" y="'+y+'" '+attributes+'>'+label+'</text>';
const rect = (x,y,w,h,r,attributes) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" '+attributes+'/>';
const at = (id, paint) => 'url(#'+id+paint+')';
const center = 'text-anchor="middle"';
const xOrigin = 311;
const yOrigin = 235;
const panelMiddle = 235;
const restX = 151;

function materials(id) {
  const gradient = (name, stops, attributes = '') => '<linearGradient id="'+id+name+'" '+attributes+'>'
    + stops.map(([offset, c]) => '<stop offset="'+offset+'" stop-color="'+c+'"/>').join('') + '</linearGradient>';
  const brass = [[0,'#7e5b23'],[.18,'#c89444'],[.40,'#f4d28b'],[.53,'#fff1b4'],[.66,'#b47b30'],[1,'#6e4a24']];
  return '<defs>'
    + gradient('paper', [[0,'#fffbeb'],[.59,'#f5f2e6'],[1,'#e9e4d3']], 'x2="0" y2="1"')
    + gradient('brass', brass, 'x2="0" y2="1"')
    + gradient('face', [[0,'#50685e'],[.40,'#a6c6b8'],[.58,'#f3fff8'],[1,'#51756a']], 'x2="0" y2="1"')
    + gradient('ray', [[0,'#1cacba'],[.50,'#b7fff2'],[1,'#24c3cf']])
    + '<radialGradient id="'+id+'halo"><stop stop-color="#dcfff4" stop-opacity=".92"/><stop offset=".35" stop-color="#73f9e4" stop-opacity=".66"/><stop offset="1" stop-color="#36d9db" stop-opacity="0"/></radialGradient>'
    + '<filter id="'+id+'shadow" x="-20%" y="-60%" width="140%" height="220%"><feDropShadow dx="0" dy="3" stdDeviation="2" flood-color="#553d20" flood-opacity=".32"/></filter>'
    + '</defs>';
}

function plaque(x,y,w,label,id) {
  return '<g filter="'+at(id,'shadow')+'">'
    + rect(x,y,w,25,4,'fill="'+at(id,'brass')+'" stroke="#a57938"')
    + text(x+w/2,y+17,label,center+' fill="#342c1d" font-weight="700" font-size="14"')
    + '</g>';
}

function rail(id) {
  return '<g aria-hidden="true"><ellipse cx="367" cy="274" rx="335" ry="11" fill="#5e4c2c" opacity=".16"/>'
    + rect(24,255,682,20,5,'fill="'+at(id,'brass')+'" stroke="#856536"')
    + line(30,258,700,258,'stroke="#fce7b3" stroke-width="2"')
    + Array.from({length:69},(_,i) => {
      const x = 32 + i*9.8;
      return line(x,266,x, i % 5 === 0 ? 274 : 270,'stroke="#644721" stroke-width="1" opacity=".72"');
    }).join('')+'</g>';
}

function mirror(x,y,facing,id,opacity = 1) {
  const dy = facing === 'up' ? 1 : -1;
  return '<g opacity="'+opacity+'" transform="translate('+x+' '+y+') scale(1 '+dy+')" filter="'+at(id,'shadow')+'">'
    + rect(-36,1,72,13,3,'fill="'+at(id,'brass')+'" stroke="#765d35"')
    + rect(-33,-1,66,4,2,'fill="'+at(id,'face')+'" stroke="#5f7465"')
    + rect(-23,14,46,6,2,'fill="'+at(id,'brass')+'" stroke="#906638"')
    + [-27,27].map(screw => rect(screw-3,4,6,5,2,'fill="#f9d58a" stroke="#845a33"')).join('')
    + '</g>';
}

const path = (d, attributes) => '<path d="'+d+'" fill="none" '+attributes+'/>';
const circle = (x,y,r,attributes) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+attributes+'/>';
const guidePath = (points,colorValue,opacity) => path(points.map(([x,y], i) => (i ? 'L' : 'M')+x+' '+y).join(' '),
  'stroke="'+colorValue+'" stroke-width="2.4" stroke-dasharray="5 5" opacity="'+opacity+'"');

function livePulse(points,id,highlight) {
  const [x,y] = points.at(-1);
  const d = points.map(([localX, localY], i) => (i ? 'L' : 'M')+localX+' '+localY).join(' ');
  return path(d,'stroke="#34c8ce" stroke-width="13" opacity=".20" stroke-linecap="round" stroke-linejoin="round"')
    + path(d,'stroke="#008a92" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"')
    + path(d,'stroke="'+at(id,'ray')+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"')
    + circle(x,y,highlight ? 28 : 21,'fill="'+at(id,'halo')+'"')
    + circle(x,y,highlight ? 7 : 5.5,'fill="#effff9" stroke="#00757b" stroke-width="1.8"');
}

function movingSpace(availableDistance) {
  const target = availableDistance / 5;
  return [0.05,0.1,0.2,0.25,0.5,1,2].find(value => value >= target) || 2;
}

function gridAndAxes(r,scale) {
  const xEnd = 665;
  const ySpan = (yOrigin-65)/scale;
  const verticalInterval = ySpan >= 1.4 ? 0.2 : ySpan > 0.73 ? 0.15 : 0.1;
  const xInterval = movingSpace((xEnd-xOrigin)/scale);
  const gridAttribute = 'stroke="'+color.grid+'" stroke-width="1" stroke-dasharray="2 3"';
  const tickAttribute = 'font-size="12" fill="#40534c"';
  const vertical = Array.from({length: Math.floor(ySpan / verticalInterval) + 1},(_,i) => {
    const level = i * verticalInterval;
    const y = yOrigin - level*scale;
    return line(45,y,xEnd,y,gridAttribute) + text(41,y+4,fmt(level), 'text-anchor="end" '+tickAttribute);
  }).join('');
  const horizontal = Array.from({length: Math.floor((xEnd-xOrigin)/(xInterval*scale))+1},(_,i) => {
    const distance=i*xInterval;
    const x=xOrigin+distance*scale;
    return line(x,66,x,yOrigin,gridAttribute) + line(x,yOrigin,x,yOrigin+6,'stroke="#6f7b73"')
      + text(x,291,fmt(distance),center+' '+tickAttribute);
  }).join('');
  return vertical+horizontal+line(45,65,45,yOrigin,'stroke="#7b8a7c"')
    +line(45,yOrigin,xEnd,yOrigin,'stroke="#7b8a7c"')
    +line(panelMiddle,61,panelMiddle,241,'stroke="#a3ad9e" stroke-dasharray="2 5"')
    +text(20,57,'y / m','font-size="12" fill="#40534c"')
    +text(671,291,'x / m',tickAttribute);
}

function clockDrawing(_parameters,r) {
  const id = 'light-clock-'+(++instance)+'-';
  const scale = Math.min(137/r.gap, 312/Math.max(r.labEndX, .01));
  const upperY = yOrigin-r.gap*scale;
  const liveY = yOrigin-r.height*scale;
  const topX = xOrigin+r.labEndX*scale/2;
  const farX = xOrigin+r.labEndX*scale;
  const labX = xOrigin+r.labX*scale;
  const restTrace = [[restX,yOrigin]];
  const labTrace = [[xOrigin,yOrigin]];
  if (r.fraction >= .5) {
    restTrace.push([restX,upperY]);
    labTrace.push([topX,upperY]);
  }
  restTrace.push([restX,liveY]);
  labTrace.push([labX,liveY]);
  const highlight = r.step === r.totalSteps/2 || r.step === r.totalSteps;
  const ghost = Math.abs(labX-xOrigin)>40
    ? mirror(xOrigin,upperY,'down',id,.24)+mirror(xOrigin,yOrigin,'up',id,.24) : '';
  const direction = r.beta > 0
    ? text(636,43,'v','font-size="15" font-style="italic" font-weight="700"')
      + path('M658 39h26m-6-5 6 5-6 5','stroke="'+color.ink+'" stroke-width="1.7"')
    : '';
  const current = '光脉冲'+r.signal+'；随钟系经过 '+fmt(r.properTime)+' 纳秒，实验室系经过 '+fmt(r.labTime)+' 纳秒。';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 720 303" role="img" aria-label="'+current+'">'
    + materials(id) + rect(1,1,718,301,12,'fill="'+at(id,'paper')+'" stroke="#d8cfb6"')
    + '<g fill="'+color.ink+'">'
    + plaque(87,16,128,'随钟系',id)+plaque(401,16,125,'实验室系',id)+direction
    + gridAndAxes(r,scale)+rail(id)
    + guidePath([[restX,yOrigin],[restX,upperY]],color.cyan,.51)
    + guidePath([[xOrigin,yOrigin],[topX,upperY],[farX,yOrigin]],color.cyan,.51)
    + ghost+mirror(restX,upperY,'down',id)+mirror(restX,yOrigin,'up',id)
    + mirror(labX,upperY,'down',id)+mirror(labX,yOrigin,'up',id)
    + livePulse(restTrace,id,highlight)+livePulse(labTrace,id,highlight)
    + '</g></svg>';
}

export const topicsPhysicsVisuals = { lightClock: clockDrawing };
