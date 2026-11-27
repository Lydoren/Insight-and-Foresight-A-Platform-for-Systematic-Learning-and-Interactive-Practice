// Deterministic teaching models. Scenes only consume the computed current state.
const clamp = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const frameAt = (value, max) => Math.round(clamp(value, 0, max, 0));
const check = (label, actual, expected, tolerance = 1e-9) => ({label, actual, expected, pass:Math.abs(actual-expected)<=tolerance});

export const definitions = {
  scaleFlume: {
    subject:'physics', label:'缩尺水槽与弗劳德相似', instrument:true,
    courseId:'physics-similarity', chapterId:'physics-similarity-competing-similarity',
    fields:[['scale','缩尺分母 n',2,50,1,20,''],['speed','原型流速',.1,2,.1,.6,'m/s'],['depth','原型水深',.1,1,.05,.3,'m']],
    select:['rule','模型速度规则',[['froude','保持弗劳德数'],['equal','与原型同速']],'froude'],
    metrics:[['modelSpeed','模型流速','m/s'],['modelDepth','模型水深','m'],['froudeRatio','模型 / 原型 Fr',''],['reynoldsRatio','模型 / 原型 Re','']],
    frameInterval:100,
    intro:'为有自由液面的模型选择缩尺速度，并检查另一个相似条件是否仍匹配。',
    formula:'λ=1/n；Fr=v/√(gh)，保持 Fr：vₘ=vₚ√λ，hₘ=λhₚ，tₘ=tₚ√λ。同水温同流体：Reₘ/Reₚ=(vₘ/vₚ)λ。',
    assumption:'固定原型特征长度10 m、g=9.81 m/s²、水运动黏度ν=10⁻⁶ m²/s。以水深计算Fr和Re；两槽分别放大示意，不计算波形、船舶阻力或自由液面流场。匹配Fr不意味着黏性作用也相似。',
    guide:'保持Fr时比较相同缩放时刻的x/L。改成同速后，模型是否超前？再检查Re比，说明这次相似实验保留了什么、舍弃了什么。',
  },
  residualMonitor: {
    subject:'data', label:'残差窗口与运行监测', instrument:true,
    courseId:'data-operations', chapterId:'data-operations-drift',
    fields:[['shift','后期偏移量',-.6,.6,.05,.2,''],['window','窗口长度',4,20,1,10,'条'],['threshold','平均残差阈值',.04,.3,.02,.12,''],['delay','真实标签延迟',0,8,1,2,'步']],
    select:['pattern','变化方式',[['ramp','逐渐偏移'],['step','突然偏移'],['spike','单次尖峰']],'ramp'],
    metrics:[['windowMean','窗口平均残差',''],['mae','窗口平均绝对误差',''],['available','已到达标签','条'],['alarm','窗口报警（1=是）','']],
    frameInterval:220,
    intro:'等待真实结果到达，逐步重算误差；比较窗口长度、阈值和标签延迟。',
    formula:'冻结预测ŷ=1；eₜ=yₜ−ŷₜ。当前窗口取最近W条已到标签；满窗且|平均残差|>阈值时报警。MAE=Σ|eₜ|/窗口样本数。',
    assumption:'使用固定历史残差和确定性演示序列，不是实时业务数据或随机抽样。第25条起引入指定变化；标签延迟d步，当前时刻只使用t≤当前步−d的数据。正常参考带为历史残差均值±3s，报警阈值由用户另设，不作置信区间或误报率保证。窗口未满时不判正常或异常。',
    guide:'先观察变化开始后的等待区，再减小窗口。报警能否更早、会不会对单次尖峰过于敏感？负偏移也应触发检查；不能用尚未到达的真实标签评价模型。',
  },
};

