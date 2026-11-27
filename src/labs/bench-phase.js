import { benchScene, benchText } from './bench-scene.js';

export const phaseDefinition = {
  subject:'math',label:'平面线性系统相图',courseId:'math-differential',chapterId:'ode-equilibrium',instrument:true,
  fields:[['damping','衰减率 d',0,1.5,.05,1,'s⁻¹'],['omega','角速度 ω',0,2,.1,2,'rad/s'],['h','步长 h',.05,.5,.05,.2,'s']],
  select:['method','数值方法',[['forward','前向欧拉'],['backward','后向欧拉']],'forward'],
  metrics:[['radius','数值轨迹半径',''],['factor','单步放大因子',''],['error','同一时刻误差','']],
  frameInterval:160,
  intro:'同一组初始条件，观察连续解和两种欧拉方法在相平面上的轨迹。',
  formula:'令 z=x+iy，则 z′=(−d+iω)z。前向欧拉每步乘 1−dh+iωh，后向欧拉每步除以 1+dh−iωh。',
  assumption:'初始点 (1,0)，d 与 ω 为常数。显示落在 0 至 5 秒内的完整时间步。此矩阵同时缩放和旋转，半径可解除坐标方向影响。',
  guide:'保留 d=1、ω=2，把前向欧拉步长依次设为 0.20、0.40、0.50。核对数值轨迹为何依次收缩、等幅、增幅，再用后向欧拉比较相位与幅度误差。',
};

const clamp=(value,lo,hi,fallback)=>Number.isFinite(value)?Math.max(lo,Math.min(hi,value)):fallback;
const readable=value=>Number(value.toFixed(4)).toString();
const position=(radius,angle,time)=>({x:radius*Math.cos(angle),y:radius*Math.sin(angle),time});

export function phasePortrait(p={},frame=0) {
  const d=clamp(p.damping,0,1.5,1), omega=clamp(p.omega,0,2,2), h=clamp(p.h,.05,.5,.2);
  const totalSteps=Math.floor(5/h+1e-9);
  const step=Math.round(clamp(frame,0,totalSteps,0));
  const backward=p.method==='backward';
  const real=1+(backward?d*h:-d*h);
  const imag=omega*h;
  const base=Math.hypot(real,imag);
  const factor=backward?1/base:base;
  const angle=Math.atan2(imag,real);
  const path=Array.from({length:step+1},(_,i)=>position(factor**i,i*angle,i*h));
  const exact=Array.from({length:step*4+1},(_,i)=>position(Math.exp(-d*i*h/4),omega*i*h/4,i*h/4));
  const end=path.at(-1), goal=exact.at(-1), time=end.time;
  const radius=factor**step;
  const error=Math.hypot(end.x-goal.x,end.y-goal.y);
  const behavior = Math.abs(factor-1)<1e-10 ? '保持半径' : factor<1?'逐步收缩':'逐步扩张';
  const norm=Math.hypot(end.x,end.y);
  return { d,omega,h,step,totalSteps,time,path,exact,radius,factor,error,
    extent: Math.ceil(Math.max(1.5,factor**totalSteps*1.1)*2)/2,
    checks:[{label:'坐标模长与逐步放大一致',actual:norm,expected:radius,pass:Math.abs(norm-radius)<1e-10}],
    explanation:'连续解半径为 '+readable(Math.exp(-d*time))+'。当前数值方法每步'+behavior+'，单步放大因子是 '+readable(factor)+'。',
  };
}

export function phaseVisual(_p,r) {
  const X=x=>562+145*x/r.extent, Y=y=>226-145*y/r.extent;
  const line=(x1,y1,x2,y2,style)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+style+'/>';
  const chart=(points,style)=>'<polyline points="'+points.map(p=>X(p.x)+','+Y(p.y)).join(' ')+'" fill="none" '+style+'/>';
  const dot=(p,color,radius)=>'<circle cx="'+X(p.x)+'" cy="'+Y(p.y)+'" r="'+radius+'" fill="'+color+'"/>';
  const grid=[-1,-.5,0,.5,1].map((rate)=>{
    const t=rate*r.extent;
    const style='stroke="'+(rate===0?'#597268':'#d5d9cc')+'"';
    return line(X(t),Y(-r.extent),X(t),Y(r.extent),style)+line(X(-r.extent),Y(t),X(r.extent),Y(t),style)
      + benchText(X(t),Y(-r.extent)+22,readable(t),'text-anchor="middle" font-size="16"')
      + (rate===0?'':benchText(X(-r.extent)-12,Y(t)+5,readable(t),'text-anchor="end" font-size="16"'));
  }).join('');
  const field=[-.75,0,.75].flatMap(a=>[-.75,0,.75].map(b=>{
    if(a===0&&b===0)return '';
    const x=a*r.extent,y=b*r.extent;
    const dx=-r.d*x-r.omega*y,dy=r.omega*x-r.d*y, length=Math.hypot(dx,dy);
    if(length===0)return '';
    const vx=16*dx/length,vy=-16*dy/length,lx=X(x)+vx,ly=Y(y)+vy;
    const style='stroke="#a3afa2" stroke-width="1.35"';
    return line(X(x),Y(y),lx,ly,style)+line(lx,ly,lx-.34*vx-.23*vy,ly-.34*vy+.23*vx,style)
      +line(lx,ly,lx-.34*vx+.23*vy,ly-.34*vy-.23*vx,style);
  })).join('');
  const drawing=benchText(414,46,'状态平面','font-size="23" font-weight="650"')+grid+field
    +benchText(736,226,'x','font-size="19"')+benchText(573,72,'y','font-size="19"')
    +chart(r.exact,'stroke="#337552" stroke-width="4"')
    +chart(r.path,'stroke="#996323" stroke-width="3" stroke-dasharray="5 4"')
    +r.path.map(p=>dot(p,'#a8752f',2)).join('')
    +dot(r.exact.at(-1),'#337552',5)+dot(r.path.at(-1),'#a8752f',5)
    +benchText(409,424,'实线 · 连续解','font-size="16" fill="#2b6045"')
    +benchText(572,424,'虚线 · 数值轨迹','font-size="16" fill="#80511d"');
  return benchScene('phasePortrait',{label:'相图：'+r.explanation+' 同时刻误差 '+readable(r.error),kicker:'当前时间',
    value:readable(r.time),unit:'s',detail:'第 '+r.step+' 步',drawing});
}
