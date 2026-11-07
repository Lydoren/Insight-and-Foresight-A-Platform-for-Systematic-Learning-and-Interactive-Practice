/** Computer-science scenes reconstructed from the twelve approved preparation images.
 * The models remain the source of truth. No image-derived numbers enter a result.
 * Borders describe data structures only; the scientific workspace stays transparent.
 */
import { DFS_EDGES, LRU_SEQUENCE } from './advanced-models.js';
import { BFS_EDGES, HASH_KEYS } from './extension-models.js';

const INK = '#173f38', BLUE = '#456c9d', MID = '#709bd0', PALE = '#dce8f5', RULE = '#b9c7cb', QUIET = '#697f88';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const n = value => value === null || value === undefined ? '—' : Number.isFinite(value) ? Number(value.toFixed(3)).toString() : String(value);
const letter = index => String.fromCharCode(65 + Number(index));
const text = (x,y,value,size=18,color=INK,anchor='start',extra='') => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" ${extra}>${esc(value)}</text>`;
const numeric = (x,y,value,size=23,color=INK,anchor='middle',extra='') => text(x,y,value,size,color,anchor,`style="font-family:JetBrains,NotoSC,monospace" ${extra}`);
const line = (x,y,x2,y2,color=RULE,width=1,extra='') => `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${extra}/>`;
const path = (d,color=BLUE,width=2,extra='') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
const circle = (x,y,r,fill='none',stroke=BLUE,width=1.5,extra='') => {const id='cs-sphere-'+(++serial);return `<defs><radialGradient id="${id}" cx=".3" cy=".25"><stop stop-color="#fffef1"/><stop offset=".36" stop-color="${fill==='none'?'#e3eff2':fill}"/><stop offset="1" stop-color="${stroke}"/></radialGradient></defs><ellipse cx="${x+2}" cy="${y+r+3}" rx="${r*.85}" ry="${r*.2}" fill="#243d3f" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill==='none'?'none':fill.startsWith('url(')?fill:'url(#'+id+')'}" stroke="${stroke}" stroke-width="${width}" ${extra}/><circle cx="${x-r*.3}" cy="${y-r*.3}" r="${Math.max(1,r*.2)}" fill="white" opacity=".55"/>`;};

const rect = (x,y,w,h,fill='none',stroke=RULE,extra='') => `<path d="M${x} ${y}l5 -5h${w}v${h}l-5 5" fill="#b6c5cc" stroke="#8f9ea6" opacity=".55"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill==='none'?'#f2f1e9':fill}" stroke="${stroke}" ${extra}/><path d="M${x+3} ${y+3}h${Math.max(0,w-6)}" stroke="white" opacity=".8"/>`;
let serial = 0;
function context(type) {
  const id = `cs-${type}-${++serial}`;
  return { id, arrow:`url(#${id}-arrow)`, pale:`url(#${id}-pale)`, strong:`url(#${id}-strong)` };
}
function rail(c,x,y,width,height) {
  return `<g aria-hidden="true">
   <rect x="${x+3}" y="${y+4}" width="${width-6}" height="${height}" rx="3" fill="#253d46" opacity=".13"/>
   <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="3" fill="url(#${c.id}-alloy)" stroke="#88969a"/>
   <path d="M${x+6} ${y+3}h${width-12}" stroke="#f8fbf6" stroke-width="2"/>
   <path d="M${x+6} ${y+height-2}h${width-12}" stroke="#5e7177" opacity=".35"/>
  </g>`;
}
function memoryCell(c,x,y,w,h,current,excluded) {
  const fill=current?c.strong:excluded?`url(#${c.id}-muted)`:c.pale;
  const edge=current?'#285a9a':excluded?'#a7afb0':'#557e9b';
  return `<g>
   <rect x="${x+3}" y="${y+4}" width="${w}" height="${h}" rx="7" fill="#203e4a" opacity=".18"/>
   <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${fill}" stroke="${edge}" stroke-width="1.5"/>
   <path d="M${x+6} ${y+h-5}V${y+10}Q${x+6} ${y+5} ${x+12} ${y+5}H${x+w-7}" fill="none" stroke="#f5fcff" stroke-width="2" opacity=".86"/>
   <path d="M${x+9} ${y+h-6}H${x+w-9}" stroke="${edge}" stroke-width="2" opacity=".68"/>
  </g>`;
}
function svg(c,type,title,body) {
  return `<svg class="lab-scene cs-scene" data-scene="${type}" viewBox="0 0 840 500" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg" font-family="NotoSC,sans-serif" style="display:block;width:100%;height:auto;overflow:visible">
   <title>${esc(title)}</title>
   <defs>
    <linearGradient id="${c.id}-pale" x2="0" y2="1"><stop stop-color="#f5fcff"/><stop offset=".26" stop-color="#b3d6e9"/><stop offset=".52" stop-color="#e1f1f7"/><stop offset="1" stop-color="#8db5cd"/></linearGradient>
    <linearGradient id="${c.id}-strong" x2="0" y2="1"><stop stop-color="#edf7ff"/><stop offset=".26" stop-color="#7ba8e5"/><stop offset=".55" stop-color="#c7e0fa"/><stop offset="1" stop-color="#6b9ad2"/></linearGradient>
    <linearGradient id="${c.id}-muted" x2="0" y2="1"><stop stop-color="#f4f5ef"/><stop offset=".5" stop-color="#e1e6e3"/><stop offset="1" stop-color="#c4cfcc"/></linearGradient>
    <linearGradient id="${c.id}-alloy" x2="0" y2="1"><stop stop-color="#78878d"/><stop offset=".20" stop-color="#e5e8e2"/><stop offset=".43" stop-color="#b7c2c1"/><stop offset=".59" stop-color="#d5dcd6"/><stop offset="1" stop-color="#68797c"/></linearGradient>
    <linearGradient id="${c.id}-brass"><stop stop-color="#85643d"/><stop offset=".36" stop-color="#ead6a4"/><stop offset=".62" stop-color="#be975b"/><stop offset="1" stop-color="#725030"/></linearGradient>
    <marker id="${c.id}-arrow" viewBox="0 0 10 10" markerWidth="7" markerHeight="7" refX="8" refY="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker>
   </defs>
   ${type==='binary'?'':rail(c,30,487,780,7)}
   ${body}
  </svg>`;
}
const arrow = (c,x,y,x2,y2,color=BLUE,width=2,extra='') => line(x,y,x2,y2,color,width,`marker-end="${c.arrow}" ${extra}`);
const sequence = values => values.length ? values.map(letter).join(' → ') : '尚未访问';

