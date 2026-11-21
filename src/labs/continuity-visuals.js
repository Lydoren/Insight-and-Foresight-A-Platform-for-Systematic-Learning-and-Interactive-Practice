const themes={math:['#f4f5e9','#398467','#21483a'],cs:['#eef3f8','#5384ae','#254868'],physics:['#faf0de','#ae7743','#684422'],data:['#edf6f2','#43847d','#1f5c58']};
let sequence=0;
const fmt = n => n===null?'—':Number(n.toFixed(3));
const line=(x1,y1,x2,y2,attrs='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}/>`;
const circle=(x,y,r,attrs='')=>`<circle cx="${x}" cy="${y}" r="${r}" ${attrs}/>`;
const text=(x,y,label,attrs='')=>`<text x="${x}" y="${y}" ${attrs}>${label}</text>`;
const rect=(x,y,w,h,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
const headline=(x,y,label)=>text(x,y,label,'font-size="19" font-weight="650"');
function canvas(subject,desc,draw) {
  const id='continuity-lab-'+(++sequence),[paper,accent,ink]=themes[subject];
  return `<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 680 365" role="img" aria-label="${desc}">
    <defs><pattern id="${id}-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="${accent}" stroke-opacity=".20"/></pattern>
      <linearGradient id="${id}-metal" x1="0" y1="0" x2=".9" y2=".9"><stop stop-color="#895d39"/><stop offset=".35" stop-color="#f4d084"/><stop offset=".65" stop-color="#d3a152"/><stop offset="1" stop-color="#80522d"/></linearGradient>
      <linearGradient id="${id}-coil" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#64503a"/><stop offset=".45" stop-color="#ddc59e"/><stop offset=".70" stop-color="#a5835c"/><stop offset="1" stop-color="#594432"/></linearGradient>
      <radialGradient id="${id}-node" cx=".30" cy=".24"><stop stop-color="#deeffa"/><stop offset="1" stop-color="${accent}"/></radialGradient>
      <marker id="${id}-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="${accent}"/></marker>
    </defs><rect width="680" height="365" rx="8" fill="${paper}"/><rect x="20" y="20" width="640" height="325" fill="url(#${id}-grid)"/>
    <g fill="${ink}" font-size="17" font-family="NotoSC,sans-serif">${draw(id)}</g></svg>`;
}

function fixedPoint(_p,r) {
  const lo=Math.min(...r.trajectory,r.target)-.4, hi=Math.max(...r.trajectory,r.target)+.4;
  const X=x=>65+290*(x-lo)/(hi-lo),Y=x=>316-266*(x-lo)/(hi-lo);
  const staircase=r.trajectory.slice(0,r.step+1).map((x,i)=>i?'V'+Y(x)+'H'+X(x):'M'+X(x)+' '+Y(x)).join('');
  const g=x=>r.target+r.slope*(x-r.target);
  return canvas('math',`第 ${r.step} 步，迭代值 ${fmt(r.value)}，距离给定点 ${fmt(r.error)}`,id=>
    `<clipPath id="${id}-plot">${rect(65,50,290,266)}</clipPath>`
    +line(65,316,360,316,'stroke="#647b65"')+line(65,316,65,45,'stroke="#647b65"')
    +`<g clip-path="url(#${id}-plot)">${line(X(lo),Y(lo),X(hi),Y(hi),'stroke="#47745f" stroke-width="2"')}
      ${line(X(lo),Y(g(lo)),X(hi),Y(g(hi)),'stroke="#a37846" stroke-width="2.5"')}
      <path d="${staircase}" fill="none" stroke="#206846" stroke-width="3.2" stroke-linejoin="round"/>
      ${circle(X(r.target),Y(r.target),5,'fill="#d99a4e"')}
      ${circle(X(r.value),Y(r.value),6,'fill="#245d43" stroke="#fff" stroke-width="2" class="dynamic-step-flash"')}</g>`
    +text(65,340,fmt(lo))+text(355,340,fmt(hi),'text-anchor="end"')+text(50,51,fmt(hi),'text-anchor="end"')
    +headline(410,105,'绿线　y = x')+headline(410,141,'棕线　y = g(x)')
    +headline(410,221,`x${r.step} = ${fmt(r.value)}`)
    +text(410,260,r.slope===1?'每个值都是不动点':`到 r 的距离 ${fmt(r.error)}`));
}

function prefix(_p,r) {
  const rows=r.rows.map((rule,i)=>{
    const seen=i<r.step, selected=r.match===rule, hit=r.octet>=rule.min&&r.octet<=rule.max, y=107+i*49;
    return rect(50,y,580,43,`rx="5" fill="${selected?'#b7ddf3':i%2?'#e6eef6':'#f9fbfc'}"`)
      +text(70,y+27,rule.prefix,'font-weight="650"')+text(299,y+27,rule.port)
      +text(482,y+27,seen?(hit?'匹配':'不匹配'):'待检查')
      +(selected?circle(595,y+21,7,'fill="#287cb0" class="dynamic-step-flash"'):'');
  }).join('');
  return canvas('cs',`目标 192.0.2.${r.octet}，已检查 ${r.checked} 条，当前选定 ${r.port}`,()=>
    headline(50,55,'目的地址　192.0.2.'+r.octet)
    +text(50,85,'11000000 · 00000000 · 00000010 · '+r.octet.toString(2).padStart(8,'0'),'font-family="JetBrains,monospace"')
    +rows+headline(50,330,'匹配最长　'+(r.match?r.match.prefix+' → '+r.port:'开始检查')));
}

function spring(x, end, y, id) {
  const loops=10, width=(end-x-8)/loops, q=width/4;
  const loop=`c${q} -14 ${q*3} -14 ${width/2} 0 c${q} 14 ${q*3} 14 ${width/2} 0`;
  const path=`M${x} ${y}h4${loop.repeat(loops)}h4`;
  return `<path d="${path}" fill="none" stroke="#79664d" stroke-width="4" stroke-linecap="round"/>
    <path d="${path}" fill="none" stroke="url(#${id}-coil)" stroke-width="2.8" stroke-linecap="round"/>`;
}
function vibrate(_p,r) {
  return canvas('physics',`模拟 ${fmt(r.time)} 秒，同相角频率 ${fmt(r.inPhase)}，反相角频率 ${fmt(r.outPhase)} 弧度每秒`,id=>
    [[132,'同相',r.same,r.inPhase,1],[276,'反相',r.opposite,r.outPhase,-1]].map(([y,mode,point,w,sign])=>{
      const delta=point.displacement*920, centers=[236+delta,450+delta*sign];
      const moving=(x,velocity)=>Math.abs(velocity)<.002?'':line(x,y-32,x+Math.sign(velocity)*36,y-32,`stroke="#55866a" stroke-width="3" marker-end="url(#${id}-arrow)"`);
      return headline(45,y-62,mode+'　ω = '+fmt(w)+' rad/s')
        +rect(43,y+24,594,13,`rx="4" fill="url(#${id}-metal)"`)
        +spring(65,centers[0]-35,y,id)+spring(centers[0]+35,centers[1]-35,y,id)+spring(centers[1]+35,615,y,id)
        +centers.map((x,i)=>rect(x-35,y-20,70,43,`rx="6" fill="url(#${id}-metal)" stroke="#886438"`)
          +line(x-28,y-15,x+29,y-15,'stroke="#fee7ad" stroke-width="1.5" opacity=".7"')
          +text(x,y+7,i?'m₂':'m₁','text-anchor="middle" fill="#392c20" font-weight="700"')
          +moving(x,i?sign*point.velocity:point.velocity)).join('')
        +rect(47,y-14,17,38,'rx="3" fill="#b99b72"')+rect(615,y-14,17,38,'rx="3" fill="#b99b72"');
    }).join(''));
}

function monteCarlo(_p,r) {
  const left=66,base=312,scale=230,chartX=n=>392+214*n/r.samples;
  const estimates=r.trace.map(x=>x.estimate);
  const lo=Math.max(0,Math.min(2.7,...estimates)-.1),hi=Math.min(4.25,Math.max(3.55,...estimates)+.1);
  const chartY=value=>285-(value-lo)/(hi-lo)*192;
  return canvas('data',`累计 ${r.count} 点，圆内 ${r.hits} 点，估计 ${fmt(r.estimate)}`,()=>
    headline(66,50,'单位方形 · 四分之一圆')+rect(left,base-scale,scale,scale,'fill="#f9fbf6" stroke="#83a39c"')
    +`<path d="M${left} ${base}h${scale}A${scale} ${scale} 0 0 0 ${left} ${base-scale}Z" fill="#a9d5c4" fill-opacity=".25" stroke="#5d9b88"/>`
    +r.dots.map(({x,y,inside})=>circle(left+x*scale,base-y*scale,2,inside?'fill="#397e72"':'fill="#bc7a36"')).join('')
    +headline(392,50,'随样本增加的估计')
    +line(392,chartY(Math.PI),606,chartY(Math.PI),'stroke="#b88448" stroke-dasharray="5 4" stroke-width="2"')
    +line(392,285,606,285,'stroke="#78978f"')+line(392,285,392,88,'stroke="#78978f"')
    +text(378,chartY(Math.PI)+6,'π','text-anchor="end"')
    +`<polyline points="${r.trace.map(x=>chartX(x.n)+','+chartY(x.estimate)).join(' ')}" fill="none" stroke="#247a64" stroke-width="2.5"/>`
    +(r.count?circle(chartX(r.count),chartY(r.estimate),4.5,'fill="#236c5d"'):'')
    +text(392,312,'0')+text(606,312,r.samples,'text-anchor="end"')
    +text(66,340,'绿点在圆内　棕点在圆外')+text(392,340,'估计 '+fmt(r.estimate),'font-weight="650"'));
}

function quotient(_p,r) {
  const palette=['#2b805d','#bf804b','#477fa5'],axis=(cx,cy)=>
    line(cx-112,cy,cx+112,cy,'stroke="#90a68e"')+line(cx,cy-105,cx,cy+105,'stroke="#90a68e"');
  return canvas('math',`步长 ${fmt(r.h)}，差商最大距离 ${fmt(r.spread)}`,id=>
    headline(65,54,'以 1+i 为中心接近')+axis(164,177)+headline(387,54,'三个方向的差商')+axis(501,177)
    +r.directions.map(([x,y],i)=>line(164+x*r.h*96,177-y*r.h*96,164,177,`stroke="${palette[i]}" stroke-width="3.2" marker-end="url(#${id}-arrow)"`)).join('')
    +circle(164,177,6,'fill="#436d50"')
    +r.quotients.map(([x,y],i)=>circle(501+x*31,177-y*31,6,`fill="${palette[i]}" stroke="#fff" stroke-width="1.4"`)).join('')
    +text(65,325,'横向 · 竖向 · 斜向')+text(387,325,r.square?'平方：趋向同一点':'共轭：三个方向结果不同','font-weight="650"'));
}

function automaton(_p,r) {
  const points=[150,340,530], previous=r.states.at(-2), bit=r.bits[r.step-1];
  const shift=previous===undefined?'':
    previous===r.state?`<path d="M${points[r.state]-21} 149c-45 -70 87 -70 42 0" fill="none" stroke="#4b82ae" stroke-width="3"/>`
    :line(points[previous]+Math.sign(r.state-previous)*42,191,points[r.state]-Math.sign(r.state-previous)*43,191,`stroke="#4b82ae" stroke-width="3" marker-end="url(#${'__ID__'}-arrow)"`);
  return canvas('cs',`已读 ${r.step} 位，余数 ${r.state}`,id=>
    r.bits.map((b,i)=>rect(130+i*72,50,54,45,`rx="6" fill="${i<r.step?'#b9d9ef':'#e3edf4'}"`)
      +text(157+i*72,79,b,'text-anchor="middle" font-size="23" font-weight="650"')).join('')
    +shift.replace('__ID__',id)
    +points.map((x,i)=>circle(x,191,42,`fill="url(#${id}-node)" stroke="${r.state===i?'#1d66a3':'#91a5b4'}" stroke-width="${i===r.state?4:2}" class="${i===r.state?'dynamic-step-flash':''}"`)
      +text(x,200,'余 '+i,'text-anchor="middle" fill="#183650" font-size="21" font-weight="700"')).join('')
    +headline(65,294,r.step?`读入 ${bit}　→　(2×${previous}+${bit}) mod 3 = ${r.state}`:'起始余数为 0')
    +text(65,328,r.step===6?(r.state===0?'可整除 3':'不能整除 3'):`已读 ${r.step} / 6 位`));
}

function calibration(_p,r) {
  const x=v=>382+210*(v-20)/40,y=v=>294-214*v/5;
  const gauge=(value,radius)=>{
    const angle=(value/5*136-68)*Math.PI/180;
    return [163+radius*Math.sin(angle),219-radius*Math.cos(angle)];
  };
  const ticks=Array.from({length:21},(_,i)=>line(...gauge(i/4,65),...gauge(i/4,i%4===0?53:59),'stroke="#805b3b"'));
  const grid=Array.from({length:6},(_,i)=>line(350,y(i),614,y(i),'stroke="#ad8a66" stroke-opacity=".23"')
    +text(341,y(i)+5,i,'text-anchor="end" font-size="14"'));
  return canvas('physics',`读数 ${r.read} 伏，温度 ${fmt(r.temp)} 摄氏度`,id=>
    rect(61,62,205,232,`rx="16" fill="url(#${id}-metal)" stroke="#9c733f"`)
    +rect(75,87,177,174,'rx="10" fill="#fff3d8" stroke="#a8834a"')
    +headline(132,123,'电压表')+ticks.join('')
    +line(163,219,...gauge(r.read,61),'stroke="#744b2b" stroke-width="3"')
    +circle(163,219,6,'fill="#a17a41"')+text(163,246,fmt(r.read)+' V','text-anchor="middle" font-size="22" font-weight="650"')
    +grid.join('')
    +line(352,294,614,294,'stroke="#a88669"')+line(352,294,352,75,'stroke="#a88669"')
    +(r.step>=2?line(x(20),y(r.low),x(60),y(r.high),'stroke="#43876c" stroke-width="3"'):'')
    +(r.step>=1?circle(x(20),y(r.low),6,'fill="#a65c34"'):'')
    +(r.step>=2?circle(x(60),y(r.high),6,'fill="#4b86aa"'):'')
    +(r.step>=4&&!r.extrapolation?circle(x(r.temp),y(r.read),6,'fill="#2b7760"'):'')
    +text(366,66,'电压 / V')+text(645,342,'温度 / °C','text-anchor="end"')
    +text(x(20),320,'20','text-anchor="middle"')+text(x(60),320,'60','text-anchor="middle"')
    +text(351,347,r.step>=4?(r.extrapolation?'区间外推估温':'区间内插估温'):`标定步骤 ${r.step} / 4`));
}

function eventFlow(_p,r) {
  const events=r.rows.map(([key,day],i)=>{
    const item=r.processed[i], y=72+i*31;
    return rect(44,y,240,28,`rx="4" fill="${!item?'#f6faf8':item.repeated?'#f6dfb0':'#cce7db'}"`)
      +text(58,y+20,key+'　第 '+(day+1)+' 天')
      +(item?.repeated?text(228,y+20,'重放','fill="#7d4d1c"'):'');
  }).join('');
  return canvas('data',`已收到 ${r.step} 条，汇总 ${r.count} 单`,id=>
    headline(44,47,'输入事件')+events+line(297,186,371,186,`stroke="#528c7e" stroke-width="4" marker-end="url(#${id}-arrow)"`)
    +headline(393,47,r.unique?'按事件编号去重':'直接追加')
    +r.daily.map((n,i)=>text(393,109+i*113,'第 '+(i+1)+' 天')
      +rect(393,122+i*113,n*33,24,`rx="5" fill="${i?'#679ba5':'#4d967f'}"`)
      +headline(407+n*33,143+i*113,n+' 单')).join('')
    +text(393,337,`不同编号 ${r.distinct} 个`,'font-weight="650"'));
}

export const continuityVisuals={fixedPointConvergence:fixedPoint,prefixForwarding:prefix,coupledModes:vibrate,monteCarloPi:monteCarlo,complexQuotient:quotient,remainderMachine:automaton,twoPointCalibration:calibration,eventDeduplication:eventFlow};
