import { benchScene, benchText } from './bench-scene.js';

const angle = Math.PI / 6;
const slopeMax = 100;
const stepCount = 18;
const green = '#28684e';
const ochre = '#8e5126';
const grid = '#c9d3c7';
const display = value => Number(value.toPrecision(3)).toString();
const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
const line = (x1,y1,x2,y2,stroke,attributes='') =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" '+attributes+'/>';

export const conjugateGradientDefinition = {
  subject:'math',
  label:'共轭梯度与最速下降',
  courseId:'math-numerical-linear',
  chapterId:'math-numerical-linear-sequential-and-sparse-updates',
  instrument:true,
  intro:'从同一个起点逐步逼近二次型的最低点，比较搜索方向和能量误差。',
  fields:[['condition','条件数 κ(A)',1,slopeMax,1,12,''],['x1','起点 x₁',-4,4,.1,-3.2,''],['x2','起点 x₂',-4,4,.1,2.3,'']],
  select:['trace','显示算法',[['both','两种算法'],['cg','共轭梯度'],['sd','最速下降']],'both'],
  presets:[['圆形等高线',{condition:1}],['狭长谷底',{condition:36,x1:-3.2,x2:2.3}]],
  metrics:[['step','当前迭代','轮'],['cgEnergy','共轭梯度能量差',''],['sdEnergy','最速下降能量差',''],['cgResidual','共轭梯度残差范数','']],
  frameInterval:210,
  formula:'A 的特征值为 κ 和 1。r=b−Ax。最速下降取 p=r，共轭梯度取 pₖ₊₁=rₖ₊₁+(||rₖ₊₁||²/||rₖ||²)pₖ。',
  assumption:'模型为二维对称正定二次型，最优点在原点，主轴固定旋转 30°。两种算法均使用精确线搜索公式。能量图以初始能量归一化，零值及低于 10⁻¹² 的值画在底线。',
  guide:'把条件数调为 1 查看判断。再调大条件数，观察两种方法怎样通过狭长等高线，以及相同迭代数下的能量误差。',
};

function bounded(value,min,max,fallback) {
  return Number.isFinite(value) ? Math.max(min,Math.min(max,value)) : fallback;
}

function buildTrace(multiply,start,stepCount,conjugate) {
  let point=start;
  let residual=multiply(start).map(v=>-v);
  let direction=residual;
  let square=dot(residual,residual);
  const tolerance=square*1e-24;
  const state=()=>({point, direction, energy:-dot(point,residual)/2, residual:Math.sqrt(square)});
  const trace=[state()];
  for (let step=1;step<=stepCount;step++) {
    if (square<=tolerance) {
      trace.push(state());
      continue;
    }
    const projection=multiply(direction);
    const alpha=square/dot(direction,projection);
    point=point.map((value,i)=>value+alpha*direction[i]);
    const next=multiply(point).map(v=>-v);
    const updated=dot(next,next);
    const beta=conjugate ? updated/square : 0;
    direction=next.map((value,i)=>value+beta*direction[i]);
    residual=next;
    square=updated;
    trace.push(state());
  }
  return trace;
}

export function conjugateGradient(parameters={}, frame=0) {
  const condition=bounded(parameters.condition,1,slopeMax,12);
  const start=[bounded(parameters.x1,-4,4,-3.2),bounded(parameters.x2,-4,4,2.3)];
  const step=Math.round(bounded(frame,0,stepCount,0));
  const trace=['cg','sd'].includes(parameters.trace) ? parameters.trace : 'both';
  const base=Math.cos(angle);
  const height=Math.sin(angle);
  const multiply=point=>{
    const first=base*point[0]+height*point[1];
    const second=-height*point[0]+base*point[1];
    return [base*condition*first-height*second,height*condition*first+base*second];
  };
  const cg=buildTrace(multiply,start,step,true);
  const sd=buildTrace(multiply,start,step,false);
  const value=cg.at(-1);
  const cgEnergy=value.energy;
  const sdEnergy=sd.at(-1).energy;
  const cgResidual=value.residual;
  const initial=cg[0].energy;
  const explanation=step===0 ? '两种算法从相同起点出发。比较第一次线搜索，然后观察方向如何分开。'
    : '第 '+step+' 轮，共轭梯度能量差 '+display(cgEnergy)+'，最速下降能量差 '+display(sdEnergy)+'。';
  const checks=step>=2?[{
    label:'二维共轭梯度相对残差', actual:cgResidual/(cg[0].residual||1), expected:'不超过 10⁻¹⁰',
    pass:cgResidual<=1e-10*(cg[0].residual||1),
  }]:[];
  return {condition,start,trace,step,totalSteps:stepCount,initial,cg,sd,cgEnergy,sdEnergy,cgResidual,explanation,checks};
}

