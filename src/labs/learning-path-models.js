const clamp = (value, min, max, initial) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : initial;
const frame = (value, max) => Math.round(clamp(value, 0, max, 0));
const check = (label, actual, expected, tolerance = 1e-9) => ({ label, actual, expected, pass: Math.abs(actual - expected) <= tolerance });
const definition = (subject, label, courseId, chapterId, settings) => ({ subject, label, courseId, chapterId, instrument: true, ...settings });

export const learningPathDefinitions = {
  safeguardedNewton: definition('math', '牛顿法与保根区间', 'math-numerical', 'numerical-case', {
    fields: [['target','平方目标 a',.5,8,.5,2,''],['start','初始近似',0,4,.25,1,'']],
    select: ['method','迭代策略',[['guarded','保根保护'],['plain','直接牛顿法']],'guarded'],
    metrics: [['value','当前近似',''],['residual','方程残差',''],['width','保根区间宽度','']],
    frameInterval: 650,
    intro: '观察切线候选，核对保护回退与区间包含的根。',
    formula: 'f(x)=x²−a；牛顿候选 x−f(x)/(2x)。保护模式每四轮二分一次，越界或导数为零时也二分。',
    assumption: 'a>0，只寻找非负根。初始区间为 [0,max(1,a)]；保护模式把初值限制在区间内。直接模式不提供保根区间证明。固定演示12轮，残差小于10⁻¹²时保持结果。',
    guide: '先将初值设为0，比较直接方法与保护方法。再比较同一轮的残差和区间宽度：二者表达不同信息。',
  }),
  embeddedSampling: definition('cs','采样、量化与缓存','cs-embedded','cs-embedded-buffer-and-time-budget', {
    fields: [['samplePeriod','采样周期',10,60,10,20,'ms'],['servicePeriod','处理周期',20,100,10,40,'ms'],['capacity','缓存容量',2,10,1,6,'条'],['bits','ADC 位数',4,12,1,8,'位']],
    select: ['signal','输入信号',[['wave','周期电压'],['constant','恒定 1 V']],'wave'],
    metrics: [['acquired','已采样','条'],['processed','已处理','条'],['dropped','缓存丢弃','条']],
    frameInterval: 220,
    intro: '把电压样本写入循环缓存，观察服务不足何时丢失记录。',
    formula: 'Δ=3.2/2ᵇ V，码值=min(2ᵇ−1,⌊U/Δ⌋)；已采样=已处理+缓存中+已丢弃。',
    assumption: '固定模拟0—240 ms，每步10 ms。t=0采样；同刻先处理队首再采样。处理每次取一条，满缓存丢弃新样本；未模拟CPU中断开销、噪声或真实硬件。',
    guide: '保持采样周期20 ms，将处理周期由40改为20 ms。比较丢弃数；再只改变ADC位数，判断它是否改变排队速度。',
  }),
  boltzmannLevels: definition('physics','能级占据与热平衡','physics-statistical','physics-statistical-partition-function', {
    fields: [['temperature','约化温度 kBT/ε',.2,4,.1,1,''],['gap','能级间隔',.5,2,.25,1,'ε'],['degeneracy','中间能级简并度',1,4,1,2,'']],
    metrics: [['partition','配分函数 Z',''],['mean','平均能量','ε'],['heatCapacity','热容 C/kB','']],
    frameInterval: 720,
    intro: '从能级权重逐步构造概率，再核对平均能量和涨落。',
    formula: 'wᵢ=gᵢexp(−Eᵢ/θ)，Z=Σwᵢ，Pᵢ=wᵢ/Z；C/kB=Var(E)/θ²。E以ε计，θ=kBT/ε。',
    assumption: '固定三能级0、Δ、2Δ，简并度为1、g、1，与热库平衡。能级不随温度改变；演示的是概率和期望，不是一次粒子抽样或材料的全部能谱。',
    guide: '先只提高温度，再只提高中间能级简并度，比较占据变化。高温极限按简并度分配，未必三层等概率。',
  }),
  neuralBackprop: definition('data','一次误差反传','data-neural','data-neural-backpropagation', {
    fields: [['input','输入 x',-2,2,.25,1,''],['target','目标 y',0,2,.25,1,''],['weight','输入权重 w',-1,1,.1,.5,''],['rate','学习率 η',0,2,.1,.2,'']],
    metrics: [['gradient','权重梯度',''],['nextWeight','更新后权重',''],['nextLoss','更新后损失','']],
    frameInterval: 700,
    intro: '沿计算链反传误差，用中心差分核对梯度，再观察一次更新。',
    formula: 'z=wx，h=ReLU(z)，ŷ=h；L=(ŷ−y)²/2，∂L/∂w=(ŷ−y)·1[z>0]·x。',
    assumption: '固定输出权重为1、偏置为0，只有一个可训练权重与一个样本。z=0处采用梯度0的约定，但不声称ReLU可导；中心差分跨越折点时不作一致性判定。',
    guide: '在正区间核对解析梯度与中心差分，再把权重移到负区间。最后提高学习率，检查一次更新是否总能降低损失。',
  }),
};

