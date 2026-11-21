const bounded = (x, lower, upper, fallback) => Number.isFinite(x) ? Math.max(lower, Math.min(upper, x)) : fallback;
const integer = (x, lower, upper, fallback) => Math.round(bounded(x, lower, upper, fallback));
const stepAt = (frame, total) => integer(frame, 0, total, 0);
const standard = (subject, label, courseId, chapterId, settings) => ({subject,label,courseId,chapterId,instrument:true,...settings});

export const continuityDefinitions = {
  fixedPointConvergence: standard('math','不动点迭代与蛛网图','math-fixed-points','math-fixed-points-contraction',{
    intro:'改变斜率和初值，比较单侧收敛、交替收敛与离开不动点。',
    frameInterval:420,
    fields:[['slope','斜率 q',-1.2,1.2,.1,.5,''],['start','初值 x₀',-1,3,.25,0,''],['target','参考点 r',-1,3,.25,2,'']],
    metrics:[['value','当前迭代值',''],['error','到选定点 r 的距离',''],['residual','方程残差','']],
    formula:'g(x)=r+q(x−r)，xₙ=r+qⁿ(x₀−r)。',
    assumption:'定义域为实数。q=1 时 g(x)=x，每一点都是不动点。q=−1 时非平凡初值在两点之间交替。图轴固定于当前参数完整轨迹的范围。',
    guide:'从 q=0.5 调到 −0.5，观察路径怎样改变。再用 |q|>1 检查误差是缩小还是放大。',
  }),
  prefixForwarding: standard('cs','最长前缀逐条匹配','cs-address-routing','cs-address-routing-longest-prefix',{
    intro:'逐条比较目的地址与路由项，观察默认项如何被更长前缀替换。',
    frameInterval:690,
    fields:[['octet','目的地址末段',0,255,1,130,'']],
    select:['routes','路由表',[['full','启用全部条目'],['fallback','撤下 /26 条目']],'full'],
    metrics:[['checked','已检查路由','项'],['matched','匹配路由','项'],['length','当前最长前缀','位']],
    formula:'地址与掩码逐位相与后等于网络地址，则符合该前缀。所有匹配中选择前缀最长者。',
    assumption:'目的地址固定在文档示例网段 192.0.2.0/24，末段可调。表中每条前缀唯一，只演示路由选择，不发送网络数据。',
    guide:'先对比 .130 与 .200。再撤下 /26，判断 .130 应从哪个端口转发。',
  }),
  coupledModes: standard('physics','双质量弹簧的振动模态','physics-vibration-modes','physics-vibration-modes-coupled-modes',{
    intro:'在共用坐标尺度上观察同相和反相振动，并核对两种角频率。',
    frameInterval:65,
    fields:[['mass','每块质量',.5,4,.25,2,'kg'],['wall','两端弹簧刚度',4,26,1,18,'N/m'],['coupling','中间弹簧刚度',0,20,1,7,'N/m']],
    metrics:[['inPhase','同相角频率','rad/s'],['outPhase','反相角频率','rad/s'],['time','模拟时间','s']],
    formula:'ω同=√(k/m)，ω反=√((k+2kc)/m)。',
    assumption:'两质量相等，两端弹簧刚度相等，无摩擦和阻尼。两行各自是一次独立试验，振幅图形放大，箭头表示当前速度方向。',
    guide:'保持两端弹簧不变，增大中间弹簧刚度。检查哪一种角频率随之改变。',
  }),
  monteCarloPi: standard('data','蒙特卡洛估计圆周率','data-monte-carlo','data-monte-carlo-estimation-error',{
    intro:'在单位正方形生成点，按落入四分之一圆的比例估计 π。',
    frameInterval:105,
    fields:[['seed','随机种子',1,100,1,42,''],['samples','最多抽点',200,4000,200,1000,'个']],
    metrics:[['count','累计抽点','个'],['estimate','当前估计 π',''],['standardError','估计标准误','']],
    formula:'π̂=4H/n，SE≈4√(p̂(1−p̂)/n)。',
    assumption:'使用固定算法与可调种子的伪随机点。每帧增加一批点。图中只绘制最近 400 点，累计估计使用全部已生成点。样本全部在圆内或圆外时，暂不显示代入式标准误。',
    guide:'保持种子不变，把采样规模加倍。比较估计变化和标准误变化，再换一个种子观察随机波动。',
  }),
  complexQuotient: standard('math','复变差商的方向检验','math-complex-analysis','math-complex-analysis-complex-derivative',{
    intro:'从水平、竖直与斜向靠近 1+i，比较三个差商。',
    frameInterval:370,
    fields:[['offset','初始步长',.1,1,.1,.8,'']],
    select:['rule','函数',[['square','平方 z²'],['conjugate','共轭 z̄']],'square'],
    metrics:[['h','当前步长',''],['spread','最大方向差商距离','']],
    formula:'平方的差商为 2z₀+h，共轭的差商为 h̄/h。',
    assumption:'仅比较三个方向只能找反例。平方可直接化简并证明任意方向极限，共轭只需两个方向不同即可反证。',
    guide:'从平方切换到共轭。检查步长变小时，差商投影是否会合到一点。',
  }),
  remainderMachine: standard('cs','读二进制的余数自动机','cs-computability','cs-computability-finite-state',{
    intro:'逐位输入固定长度的二进制编号，比较余数状态与整数除法。',
    frameInterval:620,
    fields:[['input','输入编号',0,63,1,22,'']],
    metrics:[['prefix','已读前缀的值',''],['state','当前余数',''],['step','已读位数','位']],
    formula:'在右端加入二进制位 b 后，余数更新为 (2r+b) mod 3。',
    assumption:'字符串固定六位，允许前导零。开始状态为余数 0。只有全部位读完才按终态判定整除。',
    guide:'检查编号 21 与 22，记录最后一位如何改变终态。解释为什么需要三个不同的状态。',
  }),
  twoPointCalibration: standard('physics','两点标定与温度核对','physics-measurement','physics-measurement-calibration',{
    intro:'由低温、高温两个标定点建立线性模型，再把未知电压换算成温度。',
    frameInterval:440,
    fields:[['low','20 °C 标定电压',.5,1.5,.05,1,'V'],['high','60 °C 标定电压',2.5,4,.05,3,'V'],['read','待换算电压',0,5,.05,2,'V']],
    metrics:[['gain','比例系数','V/°C'],['offset','电压截距','V'],['temp','待测温度','°C']],
    formula:'U=aT+b，a=(U₂−U₁)/(T₂−T₁)，T=(U−b)/a。',
    assumption:'固定两温度为 20、60 °C，只演示线性标定。落在区间外的读数仍可代入求值，可信性需要另外验证。',
    guide:'用 1 V、3 V 两点预测读数 2 V，再把电压移到两标定点之外，区分内插和外推。',
  }),
  eventDeduplication: standard('data','重复事件与日汇总','data-pipeline','data-pipeline-idempotent-merge',{
    intro:'逐条重放事件，比较附加写入与按事件编号归并的日订单量。',
    frameInterval:640,
    select:['method','处理规则',[['unique','按事件 ID 去重'],['append','每条记录直接计入']],'unique'],
    fields:[['copies','E-101 额外重放',0,3,1,1,'条']],
    metrics:[['input','已收到','条'],['distinct','不同事件编号','个'],['count','两天汇总','单']],
    formula:'去重规则下，日订单量为按事件发生日划分的不同事件编号数。',
    assumption:'固定合成事件，重复编号的原始属性相同。晚到记录仍按发生日归档。真实系统的冲突版本、修订和跨批去重需要单独约定。',
    guide:'分别运行两种规则，检查重复记录是否改变结果，再观察晚到事件进入哪一天。',
  }),
};