export function scaleFlume(parameters = {}, progress = 0) {
  const scale=Math.round(clamp(parameters.scale,2,50,20)),speed=clamp(parameters.speed,.1,2,.6),depth=clamp(parameters.depth,.1,1,.3);
  const rule=parameters.rule==='equal'?'equal':'froude',lambda=1/scale,totalSteps=100,step=frameAt(progress,totalSteps);
  const gravity=9.81,viscosity=1e-6,prototypeLength=10,modelLength=prototypeLength*lambda,modelDepth=depth*lambda;
  const modelSpeed=rule==='froude'?speed*Math.sqrt(lambda):speed;
  const prototypeTime=step/totalSteps*prototypeLength/speed,modelTime=prototypeTime*Math.sqrt(lambda);
  const prototypeDistance=speed*prototypeTime,modelDistance=modelSpeed*modelTime;
  const prototypePosition=prototypeDistance/prototypeLength,modelPosition=modelDistance/modelLength;
  const prototypeFr=speed/Math.sqrt(gravity*depth),modelFr=modelSpeed/Math.sqrt(gravity*modelDepth);
  const prototypeRe=speed*depth/viscosity,modelRe=modelSpeed*modelDepth/viscosity;
  const froudeRatio=modelFr/prototypeFr,reynoldsRatio=modelRe/prototypeRe;
  const checks=[check('水深的几何比例',modelDepth/depth,lambda),check('Re比例复算',reynoldsRatio,(modelSpeed/speed)*lambda)];
  if(rule==='froude')checks.push(check('弗劳德数一致',froudeRatio,1),check('缩放时刻的无量纲位移',modelPosition,prototypePosition));
  return {scale,speed,depth,rule,lambda,step,totalSteps,gravity,viscosity,prototypeLength,modelLength,modelDepth,modelSpeed,
    prototypeTime,modelTime,prototypeDistance,modelDistance,prototypePosition,modelPosition,prototypeFr,modelFr,prototypeRe,modelRe,froudeRatio,reynoldsRatio,
    positionDifference:modelPosition-prototypePosition,displayMax:rule==='froude'?1:Math.sqrt(scale),checks,
    explanation:rule==='froude'
      ? '两槽按tₘ=tₚ√λ比较，x/L重合；Re比为λ的3/2次方，黏性相似未同时保持。'
      : '几何缩小却保持相同流速时，Fr模型/原型=√n。按重力相似时刻比较，模型无量纲位移更大；同速不能保持Fr。'};
}