export function safeguardedNewton(parameters = {}, progress = 0) {
  const target=clamp(parameters.target,.5,8,2), start=clamp(parameters.start,0,4,1), guarded=parameters.method!=='plain';
  const totalSteps=12, step=frame(progress,totalSteps), f=x=>x*x-target;
  let lower=0, upper=Math.max(1,target), value=guarded?Math.min(start,upper):start, stopped=false;
  const history=[{value,lower,upper,kind:'初值',from:value,candidate:null}];
  for(let i=1;i<=step;i++) {
    const from=value, candidate=from===0?null:from-f(from)/(2*from);
    let kind='牛顿切线';
    if(stopped){kind=history.at(-1).kind;}
    else if(Math.abs(f(from))<1e-12){stopped=true;kind='保持收敛结果';}
    else if(guarded){
      const fallback=candidate===null||!Number.isFinite(candidate)||candidate<=lower||candidate>=upper||i%4===0;
      value=fallback?(lower+upper)/2:candidate;kind=fallback?'二分保护':'牛顿切线';
      if(f(value)>0)upper=value;else if(f(value)<0)lower=value;else{lower=value;upper=value;}
    }else if(candidate===null||!Number.isFinite(candidate)){stopped=true;kind='导数为零，停止';}
    else value=candidate;
    history.push({value,lower,upper,kind,from,candidate});
  }
  const residual=Math.abs(f(value)), last=history.at(-1), width=guarded?upper-lower:null;
  const checks=[check('残差复算',residual,Math.abs(value*value-target))];
  if(guarded)checks.push(check('区间保留非负根',Number(f(lower)<=1e-10&&f(upper)>=-1e-10),1));
  return {target,start,guarded,step,totalSteps,value,residual,width,lower,upper,history,last,checks,
    explanation:last.kind+'：当前 x='+value.toFixed(6)+'，f(x)='+f(value).toFixed(6)+'。'};
}

export function embeddedSampling(parameters = {}, progress = 0) {
  const quantizePeriod=(key,min,max,fallback)=>Math.round(clamp(parameters[key],min,max,fallback)/10)*10;
  const samplePeriod=quantizePeriod('samplePeriod',10,60,20),servicePeriod=quantizePeriod('servicePeriod',20,100,40);
  const capacity=Math.round(clamp(parameters.capacity,2,10,6)),bits=Math.round(clamp(parameters.bits,4,12,8));
  const step=frame(progress,24),totalSteps=24,time=step*10,levels=2**bits,delta=3.2/levels;
  const voltage=t=>{
    if(parameters.signal==='constant')return 1;
    // The synthetic signal is exactly zero-phase at each integer half-period.
    // Avoid sin(2π)'s floating residual crossing an ADC threshold by one code.
    const sine=t%100===0?0:Math.sin(2*Math.PI*t/200);
    return 1.6+1.2*sine;
  };
  const slots=Array(capacity).fill(null),samples=[],events=[];let head=0,tail=0,queued=0,processed=0,dropped=0;
  for(let t=0;t<=time;t+=10){
    if(t>0&&t%servicePeriod===0&&queued){const record=slots[head];slots[head]=null;head=(head+1)%capacity;queued--;processed++;events.push({time:t,type:'处理',code:record.code});}
    if(t%samplePeriod===0){
      const input=voltage(t),code=Math.min(levels-1,Math.floor(input/delta)),midpoint=(code+.5)*delta;
      const record={time:t,input,code,midpoint,dropped:queued===capacity};samples.push(record);
      if(queued===capacity){dropped++;events.push({time:t,type:'丢弃',code});}
      else{slots[tail]=record;tail=(tail+1)%capacity;queued++;events.push({time:t,type:'入队',code});}
    }
  }
  const acquired=samples.length,lastSample=samples.at(-1);
  return {samplePeriod,servicePeriod,capacity,bits,step,totalSteps,time,delta,levels,slots,head,tail,queued,acquired,processed,dropped,samples,events,lastSample,
    curve:Array.from({length:49},(_,i)=>({time:i*5,value:voltage(i*5)})),
    checks:[check('记录守恒',acquired,processed+queued+dropped),check('量化误差界',Number(samples.every(s=>Math.abs(s.input-s.midpoint)<=delta/2+1e-12)),1)],
    explanation:'当前 '+time+' ms；缓存 '+queued+'/'+capacity+' 条。'+(dropped?'新到样本因缓存已满而丢弃。':'当前尚无样本因缓存已满而丢弃。')};
}

