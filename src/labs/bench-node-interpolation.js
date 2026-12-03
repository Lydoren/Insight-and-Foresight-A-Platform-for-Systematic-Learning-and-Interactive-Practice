import { benchScene, benchText } from './bench-scene.js';

const equalInk='#ffd374', chebInk='#90dfe0', truthInk='#f1f2de', board='#123529', grid='#315445';
const fixedGridPoints=361;
const number=value=>value===0?'0':Math.abs(value)<.001?value.toExponential(2):String(Number(value.toPrecision(4)));

export const nodeInterpolationDefinition = {
  subject:'math', label:'节点选择与龙格现象',
  courseId:'math-numerical', chapterId:'math-numerical-transfer', instrument:true,
  intro:'换节点位置，比较相同次数的多项式在采样点之间会差多少。',
  fields:[['maxNodes','节点数上限',3,21,2,15,'个']],
  select:['range','核查范围',[['whole','全区间：−1 到 1'],['edge','右端：0.65 到 1']],'whole'],
  presets:[['3 点对照',{maxNodes:3,range:'whole'}],['15 点查右端',{maxNodes:15,range:'edge'}]],
  metrics:[['nodeCount','当前节点数','个'],['equalError','等距最大误差',''],['chebError','切比雪夫最大误差','']],
  formula:'f(x)=1/(1+25x²)。xⱼ=−cos(πj/(n−1))；wⱼ=1/∏ₘ≠ⱼ(xⱼ−xₘ)，p(x)=Σwⱼf(xⱼ)/(x−xⱼ) ÷ Σwⱼ/(x−xⱼ)。',
  assumption:'两组插值均在 [−1,1] 上构造，节点命中时返回原读数。每一步使用 361 个固定核查位置估计最大误差，有限网格的最大值不等于理论上界。“右端”仅改变核查窗口。误差图中零值及低于 10⁻⁵ 的值落在底线。',
  guide:'先定位三个共同节点，再计算两条候选曲线。逐步增加节点，先对照真值曲线，再切到右端检查两条插值线的峰值。',
  frameInterval:620,
};

const runge=x=>1/(1+25*x*x);
const weights=nodes=>nodes.map((x,i)=>1/nodes.reduce((prod,y,j)=>i===j?prod:prod*(x-y),1));

function interpolator(nodes) {
  const factors=weights(nodes), values=nodes.map(runge);
  return x=>{
    let denominator=0,numerator=0;
    for(let i=0;i<nodes.length;i++){
      const diff=x-nodes[i];
      if(Math.abs(diff)<=1e-13) return values[i];
      const term=factors[i]/diff;
      numerator+=term*values[i];
      denominator+=term;
    }
    return numerator/denominator;
  };
}

export function nodeInterpolation(parameters={},frame=0) {
  const raw=Number.isFinite(parameters.maxNodes)?Math.round((parameters.maxNodes-3)/2):6;
  const totalSteps=1+Math.min(9,Math.max(0,raw));
  const step=Number.isFinite(frame)?Math.max(0,Math.min(totalSteps,Math.round(frame))):0;
  const fitting=step>0;
  const nodeCount=3+2*Math.max(0,step-1);
  const start=parameters.range==='edge' ? .65 : -1;
  const build=position=>Array.from({length:nodeCount},(_,j)=>j===(nodeCount-1)/2?0:position(j/(nodeCount-1)));
  const equalNodes=build(j=>2*j-1), chebNodes=build(j=>-Math.cos(Math.PI*j));
  const equalAt=fitting?interpolator(equalNodes):null;
  const chebAt=fitting?interpolator(chebNodes):null;
  const points=Array.from({length:fixedGridPoints},(_,j)=>{
    const x=start+(1-start)*j/(fixedGridPoints-1);
    const actual=runge(x);
    if(!fitting) return {x,actual};
    const equal=equalAt(x),cheb=chebAt(x);
    return {x,actual,equal,cheb,equalError:Math.abs(actual-equal),chebError:Math.abs(actual-cheb)};
  });
  if(!fitting) return {nodeCount,step,totalSteps,start,points,equalNodes,chebNodes,equalError:null,chebError:null,
    explanation:'先在 −1、0、1 标出三个共同节点。按下一步计算这三个节点的插值曲线与核查误差。',checks:[]};
  const maxFor=key=>points.reduce((best,point)=>point[key]>best[key]?point:best,points[0]);
  const equalPeak=maxFor('equalError'),chebPeak=maxFor('chebError');
  const equalError=equalPeak.equalError, chebError=chebPeak.chebError;
  const explanation='两组都使用 '+nodeCount+' 个节点。共同核查网格中，等距最大误差 '+number(equalError)+' 出现在 x='+number(equalPeak.x)
    +'，切比雪夫最大误差 '+number(chebError)+' 出现在 x='+number(chebPeak.x)+'。';
  const nodeError=Math.max(...equalNodes.map(x=>Math.abs(equalAt(x)-runge(x))),...chebNodes.map(x=>Math.abs(chebAt(x)-runge(x))));
  const checks=[
    {label:'节点命中检查', actual:nodeError, expected:0, pass:nodeError<=1e-12},
    {label:'每组使用相同数量的节点', actual:equalNodes.length, expected:chebNodes.length, pass:equalNodes.length===chebNodes.length},
  ];
  return {nodeCount,step,totalSteps,start,points,equalNodes,chebNodes,equalError,chebError,equalPeak,chebPeak,explanation,checks};
}

