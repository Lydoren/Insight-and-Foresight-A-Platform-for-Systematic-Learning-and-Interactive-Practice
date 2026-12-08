import { esc, icon, link } from '../components/ui.js';
import { calculusModes, calculusPreview, square } from '../tools/calculus-preview.js';

const number = value=>Number(value.toFixed(4)).toString().replace(/^-/u,'−');
const point = values=>'('+values.map(number).join('，')+')';
const titleByMode = { slope:'函数 f(x)=x²', approximation:'函数 f(x)=x²',
  integral:'函数 f(x)=x²', gradient:'目标 f(x,y)=(x²+8y²)/2' };

export function calculusDirectionPreview() {
  return '<section class="cd-calculus-workbench" data-calculus-preview aria-label="微积分动手区">'
    + '<nav class="calc-mode-list" aria-label="选择微积分现象">'+calculusModes.map((mode,index)=>
      '<button type="button" data-calc-mode="'+mode.id+'" aria-controls="calc-preview-panel" aria-pressed="'+(index===0)+'">'
      +'<img src="assets/calculus-'+mode.id+'.webp" alt="" width="128" height="86"><span>'+mode.title+'</span></button>').join('')
    + '</nav><div class="calc-instrument" id="calc-preview-panel">'
    + '<figure class="calc-chart"><figcaption data-calc-chart-title></figcaption><div data-calc-plot></div><ul class="calc-key" data-calc-key></ul></figure>'
    + '<section class="calc-details" aria-labelledby="calc-detail-title"><h2 id="calc-detail-title"></h2>'
    + '<dl class="calc-measure" data-calc-measure aria-live="polite"></dl>'
    + '<div class="calc-input-group"><label for="calc-start">位置 x</label><input id="calc-start" data-calc-start type="range" min="-2" max="2" step=".25" value="1">'
    + '<output for="calc-start" data-calc-start-value>1</output></div>'
    + '<div class="calc-input-group"><label for="calc-parameter" data-calc-label></label><input data-calc-parameter id="calc-parameter" type="range">'
    + '<output for="calc-parameter" data-calc-parameter-value></output></div>'
    + '<div class="calc-links" data-calc-links></div></section></div>'
    + '<nav class="calc-follow" aria-label="继续微积分与训练实践">'
    + link('#/computer/linear-algebra',icon('book')+' 线性代数先修')+link('#/computer/path/prediction-training',icon('route')+' 按目标学')
    + link('#/computer-studio/project/prediction',icon('cube')+' 预测实作')+'</nav></section>';
}