export function boltzmannLevels(parameters = {}, progress = 0) {
  const temperature=clamp(parameters.temperature,.2,4,1),gap=clamp(parameters.gap,.5,2,1),degeneracy=Math.round(clamp(parameters.degeneracy,1,4,2));
  const step=frame(progress,5),totalSteps=5,energy=[0,gap,2*gap],g=[1,degeneracy,1];
  const weights=energy.map((e,i)=>g[i]*Math.exp(-e/temperature)),z=weights.reduce((s,w)=>s+w,0),probabilities=weights.map(w=>w/z);
  const mean=energy.reduce((s,e,i)=>s+e*probabilities[i],0),variance=energy.reduce((s,e,i)=>s+(e-mean)**2*probabilities[i],0);
  const average=theta=>{const w=energy.map((e,i)=>g[i]*Math.exp(-e/theta)),sum=w.reduce((s,v)=>s+v,0);return energy.reduce((s,e,i)=>s+e*w[i]/sum,0);};
  const finiteHeat=(average(temperature+1e-5)-average(temperature-1e-5))/2e-5;
  return {temperature,gap,degeneracy,step,totalSteps,energy,g,weights,probabilities,
    partition:step>=2?z:null,mean:step>=4?mean:null,heatCapacity:step>=5?variance/temperature**2:null,variance:step>=5?variance:null,
    checks:step>=5?[check('概率归一化',probabilities.reduce((s,p)=>s+p,0),1),check('热容与温度差分',variance/temperature**2,finiteHeat,2e-7)]:[],
    explanation:['列出能级和简并度。','分别计算未归一化权重。','相加得到配分函数 Z。','每个权重除以 Z，得到能级概率。','按概率加权得到平均能量。','比较涨落公式与平均能量的温度差分。'][step]};
}

export function neuralBackprop(parameters = {}, progress = 0) {
  const input=clamp(parameters.input,-2,2,1),target=clamp(parameters.target,0,2,1),weight=clamp(parameters.weight,-1,1,.5),rate=clamp(parameters.rate,0,2,.2);
  const step=frame(progress,5),totalSteps=5,z=weight*input,prediction=Math.max(0,z),loss=(prediction-target)**2/2;
  const gradient=z>0?(prediction-target)*input:0,epsilon=1e-5;
  const objective=w=>(Math.max(0,w*input)-target)**2/2;
  const finiteDifference=(objective(weight+epsilon)-objective(weight-epsilon))/(2*epsilon);
  const differentiable=Math.abs(z)>Math.abs(input)*epsilon||input===0;
  const nextWeight=weight-rate*gradient,nextLoss=objective(nextWeight);
  return {input,target,weight,rate,step,totalSteps,z,prediction,loss,differentiable,
    gradient:step>=3?gradient:null,finiteDifference:step>=4?finiteDifference:null,
    nextWeight:step>=5?nextWeight:null,nextLoss:step>=5?nextLoss:null,
    checks:step>=4&&differentiable?[check('链式梯度与中心差分',gradient,finiteDifference,1e-7)]:[],
    explanation:['读取输入和当前权重。','前向计算 z、ReLU 与预测。','用目标值计算半平方损失。','沿计算链求权重梯度。',differentiable?'用独立扰动权重的损失差分核对梯度。':'差分区间跨过 ReLU 折点，不能用普通导数一致性判定。',nextLoss<=loss?'本次更新未增加样本损失；还需要独立数据检查泛化。':'本次更新增加了损失；学习率过大可能越过较优位置。'][step]};
}

export const learningPathModels={safeguardedNewton,embeddedSampling,boltzmannLevels,neuralBackprop};
