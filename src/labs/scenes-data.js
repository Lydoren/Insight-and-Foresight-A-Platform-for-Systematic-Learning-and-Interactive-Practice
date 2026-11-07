// Each scene follows its independently generated data-{id}.png reference.
// Geometry and readings come from the numerical model, never from the bitmap.
import { CLASSIFICATION_DATA, HISTOGRAM_VALUES } from './extension-models.js';

const INK = '#173f38', TEAL = '#27848a', BLUE = '#507fb0', COPPER = '#b58249';
const COLORS = [TEAL, BLUE, COPPER];
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = (value, places = 4) => value === null || value === undefined || !Number.isFinite(value) ? '—'
  : value !== 0 && (Math.abs(value) >= 1e6 || Math.abs(value) < .0001) ? value.toExponential(2) : String(Number(value.toFixed(places)));
const text = (x,y,value,{size=18,color=INK,anchor='start',weight=400,mono=false,...attrs}={}) => `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}"${mono?' font-family="JetBrains,NotoSC,monospace"':''}${Object.entries(attrs).map(([k,v])=>' '+k+'="'+esc(v)+'"').join('')}>${esc(value)}</text>`;
const line = (x1,y1,x2,y2,color='#c8d5cf',width=1,extra='') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${extra}/>`;
const dot = (x,y,r=5,color=TEAL,extra='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${extra}/>`;
const path = (points,color=TEAL,width=2.5,extra='') => `<polyline points="${points.map(([x,y])=>x+','+y).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
const frame = (type,title,body,height=500) => materialFrame(type,title,body,height);
function materialFrame(type,title,body,height=500){
 let hash=2166136261;
 for(const char of body)hash=Math.imul(hash^char.charCodeAt(0),16777619);
 const id='data-material-'+type+'-'+(hash>>>0).toString(36);
 const colors=[TEAL,BLUE,COPPER,'#79958a'];
 const defs=colors.map((color,index)=>`
  <linearGradient id="${id}-bar-${index}" x2="1" y2="1">
   <stop stop-color="#f7fff5" stop-opacity=".88"/><stop offset=".35" stop-color="${color}" stop-opacity=".64"/>
   <stop offset="1" stop-color="${color}"/>
  </linearGradient>
  <radialGradient id="${id}-bead-${index}" cx="29%" cy="24%" r="77%">
   <stop stop-color="#e8fff4"/><stop offset=".29" stop-color="${color}"/>
   <stop offset=".81" stop-color="${color}"/><stop offset="1" stop-color="#1d4844"/>
  </radialGradient>`).join('');
 body=body.replace(/<rect\b[^>]*\/>/g,tag=>{
  const attr=key=>tag.match(new RegExp(key+'="([^"]+)"'))?.[1];
  const x=+attr('x'),y=+attr('y'),w=+attr('width'),h=+attr('height'),index=colors.indexOf(attr('fill'));
  if(index<0||![x,y,w,h].every(Number.isFinite)||w<8||h<1||attr('opacity'))return tag;
  // Inset reflections stay inside each bar, preserving the edges of adjacent bins.
  return tag.replace('fill="'+colors[index]+'"','fill="url(#'+id+'-bar-'+index+')"')
    +`<path d="M${x+2} ${y+h-1}V${y+1}H${x+w-2}" fill="none" stroke="#f1fff7" stroke-width="1.2" opacity=".68"/>`;
 });
 body=body.replace(/<circle\b[^>]*\/>/g,tag=>{
  const index=colors.findIndex(color=>tag.includes('fill="'+color+'"'));
  return index<0?tag:tag.replace('fill="'+colors[index]+'"','fill="url(#'+id+'-bead-'+index+')"');
 });
 return `<svg class="lab-scene data-scene" data-scene="${type}" viewBox="0 0 840 ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg" font-family="NotoSC,sans-serif"><title>${esc(title)}</title><defs>${defs}</defs>${body}</svg>`;
}

const scaleFor = (values,includeZero=false) => {
  const list = values.filter(Number.isFinite); if(includeZero)list.push(0);
  let min = Math.min(...list), max = Math.max(...list);
  if(!list.length)return {domain:[0,1],ticks:[0,.2,.4,.6,.8,1]};
  if(min===max){const pad=Math.max(1,Math.abs(min)*.15);min-=pad;max+=pad;}
  const rough=(max-min)/6,power=10**Math.floor(Math.log10(rough));
  const step=[1,2,2.5,5,10].find(value=>value*power>=rough)*power;
  const lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step;
  return {domain:[lo,hi],ticks:Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>lo+i*step)};
};
const ticks = (lo,hi,count=5) => Array.from({length:count+1},(_,i)=>lo+(hi-lo)*i/count);

function axes({xd,yd,xTicks=ticks(...xd),yTicks=ticks(...yd),xLabel='x',yLabel='y',left=70,right=800,top=46,bottom=418}) {
  const X = x=>left+(x-xd[0])/(xd[1]-xd[0])*(right-left);
  const Y = y=>bottom-(y-yd[0])/(yd[1]-yd[0])*(bottom-top);
  const grid = xTicks.map(x=>line(X(x),top,X(x),bottom,'#d4ddd6',.8)+text(X(x),bottom+29,number(x,2),{size:15,anchor:'middle',mono:true})).join('')
    + yTicks.map(y=>line(left,Y(y),right,Y(y),'#d4ddd6',.8)+text(left-12,Y(y)+5,number(y,2),{size:15,anchor:'end',mono:true})).join('');
  return {X,Y,left,right,top,bottom,body:grid+line(left,bottom,right+8,bottom,INK,1.2)+line(left,top-6,left,bottom,INK,1.2)
    +text(right,bottom+60,xLabel,{size:17,anchor:'end'})+text(left,top-21,yLabel,{size:17})};
}

function regressionScene(points,r) {
  const predict = x=>r.meanY+r.slope*(x-r.meanX), xs=scaleFor(points.map(p=>p.x),true),xd=xs.domain;
  // Saved science snapshots omit per-observation arrays. Reconstruct them from
  // the same fitted model and applied data without expanding persisted records.
  const fittedValues=r.fittedValues??points.map(point=>predict(point.x));
  const residualValues=r.residuals??points.map((point,i)=>point.y-fittedValues[i]);
  const ys=scaleFor([...points.map(p=>p.y),predict(xd[0]),predict(xd[1])],true);
  const a=axes({xd,yd:ys.domain,xTicks:xs.ticks,yTicks:ys.ticks,bottom:394,top:56});
  const residuals=points.map((p,i)=>`<g data-observation="${i}" data-x="${p.x}" data-y="${p.y}" data-fitted="${fittedValues[i]}"><title>${esc('x='+number(p.x)+'，观测='+number(p.y)+'，拟合='+number(fittedValues[i])+'，残差='+number(residualValues[i]))}</title>`
    +line(a.X(p.x),a.Y(p.y),a.X(p.x),a.Y(fittedValues[i]),TEAL,1.4,'stroke-dasharray="5 5" opacity=".55"')+dot(a.X(p.x),a.Y(p.y),5.8,TEAL)+'</g>').join('');
  const equation='ŷ = '+number(r.slope,3)+'x '+(r.intercept<0?'−':'+')+' '+number(Math.abs(r.intercept),3);
  const legend=dot(84,470,5,TEAL)+text(100,476,'观测数据',{size:16})+line(260,470,295,470,TEAL,2.5)+text(305,476,'拟合直线',{size:16})
    +line(480,460,480,480,TEAL,1.5,'stroke-dasharray="4 4"')+text(497,476,'竖直差值：残差 y − ŷ',{size:16});
  const rows=points.map((p,i)=>`<tr><th scope="row">${i+1}</th><td>${number(p.x)}</td><td>${number(p.y)}</td><td>${number(fittedValues[i])}</td><td>${number(residualValues[i])}</td><td>${number(residualValues[i]**2)}</td></tr>`).join('');
  return frame('regression','最小二乘回归：'+equation+'；R² '+number(r.rSquared),a.body+path([[a.X(xd[0]),a.Y(predict(xd[0]))],[a.X(xd[1]),a.Y(predict(xd[1]))]],TEAL)+residuals+text(790,24,equation,{anchor:'end',size:20,mono:true})+legend)
    +`<details class="data-scene-details"><summary>拟合值与残差 · ${points.length} 个观测</summary><table class="data-scene-table"><thead><tr><th scope="col">序号</th><th scope="col">x</th><th scope="col">观测 y</th><th scope="col">拟合 ŷ</th><th scope="col">残差 y − ŷ</th><th scope="col">残差平方</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><th scope="row" colspan="5">残差平方和</th><td>${number(r.sumSquaredError)}</td></tr></tfoot></table></details>`;
}

function samplingScene(values,r) {
  const ys=scaleFor([...values,r.mean-(r.sampleStdDev??0),r.mean+(r.sampleStdDev??0)],true);
  const step=Math.max(1,Math.ceil(values.length/10));
  const a=axes({xd:[.5,values.length+.5],yd:ys.domain,yTicks:ys.ticks,xTicks:Array.from({length:Math.ceil(values.length/step)},(_,i)=>i*step+1),xLabel:'观测序号',yLabel:'观测值',bottom:410});
  return frame('sampling','样本 '+r.count+' 个，均值 '+number(r.mean)+'，样本标准差 '+number(r.sampleStdDev),a.body
    +line(a.left,a.Y(r.mean),a.right,a.Y(r.mean),'#527e63',2,'stroke-dasharray="8 6"')
    +values.map((v,i)=>`<g data-sample="${i+1}" data-value="${v}"><title>${i+1}：${number(v)}</title>`+line(a.X(i+1),a.Y(r.mean),a.X(i+1),a.Y(v),TEAL,1.3,'opacity=".5"')+dot(a.X(i+1),a.Y(v),5.8)+ '</g>').join('')
    +text(790,25,'样本均值 '+number(r.mean),{color:'#527e63',anchor:'end',size:19})
    +text(74,487,r.count>1?'样本方差分母 n − 1 = '+r.sampleDenominator:'一个观测：样本标准差 —',{size:16}));
}

function bayesScene(p,r) {
  const x=145,y=107,w=315,h=112;
  const cells=[['真阳性',r.tp,TEAL],['假阴性',r.fn,BLUE],['假阳性',r.fp,COPPER],['真阴性',r.tn,'#78988a']];
  let body=text(460,30,'总体 '+number(r.population)+' 件',{anchor:'middle',weight:600,size:24})
    +text(x+w/2,83,'预测阳性',{anchor:'middle',size:19})+text(x+w*1.5,83,'预测阴性',{anchor:'middle',size:19})
    +text(121,y+48,'目标',{anchor:'end'})+text(121,y+77,number(r.positive)+' 件',{anchor:'end',size:16})
    +text(121,y+h+48,'非目标',{anchor:'end'})+text(121,y+h+77,number(r.population-r.positive)+' 件',{anchor:'end',size:16});
  body+=cells.map(([label,value,color],i)=>{const xx=x+i%2*w,yy=y+Math.floor(i/2)*h;return `<g data-cell="${['tp','fn','fp','tn'][i]}" data-value="${value}"><rect x="${xx}" y="${yy}" width="${w}" height="${h}" fill="${color}" opacity="${.07+.16*r.shown}"/>`
    +text(xx+w/2,yy+36,label,{anchor:'middle',color})+text(xx+w/2,yy+82,number(value)+' 件',{anchor:'middle',size:29,weight:600,mono:true})+'</g>';}).join('');
  body+=line(x,y,x+w*2,y)+line(x,y+h,x+w*2,y+h)+line(x,y+h*2,x+w*2,y+h*2)+line(x+w,y-12,x+w,y+h*2);
  const total=r.tp+r.fp,barX=145,barW=630,portion=r.precision;
  body+=text(460,370,'只看预测阳性的 '+number(total)+' 件',{anchor:'middle',size:19});
  body+=`<rect x="${barX}" y="391" width="${barW*portion}" height="36" fill="${TEAL}"/><rect x="${barX+barW*portion}" y="391" width="${barW*(1-portion)}" height="36" fill="${COPPER}"/>`
    +text(barX+barW*portion/2,416,number(r.tp),{anchor:'middle',color:'#fff',weight:600,mono:true})+text(barX+barW*(portion+(1-portion)/2),416,number(r.fp),{anchor:'middle',color:'#fff',weight:600,mono:true})
    +text(barX,466,'目标占比 '+number(portion*100)+'%',{color:TEAL,size:21})+text(775,466,'其余 '+number((1-portion)*100)+'% 为误报',{anchor:'end',color:COPPER,size:17});
  return frame('bayes','产品筛查：真阳性 '+number(r.tp)+'，假阳性 '+number(r.fp)+'，阳性中目标占比 '+number(portion*100)+'%',body);
}

function selectionScene(p,r) {
  const sampleShare=r.countA/(r.countA+r.countB);
  const cloud=(x,y,share,reveal,key)=>Array.from({length:100},(_,i)=>`<circle data-cloud="${key}" data-group="${i<Math.round(share*100)?'A':'B'}" cx="${x+i%20*14}" cy="${y+Math.floor(i/20)*20}" r="5" fill="${i<Math.round(share*100)?TEAL:COPPER}" opacity="${i<Math.round(reveal*100)?1:.12}"/>`).join('');
  let body=text(224,30,'总体 1,000 人',{anchor:'middle',size:22,weight:600})+text(615,30,'期望样本 '+number(r.countA+r.countB)+' 人',{anchor:'middle',size:22,weight:600})
    +text(224,62,'A '+number(r.share*100)+'%　B '+number((1-r.share)*100)+'%',{anchor:'middle'})+text(615,62,'A '+number(sampleShare*100)+'%　B '+number((1-sampleShare)*100)+'%',{anchor:'middle'})
    +cloud(91,92,r.share,1,'population')+cloud(482,92,sampleShare,r.shown,'sample')
    +text(420,222,'每组100个点表示比例，不表示100条真实记录。',{anchor:'middle',size:15,color:'#5f7770'});
  const bottom=436,top=273,scale=(bottom-top)/100,barWidth=78;
  body+=ticks(0,100).map(v=>line(71,bottom-v*scale,795,bottom-v*scale,'#d4ddd6',.8)+text(58,bottom-v*scale+5,v,{anchor:'end',size:14,mono:true})).join('');
  body+=[['总体',r.truth,'#79958a'],['样本',r.sampleMean,COPPER],['加权',r.weightedMean,TEAL]].map(([label,v,color],i)=>{const x=166+i*220;return `<g data-mean="${label}" data-value="${v}"><rect x="${x}" y="${bottom-v*scale}" width="${barWidth}" height="${v*scale}" fill="${color}"/>`+text(x+barWidth/2,bottom-v*scale-12,number(v),{anchor:'middle',size:23,mono:true})+text(x+barWidth/2,467,label+'均值',{anchor:'middle'})+'</g>';}).join('');
  return frame('selection','总体均值 '+r.truth+'，样本均值 '+r.sampleMean+'，加权均值 '+r.weightedMean,body);
}

function kmeansScene(p,r) {
  const a=axes({xd:[-5,5],yd:[-5,5],xTicks:ticks(-5,5,10),yTicks:ticks(-5,5,10),xLabel:'特征1',yLabel:'特征2',right:665,bottom:417});
  let body=a.body;
  body+=r.points.map((v,i)=>{const c=r.centers[r.labels[i]];return line(a.X(v.x),a.Y(v.y),a.X(c.x),a.Y(c.y),COLORS[r.labels[i]],.8,'opacity=".2"');}).join('');
  body+=r.centers.map((_,i)=>path(r.traces.map(tr=>[a.X(tr[i].x),a.Y(tr[i].y)]),COLORS[i],1.7,'stroke-dasharray="5 5"')).join('');
  body+=r.points.map((v,i)=>{const x=a.X(v.x),y=a.Y(v.y),category=r.labels[i],color=COLORS[category];return `<g data-observation="${i}" data-class="${category}" data-x="${v.x}" data-y="${v.y}"><title>${i+1}：(${number(v.x)}, ${number(v.y)})，类别${category+1}</title>`+(category===0?dot(x,y,5.5,color):category===1?`<path d="M${x} ${y-6}l6 11h-12Z" fill="${color}"/>`:`<rect x="${x-5}" y="${y-5}" width="10" height="10" fill="${color}"/>`)+'</g>';}).join('');
  body+=r.centers.map((c,i)=>`<g data-center="${i}" data-x="${c.x}" data-y="${c.y}"><title>中心${i+1}：(${number(c.x)}, ${number(c.y)})</title>`+line(a.X(c.x)-10,a.Y(c.y),a.X(c.x)+10,a.Y(c.y),COLORS[i],3.4)+line(a.X(c.x),a.Y(c.y)-10,a.X(c.x),a.Y(c.y)+10,COLORS[i],3.4)+'</g>').join('');
  body+=COLORS.slice(0,r.count).map((c,i)=>{const x=701,y=161+i*42;return (i===0?dot(x,y,5.5,c):i===1?`<path d="M${x} ${y-6}l6 11h-12Z" fill="${c}"/>`:`<rect x="${x-5}" y="${y-5}" width="10" height="10" fill="${c}"/>`)+text(715,y+6,'类别 '+(i+1),{size:16,color:c});}).join('')
    +text(693,326,'十字：中心',{size:15})+text(693,356,'虚线：轨迹',{size:15})+text(76,489,'分配到最近中心，再取簇内均值。',{size:16});
  return frame('kmeans',r.count+'簇，迭代'+r.step+'步，簇内平方和'+number(r.loss),body);
}

function bootstrapScene(p,r) {
  const a=axes({xd:[0,80],yd:[10,27],xTicks:ticks(0,80,8),yTicks:[10,13,16,19,22,25,27],xLabel:'重复次数',yLabel:'重抽样本均值',bottom:329});
  let body=a.body+line(a.left,a.Y(r.sourceMean),a.right,a.Y(r.sourceMean),COPPER,1.8,'stroke-dasharray="6 5"')
    +r.means.map((v,i)=>`<g data-resample="${i+1}" data-mean="${v}"><title>第${i+1}次均值 ${number(v)}</title>`+dot(a.X(i+1),a.Y(v),4.1)+ '</g>').join('')
    +text(790,25,'原样本均值 '+number(r.sourceMean),{anchor:'end',size:19,color:COPPER});
  const hasResample=r.sample.length>0;
  const displayed=hasResample?r.sample:r.source;
  body+=text(70,420,hasResample?'本次重抽 · 有放回':'原样本 · 抽样前',{size:18});
  body+=displayed.map((v,i)=>dot(105+i*91,460,23,'#deece7')+text(105+i*91,467,v,{size:21,mono:true,anchor:'middle'})).join('');
  if(!hasResample)body+=text(420,197,'尚未开始重抽',{anchor:'middle',size:22,color:'#63827b'});
  return frame('bootstrap','自助抽样'+r.step+'次，均值平均'+number(r.estimate)+'，重抽标准差'+number(r.se),body);
}

function splitScene(p,r) {
  const a=axes({xd:[0,39],yd:[0,14],xTicks:[0,5,10,15,20,25,30,35,39],yTicks:[0,2,4,6,8,10,12,14],xLabel:'时间序号',yLabel:'观测值',bottom:399,top:59});
  let body=a.body+path([[a.X(0),a.Y(r.intercept)],[a.X(39),a.Y(r.intercept+39*r.slope)]],INK,2,'stroke-dasharray="8 6"');
  if(p.method==='time'){
    const boundary=r.trainCount-.5;
    body+=line(a.X(boundary),47,a.X(boundary),403,'#7c9690',1,'stroke-dasharray="5 5"')+text(a.X((r.trainCount-1)/2),27,'训练 '+r.trainCount+' 条',{anchor:'middle',color:TEAL,weight:500})
      +text(a.X((r.trainCount+39)/2),27,'检验 '+r.testCount+' 条',{anchor:'middle',color:COPPER,weight:500});
  }
  body+=r.points.slice(0,r.step).map((v,i)=>`<g data-observation="${i}" data-split="${r.train.includes(i)?'train':'test'}" data-x="${v.x}" data-y="${v.y}"><title>${i}：${number(v.y)}，${r.train.includes(i)?'训练':'检验'}</title>`+dot(a.X(v.x),a.Y(v.y),4.6,r.train.includes(i)?TEAL:COPPER)+'</g>').join('')
    +dot(82,471,5,TEAL)+text(96,477,'训练集',{size:16})+dot(234,471,5,COPPER)+text(248,477,'检验集',{size:16})
    +line(370,471,405,471,INK,2,'stroke-dasharray="6 5"')+text(419,477,'仅训练集拟合 ŷ='+number(r.slope,3)+'x'+(r.intercept<0?'−':'+')+number(Math.abs(r.intercept),3),{size:15});
  return frame('split','训练'+r.trainCount+'条，检验'+r.testCount+'条；训练MAE '+number(r.trainError)+'，检验MAE '+number(r.testError),body);
}

function confoundingScene(p,r) {
  const base=414,scale=3.25,groups=[['总体',r.overallA,r.overallB],['简单任务',r.rates.easyA,r.rates.easyB],['困难任务',r.rates.hardA,r.rates.hardB],['共同权重',r.adjustedA,r.adjustedB]];
  let body=ticks(0,100).map(v=>line(60,base-v*scale,807,base-v*scale,'#d4ddd6',.8)+text(50,base-v*scale+5,v+'%',{anchor:'end',size:14,mono:true})).join('')+line(60,base,807,base,INK,1.2);
  body+=groups.slice(0,r.step+1).map(([name,a,b],i)=>{const x=93+i*184;return text(x+56,47,name,{anchor:'middle',size:19,weight:500})+[[a,TEAL,'A'],[b,COPPER,'B']].map(([v,c,label],j)=>`<g data-group="${i}" data-series="${label}" data-rate="${v}"><rect x="${x+j*62}" y="${base-v*100*scale}" width="50" height="${v*100*scale}" fill="${c}"/>`+text(x+j*62+25,base-v*100*scale-12,number(v*100,2)+'%',{anchor:'middle',size:16,color:c,mono:true})+text(x+j*62+25,441,label,{anchor:'middle'})+'</g>').join('');}).join('');
  return frame('confounding','总体与分层比较：总体A'+number(r.overallA*100)+'%、B'+number(r.overallB*100)+'%；标准化A'+number(r.adjustedA*100)+'%、B'+number(r.adjustedB*100)+'%',body+text(420,486,'青色 A · 铜色 B　　所有柱使用同一 0–100% 尺度',{anchor:'middle',size:16}));
}

function histogramScene(p,r) {
  const yMax=Math.max(2,Math.ceil((r.peak+1)/2)*2),a=axes({xd:[r.min,r.max],yd:[0,yMax],xTicks:ticks(r.min,r.max,6),yTicks:ticks(0,yMax,yMax/2),xLabel:'通勤时间 / min',yLabel:'频数',bottom:410});
  const bars=r.counts.map((count,i)=>{const start=r.min+i*r.width,end=start+r.width;return `<g data-bin="${i}" data-frequency="${count}"><title>${esc('['+number(start)+', '+number(end)+(i===r.counts.length-1?']':')')+'：'+count+'个观测')}</title><rect x="${a.X(start)}" y="${a.Y(count)}" width="${a.X(end)-a.X(start)}" height="${a.Y(0)-a.Y(count)}" fill="${TEAL}" fill-opacity=".27" stroke="${TEAL}" stroke-width="1.1"/>`+text((a.X(start)+a.X(end))/2,a.Y(count)-11,count,{anchor:'middle',size:20,mono:true})+'</g>';}).join('');
  return frame('histogram',r.count+'个通勤观测，'+r.counts.length+'箱，频数 '+r.counts.join('、'),a.body+bars+text(788,24,r.count+' 个样本 · 箱宽 '+number(r.width,2)+' min',{anchor:'end',size:18}))
    +`<details class="data-scene-details"><summary>查看 ${r.count} 个原始观测</summary><p>${HISTOGRAM_VALUES.join('，')}</p></details>`;
}

function confidenceScene(p,r) {
  const rawRadius=Math.max(10,r.width*.85),power=10**Math.floor(Math.log10(rawRadius));
  const radius=[1,2,2.5,5,10].find(value=>value*power>=rawRadius)*power;
  const lo=p.mean-radius,hi=p.mean+radius,X=x=>65+(x-lo)/(hi-lo)*720;
  let body=line(65,282,792,282,INK,1.3)+ticks(lo,hi,10).map(v=>line(X(v),277,X(v),288,INK,1)+text(X(v),315,number(v,1),{anchor:'middle',size:15,mono:true})).join('');
  body+=line(X(r.lower),236,X(r.upper),236,TEAL,5)+line(X(r.lower),224,X(r.lower),248,TEAL,3)+line(X(r.upper),224,X(r.upper),248,TEAL,3)+dot(X(p.mean),236,8)
    +text(X(p.mean),122,p.level+'% 区间',{anchor:'middle',color:TEAL,size:24})+text(X(p.mean),171,'样本均值 '+number(p.mean),{anchor:'middle',size:20})
    +text(X(r.lower)-7,202,'下限 '+number(r.lower,3),{anchor:'end',size:18,mono:true})+text(X(r.upper)+7,202,'上限 '+number(r.upper,3),{anchor:'start',size:18,mono:true})
    +line(X(r.lower),348,X(r.upper),348,TEAL,1.3)+line(X(r.lower),342,X(r.lower),354,TEAL,1.3)+line(X(r.upper),342,X(r.upper),354,TEAL,1.3)
    +text(X(p.mean),383,'区间宽度 '+number(r.width,3),{anchor:'middle',size:23,color:TEAL})
    +text(420,463,'独立正态抽样 · 总体标准差 σ 已知',{anchor:'middle',size:17,color:'#617a70'});
  return frame('confidence',p.level+'%置信区间，下限'+number(r.lower)+'，上限'+number(r.upper)+'，标准误'+number(r.standardError),body);
}

function outlierScene(p,r) {
  const X=x=>70+x/100*720,base=411;
  let body=line(63,base,801,base,INK,1.3)+ticks(0,100,10).map(v=>line(X(v),base,X(v),base+9,INK,1)+text(X(v),base+34,v,{anchor:'middle',size:15,mono:true})).join('');
  body+=line(X(r.mean),87,X(r.mean),base,TEAL,2)+line(X(r.median),57,X(r.median),base,COPPER,2,'stroke-dasharray="7 6"')
    +text(Math.max(70,X(r.median)-8),42,'中位数 '+number(r.median),{color:COPPER,anchor:'end',size:20})+text(X(r.mean)+10,77,'均值 '+number(r.mean),{color:TEAL,size:20});
  body+=r.values.map((value,i)=>`<g data-observation="${i}" data-value="${value}"><title>观测${i+1}：${number(value)}</title>`+dot(X(value),363+(i%3-1)*13,i===5?9:5.4,TEAL)+'</g>').join('');
  body+=text(Math.max(160,Math.min(700,X(p.value))),317,'第六个观测 '+number(p.value),{anchor:'middle',size:21})+text(72,477,'前五个观测：8、9、10、11、12',{size:17})+text(790,477,'纵向错开仅为区分点',{size:15,anchor:'end',color:'#617a70'});
  return frame('outlier','第六个观测'+number(p.value)+'；均值'+number(r.mean)+'，中位数'+number(r.median),body);
}

function confusionScene(p,r) {
  const X=x=>70+x*720,y=214;
  let body=dot(77,30,6,TEAL)+text(91,36,'实际正例（实心）',{size:17})+dot(302,30,6,'none',`stroke="${TEAL}" stroke-width="1.8"`)+text(316,36,'实际负例（空心）',{size:17});
  body+=line(X(p.threshold),84,X(p.threshold),y+12,INK,1.4,'stroke-dasharray="6 6"')+text(Math.max(112,Math.min(750,X(p.threshold))),70,'阈值 '+number(p.threshold,2),{anchor:'middle',size:19})
    +line(65,y+16,797,y+16,INK,1.2)+ticks(0,1,10).map(v=>line(X(v),y+16,X(v),y+23,INK,1)+((Math.round(v*10)%2===0)?text(X(v),y+48,number(v,1),{anchor:'middle',size:15,mono:true}):'')).join('')+text(790,y+76,'预测分数',{anchor:'end',size:17});
  body+=CLASSIFICATION_DATA.map(([score,actual],i)=>`<g data-observation="${i}" data-score="${score}" data-actual="${actual}" data-predicted="${Number(score>=p.threshold)}"><title>分数${score}；实际${actual?'正例':'负例'}；预测${score>=p.threshold?'正例':'负例'}</title>`+dot(X(score),y-16-(i%2)*13,6.5,actual?TEAL:'none',`stroke="${TEAL}" stroke-width="1.8"`)+ '</g>').join('');
  body+=text(452,328,'预测负例（< '+number(p.threshold,2)+'）',{anchor:'middle',size:17})+text(692,328,'预测正例（≥ '+number(p.threshold,2)+'）',{anchor:'middle',size:17})
    +[346,409,472].map(yy=>line(70,yy,805,yy)).join('')+line(330,305,330,472)+line(570,305,570,472)
    +text(200,384,'实际正例',{anchor:'middle',size:18})+text(200,447,'实际负例',{anchor:'middle',size:18})
    +text(452,384,'FN  '+r.fn,{anchor:'middle',size:25,mono:true})+text(692,384,'TP  '+r.tp,{anchor:'middle',size:25,color:TEAL,mono:true})
    +text(452,447,'TN  '+r.tn,{anchor:'middle',size:25,color:TEAL,mono:true})+text(692,447,'FP  '+r.fp,{anchor:'middle',size:25,mono:true});
  return frame('confusion','阈值'+p.threshold+'：TP '+r.tp+'、FP '+r.fp+'、TN '+r.tn+'、FN '+r.fn+'；精确率 '+(r.precision===null?'—':number(r.precision*100)+'%'),body);
}

const scenes={regression:regressionScene,sampling:samplingScene,bayes:bayesScene,selection:selectionScene,kmeans:kmeansScene,bootstrap:bootstrapScene,split:splitScene,confounding:confoundingScene,histogram:histogramScene,confidence:confidenceScene,outlier:outlierScene,confusion:confusionScene};
export function dataScene(type,parameters,result) {
  return Object.hasOwn(scenes,type) ? scenes[type](parameters,result) : null;
}