function binaryScene(c,p,r) {
  const values=r.array || [], w=values.length ? 752/values.length : 752, X=i=>44+i*w, mid=r.mid;
  let body=text(44,42,'有序数组',18)+text(796,42,`查找目标 ${n(p.target ?? r.target)}`,18,BLUE,'end');
  if (!values.length) return svg(c,'binary','二分查找：数组为空',body+text(420,250,'数组为空，没有可查找的元素。',22,QUIET,'middle'));
  body+=rail(c,34,253,772,29);
  const pointers=new Map();
  for (const [label,index] of [['low',r.low],['mid',mid],['high',r.high]]) if (Number.isInteger(index)) {
    const safe=Math.max(-.25,Math.min(values.length-.75,index));
    if (!pointers.has(safe)) pointers.set(safe,[]); pointers.get(safe).push(label);
  }
  for (const [index,labels] of pointers) {
    const color=labels.includes('mid')?BLUE:INK, x=X(index)+w/2;
    body+=text(x,94,labels.join(' / '),18,color,'middle')
      +`<rect x="${x-6}" y="117" width="12" height="28" rx="3" fill="url(#${c.id}-brass)" stroke="#8f6b3c"/><path d="M${x-3} 121v20" stroke="#ffecc1" opacity=".75"/>`
      +arrow(c,x,145,x,183,color);
  }
  values.forEach((v,i)=>{
    const excluded=i<r.low||i>r.high, current=i===mid;
    body+=`<g data-index="${i}" data-value="${v}" data-state="${current?'current':excluded?'excluded':'available'}">`+
      memoryCell(c,X(i)+3,188,w-6,68,current,excluded)+numeric(X(i)+w/2,231,v,27,excluded?'#52686b':INK)
      +numeric(X(i)+w/2,307,i,15,QUIET)+'</g>';
  });
  if (r.low<=r.high) body+=path(`M${X(r.low)+2} 322v8q0 7 7 7h${w*(r.high-r.low+1)-18}q7 0 7-7v-8`,BLUE,1.6)+text((X(r.low)+X(r.high)+w)/2,365,`当前查找区间 [${r.low}, ${r.high}]`,18,BLUE,'middle');
  else body+=text(420,360,'low > high，搜索区间已空',20,BLUE,'middle');
  body+=text(44,411,r.message || '先确定搜索区间，再进行比较。',20)+text(44,451,r.found?`找到目标：索引 ${r.index}`:r.done?'目标不在数组中。':'索引从 0 开始；边界表示本次比较前的区间。',17,QUIET);
  return svg(c,'binary',`二分查找，目标${n(p.target??r.target)}，比较${r.comparisons}次，${r.message||''}`,body);
}

