const bound=(value,min,max,fallback)=>Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback;
const integer=(value,min,max,fallback)=>Math.round(bound(value,min,max,fallback));
const near=(label,actual,expected)=>({label,actual,expected,pass:Math.abs(actual-expected)<1e-9});
export const teachingPhysicsDataDefinitions={
 impactRestitution:{subject:'physics',label:'碰撞、冲量与恢复系数',courseId:'physics-statics',chapterId:'physics-statics-5',instrument:true,
  fields:[['mass1','物体一质量',.5,3,.5,1,'kg'],['mass2','物体二质量',.5,3,.5,2,'kg'],['velocity1','物体一初速度',1,5,.5,3,'m/s'],['velocity2','物体二初速度',-2,2,.5,0,'m/s'],['restitution','恢复系数 e',0,1,.1,.5,'']],
  metrics:[['momentum','总动量','kg·m/s'],['kinetic','当前动能','J'],['lostEnergy','动能减少','J']],frameInterval:70,
  intro:'跟随两物体相遇，核对动量、冲量和未保留的平动动能。',
  formula:'v₁=(m₁u₁+m₂u₂−m₂e(u₁−u₂))/(m₁+m₂)；v₂=(m₁u₁+m₂u₂+m₁e(u₁−u₂))/(m₁+m₂)。',
  assumption:'一维正碰、无外冲量，恢复系数0≤e≤1。初始中心位置−3 m与0 m，接触中心距0.6 m；碰撞瞬时完成，0—5 s每步0.05 s。若不相向接近则不发生碰撞。动能减少进入未模拟的内能或形变等，不表示总能量消失。',
  guide:'固定两物体初态，分别比较e=0、0.5、1的动量与动能。再把物体二速度调到不小于物体一，解释为何没有冲量。'},
 trainingImputer:{subject:'data',label:'缺失填补与验证隔离',courseId:'data-features',chapterId:'data-features-missing',instrument:true,
  fields:[['trainLast','末个训练观测',4,12,1,8,'h'],['validationShift','验证观测偏移',0,20,2,0,'h']],
  select:['fitScope','拟合使用的数据',[['training','只用训练集'],['pooled','混入验证集（对照错误）']],'training'],
  metrics:[['fillValue','拟合填充值','h'],['validationMean','填补后验证均值','h'],['sensitivity','填充值对验证偏移的斜率','h/h']],frameInterval:750,
  intro:'把拟合与应用分开，检查验证数值是否影响了填补规则。',
  formula:'训练均值=(2+4+6+末个训练观测)/4；混合均值额外使用两个验证观测，分母变成6。',
  assumption:'合成观测时长，训练为[2,缺失,4,6,缺失,8] h，验证为[20,缺失,22,缺失] h；两组边界事先固定。只演示均值填补与缺失标记，不据此声称缺失机制可忽略或模型准确率提高。',
  guide:'先只用训练集，固定对照后改变验证偏移，填充值应保持不变。再切换错误的混合拟合，观察验证数据如何改变规则。'}
};
export function impactRestitution(p={},frame=0){
 const mass1=bound(p.mass1,.5,3,1),mass2=bound(p.mass2,.5,3,2),u1=bound(p.velocity1,1,5,3),u2=bound(p.velocity2,-2,2,0),e=bound(p.restitution,0,1,.5);
 const step=integer(frame,0,100,0),totalSteps=100,time=step*.05,relative=u1-u2,contactTime=relative>0?2.4/relative:null,collided=contactTime!==null&&time>=contactTime;
 const initialMomentum=mass1*u1+mass2*u2,initialKinetic=(mass1*u1*u1+mass2*u2*u2)/2;
 const after1=(initialMomentum-mass2*e*relative)/(mass1+mass2),after2=(initialMomentum+mass1*e*relative)/(mass1+mass2);
 const v1=collided?after1:u1,v2=collided?after2:u2;
 const position=(x,u,v,t)=>contactTime!==null&&t>=contactTime?x+u*contactTime+v*(t-contactTime):x+u*t;
 const x1=position(-3,u1,after1,time),x2=position(0,u2,after2,time);
 const momentum=mass1*v1+mass2*v2,kinetic=(mass1*v1*v1+mass2*v2*v2)/2,lostEnergy=initialKinetic-kinetic;
 const impulse1=mass1*(v1-u1),impulse2=mass2*(v2-u2),mu=mass1*mass2/(mass1+mass2);
 const ends=[-3,0,position(-3,u1,after1,5),position(0,u2,after2,5)];
 return {step,totalSteps,time,mass1,mass2,u1,u2,e,v1,v2,x1,x2,contactTime,collided,initialMomentum,initialKinetic,momentum,kinetic,lostEnergy,impulse1,impulse2,
  domain:[Math.min(...ends)-1,Math.max(...ends)+1],
  checks:[near('总动量守恒',momentum,initialMomentum),near('两物体冲量相反',impulse1+impulse2,0),near('动能减少公式',lostEnergy,collided?mu*(1-e*e)*relative*relative/2:0)],
  explanation:collided?'碰撞后：两物体动量变化相反，恢复系数决定相对分离速度。':relative<=0?'后方物体没有追近前方物体，本次不会碰撞。':'尚未相遇；当前两物体保持各自初速度。'};
}
export function trainingImputer(p={},frame=0){
 const trainLast=bound(p.trainLast,4,12,8),validationShift=bound(p.validationShift,0,20,0),pooled=p.fitScope==='pooled',step=integer(frame,0,5,0),totalSteps=5;
 const train=[2,null,4,6,null,trainLast],validation=[20+validationShift,null,22+validationShift,null];
 const trainObserved=train.filter(v=>v!==null),validObserved=validation.filter(v=>v!==null);
 const fitValues=pooled?[...trainObserved,...validObserved]:trainObserved;
 const fitted=fitValues.reduce((sum,v)=>sum+v,0)/fitValues.length;
 const filledTrain=step>=2?train.map(v=>v??fitted):train,filledValidation=step>=3?validation.map(v=>v??fitted):validation;
 const trainingMean=trainObserved.reduce((sum,v)=>sum+v,0)/4;
 return {step,totalSteps,trainLast,validationShift,pooled,train,validation,filledTrain,filledValidation,trainMask:train.map(v=>Number(v===null)),validationMask:validation.map(v=>Number(v===null)),
  fillValue:step>=1?fitted:null,validationMean:step>=3?filledValidation.reduce((a,b)=>a+b,0)/4:null,sensitivity:step>=5?(pooled?1/3:0):null,
  referenceFill:step>=4?trainingMean:null,
  checks:step>=5?[near('未缺失值保持不变',Number(train.every((v,i)=>v===null||filledTrain[i]===v)&&validation.every((v,i)=>v===null||filledValidation[i]===v)),1),near('缺失标记数量',train.filter(v=>v===null).length+validation.filter(v=>v===null).length,4),near('训练隔离条件',Number(!pooled),1)]:[],
  explanation:['先固定训练与验证的分组边界。',pooled?'当前混入验证观测拟合，已产生信息泄漏。':'只用训练组的非缺失观测拟合均值。','用已拟合规则处理训练组，保留缺失标记。','验证组只应用已拟合规则，不重新拟合。','与仅训练拟合的规则核对。',pooled?'验证偏移每增加1 h，填充值增加1/3 h，隔离检查未通过。':'验证观测改变不会改变训练填充值，隔离检查通过。'][step]};
}
export const teachingPhysicsDataModels={impactRestitution,trainingImputer};

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const f=n=>n===null?'—':Number(n.toFixed(4)).toString();
const t=(x,y,v,a='')=>`<text x="${x}" y="${y}" ${a}>${esc(v)}</text>`;
const l=(x1,y1,x2,y2,a='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${a}/>`;
const box=(x,y,w,h,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${a}/>`;
let serial=0;
function shell(label,draw){const id='teaching-scene-'+(++serial);return `<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 800 460" role="img" aria-label="${esc(label)}"><defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#a16d3f"/></marker></defs><g font-family="NotoSC,sans-serif" font-size="17" fill="#23413d">${draw(id)}</g></svg>`;}
function impactVisual(_p,r){return shell(`碰撞第${r.step}步，时间${f(r.time)}秒，总动量${f(r.momentum)}，动能${f(r.kinetic)}焦耳`,id=>{
 const X=x=>66+(x-r.domain[0])/(r.domain[1]-r.domain[0])*666;
 let svg=t(48,34,'一维碰撞 · t = '+f(r.time)+' s','font-size="24" font-weight="650"')+t(748,34,'e = '+f(r.e),'text-anchor="end"');
 const cart=(x,y,m,v,color)=>box(x-43,y-28,86,38,`rx="5" fill="${color}" opacity=".3" stroke="#956332"`)+`<circle cx="${x-27}" cy="${y+13}" r="8" fill="#646963"/><circle cx="${x+27}" cy="${y+13}" r="8" fill="#646963"/>`+t(x,y-4,f(m)+' kg','text-anchor="middle"')+(Math.abs(v)>1e-9?l(x,y-45,x+Math.sign(v)*Math.min(75,Math.abs(v)*20),y-45,`stroke="#a16d3f" stroke-width="3" marker-end="url(#${id})"`):'')+t(x,y+46,f(v)+' m/s','text-anchor="middle" font-size="15"');
 // Separate lanes preserve legibility at contact. Centers use the same spatial scale.
 svg+=l(48,166,750,166,'stroke="#bdb4a5" stroke-width="2"')+l(48,278,750,278,'stroke="#bdb4a5" stroke-width="2"')+cart(X(r.x1),148,r.mass1,r.v1,'#c99d65')+cart(X(r.x2),260,r.mass2,r.v2,'#91a8a3');
 for(let i=0;i<5;i++){const x=r.domain[0]+(r.domain[1]-r.domain[0])*i/4;svg+=t(X(x),316,f(x),'text-anchor="middle" font-size="13"');}
 svg+=t(745,338,'位置 / m','text-anchor="end" font-size="15"');
 const barMax=r.initialKinetic,width=370;
 svg+=t(48,367,'碰撞前动能')+box(245,350,width,21,'fill="#d3b58b"')+t(748,367,f(r.initialKinetic)+' J','text-anchor="end"');
 svg+=t(48,402,'当前动能')+box(245,385,r.kinetic/barMax*width,21,'fill="#a16d3f"')+t(748,402,f(r.kinetic)+' J','text-anchor="end"');
 return svg+t(48,443,'同一位置刻度分两行绘制；图标尺寸不代表物体尺寸。','font-size="15" fill="#786b5a"');
 });}
function imputerVisual(_p,r){return shell(`缺失填补第${r.step}步，${r.pooled?'混合拟合，存在验证泄漏':'仅训练拟合'}，填充值${f(r.fillValue)}小时`,()=>{
 const color='#277d78';let svg=t(48,34,'拟合规则与应用数据分开','font-size="24" font-weight="650"');
 svg+=box(230,65,340,58,`rx="5" fill="${r.pooled?'#f5e8dc':'#e1eeea'}" stroke="${color}"`)+t(400,89,r.pooled?'训练 + 验证参与拟合':'仅训练集拟合','text-anchor="middle" font-size="17"')+t(400,114,'填充值 '+f(r.fillValue)+' h','text-anchor="middle" font-size="21"');
 svg+=l(400,123,400,148,`stroke="${color}" stroke-width="2"`)+l(80,148,720,148,`stroke="${color}" stroke-width="2"`);
 for(const x of [250,640])svg+=l(x,148,x,164,`stroke="${color}" stroke-width="2"`)+`<path d="M${x-5} 158L${x} 166L${x+5} 158" fill="none" stroke="${color}" stroke-width="2"/>`;
 const table=(x,y,label,raw,filled,mask,applied)=>{
  const width=label==='训练集'?422:282,cell=(width-60)/raw.length;
  let result=t(x,y,label+' / h','font-size="20" font-weight="650"')+t(x,y+42,'原始','font-size="15"')+t(x,y+87,applied?'应用后':'待应用','font-size="15"');
  const cellValue=v=>v===null?'—':Number(v.toFixed(2)).toString();
  raw.forEach((v,i)=>{const left=x+60+i*cell;result+=box(left,y+17,cell-3,35,`fill="${v===null?'#f2ede3':'none'}" stroke="#b4c8c2"`)+t(left+(cell-3)/2,y+40,cellValue(v),'text-anchor="middle"');result+=box(left,y+62,cell-3,35,`fill="${v===null&&applied?'#d6ebe3':'none'}" stroke="#b4c8c2"`)+t(left+(cell-3)/2,y+86,cellValue(filled[i]),'text-anchor="middle"');});
  result+=t(x,y+129,'缺失标记：'+mask.join('  '),'font-size="15"');return result;
 };
 svg+=table(48,184,'训练集',r.train,r.filledTrain,r.trainMask,r.step>=2)+table(500,184,'验证集',r.validation,r.filledValidation,r.validationMask,r.step>=3);
 svg+=t(48,366,r.step>=4?'仅训练拟合的核对值：'+f(r.referenceFill)+' h':'先拟合，再把同一规则用于两组数据。','font-size="19"');
 svg+=t(48,406,r.step>=5?'验证偏移对填充值的斜率：'+f(r.sensitivity)+' h/h':'隔离检查将在最后一步展开。','font-size="19"');
 return svg+t(48,443,r.pooled?'当前为错误对照：验证观测参与了拟合。':'改变验证观测不会改变训练填补规则。',`font-size="16" fill="${r.pooled?'#aa5e38':color}"`);
 });}
export const teachingPhysicsDataVisuals={impactRestitution:impactVisual,trainingImputer:imputerVisual};
