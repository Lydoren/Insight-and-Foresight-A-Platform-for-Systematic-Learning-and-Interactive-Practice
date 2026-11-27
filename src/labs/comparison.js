import { learningPathDefinitions, learningPathModels } from './learning-path-models.js';

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=value=>value===null||value===undefined?'—':Number(value.toPrecision(6)).toString();
const colors={math:'#3c7353',cs:'#366fa7',physics:'#a36a35',data:'#277d78'};
const referenceColor='#8d647b';
export const hasTrajectoryComparison=id=>Object.hasOwn(learningPathModels,id);

// Both sides are replayed from their frozen conditions at the same current step.
// Saved scalar readings remain a separate historical snapshot.
export function compareLabConditions(id,parameters,referenceParameters,step){
 if(!hasTrajectoryComparison(id)||!referenceParameters)return null;
 const model=learningPathModels[id],config=learningPathDefinitions[id];
 const current=model(parameters,step),reference=model(referenceParameters,current.step),rows=[];
 const add=(at,label,unit,a,b)=>rows.push({at,label,unit,current:a,reference:b,delta:a===null||b===null?null:a-b});
 const changes=config.fields.map(([key,label,,,,initial,unit])=>({key,label,unit,before:referenceParameters[key]??initial,after:parameters[key]??initial}));
 if(config.select){const[key,label,options,initial]=config.select;const value=p=>options.find(([v])=>v===(p[key]??initial))?.[1]??initial;changes.push({key,label,unit:'',before:value(referenceParameters),after:value(parameters)});}
 const changed=changes.filter(row=>row.before!==row.after);
 let note='相同横轴与刻度；实线为当前，虚线为对照。';
 if(id==='safeguardedNewton'){
  current.history.forEach((a,i)=>{const b=reference.history[i];add(i,'近似 x','无量纲',a.value,b.value);add(i,'残差 |x²−a|','无量纲',Math.abs(a.value*a.value-current.target),Math.abs(b.value*b.value-reference.target));});
  if(current.target!==reference.target)note='目标 a 不同，两条轨迹求解不同方程，不能据此判断哪种策略更快。';
 }else if(id==='embeddedSampling'){
  for(let i=0;i<=current.step;i++){const a=model(parameters,i),b=model(referenceParameters,i);add(a.time,'缓存占用','条',a.queued,b.queued);add(a.time,'累计丢弃','条',a.dropped,b.dropped);}
  add(current.time,'最近样本重建电压','V',current.lastSample.midpoint,reference.lastSample.midpoint);
  add(current.time,'量化间隔 Δ','V',current.delta,reference.delta);
  note='横轴是实际模拟时间；阶梯线表示缓存占用，丢弃数在读数中核对。';
 }else if(id==='boltzmannLevels'){
  for(let i=0;i<3;i++){
   add(i,'能级 E','ε',current.energy[i],reference.energy[i]);add(i,'简并度 g','个',current.g[i],reference.g[i]);
   if(current.step>=1)add(i,'未归一化权重','无量纲',current.weights[i],reference.weights[i]);
   if(current.step>=3)add(i,'占据概率','%',current.probabilities[i]*100,reference.probabilities[i]*100);
  }
  if(current.step>=2)add(current.step,'配分函数 Z','无量纲',current.partition,reference.partition);
  if(current.step>=4)add(current.step,'平均能量','ε',current.mean,reference.mean);
  if(current.step>=5)add(current.step,'热容','kB',current.heatCapacity,reference.heatCapacity);
  note='并列比较同一编号能级；改变间隔会改变其能量，改变简并度会改变其统计权重。';
 }else{
  add(0,'输入 x','无量纲',current.input,reference.input);add(0,'初始权重 w','无量纲',current.weight,reference.weight);
  if(current.step>=1){add(1,'线性值 z','无量纲',current.z,reference.z);add(1,'预测 ŷ','无量纲',current.prediction,reference.prediction);}
  if(current.step>=2)add(2,'更新前损失','无量纲',current.loss,reference.loss);
  if(current.step>=3)add(3,'解析梯度','无量纲',current.gradient,reference.gradient);
  if(current.step>=4)add(4,'中心差分梯度','无量纲',current.differentiable?current.finiteDifference:null,reference.differentiable?reference.finiteDifference:null);
  if(current.step>=5){add(5,'更新后权重','无量纲',current.nextWeight,reference.nextWeight);add(5,'更新后损失','无量纲',current.nextLoss,reference.nextLoss);}
  note='两组条件沿同一计算链推进；尚未到达的结果不显示。折点处不作普通导数一致性判断。';
 }
 return {id,subject:config.subject,step:current.step,totalSteps:current.totalSteps,current,reference,rows,changes:changed,note,
  differenceWarning:changed.length>1?'同时改变了多个条件，差异不能只归因于其中一个。':''};
}