export function conjugateGradientVisual(_parameters,r) {
  const left=358,right=746,centerX=548,centerY=159,scale=20;
  const px=x=>centerX+x*scale;
  const py=y=>centerY-y*scale;
  const norms=[5.2,4.4,3.4,2.6,1.8,.95];
  const contours=norms.map((v,i)=>'<ellipse cx="'+centerX+'" cy="'+centerY+'" rx="'+(scale*v/Math.sqrt(r.condition))+'" ry="'+scale*v
    +'" transform="rotate(-30 '+centerX+' '+centerY+')" fill="'+(i%2===0?'#eaf0df':'#f1f3e9')
    +'" stroke="#88ad97" stroke-width="1.35"/>').join('');
  const upperAxes=line(left,centerY,right,centerY,grid)+line(centerX,54,centerX,264,grid)
    +benchText(right-3,centerY-8,'x₁','font-size="16" text-anchor="end"')+benchText(centerX+7,64,'x₂','font-size="16"');
  const selected=[['sd',r.sd,ochre],['cg',r.cg,green]].filter(([id])=>r.trace==='both'||id===r.trace);
  const track=(values,color,X,Y,dashed)=>{
    const tip=values.at(-1);
    return '<polyline points="'+values.map(v=>X(v)+','+Y(v)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="3.5" '
      +(dashed?'stroke-dasharray="7 4" ':'')+'stroke-linecap="round" stroke-linejoin="round"/>'
      +'<circle cx="'+X(tip)+'" cy="'+Y(tip)+'" r="9" fill="'+color+'" opacity=".21"/>'
      +'<circle cx="'+X(tip)+'" cy="'+Y(tip)+'" r="4.4" fill="'+color+'" stroke="#faf6ec" stroke-width="1.6"/>';
  };
  const traces=selected.map(([id,history,color])=>track(history,color,v=>px(v.point[0]),v=>py(v.point[1]),id==='sd')).join('');
  const top=317,bottom=420;
  const chartX=step=>left+(right-left)*step/r.totalSteps;
  const chartY=energy=>top+(bottom-top)*Math.max(0,Math.min(12,-Math.log10(Math.max(1e-12,energy/(r.initial||1)))))/12;
  const chartAxes=['1','10⁻⁴','10⁻⁸','10⁻¹²'].map((label,i)=>{
    const y=top+(bottom-top)*i/3;
    return line(left,y,right,y,grid)+benchText(left-8,y+5,label,'font-size="13" text-anchor="end"');
  }).join('')
    +[0,6,12,18].map(s=>line(chartX(s),top,chartX(s),bottom,grid)+benchText(chartX(s),bottom+17,s,'font-size="14" text-anchor="middle"')).join('');
  const plots=selected.map(([id,history,color])=>track(history.map((v,i)=>({...v,i})),color,v=>chartX(v.i),v=>chartY(v.energy),id==='sd')).join('');
  const legend=selected.map(([id,,color],i)=>line(left+i*150,456,left+20+i*150,456,color,'stroke-width="3"'+(id==='sd'?' stroke-dasharray="5 3"':''))
    +benchText(left+26+i*150,461,id==='sd'?'最速下降':'共轭梯度','font-size="16"')).join('');
  const drawing=benchText(left,34,'等高线与迭代轨迹','font-size="20" font-weight="650"')
    +contours+upperAxes+traces+benchText(left,300,'相对能量差','font-size="18" font-weight="650"')
    +chartAxes+plots+legend+benchText(right,461,'迭代轮次','font-size="14" text-anchor="end"');
  return benchScene('conjugateGradient',{label:'二次型的等高线和迭代轨迹。'+r.explanation,kicker:'当前迭代',
    value:r.step,unit:'轮',detail:'条件数 '+display(r.condition),drawing});
}
