import { benchScene, benchText } from './bench-scene.js';

const methods={repeat:'每次沿用同一预算',last:'只查看末次',split:'分配整体预算'};

export const sequentialLooksDefinition = {
  subject:'data',
  label:'重复查看与误报风险',
  courseId:'data-experiment-design',
  chapterId:'data-experiment-design-decision-rules',
  instrument:true,
  intro:'同一组数据越收越多。逐次比较不校正、只看末次和分预算时整个过程的误报概率。',
  fields:[
    ['looks','预定查看次数',2,8,1,2,'次'],
    ['batch','每批观测数',2,6,1,4,'条'],
    ['alpha','总体目标误报率',1,12.5,.25,6.25,'%'],
  ],
  select:['focus','边界显示方案',Object.entries(methods),'repeat'],
  presets:[
    ['两次核对',{looks:2,batch:4,alpha:6.25,focus:'repeat'}],
    ['六次查看',{looks:6,batch:4,alpha:5,focus:'repeat'}],
    ['分配六次预算',{looks:6,batch:4,alpha:5,focus:'split'}],
  ],
  metrics:[['look','已查看','次'],['last','只看末次','%'],['repeat','反复同门槛','%'],['split','分配误报预算','%']],
  frameInterval:720,
  formula:'累计误报=Σ 各预定时点首次越界的概率。分预算的每次边际概率≤α/K。',
  assumption:'教学零假设为独立公平二元事件，单侧检验，查看时刻在运行前固定。每次只数尚未越界的路径。曲线使用固定样例便于观察，精确概率来自全部路径。',
  guide:'先复核两次查看时第 4 条和第 8 条的门槛。把查看次数改成六次再比较三种误报读数，观察分预算何时会令早期边界不可达。',
};

const methodIds=Object.keys(methods);
const clamp=(value,lo,hi,fallback)=>Number.isFinite(value)?Math.max(lo,Math.min(hi,value)):fallback;

function nextCoin(distribution) {
  const next=Array(distribution.length+1).fill(0);
  for(let i=0;i<distribution.length;i++){
    next[i]+=distribution[i]/2;
    next[i+1]+=distribution[i]/2;
  }
  return next;
}

// Smallest success count with one-sided tail probability at most budget.
function limitFor(distribution,budget) {
  let threshold=null, probability=0;
  for(let k=distribution.length-1;k>=0;k--){
    if(probability+distribution[k]>budget+Number.EPSILON) break;
    probability+=distribution[k];
    threshold=k;
  }
  return threshold;
}

function absorb(distribution,threshold) {
  if(threshold===null) return 0;
  let mass=0;
  for(let count=threshold;count<distribution.length;count++){
    mass+=distribution[count];
    distribution[count]=0;
  }
  return mass;
}

function exactLooks(observedLooks,lookCount,batch,alpha) {
  let all=[1];
  const alive={repeat:[1],last:[1],split:[1]};
  const cumulative={repeat:0,last:0,split:0};
  const rounds=[];
  for(let look=1;look<=observedLooks;look++){
    for(let i=0;i<batch;i++){
      all=nextCoin(all);
      for(const method of methodIds) alive[method]=nextCoin(alive[method]);
    }
    const threshold=limitFor(all,alpha);
    const boundaries={
      repeat:threshold,last:look===lookCount?threshold:null,split:limitFor(all,alpha/lookCount),
    };
    const first={};
    for(const method of methodIds){
      first[method]=absorb(alive[method],boundaries[method]);
      cumulative[method]+=first[method];
    }
    rounds.push({look,n:look*batch,boundaries,first,risk:{...cumulative}});
  }
  return { rounds,cumulative };
}

const standardized=(hits,n)=>(2*hits-n)/Math.sqrt(n);

// Fixed original classroom samples. Their paths explain the stopping process.
// Risk calculation uses exact binary probability, never these samples.
function samplePaths(rounds,focus) {
  return [145,61,28209,8181,30337,55108].map(seed=>{
    let state=seed,hits=0;
    const points=[];
    for(const round of rounds){
      const prior=points.at(-1)?.n ?? 0;
      for(let n=prior+1;n<=round.n;n++){
        state=(Math.imul(state,1664525)+1013904223)>>>0;
        hits+=state>>>31;
        points.push({n,hits,z:standardized(hits,n)});
      }
      const bound=round.boundaries[focus];
      if(bound!==null&&hits>=bound) return {points,firstCross:points.at(-1)};
    }
    return {points,firstCross:null};
  });
}