export function comparisonCSVRows(comparison){
 if(!comparison)return [];
 const rows=[['同步说明','比较步',comparison.step,'步']];
 for(const row of comparison.rows){
  const label=`${row.at} / ${row.label}`;
  rows.push(['同步当前',label,row.current,row.unit],['同步对照',label,row.reference,row.unit],['同步差值',label,row.delta,row.unit==='%'?'百分点':row.unit]);
 }
 return rows;
}

const text=(x,y,value,attrs='')=>`<text x="${x}" y="${y}" ${attrs}>${esc(value)}</text>`;
const line=(x1,y1,x2,y2,attrs='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}/>`;
const rect=(x,y,w,h,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
function graph(comparison,color){
 const cs=comparison.id==='embeddedSampling';
 const rows=comparison.rows.filter(row=>row.label===(cs?'缓存占用':'近似 x'));
 const xMax=cs?240:12,low=cs?0:Math.min(0,...rows.flatMap(row=>[row.current,row.reference]));
 const dataMax=Math.max(1,...rows.flatMap(row=>[row.current,row.reference]));
 const high=cs?Math.ceil(dataMax/4)*4:dataMax*1.12;
 const X=x=>68+x/xMax*652,Y=y=>322-(y-low)/(high-low)*210;
 let svg=text(68,86,cs?'缓存占用 / 条':'当前近似 x / 无量纲','font-size="19" font-weight="650"');
 for(let i=0;i<=4;i++){const v=low+(high-low)*i/4;svg+=line(68,Y(v),720,Y(v),'stroke="#d9dfd9"')+text(56,Y(v)+5,Number(v.toFixed(2)),'text-anchor="end" font-size="14"');}
 for(let i=0;i<=4;i++){const v=xMax*i/4;svg+=text(X(v),345,v,'text-anchor="middle" font-size="14"');}
 for(const[key,stroke,dash]of[['reference',referenceColor,'stroke-dasharray="7 5"'],['current',color,'']]){
  const points=[];rows.forEach((row,i)=>{if(cs&&i)points.push([X(row.at),Y(rows[i-1][key])]);points.push([X(row.at),Y(row[key])]);});
  svg+=`<polyline data-comparison-series="${key}" points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${stroke}" stroke-width="3" ${dash}/>`;
  rows.forEach(row=>{svg+=`<circle cx="${X(row.at)}" cy="${Y(row[key])}" r="3.5" fill="${key==='current'?stroke:'#f5f3ed'}" stroke="${stroke}" stroke-width="1.5"/>`;});
 }
 svg+=text(720,373,cs?'模拟时间 / ms':'迭代轮数','text-anchor="end" font-size="16"');
 const values=cs?['当前：缓存 '+comparison.current.queued+' 条，丢弃 '+comparison.current.dropped+' 条','对照：缓存 '+comparison.reference.queued+' 条，丢弃 '+comparison.reference.dropped+' 条']:
  ['当前：x = '+fmt(comparison.current.value)+'，残差 '+fmt(comparison.current.residual),'对照：x = '+fmt(comparison.reference.value)+'，残差 '+fmt(comparison.reference.residual)];
 return svg+text(68,407,values[0],`fill="${color}"`)+text(68,438,values[1],`fill="${referenceColor}"`);
}
function distribution(c,color){
 let svg='';const label=c.step>=3?'占据概率':c.step>=1?'未归一化权重':null;
 const rows=c.rows.filter(row=>row.label===label),max=c.step>=3?100:Math.max(1,...rows.flatMap(row=>[row.current,row.reference]));
 svg+=text(48,88,c.step>=3?'能级占据概率 / %':c.step>=1?'未归一化权重':'先列出能级与简并度','font-size="20" font-weight="650"');
 for(let i=0;i<3;i++){
  const y=142+i*89,row=rows[i];
  svg+=text(48,y,'能级 '+i,'font-weight="650"')+text(48,y+25,`E: ${fmt(c.current.energy[i])} / ${fmt(c.reference.energy[i])} ε`,'font-size="15"')+text(48,y+48,`g: ${c.current.g[i]} / ${c.reference.g[i]}`,'font-size="15"');
  if(row){svg+=rect(280,y-13,row.current/max*350,19,`fill="${color}" opacity=".85"`)+rect(280,y+15,row.reference/max*350,19,`fill="none" stroke="${referenceColor}" stroke-width="2" stroke-dasharray="6 3"`)+text(750,y+2,fmt(row.current),'text-anchor="end" font-size="16"')+text(750,y+30,fmt(row.reference),'text-anchor="end" font-size="16"');}
  else svg+=text(280,y+16,'权重尚未展开','fill="#6b7e78"');
 }
 if(c.step>=4)svg+=text(48,429,`平均能量：当前 ${fmt(c.current.mean)} ε；对照 ${fmt(c.reference.mean)} ε`,'font-size="18"');
 else svg+=text(48,429,c.step>=2?`Z：当前 ${fmt(c.current.partition)}；对照 ${fmt(c.reference.partition)}`:'按下一步展开两组条件的计算。','font-size="18"');
 return svg;
}
function chain(c,color){
 const columns=[['线性 z',1,'z'],['预测 ŷ',1,'prediction'],['损失 L',2,'loss'],['梯度 ∂L/∂w',3,'gradient'],['新权重',5,'nextWeight']];
 let svg=text(48,89,'同一计算链 · 所有量均为无量纲','font-size="20" font-weight="650"');
 for(const[side,y,stroke]of[['current',161,color],['reference',287,referenceColor]]){
  svg+=text(48,y-20,side==='current'?'当前':'对照',`fill="${stroke}" font-weight="650"`);
  columns.forEach(([label,stage,key],i)=>{const x=48+i*145;svg+=rect(x,y,125,63,`rx="4" fill="none" stroke="${stroke}" stroke-width="1.5" ${side==='reference'?'stroke-dasharray="6 3"':''}`)+text(x+62,y+24,label,'text-anchor="middle" font-size="15"')+text(x+62,y+49,c.step>=stage?fmt(c[side][key]):'待展开','text-anchor="middle" font-size="17"');if(i<4)svg+=text(x+135,y+39,'→',`text-anchor="middle" fill="${stroke}"`);});
 }
 return svg+text(48,404,c.step>=5?`更新后损失：当前 ${fmt(c.current.nextLoss)}；对照 ${fmt(c.reference.nextLoss)}`:'按步骤核对前向、损失、梯度与更新。','font-size="18"')
  +text(48,439,c.step>=4?`差分核对：当前${c.current.differentiable?'可核对':'处于折点'}；对照${c.reference.differentiable?'可核对':'处于折点'}`:'尚未展开差分核对。','font-size="16"');
}

export function labComparisonVisual(c){
 if(!c)return null;
 const color=colors[c.subject];
 const graphic=c.id==='boltzmannLevels'?distribution(c,color):c.id==='neuralBackprop'?chain(c,color):graph(c,color);
 const aria=`同一步对照，第${c.step}步。${c.note}`;
 const changes=c.changes.length?c.changes.map(r=>`${r.label}：${r.before}${r.unit?' '+r.unit:''} → ${r.after}${r.unit?' '+r.unit:''}`).join('；'):'两组条件相同，可先改变一个参数再播放。';
 return `<svg class="advanced-svg expansion-lab-plot lab-comparison-scene" viewBox="0 0 800 460" role="img" aria-label="${esc(aria)}"><g font-family="NotoSC,sans-serif" fill="#23413d" font-size="17">${text(48,35,'同一步对照 · 第 '+c.step+' 步','font-size="24" font-weight="650"')}${line(500,29,535,29,`stroke="${color}" stroke-width="3"`)}${text(543,35,'当前')}${line(630,29,665,29,`stroke="${referenceColor}" stroke-width="3" stroke-dasharray="7 5"`)}${text(673,35,'对照')}${graphic}</g></svg><p class="lab-comparison-conditions">${esc(changes)}</p><p class="lab-comparison-note">${esc(c.note)}${c.differenceWarning?' '+esc(c.differenceWarning):''}</p>`;
}

export function comparisonTable(c){
 if(!c)return '';
 return `<details class="lab-comparison-table"><summary>查看同步读数（当前 − 对照）</summary><p>两组条件按当前步骤重算。指标栏的固定读数对应最初固定的步骤。</p><div role="region" aria-label="同步对照读数表，可横向和纵向滚动" tabindex="0" style="max-height:360px;overflow:auto"><table><thead><tr><th scope="col">位置 / 步</th><th scope="col">项目</th><th scope="col">当前</th><th scope="col">对照</th><th scope="col">差值</th><th scope="col">单位</th></tr></thead><tbody>${c.rows.map(r=>`<tr><th scope="row">${r.at}</th><td>${esc(r.label)}</td><td>${fmt(r.current)}</td><td>${fmt(r.reference)}</td><td>${fmt(r.delta)}</td><td>${esc(r.unit==='%'?'%（差值为百分点）':r.unit)}</td></tr>`).join('')}</tbody></table></div></details>`;
}