function fixedPointConvergence(p = {}, frame = 0) {
  const slope=bounded(p.slope,-1.2,1.2,.5), start=bounded(p.start,-1,3,0), target=bounded(p.target,-1,3,2);
  const totalSteps=14, step=stepAt(frame,totalSteps);
  const trajectory=Array.from({length:totalSteps+1},(_,i)=>target+slope**i*(start-target));
  const value=trajectory[step];
  return {slope,start,target,totalSteps,step,trajectory,value,error:Math.abs(value-target),residual:Math.abs((slope-1)*(value-target))};
}
const routeTable = [
  {prefix:'0.0.0.0/0',length:0,min:0,max:255,port:'默认口'},
  {prefix:'192.0.2.0/24',length:24,min:0,max:255,port:'端口 A'},
  {prefix:'192.0.2.128/25',length:25,min:128,max:255,port:'端口 B'},
  {prefix:'192.0.2.128/26',length:26,min:128,max:191,port:'端口 C'},
];
function prefixForwarding(p = {}, frame = 0) {
  const octet=integer(p.octet,0,255,130), rows=p.routes==='fallback'?routeTable.slice(0,3):routeTable;
  const totalSteps=rows.length, step=stepAt(frame,totalSteps);
  const hits=rows.slice(0,step).filter(rule=>octet>=rule.min&&octet<=rule.max);
  const match=hits.reduce((best,rule)=>!best||rule.length>best.length?rule:best,null);
  return {octet,rows,totalSteps,step,checked:step,matched:hits.length,match,length:match?.length ?? null,port:match?.port ?? '—'};
}