function curvePlot(frame) {
  const { start,end,tangent,linear,actual,rectangles,mode }=frame;
  const left=Math.min(-2.25,start-.35),right=Math.max(2.5,end+.24);
  const maximum=Math.ceil(Math.max(square(left),square(right)))+1;
  const x=value=>52+(value-left)/(right-left)*538;
  const y=value=>251-value/maximum*221;
  const gridX = Array.from({length:Math.floor(right)-Math.ceil(left)+1},(_,i)=>Math.ceil(left)+i);
  const stepY=maximum>12?4:maximum>6?2:1;
  const gridY=Array.from({length:Math.floor((maximum-1)/stepY)+1},(_,i)=>i*stepY);
  const guides=gridX.map(value=>'<path d="M'+x(value)+' 30V251"/><text x="'+x(value)+'" y="272" text-anchor="middle">'+number(value)+'</text>').join('')
    +gridY.map(value=>'<path d="M52 '+y(value)+'H590"/><text x="41" y="'+(y(value)+4)+'" text-anchor="end">'+value+'</text>').join('');
  const curve=Array.from({length:81},(_,i)=>left+(right-left)*i/80)
    .map(value=>x(value)+','+y(square(value))).join(' ');
  const dot=(a,b)=>'<circle class="calc-point" cx="'+x(a)+'" cy="'+y(b)+'" r="5.6"/>';
  const segment=(a,b,c,d,style)=>'<path class="'+style+'" d="M'+x(a)+' '+y(b)+'L'+x(c)+' '+y(d)+'"/>';
  let comparison;
  if (mode==='integral') {
    comparison=rectangles.map(({ left,right,height })=>'<rect class="calc-area" x="'+x(left)+'" y="'+y(height)
      +'" width="'+(x(right)-x(left))+'" height="'+(y(0)-y(height))+'"/>').join('');
  } else {
    const tangentLine=a=>square(start)+tangent*(a-start);
    const strokes=segment(left,tangentLine(left),right,tangentLine(right),'calc-tangent');
    comparison=(mode==='slope'?segment(start,square(start),end,actual,'calc-accent')
      :segment(end,linear,end,actual,'calc-accent')+dot(end,linear))
      + strokes + dot(start,square(start))+dot(end,actual);
  }
  return '<svg viewBox="0 0 612 284" role="img" aria-label="函数曲线与当前比较">'
    + '<defs><clipPath id="calc-chart-bounds"><rect x="52" y="30" width="538" height="221"/></clipPath></defs>'
    +'<g class="calc-grid">'+guides+'</g><path class="calc-axis" d="M52 30V251H590"/>'
    + '<text x="37" y="23">y</text><text x="598" y="259">x</text>'
    +'<g clip-path="url(#calc-chart-bounds)">'+(rectangles?comparison:'')+'<polyline class="calc-curve" points="'+curve+'"/>'
    +(rectangles?'':comparison)+'</g></svg>';
}

function gradientPlot({ point:before,next }) {
  const limit=Math.max(2.4,Math.abs(next[1])+.4);
  const x=value=>315+value*68;
  const y=value=>135-value*(105/limit);
  const contours=[.5,2,4.5,8].map(level=>'<ellipse class="calc-contour" cx="'+x(0)+'" cy="'+y(0)
    +'" rx="'+(x(Math.sqrt(2*level))-x(0))+'" ry="'+(y(0)-y(Math.sqrt(level/4)))+'"/>').join('');
  return '<svg viewBox="0 0 612 284" role="img" aria-label="等高线与一次负梯度更新">'
    + '<defs><marker id="calc-arrow" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto"><path d="M0 0L8 3.5L0 7Z" fill="#ffd071"/></marker></defs>'
    + '<path class="calc-axis" d="M22 '+y(0)+'H590M'+x(0)+' 14V260"/>'
    + '<text x="599" y="'+(y(0)+5)+'">x</text><text x="'+(x(0)+8)+'" y="19">y</text>'
    + contours + '<path class="calc-accent" marker-end="url(#calc-arrow)" d="M'+x(before[0])+' '+y(before[1])+'L'+x(next[0])+' '+y(next[1])+'"/>'
    + '<circle class="calc-start-point" cx="'+x(before[0])+'" cy="'+y(before[1])+'" r="6"/>'
    + '<circle class="calc-point" cx="'+x(next[0])+'" cy="'+y(next[1])+'" r="5"/>'
    + '<text x="'+(x(before[0])+10)+'" y="'+(y(before[1])-10)+'">起点</text>'
    + '<text x="'+(x(next[0])+10)+'" y="'+(y(next[1])+21)+'">更新后</text></svg>';
}

const measurements = {
  slope:frame=>[['割线两点',number(frame.start)+' 与 '+number(frame.end)],['割线斜率',number(frame.secant)],
    ['切线斜率',number(frame.tangent)],['斜率差',number(Math.abs(frame.secant-frame.tangent))]],
  approximation:frame=>[['预测位置',number(frame.end)],['线性估计',number(frame.linear)],
    ['实际函数值',number(frame.actual)],['绝对误差',number(frame.error)]],
  integral:frame=>[['积分区间',number(frame.start)+' 至 '+number(frame.end)],['中点矩形和',number(frame.estimate)],
    ['精确积分',number(frame.exact)],['绝对误差',number(frame.error)]],
  gradient:frame=>[['起点与更新后',point(frame.point)+' → '+point(frame.next)],['起点梯度',point(frame.gradient)],
    ['更新前目标',number(frame.before)],['更新后目标',number(frame.after)]],
};
const legends = {
  slope:[['curve','函数曲线'],['accent','割线'],['tangent','切线']],
  approximation:[['curve','函数曲线'],['tangent','线性近似'],['accent','近似误差']],
  integral:[['curve','函数曲线'],['area','中点矩形']],
  gradient:[['curve','目标等高线'],['accent','更新方向']],
};