function sortScene(c,p,r) {
  const values=r.array||[],max=Math.max(1,...values),gap=752/Math.max(1,values.length),width=Math.min(66,gap*.68),base=360,X=i=>44+gap*(i+.5),Y=v=>base-v/max*255;
  let body=text(44,35,p.algorithm==='selection'?'选择排序':'冒泡排序',18)+text(796,35,r.action==='swap'?'交换':r.action==='compare'?'比较':r.done?'已完成':'初始数组',18,BLUE,'end');
  values.forEach((v,i)=>{const active=r.active?.includes(i),settled=r.sortedIndices?.includes(i);body+=`<g data-index="${i}" data-value="${v}" data-state="${active?'current':settled?'settled':'waiting'}">`+rect(X(i)-width/2,Y(v),width,Math.max(1,base-Y(v)),active?c.strong:settled?'#9abbbb':'#c2d0dc','none')+numeric(X(i),Y(v)-13,v,23,active?BLUE:INK)+numeric(X(i),390,i,15,QUIET)+'</g>';});
  body+=line(34,base,806,base,INK,1.2);
  if (r.active?.length===2) {const [a,b]=r.active,x1=X(a),x2=X(b),top=Math.max(57,Math.min(Y(values[a]),Y(values[b]))-47);body+=path(`M${x1} ${top+15}Q${(x1+x2)/2} ${top-25} ${x2} ${top+15}`,BLUE,1.8,r.action==='swap'?`marker-start="${c.arrow}" marker-end="${c.arrow}"`:'stroke-dasharray="5 5"');}
  body+=text(420,440,r.message||'每一步展示一次比较或交换。',20,INK,'middle')+text(420,478,'比较与交换分别计数；演示步骤不是运行耗时。',16,QUIET,'middle');
  return svg(c,'sort',`${p.algorithm==='selection'?'选择':'冒泡'}排序，数组${values.join('、')}，比较${r.comparisons}次，交换${r.swaps}次`,body);
}

function slidingScene(c,p,r) {
  const values=r.values||[],gap=740/Math.max(1,values.length),X=i=>50+i*gap,upper=[...values].sort((a,b)=>b-a).slice(0,r.size).reduce((a,b)=>a+b,0)||1,Y=v=>430-v/upper*162;
  let body=text(44,34,'连续窗口',18);
  if(r.step>0){const oldX=X(r.start-1)+gap/2,newX=X(r.end)+gap/2;body+=text(oldX,73,`移出 ${r.removed}`,16,QUIET,'middle')+path(`M${oldX} 108q-25-18 0-27`,QUIET,1.6,`marker-end="${c.arrow}"`)+text(newX,73,`移入 ${r.added}`,16,BLUE,'middle')+arrow(c,newX,80,newX,110);}
  values.forEach((v,i)=>{const active=i>=r.start&&i<=r.end;body+=`<g data-index="${i}" data-value="${v}" data-in-window="${active}">`+rect(X(i),117,gap,60,active?c.pale:'none',active?BLUE:RULE)+numeric(X(i)+gap/2,155,v,25)+numeric(X(i)+gap/2,200,i,14,QUIET)+'</g>';});
  body+=text(420,239,r.step?`${r.history.at(-2).sum} − ${r.removed} + ${r.added} = ${r.sum}`:`${values.slice(0,r.size).join(' + ')} = ${r.sum}`,23,BLUE,'middle');
  const chartX=i=>70+i/Math.max(1,r.totalSteps)*700;
  for(let i=0;i<=3;i++){const value=upper*i/3;body+=line(70,Y(value),770,Y(value),RULE,.7)+numeric(55,Y(value)+5,n(value),13,QUIET,'end');}
  body+=line(70,265,70,430,INK)+line(70,430,786,430,INK)+text(70,254,'窗口和',15,QUIET);
  for(let i=0;i<=r.totalSteps;i++)body+=numeric(chartX(i),454,i,13,QUIET);
  body+=`<polyline points="${r.history.map(h=>`${chartX(h.start)},${Y(h.sum)}`).join(' ')}" fill="none" stroke="${MID}" stroke-width="2.5"/>`;
  r.history.forEach(h=>{body+=circle(chartX(h.start),Y(h.sum),h.start===r.start?6:4,h.start===r.start?BLUE:PALE,BLUE)+numeric(chartX(h.start),Y(h.sum)-12,h.sum,16,BLUE);});
  body+=text(420,488,'窗口起点索引 · 只展示已经访问的窗口',15,QUIET,'middle');
  return svg(c,'sliding',`滑动窗口，索引${r.start}至${r.end}，当前和${r.sum}，已见最大和${r.best}`,body);
}