export function nodeInterpolationVisual(_parameters,result) {
  const {points,start,equalNodes,chebNodes,step}=result;
  const fitting=step>0;
  const px=x=>369+390*(x-start)/(1-start);
  const high=fitting?Math.max(1,...points.flatMap(p=>[p.actual,p.equal,p.cheb])):1;
  const low=fitting?Math.min(0,...points.flatMap(p=>[p.equal,p.cheb])):0;
  const py=y=>210-130*(y-low)/(high-low);
  const logLow=-5;
  const logHigh=Math.max(-1,Math.ceil(Math.log10(Math.max(result.equalError,result.chebError))));
  const sy=y=>431-130*(Math.max(logLow,Math.log10(y))-logLow)/(logHigh-logLow);
  const line=(x1,y1,x2,y2,stroke,attr='')=>'<line x1="'+x1+'" x2="'+x2+'" y1="'+y1+'" y2="'+y2+'" stroke="'+stroke+'" '+attr+'/>';
  const text=(x,y,value,attributes='')=>benchText(x,y,value,'fill="'+truthInk+'" '+attributes);
  const poly=(key,y,stroke,dash='')=>{
    const d=points.map((p,i)=>(i?'L':'M')+px(p.x).toFixed(1)+','+y(p[key]).toFixed(1)).join(' ');
    return '<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="2.7" '+dash+'/>';
  };
  const heading=(x,y,label)=>text(x,y,label,'font-size="19" font-weight="650"');
  const upperTicks=[low,(low+high)/2,high].map(v=>line(369,py(v),759,py(v),grid)+text(364,py(v)+5,number(v),'text-anchor="end" font-size="14"')).join('');
  const lowerTicks=[logLow,Math.round((logLow+logHigh)/2),logHigh].map(v=>line(369,sy(10**v),759,sy(10**v),grid)+text(364,sy(10**v)+5,'10^'+v,'text-anchor="end" font-size="14"')).join('');
  const ticks=[start,(start+1)/2,1].map(x=>line(px(x),79,px(x),210,grid)+line(px(x),301,px(x),431,grid)+text(px(x),453,number(x),'text-anchor="middle" font-size="14"')).join('');
  const beads=(nodes,ink,dy)=>nodes.filter(x=>x>=start-1e-13).map(x=>'<circle cx="'+px(x)+'" cy="'+(py(runge(x))+dy)+'" r="3" fill="'+ink+'"/>').join('');
  const legend=(x,y,label,ink,dash='')=>line(x,y-5,x+19,y-5,ink,'stroke-width="2.7" '+dash)+text(x+25,y,label,'font-size="16"');
  const dashed='stroke-dasharray="6 4"';
  const drawing='<rect x="321" y="20" width="465" height="220" rx="10" fill="'+board+'"/>'
    +'<rect x="321" y="251" width="465" height="212" rx="10" fill="'+board+'"/>'
    +heading(343,48,'节点与插值曲线')+legend(507,64,'真值',truthInk)+legend(578,64,'等距',equalInk)+legend(649,64,'切比雪夫',chebInk,dashed)
    +ticks+upperTicks+lowerTicks+line(369,79,369,210,truthInk)+line(369,210,759,210,truthInk)
    +poly('actual',py,truthInk)+(fitting?poly('equal',py,equalInk)+poly('cheb',py,chebInk,dashed):'')
    +beads(equalNodes,equalInk,-3)+beads(chebNodes,chebInk,3)
    +heading(343,278,'绝对误差（对数刻度）')+line(369,301,369,431,truthInk)+line(369,431,759,431,truthInk)
    +(fitting?poly('equalError',sy,equalInk)+poly('chebError',sy,chebInk,dashed)
       :text(430,368,'下一步计算两条插值曲线'));
  return benchScene('nodeInterpolation',{label:result.explanation,kicker:'本轮节点',value:String(result.nodeCount),unit:'个',
    detail:!fitting?'已定位节点':start<0?'全区间核对':'右端放大',drawing});
}
