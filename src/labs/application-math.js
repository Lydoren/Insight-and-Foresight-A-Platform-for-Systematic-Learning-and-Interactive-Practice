const defaults = { a: 9, b: 5 };
const totalSteps = 120;
const fullTurn = 2 * Math.PI;

export const applicationMathDefinitions = {
  curveCurvature: {
    subject: 'math',
    label: '切线、曲率与密切圆',
    intro: '沿椭圆观察切线、法线与密切圆如何变化。',
    courseId: 'math-curves',
    chapterId: 'math-curves-curvature-and-radius',
    instrument: true,
    frameInterval: 55,
    fields: [
      ['a', '横向半轴 a', 3, 12, 1, defaults.a, 'm'],
      ['b', '纵向半轴 b', 3, 12, 1, defaults.b, 'm'],
    ],
    presets: [
      ['横向椭圆', { ...defaults }],
      ['等半轴圆', { a: 7, b: 7 }],
      ['纵向椭圆', { a: 5, b: 9 }],
    ],
    formula: 'κ=ab/(a²sin²θ+b²cos²θ)^(3/2)，ρ=1/κ，C=r+ρN。',
    assumption: '动画每步增加 3° 参数角，走完一整圈。这里的 θ 是椭圆参数角，等角度并不等弧长。曲线和密切圆使用同一物理比例，较大的圆可能超出可视范围。',
    guide: '先比较两个轴端。把两半轴调成一样长，用整段动画验证曲率恒定。再互换长短轴，找出较急的一端如何改变。',
    metrics: [
      ['angle', '参数角', '°'],
      ['curvature', '曲率 κ', 'm⁻¹'],
      ['radius', '密切圆半径', 'm'],
    ],
  },
};

function integer(value, minimum, maximum, fallback) {
  return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, Math.round(value))) : fallback;
}

function ellipsePoint(a, b, theta) {
  return [a * Math.cos(theta), b * Math.sin(theta)];
}

function speedAt(a, b, theta) {
  return Math.hypot(a * Math.sin(theta), b * Math.cos(theta));
}

function ellipseCurvature(a, b, theta) {
  return a * b / speedAt(a, b, theta) ** 3;
}

function curveCurvature(parameters = {}, frame = 0) {
  const a = integer(parameters.a, 3, 12, defaults.a);
  const b = integer(parameters.b, 3, 12, defaults.b);
  const step = integer(frame, 0, totalSteps, 0);
  const angle = 360 * step / totalSteps;
  const theta = fullTurn * step / totalSteps;
  const speed = speedAt(a, b, theta);
  const tangent = [-a * Math.sin(theta) / speed, b * Math.cos(theta) / speed];
  const normal = [-tangent[1], tangent[0]];
  const point = ellipsePoint(a, b, theta);
  const curvature = ellipseCurvature(a, b, theta);
  const radius = 1 / curvature;
  const center = point.map((coordinate, index) => coordinate + radius * normal[index]);
  return { step, totalSteps, a, b, angle, theta, speed, point, tangent, normal, center, curvature, radius };
}

export const applicationMathModels = { curveCurvature };

const surface = '#183a2c';
const warmWhite = '#f1e9ce';
const jade = '#99e1bb';
const copper = '#f6a656';
const guideColor = '#aac9ae';
const grid = '#b3c3a7';
const plot = { left: 36, right: 390, top: 49, bottom: 311, midX: 218, midY: 180, scale: 9.6 };
const profile = { left: 455, right: 601, top: 79, bottom: 258 };
let sequence = 0;

const format = (value, decimals = 2) => (Math.abs(value) < 1e-8 ? 0 : Number(value.toFixed(decimals))).toString();
const posX = value => plot.midX + value * plot.scale;
const posY = value => plot.midY - value * plot.scale;
const coordinates = vector => [posX(vector[0]), posY(vector[1])];

function label(x, y, value, extras = '') {
  return '<text x="'+x+'" y="'+y+'" fill="'+warmWhite+'" font-size="13" '+extras+'>'+value+'</text>';
}

function segment(x1,y1,x2,y2, attributes) {
  return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attributes+'/>';
}