const historicalResiduals=Object.freeze([-.03,.02,-.01,.04,-.04,.01,-.02,.03]);
const average=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
export function residualMonitor(parameters = {}, progress = 0) {
  const shift=clamp(parameters.shift,-.6,.6,.2),window=Math.round(clamp(parameters.window,4,20,10));
  const threshold=clamp(parameters.threshold,.04,.3,.12),delay=Math.round(clamp(parameters.delay,0,8,2));
  const pattern=['ramp','step','spike'].includes(parameters.pattern)?parameters.pattern:'ramp';
  const totalSteps=60,step=frameAt(progress,totalSteps),available=Math.max(0,step-delay),prediction=1,changeAt=25;
  const baselineMean=average(historicalResiduals),baselineSigma=Math.sqrt(historicalResiduals.reduce((sum,e)=>sum+(e-baselineMean)**2,0)/(historicalResiduals.length-1));
  // Materialize only arrived labels. Future/pending ground truth is not returned.
  const series=Array.from({length:available},(_,index)=>{
    const t=index+1;
    const fraction=pattern==='step'?Number(t>=changeAt):pattern==='spike'?Number(t===changeAt):Math.max(0,Math.min(1,(t-changeAt+1)/24));
    const residual=historicalResiduals[index%historicalResiduals.length]+shift*fraction;
    return {t,arrival:t+delay,prediction,observed:prediction+residual,residual};
  });
  const windowRows=series.slice(-window),windowFull=windowRows.length===window;
  const windowMean=windowRows.length?average(windowRows.map(row=>row.residual)):null;
  const mae=windowRows.length?average(windowRows.map(row=>Math.abs(row.residual))):null;
  const alarm=windowFull?Number(Math.abs(windowMean)>threshold):null;
  const history=series.map((row,index)=>{
    const rows=series.slice(Math.max(0,index-window+1),index+1),mean=average(rows.map(value=>value.residual)),full=rows.length===window;
    return {t:row.t,arrival:row.arrival,mean,full,alarm:full&&Math.abs(mean)>threshold};
  });
  const firstAlertAt=history.find(row=>row.alarm)?.arrival??null;
  const pending=Array.from({length:step-available},(_,index)=>({t:available+index+1,prediction}));
  const status=!windowFull?'等待满窗':alarm?'超阈值，需复查':'窗口内未超阈值';
  const checks=[check('只使用当前已到标签',Number(series.every(row=>row.arrival<=step)),1),check('预测与已到/待到记录数',series.length+pending.length,step)];
  if(windowRows.length)checks.push(check('平均残差手算',windowMean,windowRows.reduce((sum,row)=>sum+row.observed-row.prediction,0)/windowRows.length));
  return {shift,window,threshold,delay,pattern,step,totalSteps,available,prediction,changeAt,series,pending,windowRows,windowFull,windowMean,mae,alarm,history,firstAlertAt,status,
    windowStart:windowRows[0]?.t??null,baselineMean,baselineSigma,baselineBand:3*baselineSigma,checks,
    explanation:'当前第'+step+'步；已到'+available+'条标签，待到'+pending.length+'条。'+(windowFull
      ? '最近'+window+'条已到标签的平均残差为'+windowMean.toFixed(4)+'；'+status+'。报警只提示复查，不说明变化原因。'
      : '窗口已有'+windowRows.length+'/'+window+'条，不提前判定正常或异常。')};
}

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const number=value=>value===null?'—':Number(value.toFixed(4)).toString();
const text=(x,y,value,extra='')=>`<text x="${x}" y="${y}" ${extra}>${esc(value)}</text>`;
const line=(x1,y1,x2,y2,extra='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
const poly=(points,extra='')=>`<polyline points="${points.map(point=>point.join(',')).join(' ')}" fill="none" ${extra}/>`;
let serial=0;
function svg(label,body) {
  const id='coverage-science-'+(++serial);
  return `<svg class="advanced-svg expansion-lab-plot learning-path-scene" viewBox="0 0 800 460" role="img" aria-label="${esc(label)}"><defs><linearGradient id="${id}-water" x2="0" y2="1"><stop stop-color="#bce4e2" stop-opacity=".8"/><stop offset="1" stop-color="#5caaa9" stop-opacity=".5"/></linearGradient><linearGradient id="${id}-wood" x2="0" y2="1"><stop stop-color="#d7b58a"/><stop offset=".5" stop-color="#ab7746"/><stop offset="1" stop-color="#d4ae80"/></linearGradient><marker id="${id}-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#a46b36"/></marker></defs><g font-family="NotoSC,sans-serif" font-size="17" fill="#294840">${body(id)}</g></svg>`;
}
function boat(x,y,width) {
  return `<g transform="translate(${x},${y})"><path d="M${-width/2} -9H${width/2}L${width*.33} 5H${-width*.36}Z" fill="#527c7b" stroke="#315653"/><path d="M${-width*.28} -10L${-width*.18} -22H${width*.24}L${width*.35} -10Z" fill="#faf7ef" stroke="#928d7d"/>${[-.12,.02,.16].map(offset=>`<rect x="${width*offset}" y="-20" width="${width*.09}" height="6" fill="#94becb"/>`).join('')}<path d="M0 -22V-36M-9 -30H11" stroke="#7b745f"/><path d="M${-width*.52} 8q${width*.5} 8 ${width*1.04} 0" fill="none" stroke="#fff" opacity=".8"/></g>`;
}
function flumeVisual(_parameters,result) {
  const r=result;
  return svg('缩尺1/'+r.scale+'，原型Fr '+number(r.prototypeFr)+'，模型Fr '+number(r.modelFr)+'；'+r.explanation,id=>{
    const X=u=>110+u/r.displayMax*370;
    function tank(y,label,position,depth,time,width) {
      const water=y+70-25*r.depth,base=y+119;
      const surface=`M68 ${water}Q118 ${water-5} 168 ${water}T268 ${water}T368 ${water}T468 ${water}T526 ${water}`;
      return text(66,y-8,label,'font-weight="650" font-size="20"')
        +`<path d="M60 ${y+12}V${base-12}Q60 ${base} 76 ${base}H518Q534 ${base} 534 ${base-12}V${y+12}" fill="#f4f1e9" stroke="#9f9a87" stroke-width="2"/>`
        +`<path d="${surface}V${base-6}H68Z" fill="url(#${id}-water)"/><path d="${surface}" fill="none" stroke="#77b9bb" stroke-width="2"/>`
        +`<path d="M58 ${base}H536V${base+9}H58Z" fill="url(#${id}-wood)"/><path d="M81 ${base+9}V${base+18}M510 ${base+9}V${base+18}" stroke="#b18b5e" stroke-width="10"/>`
        +boat(X(position),water,width)
        +line(X(position)-22,water+25,X(position)+24,water+25,`stroke="#a46b36" stroke-width="2.4" marker-end="url(#${id}-arrow)"`)
        +line(80,y+18,80,base-5,'stroke="#75928a"')
        +[0,.5,1].map(tick=>line(75,base-5-tick*(base-5-water),84,base-5-tick*(base-5-water),'stroke="#75928a"')).join('')
        +text(552,y+25,'水深 '+number(depth)+' m')+text(552,y+54,'时刻 '+number(time)+' s')
        +text(552,y+85,'x/L = '+number(position),'font-weight="650"');
    }
    return tank(38,'原型 · 10 m',r.prototypePosition,r.depth,r.prototypeTime,90)
      +tank(225,'模型 · '+number(r.modelLength)+' m',r.modelPosition,r.modelDepth,r.modelTime,60)
      +line(110,193,480,193,'stroke="#8d9b8f"')+[0,.5,1].map(tick=>text(110+370*tick,185,number(r.displayMax*tick),'text-anchor="middle" font-size="14"')).join('')+text(525,198,'x/L','font-size="14"')
      +text(60,398,'Fr 比 = '+number(r.froudeRatio)+'；Re 比 = '+number(r.reynoldsRatio),'font-weight="650" font-size="20"')
      +text(60,430,'两槽分别放大示意，水面不代表计算得到的波形。','font-size="15"')
      +text(740,430,'第 '+r.step+' / '+r.totalSteps+' 步','text-anchor="end" font-size="15"');
  });
}
function residualVisual(_parameters,result) {
  const r=result;
  return svg('当前第'+r.step+'步，已到'+r.available+'条标签，平均残差'+number(r.windowMean)+'；'+r.status,id=>{
    const X=t=>64+t/60*676,Y=value=>225-(value-.2)/1.6*144,R=value=>326-value/.8*47;
    const windowEnd=r.available,windowStart=r.windowStart===null?null:r.windowStart-.5;
    const shade=windowStart===null?'':`<rect x="${X(windowStart)}" y="69" width="${Math.max(0,X(windowEnd+.5)-X(windowStart))}" height="308" fill="#cce3d6" opacity=".38"/>`;
    const waiting=r.pending.length?`<rect x="${X(r.available)}" y="69" width="${X(r.step)-X(r.available)}" height="308" fill="#d8d9d2" opacity=".35"/>`:'';
    const grids=[0,15,30,45,60].map(t=>line(X(t),69,X(t),377,'stroke="#dce2d9"')+text(X(t),397,t,'text-anchor="middle" font-size="14"')).join('');
    const labels=[.4,1,1.6].map(value=>line(64,Y(value),740,Y(value),'stroke="#e0e4dc"')+text(51,Y(value)+5,value,'text-anchor="end" font-size="14"')).join('')
      +[-.6,0,.6].map(value=>line(64,R(value),740,R(value),'stroke="#e0e4dc"')+text(51,R(value)+5,value,'text-anchor="end" font-size="14"')).join('');
    const points=r.series.map(row=>`<circle cx="${X(row.t)}" cy="${Y(row.observed)}" r="3.5" fill="#277d78"/>`).join('');
    return text(64,28,'预测与已到达的观测','font-size="22" font-weight="650"')+text(740,28,'当前第 '+r.step+' 步','text-anchor="end"')
      +text(64,53,'绿色：观测  ·  虚线：冻结预测  ·  淡带：历史参考范围','font-size="14"')
      +shade+waiting+grids+labels
      +`<rect x="64" y="${Y(1+r.baselineBand)}" width="676" height="${Y(1-r.baselineBand)-Y(1+r.baselineBand)}" fill="#bdbfb5" opacity=".22"/>`
      +line(64,Y(1),X(r.step),Y(1),'stroke="#748b83" stroke-dasharray="6 4" stroke-width="2"')
      +poly(r.series.map(row=>[X(row.t),Y(row.observed)]),'stroke="#277d78" stroke-width="2"')+points
      +text(64,260,'残差 e = y − ŷ；粗线为已到标签的窗口均值','font-size="17" font-weight="650"')
      +[-1,1].map(sign=>line(64,R(sign*r.threshold),740,R(sign*r.threshold),'stroke="#b77939" stroke-dasharray="6 4"')).join('')
      +poly(r.series.map(row=>[X(row.t),R(row.residual)]),'stroke="#8aaea8" stroke-width="1.5"')
      +poly(r.history.filter(row=>row.full).map(row=>[X(row.t),R(row.mean)]),'stroke="#277d78" stroke-width="3"')
      +r.history.filter(row=>row.alarm).map(row=>`<circle cx="${X(row.t)}" cy="${R(row.mean)}" r="4" fill="#b77939"/>`).join('')
      +line(X(r.step),69,X(r.step),377,'stroke="#546e63" stroke-dasharray="3 4"')
      +text(64,428,r.status+' · 窗口 '+r.windowRows.length+'/'+r.window,'font-size="20" font-weight="650"')
      +text(740,428,r.pending.length+' 条标签等待中','text-anchor="end" font-size="16"')
      +text(64,452,'只绘制已知观测；橙色虚线是用户阈值，非置信区间。','font-size="14"');
  });
}

export const models={scaleFlume,residualMonitor};
export const visuals={scaleFlume:flumeVisual,residualMonitor:residualVisual};
export function compute(id,parameters,frame) {
  if(!Object.hasOwn(models,id))throw new RangeError('未知实验');
  return models[id](parameters,frame);
}
export function draw(id,parameters,frame) {
  if(!Object.hasOwn(visuals,id))throw new RangeError('未知实验');
  return visuals[id](parameters,compute(id,parameters,frame));
}