function coupledModes(p = {}, frame = 0) {
  const mass=bounded(p.mass,.5,4,2),k=bounded(p.wall,4,26,18),kc=bounded(p.coupling,0,20,7);
  const inPhase=Math.sqrt(k/mass),outPhase=Math.sqrt((k+2*kc)/mass);
  const totalSteps=128,step=stepAt(frame,totalSteps),time=step/32;
  const mode=omega=>({displacement:.06*Math.cos(omega*time),velocity:-.06*omega*Math.sin(omega*time)});
  return {mass,k,kc,totalSteps,step,time,inPhase,outPhase,same:mode(inPhase),opposite:mode(outPhase)};
}

function monteCarloPi(p = {}, frame = 0) {
  const samples=integer(p.samples,200,4000,1000), totalSteps=40,step=stepAt(frame,totalSteps);
  const count=Math.floor(samples*step/totalSteps), dots=[], trace=[];
  let state=integer(p.seed,1,100,42), hits=0;
  const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32;};
  for (let i=1;i<=count;i++) {
    const x=next(),y=next(),inside=x*x+y*y<=1;
    if(inside)hits++;
    if(i>count-400)dots.push({x,y,inside});
    if(i%Math.max(1,Math.floor(samples/80))===0||i===count)trace.push({n:i,estimate:4*hits/i});
  }
  const fraction=count?hits/count:null;
  return {step,totalSteps,count,samples,dots,trace,hits,estimate:fraction===null?null:4*fraction,
    standardError:fraction>0&&fraction<1?4*Math.sqrt(fraction*(1-fraction)/count):null};
}

function complexQuotient(p = {}, frame = 0) {
  const start=bounded(p.offset,.1,1,.8),totalSteps=20,step=stepAt(frame,totalSteps),h=start*2**(-step/2);
  const directions=[[1,0],[0,1],[Math.SQRT1_2,Math.SQRT1_2]];
  const square=p.rule!=='conjugate';
  const quotients=directions.map(([x,y])=>square?[2+h*x,2+h*y]:[x*x-y*y,-2*x*y]);
  const spread=Math.max(...quotients.flatMap(([x,y])=>quotients.map(([a,b])=>Math.hypot(x-a,y-b))));
  return {step,totalSteps,h,directions,quotients,spread,square};
}

function remainderMachine(p = {}, frame = 0) {
  const input=integer(p.input,0,63,22),totalSteps=6,step=stepAt(frame,totalSteps);
  const bits=input.toString(2).padStart(6,'0').split('').map(Number);
  let prefix=0,state=0;
  const states=[0];
  for(const bit of bits.slice(0,step)){prefix=2*prefix+bit;state=(2*state+bit)%3;states.push(state);}
  return {input,totalSteps,step,bits,prefix,state,states};
}

function twoPointCalibration(p = {}, frame = 0) {
  const low=bounded(p.low,.5,1.5,1),high=bounded(p.high,2.5,4,3),read=bounded(p.read,0,5,2);
  const totalSteps=4,step=stepAt(frame,totalSteps),gain=(high-low)/40,offset=low-20*gain,temp=(read-offset)/gain;
  return {step,totalSteps,low,high,read,gain:step>=2?gain:null,offset:step>=2?offset:null,temp:step>=4?temp:null,
    extrapolation:read<low||read>high};
}

function eventDeduplication(p = {}, frame = 0) {
  const copies=integer(p.copies,0,3,1);
  const rows=[['E-101',0],['E-102',0],...Array.from({length:copies},()=>['E-101',0]),['E-103',1],['E-104',0],['E-105',1]];
  const totalSteps=rows.length,step=stepAt(frame,totalSteps),through=rows.slice(0,step),unique=p.method!=='append';
  const seen=new Set(), daily=[0,0], processed=[];
  for(const [key,day] of through) {
    const repeated=seen.has(key);
    seen.add(key);
    if(!unique||!repeated)daily[day]++;
    processed.push({key,day,repeated});
  }
  return {step,totalSteps,rows,processed,daily,distinct:seen.size,unique,input:step,count:daily[0]+daily[1]};
}

export const continuityModels={fixedPointConvergence,prefixForwarding,coupledModes,monteCarloPi,complexQuotient,remainderMachine,twoPointCalibration,eventDeduplication};