function trace(points, attributes) {
  return '<path d="'+points.map(([x,y], i) => (i ? 'L' : 'M')+format(x,3)+' '+format(y,3)).join(' ')
    +'" fill="none" '+attributes+'/>';
}

function circle(x,y,r, attributes) {
  return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+attributes+'/>';
}

function marker(x,y, dx, dy, color, id) {
  return segment(x,y,x+dx,y+dy,'stroke="'+color+'" stroke-width="2.2" marker-end="url(#'+id+')"');
}

function arrowDefinition(id,color) {
  return '<marker id="'+id+'" viewBox="0 0 7 7" markerWidth="6" markerHeight="6" refX="6" refY="3.5" orient="auto-start-reverse">'
    +'<path d="M0 0L7 3.5 0 7z" fill="'+color+'"/></marker>';
}

function graphLeft(r, id) {
  const [px,py] = coordinates(r.point), [cx,cy] = coordinates(r.center);
  const dash = 'stroke="'+warmWhite+'" stroke-width="1.5" stroke-dasharray="4 4" fill="none" opacity=".89"';
  const axis = 'stroke="'+warmWhite+'" stroke-width="1.3" marker-end="url(#'+id+'-axis)"';
  const arc = Array.from({length:r.step+1},(_, index)=>coordinates(ellipsePoint(r.a,r.b,index*fullTurn/totalSteps)));
  const ticks = [-12,-9,-6,-3,0,3,6,9,12];
  const graticule = ticks.map(tick => {
    const faint = 'stroke="'+grid+'" stroke-opacity=".12"';
    return segment(posX(tick),50,posX(tick),310,faint)+label(posX(tick),327,format(tick), 'text-anchor="middle"')
      +segment(37,posY(tick),389,posY(tick),faint)+label(32,posY(tick)+4,format(tick),'text-anchor="end"');
  }).join('');
  const centerInView = cx>45 && cx<380 && cy>58 && cy<301;
  return graticule
    +segment(37,posY(0),390,posY(0),axis)+segment(posX(0),311,posX(0),50,axis)
    +label(386,174,'x')+label(225,58,'y')
    +'<g clip-path="url(#'+id+'-geo)">'
    +circle(cx,cy,r.radius*plot.scale,dash)
    +'<ellipse cx="'+posX(0)+'" cy="'+posY(0)+'" rx="'+r.a*plot.scale+'" ry="'+r.b*plot.scale+'" fill="#a8d7ad" fill-opacity=".065" stroke="'+jade+'" stroke-width="2.1"/>'
    +trace(arc,'stroke="#e9f8b2" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round"')
    +segment(px,py,cx,cy,'stroke="'+guideColor+'" stroke-opacity=".48" stroke-dasharray="3 5"')
    +segment(px-r.tangent[0]*49,py+r.tangent[1]*49,px+r.tangent[0]*59,py-r.tangent[1]*59,'stroke="'+copper+'" stroke-width="2.4"')
    +marker(px,py,r.normal[0]*33,-r.normal[1]*33,jade,id+'-normal')
    +(centerInView ? circle(cx,cy,3.2,'fill="'+warmWhite+'" stroke="'+surface+'" stroke-width="1.2"') : '')
    +circle(px,py,8,'fill="#ffc27b" opacity=".23"')+circle(px,py,4.6,'fill="#fccc87" stroke="#fff6d8" stroke-width="1.6"')
    +'</g>'
    +label(42,37,'θ = '+r.angle+'°')
    +label(390,37,'圆心 ('+format(r.center[0])+', '+format(r.center[1])+') m','text-anchor="end"')
    +label(391,327,'m');
}

