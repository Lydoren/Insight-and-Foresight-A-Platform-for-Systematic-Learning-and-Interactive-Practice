const palette={math:['#3c7353','#dfebde'],cs:['#366fa7','#e0ebf5'],physics:['#a36a35','#f2e6d4'],data:['#277d78','#deeeea']};
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const number=value=>value===null?'—':Number(value.toFixed(5)).toString();
const tickNumber=value=>Number(value.toFixed(2)).toString();
const text=(x,y,value,attributes='')=>`<text x="${x}" y="${y}" ${attributes}>${esc(value)}</text>`;
const line=(x1,y1,x2,y2,attributes='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attributes}/>`;
const rect=(x,y,width,height,attributes='')=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" ${attributes}/>`;
let serial=0;
function scene(subject,label,draw){
  const [color,soft]=palette[subject],id='lp-scene-'+(++serial);
  return `<svg class="advanced-svg expansion-lab-plot learning-path-scene" viewBox="0 0 800 460" role="img" aria-label="${esc(label)}"><defs><linearGradient id="${id}-shine" x2="0" y2="1"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="${soft}"/></linearGradient><marker id="${id}-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="${color}"/></marker><clipPath id="${id}-clip"><rect x="60" y="52" width="470" height="276"/></clipPath></defs><g font-family="NotoSC,sans-serif" font-size="17" fill="#23413d">${draw({color,soft,id})}</g></svg>`;
}
const polyline=(points,attributes='')=>`<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" ${attributes}/>`;

function newton(_p,r){
  return scene('math',`第${r.step}轮，近似${number(r.value)}，残差${number(r.residual)}，${r.last.kind}`,({color,soft,id})=>{
    const xmax=Math.max(2.2,Math.sqrt(r.target)*1.6,r.value*1.12,r.last.from*1.12),ymin=-r.target*1.15,ymax=Math.max(2,r.target*.8,r.value*r.value-r.target+1);
    const X=x=>60+x/xmax*470,Y=y=>328-(y-ymin)/(ymax-ymin)*276;
    const f=x=>x*x-r.target;
    const grid=Array.from({length:5},(_,i)=>{const x=xmax*i/4,y=ymin+(ymax-ymin)*i/4;return line(X(x),52,X(x),328,'stroke="#dfe4dc"')+line(60,Y(y),530,Y(y),'stroke="#dfe4dc"')+text(X(x),352,tickNumber(x),'text-anchor="middle" font-size="14"')+text(48,Y(y)+5,tickNumber(y),'text-anchor="end" font-size="14"');}).join('');
    const curve=Array.from({length:121},(_,i)=>{const x=xmax*i/120;return[X(x),Y(f(x))];});
    const from=r.last.from,slope=2*from,tangent=x=>f(from)+slope*(x-from);
    const bracket=r.guarded?rect(X(r.lower),52,(r.upper-r.lower)/xmax*470,276,`fill="${soft}" opacity=".7"`):'';
    return text(60,29,'f(x) = x² − '+number(r.target),'font-size="23" font-weight="650"')+grid
      +`<g clip-path="url(#${id}-clip)">${bracket}${line(60,Y(0),530,Y(0),'stroke="#718277"')}${polyline(curve,`stroke="${color}" stroke-width="3.5"`)}${r.step?line(X(0),Y(tangent(0)),X(xmax),Y(tangent(xmax)),'stroke="#b8893e" stroke-width="2"'):''}${line(X(r.value),Y(0),X(r.value),Y(f(r.value)),`stroke="${color}" stroke-dasharray="5 4"`)}<circle cx="${X(r.value)}" cy="${Y(f(r.value))}" r="6" fill="${color}" stroke="white" stroke-width="2"/></g>`
      +text(560,90,'第 '+r.step+' / '+r.totalSteps+' 轮','font-weight="650" font-size="21"')
      +text(560,129,r.last.kind,'fill="#9a6e2e"')+text(560,180,'当前近似 x')+text(560,214,number(r.value),'font-size="25" font-weight="650"')
      +text(560,262,'|f(x)| = '+number(r.residual))
      +text(560,303,r.guarded?'区间宽 '+number(r.width):'未提供区间保证')
      +line(60,383,740,383,'stroke="#d5ddd2"')+text(60,414,r.guarded?'根仍在 ['+number(r.lower)+', '+number(r.upper)+']':'直接迭代：导数为零时停止')
      +text(60,445,'切线提供候选；保护规则决定是否接受。','font-size="15" fill="#61746a"');
  });
}

function embedded(_p,r){
  return scene('cs',`${r.time}毫秒，采样${r.acquired}，处理${r.processed}，缓存${r.queued}，丢弃${r.dropped}`,({color,soft,id})=>{
    const X=t=>60+t/240*680,Y=v=>248-v/3.2*172;
    const axes=[0,80,160,240].map(t=>line(X(t),76,X(t),248,'stroke="#dce3e8"')+text(X(t),272,t,'text-anchor="middle" font-size="14"')).join('')
      +[0,1.6,3.2].map(v=>line(60,Y(v),740,Y(v),'stroke="#dce3e8"')+text(48,Y(v)+4,v,'text-anchor="end" font-size="14"')).join('');
    const width=680/r.capacity,buffer=r.slots.map((record,i)=>{const x=60+i*width,active=!!record;return rect(x,313,width-7,48,`rx="4" fill="${active?'url(#'+id+'-shine)':'#f6f4ed'}" stroke="${active?color:'#cbd4d8'}"`)+text(x+(width-7)/2,303,i,'text-anchor="middle" font-size="14"')+text(x+(width-7)/2,343,record?record.code:'—','text-anchor="middle" font-size="18"')+(i===r.head||i===r.tail?text(x+(width-7)/2,383,i===r.head&&i===r.tail?'读 / 写':i===r.head?'读':'写',`text-anchor="middle" fill="${color}" font-size="15"`):'');}).join('');
    return text(60,30,'电压与真实采样时刻','font-size="22" font-weight="650"')+text(740,30,'t = '+r.time+' ms','text-anchor="end"')+axes
      +polyline(r.curve.map(p=>[X(p.time),Y(p.value)]),'stroke="#adc5dc" stroke-width="2"')
      +r.samples.map(s=>`<circle cx="${X(s.time)}" cy="${Y(s.input)}" r="5" fill="${s.dropped?'#b96a48':color}"/>`).join('')
      +line(X(r.time),64,X(r.time),248,`stroke="${color}" stroke-dasharray="5 5"`)+buffer
      +text(60,417,'Δ = '+number(r.delta)+' V；最近码值 '+r.lastSample.code,'font-size="18"')
      +text(60,447,`${r.acquired} = ${r.processed} 已处理 + ${r.queued} 缓存 + ${r.dropped} 丢弃`,'font-size="17"')
      +text(740,417,'缓存 '+r.queued+' / '+r.capacity,'text-anchor="end" font-weight="650"');
  });
}

function boltzmann(_p,r){
  return scene('physics',`能级计算第${r.step}步，温度${r.temperature}，配分函数${number(r.partition)}，平均能量${number(r.mean)}`,({color,soft,id})=>{
    const ys=[313,220,127];
    const levels=r.energy.map((energy,i)=>{
      const width=r.step>=3?r.probabilities[i]*220:0;
      return line(70,ys[i],280,ys[i],`stroke="${color}" stroke-width="5"`)+text(60,ys[i]+6,number(energy)+' ε','text-anchor="end"')
        +Array.from({length:r.g[i]},(_,j)=>`<circle cx="${100+j*40}" cy="${ys[i]-15}" r="12" fill="url(#${id}-shine)" stroke="${color}" stroke-width="2"/>`).join('')
        +text(293,ys[i]+6,'g = '+r.g[i],'font-size="16"')
        +rect(420,ys[i]-25,width,31,`fill="${color}" opacity=".75"`)
        +text(755,ys[i]-4,r.step>=3?number(r.probabilities[i]*100)+'%':r.step>=1?'w = '+number(r.weights[i]):'待计算','font-size="16" text-anchor="end"');
    }).join('');
    return text(70,35,'离散能级','font-size="23" font-weight="650"')+text(420,35,r.step>=3?'归一化占据概率':'逐层计算权重','font-size="23" font-weight="650"')+levels
      +line(410,85,410,337,'stroke="#c7b9a5"')+text(420,365,'θ = kBT/ε = '+number(r.temperature))
      +line(60,390,740,390,'stroke="#ded2bf"')+text(60,421,'Z = '+number(r.partition))
      +text(290,421,'〈E〉 = '+number(r.mean)+' ε')+text(550,421,'C/kB = '+number(r.heatCapacity))
      +text(60,451,'圆点表示简并态；条形表示该能级的总概率。','font-size="15" fill="#77624d"');
  });
}

function neural(_p,r){
  return scene('data',`误差反传第${r.step}步，梯度${number(r.gradient)}，更新后损失${number(r.nextLoss)}`,({color,soft,id})=>{
    const nodes=[['输入 x',number(r.input)],['乘权重 w',number(r.weight)],['线性 z',r.step>=1?number(r.z):'?'],['ReLU h',r.step>=1?number(r.prediction):'?'],['预测 ŷ',r.step>=1?number(r.prediction):'?']];
    const forward=nodes.map(([label,value],i)=>{const x=35+i*153;return rect(x,113,120,76,`rx="${i===0?30:7}" fill="url(#${id}-shine)" stroke="${color}" stroke-width="1.5"`)+text(x+60,142,label,'text-anchor="middle" font-size="16"')+text(x+60,174,value,'text-anchor="middle" font-size="23" font-weight="650"')+(i<4?line(x+125,151,x+147,151,`stroke="${color}" stroke-width="2" marker-end="url(#${id}-arrow)"`):'');}).join('');
    const reverse=r.step>=3?[['∂L/∂w',r.gradient],['ReLU′',r.z>0?1:0],['∂L/∂ŷ',r.prediction-r.target]].map(([label,v],i)=>{const x=150+i*225;return rect(x,265,153,65,'rx="5" fill="#faf0df" stroke="#b99459"')+text(x+76,291,label,'text-anchor="middle" font-size="16"')+text(x+76,317,number(v),'text-anchor="middle" font-size="21"')+(i?line(x-12,298,x-60,298,'stroke="#b99459" stroke-width="2"'): '');}).join(''):text(60,295,'先完成前向与损失计算，再展开梯度。','fill="#758580"');
    return text(35,35,'前向计算','font-size="23" font-weight="650"')+text(740,35,'目标 y = '+number(r.target),'text-anchor="end"')
      +forward+text(740,222,'L = '+(r.step>=2?number(r.loss):'待计算'),'text-anchor="end" font-size="22"')
      +text(35,245,'反向传播','font-size="21" fill="#9a7134"')+reverse
      +line(35,362,765,362,'stroke="#cbded8"')
      +text(35,394,r.step>=4?(r.differentiable?'差分梯度 '+number(r.finiteDifference):'折点附近：暂停导数一致性判断'):'中心差分检查尚未展开','font-size="18"')
      +text(35,435,r.step>=5?'w新 = '+number(r.nextWeight)+'；L新 = '+number(r.nextLoss):'更新前先核对梯度','font-size="22" font-weight="650"')
      +text(740,435,'第 '+r.step+' / 5 步','text-anchor="end"');
  });
}

export const learningPathVisuals={safeguardedNewton:newton,embeddedSampling:embedded,boltzmannLevels:boltzmann,neuralBackprop:neural};