export function sequentialLooks(parameters,frame=0) {
  const lookCount=Math.round(clamp(parameters.looks,2,8,2));
  const batch=Math.round(clamp(parameters.batch,2,6,4));
  const alpha=clamp(parameters.alpha,1,12.5,6.25)/100;
  const focus=Object.hasOwn(methods,parameters.focus)?parameters.focus:'repeat';
  const look=Math.round(clamp(frame,0,lookCount,0));
  const {rounds,cumulative}=exactLooks(look,lookCount,batch,alpha);
  const current=rounds.at(-1);
  return {
    step:look,totalSteps:lookCount,look,batch,alpha,focus,rounds,...cumulative,
    paths:samplePaths(rounds,focus),
    summary: current
      ? '已观察 '+current.n+' 条。按所选方案，'+boundaryLabel(current,focus)+'。累加首次越界概率。'
      : '按预设批次推进，只在预定时点检查成功次数。',
  };
}

function boundaryLabel(round,method) {
  const value=round.boundaries[method];
  return value===null?'本次没有可达边界':'至少 '+value+' 次成功才越界';
}

const percent = value => String(Number((100*value).toFixed(5)))+'%';
const accent=['#168782','#215a83','#8c713c','#497c99','#4c9f8c','#879da9'];

export function sequentialLooksVisual(_parameters,result) {
  const left=381,right=750,top=76,bottom=335;
  const totalSamples=result.totalSteps*result.batch;
  const scale=Math.max(3,Math.ceil(Math.sqrt(totalSamples)));
  const x=n=>left+(right-left)*n/totalSamples;
  const y=z=>bottom-(bottom-top)*(z+scale)/(2*scale);
  const heading=benchText(left,29,'公平结果下的累积轨迹','fill="#274f48" font-size="20" font-weight="650"');
  const axis=benchText(left,59,'累计标准分','fill="#274f48" font-size="15"');
  const vertical=Array.from({length:result.totalSteps+1},(_,i)=>{
    const t=i*result.batch;
    return '<path d="M'+x(t)+' '+top+'V'+bottom+'" stroke="#aebcb4" stroke-opacity=".55"/>'
      +benchText(x(t),bottom+21,t,'text-anchor="middle" fill="#365a51" font-size="14"');
  }).join('');
  const horizontal=[-scale,0,scale].map(z=>'<path d="M'+left+' '+y(z)+'H'+right+'" stroke="#aebcb4" stroke-opacity=".6"/>'
    +benchText(left-9,y(z)+5,z,'text-anchor="end" fill="#365a51" font-size="14"')).join('');
  const lines=result.paths.map((path,i)=>{
    if(!path.points.length) return '';
    const d=path.points.map(({n,z})=>'L'+x(n)+' '+y(z)).join(' ');
    const endpoint=path.firstCross;
    return '<path d="M'+x(0)+' '+y(0)+' '+d+'" fill="none" stroke="'+accent[i]+'" stroke-width="2" opacity=".76"/>'
      +(endpoint?'<circle cx="'+x(endpoint.n)+'" cy="'+y(endpoint.z)+'" r="4" fill="#bb5c2e"><title>该示例首次越界</title></circle>':'');
  }).join('');
  const boundaryPoints=result.rounds.filter(round=>round.boundaries[result.focus]!==null).map(round=>({
    x:x(round.n),y:y(standardized(round.boundaries[result.focus],round.n)),
  }));
  const boundary=boundaryPoints.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#ab582b"><title>该次成功数门槛</title></circle>').join('')
    +(boundaryPoints.length>1?'<polyline points="'+boundaryPoints.map(p=>p.x+','+p.y).join(' ')+'" fill="none" stroke="#bf5d36" stroke-dasharray="4 4" stroke-width="2"/>':'');
  const current=result.rounds.at(-1);
  const comparison=benchText(365,433,'末次 '+percent(result.last),'fill="#3a6256" font-size="15"')
    +benchText(490,433,'重复 '+percent(result.repeat),'fill="#9c4a25" font-size="15"')
    +benchText(632,433,'分预算 '+percent(result.split),'fill="#236960" font-size="15"');
  const drawing=heading+axis+'<rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'" rx="6" fill="#f4f5ed"/>'
    +vertical+horizontal+lines+boundary+benchText(right,377,'累计观测数','text-anchor="end" fill="#365a51" font-size="15"')
    +benchText(365,404,current?boundaryLabel(current,result.focus):'橙点表示可达的查看门槛','fill="#455c54" font-size="15"')
    +comparison;
  return benchScene('sequentialLooks',{
    label:'已查看 '+result.look+' 次。只看末次 '+percent(result.last)+'。反复使用同预算 '+percent(result.repeat)+'。分配预算 '+percent(result.split)+'。',
    kicker:'累计误报概率',value:percent(result[result.focus]),detail:methods[result.focus],
    drawing,
  });
}