function graphRight(r) {
  const peak = Math.max(r.a/r.b**2, r.b/r.a**2);
  const interval = [.02,.05,.10,.20,.30,.50].find(value=>peak/value<=5) || .5;
  const count = Math.max(2,Math.ceil(peak*1.08 / interval));
  const xOf = degrees => profile.left+(profile.right-profile.left)*degrees/360;
  const yOf = value => profile.bottom-(profile.bottom-profile.top)*value/(interval*count);
  const data = Array.from({length:totalSteps+1},(_,index)=>{
    const theta = fullTurn*index/totalSteps;
    return [xOf(index*360/totalSteps),yOf(ellipseCurvature(r.a,r.b,theta))];
  });
  const dashes = 'stroke="'+grid+'" stroke-opacity=".16"';
  const axis = 'stroke="'+warmWhite+'" stroke-width="1.15"';
  const floor = ['0','π/2','π','3π/2','2π'].map((value,index)=>{
    const x = xOf(index * 90);
    return segment(x,profile.top,x,profile.bottom,dashes)+label(x,profile.bottom+17,value,'text-anchor="middle"');
  }).join('');
  const side = Array.from({length:count+1},(_, index)=>{
    const y = yOf(index * interval);
    return segment(profile.left,y,profile.right,y,dashes)+label(profile.left-7,y+4,format(index*interval),'text-anchor="end"');
  }).join('');
  const currentX=xOf(r.angle), currentY=yOf(r.curvature);
  const legend = [['切线','stroke="'+copper+'"'],['法向','stroke="'+jade+'"'],['密切圆','stroke="'+warmWhite+'" stroke-dasharray="3 3"']]
    .map(([name,style], i)=>{
      const x=430+i*61;
      return segment(x,313,x+14,313,style+' stroke-width="2"')+label(x+18,318,name);
    }).join('');
  return '<rect x="412" y="49" width="204" height="233" rx="8" fill="#162f25" fill-opacity=".64" stroke="#b89459" stroke-opacity=".78"/>'
    +label(435,68,'κ(θ) / m⁻¹','font-weight="700"')
    +floor+side+segment(profile.left,profile.top,profile.left,profile.bottom,axis)
    +segment(profile.left,profile.bottom,profile.right,profile.bottom,axis)
    +trace(data,'stroke="'+jade+'" stroke-opacity=".5" stroke-width="1.65"')
    +trace(data.slice(0,r.step+1),'stroke="'+jade+'" stroke-width="2.4"')
    +segment(currentX,currentY,currentX,profile.bottom,'stroke="'+copper+'" stroke-width="1.3" stroke-dasharray="4 3"')
    +circle(currentX,currentY,4.8,'fill="'+copper+'" stroke="'+warmWhite+'" stroke-width="1.2"')
    +legend;
}

function curvatureVisual(_parameters, r) {
  const id = 'ellipse-curve-'+(++sequence);
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 650 352" role="img" aria-label="椭圆参数角 '+r.angle
    +' 度，曲率 '+format(r.curvature,4)+' 每米，密切圆半径 '+format(r.radius)+' 米。">'
    +'<defs><linearGradient id="'+id+'-metal" x2="1" y2="1"><stop stop-color="#e7ca8b"/><stop offset=".31" stop-color="#806136"/><stop offset=".66" stop-color="#e8cc8a"/><stop offset="1" stop-color="#9c7636"/></linearGradient>'
    +'<radialGradient id="'+id+'-glass" cx=".55" cy=".4" r=".72"><stop stop-color="#264637"/><stop offset="1" stop-color="#102921"/></radialGradient>'
    +'<clipPath id="'+id+'-geo"><rect x="37" y="49" width="353" height="262"/></clipPath>'
    +arrowDefinition(id+'-axis',warmWhite)+arrowDefinition(id+'-normal',jade)
    +'</defs>'
    +'<rect x="7" y="8" width="636" height="336" rx="24" fill="url(#'+id+'-metal)" stroke="#8c683b"/>'
    +'<rect x="12" y="13" width="626" height="326" rx="21" fill="url(#'+id+'-glass)" stroke="#594024" stroke-width="2"/>'
    +'<rect x="16" y="17" width="618" height="318" rx="17" fill="none" stroke="#c2a46a" opacity=".74"/>'
    +[[21,24],[629,24],[21,328],[629,328]].map(([x,y])=>circle(x,y,4,'fill="#d0aa60" stroke="#7c5931"')
      +segment(x-1.8,y+1.6,x+1.8,y-1.6,'stroke="#755329" stroke-width="1.1"')).join('')
    +graphLeft(r,id)+graphRight(r)+'</svg>';
}

export const applicationMathVisuals = { curveCurvature: curvatureVisual };