export function mountCalculusDirectionPreview(root, options) {
  const preview=root.querySelector('[data-calculus-preview]');
  if (!preview) return;
  const find=selector=>preview.querySelector(selector);
  const start=find('[data-calc-start]');
  const parameter=find('[data-calc-parameter]');
  const controls=Object.fromEntries(calculusModes.map(item=>[item.id,item.initial]));
  let mode=calculusModes[0];
  let timer=null;

  function stop() {
    clearInterval(timer);
    timer=null;
    const playback=find('[data-calc-play]');
    if (playback) playback.textContent='逐步缩小间距';
  }
  function draw() {
    const frame=calculusPreview(mode.id,Number(start.value),Number(parameter.value));
    find('[data-calc-plot]').innerHTML=mode.id==='gradient'?gradientPlot(frame):curvePlot(frame);
    find('[data-calc-measure]').innerHTML=measurements[mode.id](frame).map(([label,value])=>
      '<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('');
    find('[data-calc-start-value]').textContent=number(frame.start);
    find('[data-calc-parameter-value]').textContent=number(frame.parameter);
  }
  function select(next) {
    stop();
    mode=next;
    parameter.min=mode.min;
    parameter.max=mode.max;
    parameter.step=mode.step;
    parameter.value=controls[mode.id];
    for (const tab of preview.querySelectorAll('[data-calc-mode]')) {
      tab.setAttribute('aria-pressed',String(tab.dataset.calcMode===mode.id));
    }
    find('[data-calc-label]').textContent=mode.parameter;
    find('#calc-detail-title').textContent=mode.heading;
    find('[data-calc-chart-title]').textContent=titleByMode[mode.id];
    find('[data-calc-key]').innerHTML=legends[mode.id].map(([color,label])=>
      '<li><i class="calc-key-'+color+'"></i>'+label+'</li>').join('');
    find('[data-calc-links]').innerHTML=link(mode.lesson,icon('book')+' 学原理')
      +link(mode.exercise,icon('flask')+' 做实验')
      +(mode.code?link(mode.code,icon('code')+' 写代码'):'')
      +(mode.id==='slope'?'<button type="button" data-calc-play>逐步缩小间距</button>':'');
    draw();
  }
  function change() {
    controls[mode.id]=Number(parameter.value);
    draw();
  }
  preview.addEventListener('input',event=>{
    if (event.target===start || event.target===parameter) {
      stop();
      change();
    }
  },options);
  preview.addEventListener('click',event=>{
    const tab=event.target.closest('[data-calc-mode]');
    if (tab) {
      const next=calculusModes.find(item=>item.id===tab.dataset.calcMode);
      if (next) select(next);
    }
    const play=event.target.closest('[data-calc-play]');
    if (!play) return;
    if (timer!==null) { stop(); return; }
    if (Number(parameter.value)===mode.min) { parameter.value=mode.initial; change(); }
    play.textContent='暂停缩小间距';
    timer=setInterval(()=>{
      const previous=Number(parameter.value);
      parameter.value=Math.max(mode.min,Math.round(previous/(2*mode.step))*mode.step);
      if (Number(parameter.value)>=previous) parameter.value=mode.min;
      change();
      if (Number(parameter.value)===mode.min) stop();
    },800);
  },options);
  options.signal.addEventListener('abort',stop,{once:true});
  select(mode);
}