function equipment(c,index,x,y,chosen) {
  const color=chosen?BLUE:QUIET;let body='';
  if(index===0)body=path('M-42-7L12-33L44-14L-10 15Z M-42-7v20l32 18 54-28v-17 M-10 15v16 M-32 11l11 6 M-31 18l9 5',color,1.8);
  if(index===1)body=rect(-43,-24,86,57,'none',color,'rx="4"')+path('M-22-24l9-12h27l9 12 M-43-8h86 M27-18h10',color,1.8)+circle(0,5,21,'none',color,1.8)+circle(0,5,15,'none',color,1.8);
  if(index===2)body=rect(-38,-36,76,54,'none',color,'rx="2"')+rect(-34,-32,68,45,'none',color)+path('M-38 18l-17 14h110L38 18 M-13 25h26',color,1.8);
  if(index===3)body=path('M-40 5l13-11h64l12 11v21h-89Z M-40 5h89 M-27-6v-40 M28-6v-40',color,1.8)+circle(-26,15,2,color,color)+circle(-15,15,2,color,color)+path('M23 13h15 M23 18h15',color,1.6);
  return `<g transform="translate(${x} ${y})" data-item-icon="${index}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
}
function knapsackScene(c,p,r) {
  let body='';const items=r.items||[];
  items.forEach((item,i)=>{const x=110+i*205,chosen=r.chosen.includes(i);body+=`<g data-item="${i}" data-selected="${chosen}" opacity="${i<r.step?1:.4}">`+equipment(c,i,x,69,chosen)+text(x,126,item.name,18,INK,'middle')+text(x,153,`${item.weight} kg · ${item.value} 分`,17,QUIET,'middle');if(chosen)body+=circle(x,181,10,BLUE,BLUE)+path(`M${x-4} 181l3 3 6-7`,'#fff',1.7);body+='</g>';});
  const x0=116,y0=263,w=660/(r.capacity+1),h=34;
  body+=text(34,228,'可用物品数',16,QUIET)+text(446,221,'背包容量（kg）',17,INK,'middle');
  for(let j=0;j<=r.capacity;j++)body+=numeric(x0+w*(j+.5),249,j,15,QUIET);
  for(let i=0;i<=4;i++){body+=numeric(84,y0+i*h+23,i,15,QUIET);for(let j=0;j<=r.capacity;j++){const current=i===r.step,value=r.table[i]?.[j];body+=`<g data-cell="${i},${j}" data-value="${value??''}">`+rect(x0+j*w,y0+i*h,w,h,current?j===r.capacity?c.pale:'#e8eff5':'none',RULE,'stroke-width=".6"')+numeric(x0+w*(j+.5),y0+i*h+23,value??'—',16,current?BLUE:INK)+'</g>';}}
  body+=text(420,477,r.chosen.length?`当前选择：${r.chosen.map(i=>items[i].name).join(' + ')} = ${r.weight} kg / ${r.value} 分`:'还未加入可选物品，所有容量的最优值为 0。',18,BLUE,'middle');
  return svg(c,'knapsack',`0/1背包，已考虑${r.step}件物品，容量${r.capacity}kg，最优价值${r.value}分，已选${r.weight}kg`,body);
}

function gateShape(kind,x,y,color) {
  const gate=kind==='AND'?'M-45-40H0C62-40 62 40 0 40H-45Z':'M-45-40Q5-44 48 0Q5 44-45 40Q-18 0-45-40Z';
  return `<g transform="translate(${x} ${y})"><path d="${gate}" transform="translate(3 5)" fill="#77858a" opacity=".3"/><path d="${gate}" fill="#e9e8da" stroke="#889692" stroke-width="2"/><path d="M-36-31H-5" stroke="white" stroke-width="3"/>${path(gate,color,2.2)}${kind==='XOR'?path('M-55-40Q-28 0-55 40',color,2.2):''}</g>`;
}
function gatesScene(c,p,r) {
  const signal=value=>value?BLUE:'#a8b4b8',end=value=>value?c.strong:'#edf0ed';
  let body='';
  for(const [label,value,y] of [['A',r.a,100],['B',r.b,218],['C',r.c,366]])body+=text(34,y+8,label,27)+circle(85,y,13,end(value),signal(value))+numeric(128,y-18,value,23,signal(value));
  body+=path('M98 100H208V150H285',signal(r.a),3)+path('M98 218H208V190H285',signal(r.b),3)+gateShape(p.gate||r.gate||'AND',330,170,INK)+text(330,240,p.gate||r.gate||'AND',21,INK,'middle');
  body+=path('M378 170H478V252H540',signal(r.first),3)+numeric(430,152,r.first,23,signal(r.first))+path('M98 366H478V292H540',signal(r.c),3)+numeric(453,327,r.c,23,signal(r.c))+gateShape('XOR',590,272,INK)+text(590,343,'XOR',21,INK,'middle');
  body+=line(638,272,747,272,signal(r.output),3)+numeric(686,250,r.output,23,signal(r.output))+circle(765,272,18,end(r.output),signal(r.output),2)+text(765,316,'输出',18,INK,'middle');
  body+=text(420,437,`(${r.a} ${r.gate||p.gate||'AND'} ${r.b}) XOR ${r.c} = ${r.output}`,25,BLUE,'middle')+text(420,478,'逐项枚举输入组合，不表示电路传播延迟。',16,QUIET,'middle');
  return svg(c,'gates',`逻辑门电路：输入A=${r.a}、B=${r.b}、C=${r.c}；中间结果${r.first}，输出${r.output}`,body);
}

function graphNode(c,index,position,current,visited,pathNode=false) {
  const [x,y]=position,selected=current||pathNode;
  return `<g data-node="${letter(index)}" data-state="${current?'current':pathNode?'path':visited?'visited':'pending'}">`+
    `<path d="M${x-6} ${y+25}v13h12v-13" fill="#b7a578" stroke="#877244"/><ellipse cx="${x}" cy="${y+39}" rx="21" ry="5" fill="#a79266"/>`+(current?circle(x,y,32,'none','#c6ddf3',5):'')+circle(x,y,27,selected?c.strong:visited?c.pale:'#f5f3ed',selected?BLUE:QUIET,1.8)+text(x,y+8,letter(index),24,selected?'#fff':INK,'middle')+'</g>';
}
function dfsScene(c,p,r) {
  const positions=[[300,60],[170,174],[430,174],[170,310],[430,310],[430,438]];
  let body='';
  DFS_EDGES.forEach(([a,b])=>{const active=(r.parent[a]===b&&r.visited.includes(a))||(r.parent[b]===a&&r.visited.includes(b));body+=line(...positions[a],...positions[b],active?BLUE:QUIET,active?2.7:1.5,`data-edge="${letter(a)}-${letter(b)}"`);});
  positions.forEach((pos,i)=>{body+=graphNode(c,i,pos,r.current===i,r.visited.includes(i));});
  body+=text(590,50,'访问顺序',18)+text(590,83,sequence(r.visited),18,BLUE)+text(590,150,'待访问栈',18);
  if(r.stack.length){const h=Math.min(50,230/Math.max(1,r.stack.length)),bottom=417;body+=path(`M600 170V${bottom+8}H766V170`,QUIET,1.5);r.stack.forEach((value,i)=>{const y=bottom-(i+1)*h;body+=rect(608,y+3,150,h-6,c.pale,RULE,'rx="3"')+text(683,y+h/2+7,letter(value),23,INK,'middle');});body+=text(783,bottom-h/2+6,'底',15,QUIET)+text(783,bottom-r.stack.length*h+h/2+6,'顶',15,BLUE);}
  else body+=text(666,263,'空',24,QUIET,'middle');
  body+=text(590,467,'栈顶元素将在下一步处理。',15,QUIET);
  return svg(c,'dfs',`深度优先搜索，已访问${sequence(r.visited)}；栈底至栈顶${r.stack.map(letter).join('、')||'空'}，当前${r.current===null?'无':letter(r.current)}`,body);
}

function retryScene(c,p,r) {
  const left=205,right=710,top=69,bottom=429,Y=t=>top+t/Math.max(1,r.duration)*(bottom-top);
  let body=text(left,33,'发送方',19,INK,'middle')+text(right,33,'接收方',19,INK,'middle')+text(30,50,'时间 / ms',15,QUIET)+line(left,53,left,446,INK,1.5)+line(right,53,right,446,INK,1.5);
  for(let t=0;t<=r.duration;t+=r.duration/4)body+=line(95,Y(t),105,Y(t),QUIET)+numeric(86,Y(t)+5,n(t),14,QUIET,'end');
  body+=arrow(c,100,top-5,100,bottom+16,QUIET,1);
  const shown=r.shown||[];
  for(const [i,e] of shown.entries()){
    if(e.kind==='send'||e.kind==='retry'){
      const lost=shown[i+1]?.kind==='lost',destX=lost?right-90:right,destY=Y(e.time+r.rtt/2);
      // A send frame shows a packet departing; delivery appears only after its event.
      const hasOutcome=Boolean(shown[i+1]);
      const x=hasOutcome?destX:left+30,y=hasOutcome?destY:Y(e.time)+3;
      body+=circle(left,Y(e.time),4,BLUE,BLUE)+arrow(c,left,Y(e.time),x,y,BLUE,2,`data-event="${e.kind}-${e.seq}"`)+text(left+24,Y(e.time)-10,`${e.kind==='retry'?'重传 ':''}DATA ${e.seq}`,16,BLUE);
      if(e.kind==='retry'){const first=shown.find(v=>v.kind==='send'&&v.seq===e.seq);if(first)body+=path(`M174 ${Y(first.time)}h-9V${Y(e.time)}h9`,QUIET,1.2,'stroke-dasharray="4 4"')+text(152,(Y(first.time)+Y(e.time))/2,`${r.timeout} ms`,14,QUIET,'end');}
    }else if(e.kind==='lost'){
      const x=right-90,y=Y(e.time);body+=path(`M${x-7} ${y-7}l14 14m-14 0l14-14`,'#a35d43',2.5,`data-event="lost-${e.seq}"`)+text(x+16,y+5,'丢失',16,'#a35d43');
    }else if(e.kind==='ack')body+=arrow(c,right,Y(e.time-r.rtt/2),left,Y(e.time),BLUE,1.6,`stroke-dasharray="6 5" data-event="ack-${e.seq}"`)+text(right+20,Y(e.time)+5,`ACK ${e.seq}`,16,BLUE);
  }
  if(!shown.length)body+=text(458,244,'准备发送第 1 个数据包',22,QUIET,'middle');
  body+=text(420,482,`当前时刻 ${n(r.time)} ms · ${r.received} 个数据包已确认`,17,QUIET,'middle');
  return svg(c,'retry',`停等协议：当前${r.time}ms，发送${r.attempts}次，确认${r.received}包，重传${r.retransmissions}次`,body);
}

function lruScene(c,p,r) {
  const gap=65,X=i=>62+i*gap;
  let body=text(36,39,'访问请求序列',18)+text(805,39,'共 12 次访问',16,QUIET,'end');
  LRU_SEQUENCE.forEach((value,i)=>{const current=i===r.step-1,processed=i<r.step;body+=circle(X(i),105,22,current?c.strong:processed?c.pale:'none',processed?BLUE:RULE)+numeric(X(i),112,value,21,current?'#fff':INK)+numeric(X(i),147,i+1,13,QUIET);if(i<11)body+=line(X(i)+22,105,X(i+1)-22,105,RULE);});
  if(r.step)body+=arrow(c,X(r.step-1),190,X(r.step-1),165,BLUE,1.5)+text(X(r.step-1),215,'当前访问',16,BLUE,'middle');
  body+=text(36,269,`缓存 · 容量 ${r.capacity}`,18)+text(60,309,'最近使用 MRU',16,BLUE)+text(640,309,'最久未使用 LRU',16,QUIET,'end');
  const width=560/r.capacity;
  for(let i=0;i<r.capacity;i++)body+=`<g data-cache-slot="${i}" data-value="${r.cache[i]??''}">`+rect(60+i*width,330,width-12,65,r.cache[i]!==undefined?c.pale:'none',RULE,'rx="3"')+numeric(60+i*width+(width-12)/2,372,r.cache[i]??'—',28,r.cache[i]!==undefined?INK:QUIET)+'</g>';
  const last=r.history.at(-1);
  if(last?.evicted!==null&&last?.evicted!==undefined)body+=arrow(c,630,362,681,362,BLUE,1.8,'stroke-dasharray="5 5"')+rect(697,330,90,65,'none',RULE,'stroke-dasharray="4 4"')+numeric(742,372,last.evicted,25,QUIET)+text(742,309,'被淘汰',16,QUIET,'middle');
  body+=text(420,465,last?last.hit?`命中 ${last.key}：移到最近使用端。`:`未命中 ${last.key}${last.evicted===null?'：放入缓存空位。':`：淘汰 ${last.evicted}，放到最近使用端。`}`:'缓存为空，开始逐项处理访问。',18,INK,'middle');
  return svg(c,'lru',`LRU缓存，第${r.step}次访问，最近到最久${r.cache.join('、')||'空'}；命中${r.hits}，未命中${r.misses}`,body);
}

function stackScene(c,p,r) {
  const stack=p.mode!=='queue';let body=text(45,37,stack?'依次入栈':'依次入队',18)+text(600,37,'已取出（按顺序）',18);
  r.added.forEach((value,i)=>{const w=Math.min(45,370/r.added.length);body+=rect(45+i*w,63,w-4,44,c.pale,RULE,'rx="2"')+numeric(45+i*w+(w-4)/2,93,value,20);});
  r.removed.forEach((value,i)=>{const w=Math.min(44,218/Math.max(1,r.removed.length));body+=rect(598+i*w,63,w-4,44,c.pale,RULE,'rx="2"')+numeric(598+i*w+(w-4)/2,93,value,19);});
  if(!r.removed.length)body+=text(600,94,'尚未取出',18,QUIET);
  if(stack){const h=Math.min(48,228/Math.max(1,r.remaining.length)),x=360,bottom=421;body+=text(420,155,'栈 · 后进先出',21,INK,'middle')+`<path d="M${x} 178V${bottom+8}H${x+120}V178" fill="#d6e7e5" fill-opacity=".25" stroke="#728b8e" stroke-width="5"/><ellipse cx="${x+60}" cy="178" rx="60" ry="8" fill="none" stroke="#a3a995" stroke-width="4"/>`;r.remaining.forEach((value,i)=>body+=rect(x+6,bottom-(i+1)*h,108,h-5,c.pale,RULE,'rx="2"')+numeric(x+60,bottom-(i+.5)*h+7,value,24));if(r.remaining.length)body+=arrow(c,542,bottom-(r.remaining.length-.5)*h,493,bottom-(r.remaining.length-.5)*h)+text(554,bottom-(r.remaining.length-.5)*h+6,`栈顶 ${r.next}`,19,BLUE);else body+=text(420,303,'空',25,QUIET,'middle');body+=path('M215 119V181Q215 204 242 204H338',BLUE,1.8,`marker-end="${c.arrow}"`);if(r.removed.length)body+=path('M500 218Q630 196 662 125',BLUE,1.8,`marker-end="${c.arrow}"`);}
  else {const width=Math.min(81,612/Math.max(1,r.remaining.length));body+=text(420,185,'队列 · 先进先出',21,INK,'middle')+line(92,237,750,237,INK,1.3)+line(92,324,750,324,INK,1.3);r.remaining.forEach((value,i)=>body+=rect(106+i*width,250,width-8,60,c.pale,RULE,'rx="2"')+numeric(106+i*width+(width-8)/2,290,value,24));if(!r.remaining.length)body+=text(420,290,'空',25,QUIET,'middle');body+=text(110,356,'队首 · 下一项',16,BLUE)+text(748,356,'队尾',16,QUIET,'end')+arrow(c,85,281,39,281)+text(44,395,'取出从队首开始，后加入的元素继续等待。',17,QUIET);}
  body+=text(420,480,r.emptyOperations?`额外 ${r.emptyOperations} 次取出发生在空结构上，没有产生值。`:'播放逐步改变取出次数，不是物理时间。',16,QUIET,'middle');
  return svg(c,'stack',`${stack?'栈':'队列'}，已取出${r.removed.join('、')||'无'}，剩余${r.remaining.join('、')||'空'}，下一项${n(r.next)}，空操作${r.emptyOperations}次`,body);
}

function bfsScene(c,p,r) {
  const positions=[[145,253],[410,125],[410,253],[690,125],[410,383],[690,383]];
  let body=text(145,44,'第 0 层',19,INK,'middle')+text(410,44,'第 1 层',19,INK,'middle')+text(690,44,'第 2 层',19,INK,'middle');
  const pathEdges=new Set(r.path.slice(1).map((node,i)=>[r.path[i],node].sort((a,b)=>a-b).join('-')));
  BFS_EDGES.forEach(([a,b])=>{const selected=pathEdges.has([a,b].sort((x,y)=>x-y).join('-'));body+=line(...positions[a],...positions[b],selected?BLUE:'#8a9ba2',selected?3.5:1.5,`data-edge="${letter(a)}-${letter(b)}" data-shortest-path="${selected}"`);});
  positions.forEach((pos,i)=>{body+=graphNode(c,i,pos,r.current===i,r.visited.includes(i),r.path.includes(i));});
  body+=text(42,453,`访问顺序：${sequence(r.visited)}`,18)+text(798,453,`队列：${r.queue.map(letter).join(' → ')||'空'}`,17,BLUE,'end')+text(420,489,r.path.length?`目标 ${letter(p.target??5)} 的最短路径：${r.path.map(letter).join(' → ')}，${r.distance} 条边`:'目标尚未被处理，暂不显示最终路径。',16,QUIET,'middle');
  return svg(c,'bfs',`广度优先搜索，访问${sequence(r.visited)}，队列${r.queue.map(letter).join('、')||'空'}，目标距离${n(r.distance)}`,body);
}

function hashScene(c,p,r) {
  const count=r.buckets.length,gap=754/count,X=i=>43+(i+.5)*gap,bucketY=248,h=174;
  let body=text(42,35,'固定键 · 按插入顺序',18)+text(798,35,`bucket(key) = key mod ${count}`,17,BLUE,'end');
  HASH_KEYS.forEach((value,i)=>{const x=94+i*130,bucket=value%count;body+=circle(x,88,24,c.pale,BLUE)+numeric(x,96,value,21)+text(x,139,`${value} % ${count} = ${bucket}`,15,BLUE,'middle')+path(`M${x} 157C${x} 188 ${X(bucket)} 182 ${X(bucket)} 220`,BLUE,1.1,`marker-end="${c.arrow}"`);});
  r.buckets.forEach((bucket,i)=>{const x=X(i),rowH=Math.min(55,(h-12)/Math.max(1,bucket.length)),radius=Math.min(22,gap*.32,rowH*.39);body+=`<g data-bucket="${i}" data-values="${bucket.join(',')}">`+numeric(x,237,i,19)+rect(x-gap*.41,bucketY,gap*.82,h,'none',QUIET,'stroke-width="1"');if(!bucket.length)body+=text(x,bucketY+83,'—',25,QUIET,'middle');bucket.forEach((value,j)=>{const cy=bucketY+rowH*(j+.6)+6;if(j)body+=arrow(c,x,cy-rowH+radius,x,cy-radius,BLUE,1.3);body+=circle(x,cy,radius,c.pale,BLUE)+numeric(x,cy+6,value,Math.min(20,radius*.8+5));});body+='</g>';});
  body+=text(420,477,`插入非空桶 ${r.collisions} 次 · 链内保持插入顺序`,17,QUIET,'middle');
  return svg(c,'hash',`哈希表，${count}个桶，冲突${r.collisions}次，${r.buckets.map((b,i)=>`${i}号桶${b.join('、')||'空'}`).join('；')}`,body);
}

function schedulerScene(c,p,r) {
  const left=64,right=798,X=t=>left+t/Math.max(1,r.duration)*(right-left),colors=[BLUE,'#709bd0','#a3c4e7'];
  let body=text(35,31,p.mode==='fcfs'?'先来先服务':'时间片轮转',18)+text(798,31,p.mode==='fcfs'?'本策略不使用时间片':`时间片 ${p.quantum}`,17,BLUE,'end');
  for(let t=0;t<=r.duration;t++){body+=line(X(t),70,X(t),199,RULE,.7,'stroke-dasharray="4 5"')+line(X(t),199,X(t),205,INK)+numeric(X(t),228,t,14,QUIET);}
  body+=text(19,139,'CPU',15,INK)+line(left,199,right+13,199,INK,1.2);
  r.timeline.forEach((segment,i)=>{const width=X(segment.end)-X(segment.start);body+=`<g data-process="P${segment.process+1}" data-start="${segment.start}" data-end="${segment.end}">`+rect(X(segment.start),105,width,59,colors[segment.process],'#f5f3ed','stroke-width=".7"')+text(X(segment.start)+width/2,141,`P${segment.process+1}`,Math.min(18,width*.53),segment.process===0?'#fff':INK,'middle')+'</g>';});
  const headers=[[50,'进程'],[195,'到达时间'],[330,'服务时间'],[502,'执行片段'],[665,'完成'],[780,'等待']];
  headers.forEach(([x,label])=>body+=text(x,285,label,16,INK,'middle'));
  for(let i=0;i<3;i++){const y=324+i*56,slices=r.timeline.filter(s=>s.process===i).map(s=>`${s.start}–${s.end}`);body+=line(32,y-24,810,y-24,RULE,.8)+rect(34,y-10,13,13,colors[i],'none')+text(74,y+3,`P${i+1}`,18,INK,'middle')+numeric(195,y+3,0,17)+numeric(330,y+3,[4,2,5][i],17)+text(502,y+3,slices.slice(0,3).join(', '),15,INK,'middle')+(slices.length>3?text(502,y+21,slices.slice(3).join(', '),14,QUIET,'middle'):'')+numeric(665,y+3,r.completion[i],18)+numeric(780,y+3,r.waiting[i],18);}
  body+=text(420,485,'同一进程连续两个片段不计为一次切换；切换耗时忽略。',15,QUIET,'middle');
  return svg(c,'scheduler',`进程调度，完成时刻${r.completion.join('、')}，等待时间${r.waiting.join('、')}，平均等待${n(r.meanWaiting)}，切换${r.switches}次，总用时${r.duration}`,body);
}

const scenes={binary:binaryScene,sort:sortScene,sliding:slidingScene,knapsack:knapsackScene,gates:gatesScene,dfs:dfsScene,retry:retryScene,lru:lruScene,stack:stackScene,bfs:bfsScene,hash:hashScene,scheduler:schedulerScene};
export function csScene(type,parameters={},result={}) {
  const draw=scenes[type];
  if(!draw)return null;
  // Classic callers may pass either a frame or their persisted snapshot wrapper.
  const r=result.result || result,p=result.parameters ? {...result.parameters,...parameters} : parameters;
  return draw(context(type),p,r);
}
