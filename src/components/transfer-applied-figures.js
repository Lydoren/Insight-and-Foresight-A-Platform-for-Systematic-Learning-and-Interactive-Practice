import {esc} from './ui.js';
const label=(x,y,value,size=13)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'">'+esc(value)+'</text>';
const rect=(x,y,w,h,fill='currentColor',rx=8)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
const line=(x1,y1,x2,y2,extra='')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke="currentColor" stroke-width="2" '+extra+'/>';
const known=['poster','floorplan','power','rain','campus','network','pages','batch','cache','files','tickets','stock','heater-power','motor','submerged','raft','insulation','layers','survey-sample','customers','meals','building','conversion','saving'];
export function appliedSceneBody(scene,id){
 if(!known.includes(scene.figure))return null;
 const d=scene.details,f=scene.figure;let b='';
 if(f==='poster'){
  b=rect(35,74,144,96,'#c2d7c8',3)+rect(241,90,108,72,'#dde9d8',3)+line(35,60,179,60)+label(70,50,d.w+' px')+label(37,195,d.h+' px')+line(241,77,349,77)+label(260,65,d.target+' px')+line(190,123,230,123,'marker-end="url(#'+id+'-arrow)"');
  b+='<path d="M35 170L74 110L112 143L141 118L179 170M241 162L270 117L299 142L320 124L349 162" fill="#72977c" opacity=".55"/>'+label(35,225,'原始尺寸')+label(243,225,'保持宽高比');
 }else if(f==='floorplan'){
  b=rect(48,55,325,145,'#ecf1e7',0)+'<path d="M48 55H373V200H48ZM170 55V135H48M170 135H285V200M285 55V100H373" stroke="currentColor" stroke-width="3" fill="none"/>'+rect(61,67,97,54,'#d2dfcf',2)+rect(188,65,78,39,'#dae5ed',2)+rect(299,120,61,67,'#e8dcc1',2)+line(48,35,373,35)+label(153,25,'图上 '+d.length+' cm')+label(115,234,'比例尺 1 ∶ '+d.scale);
 }else if(f==='power'||f==='rain'){
  const sum=d.durations.reduce((a,b)=>a+b,0),max=Math.max(...d.values);let x=55;
  b=label(40,30,f==='power'?'功率 / kW':'流量 / L·min⁻¹')+line(55,195,380,195)+line(55,195,55,47);
  d.values.forEach((v,i)=>{const w=d.durations[i]/sum*320,h=v/max*120;b+=rect(x,195-h,w,h,i?'#b5d1c5':'#67937a',0)+label(x+10,182-h,String(v))+label(x+10,219,d.durations[i]+(f==='power'?' h':' min'));x+=w;});
 }else if(f==='campus'||f==='network'){
  const names=f==='campus'?['A','B','C','D']:['S','X','Y','T'],pts=[[48,123],[203,55],[203,191],[366,123]];
  b=[[0,1,d.ab],[1,3,d.bd],[0,2,d.ac],[2,3,d.cd]].map(([a,c,v])=>line(...pts[a],...pts[c])+label((pts[a][0]+pts[c][0])/2,(pts[a][1]+pts[c][1])/2-8,v)).join('');
  b+=pts.map(([x,y],i)=>f==='campus'?'<circle cx="'+x+'" cy="'+y+'" r="23" fill="#edf4e6" stroke="currentColor" stroke-width="2"/>'+label(x-6,y+5,names[i],16):rect(x-25,y-19,50,38,'#e1ecf7',6)+label(x-6,y+5,names[i],16)).join('')+label(15,237,f==='campus'?'路段耗时 / 分钟':'链路延迟 / 毫秒');
 }else if(f==='pages'||f==='batch'){
  if(f==='pages')b=[0,1,2].map(i=>rect(67+i*100,45,80,132,'#dbe8f2',5)+rect(77+i*100,59,60,12,'#8caac1',2)+[0,1,2,3].map(j=>line(77+i*100,86+j*22,127+i*100,86+j*22)).join('')+label(92+i*100,204,i+1)).join('');
  else b=Array.from({length:8},(_,i)=>rect(36+i%4*91,54+Math.floor(i/4)*66,72,52,i===7?'#eff3f7':'#a8c1d7',5)+'<path d="M'+(45+i%4*91)+' '+(96+Math.floor(i/4)*66)+'l17 -20l16 12l14 -17" fill="none" stroke="#6587a4"/>').join('');
  b+=label(45,235,'总数 '+d.total+' · 每'+(f==='pages'?'页':'批')+'最多 '+d.size);
 }else if(f==='cache'||f==='files'){
  b=label(28,32,'访问顺序');b+=d.keys.map((k,i)=>rect(30+i*59,53,48,47,'#d8e6f4',7)+label(47+i*59,84,k,19)).join('');b+=label(30,138,'容量 '+d.capacity+' · LRU');for(let i=0;i<d.capacity;i++)b+=rect(65+i*100,159,85,56,'#e8eef5',f==='files'?2:10)+'<path d="M'+(77+i*100)+' 176h48m-48 12h30" stroke="#7998b5" stroke-width="3"/>';
 }else if(f==='tickets'||f==='stock'){
  b=d.keys.map((key,i)=>rect(25+i*96,47,77,52,key===d.keys[0]?'#bed7ea':'#e5edf5',8)+label(43+i*96,79,key,17)).join('')+line(50,130,350,130,'marker-end="url(#'+id+'-arrow)"')+rect(130,154,170,56,'#dfe9f1',10)+label(151,187,f==='tickets'?'按请求编号核对':'初始库存 '+d.initial,16)+label(28,235,'相同编号只执行业务一次');
 }else if(f==='heater-power'){
  b=rect(63,65,132,140,'#ede1c7',12)+rect(78,78,103,82,'#f5f1e7',8)+'<path d="M88 170h83m-83 12h83" stroke="#bc8a51" stroke-width="5"/>'+label(96,122,d.power+' W',21)+label(242,98,'运行时间')+label(244,137,d.time+' s',26)+line(215,166,350,166);
 }else if(f==='motor'){
  b='<circle cx="130" cy="127" r="68" fill="#e0c29a" stroke="#9c774c" stroke-width="4"/><circle cx="130" cy="127" r="30" fill="#f3e8ce"/>'+rect(185,116,77,22,'#a8b5ae',4)+line(280,125,375,125,'marker-end="url(#'+id+'-arrow)"')+label(36,27,d.power+' W 输入')+label(240,90,'效率 '+d.efficiency*100+'%')+label(230,191,'时间 '+d.time+' s');
 }else if(f==='submerged'||f==='raft'){
  b='<path d="M40 42V215H380V42" fill="#e1eeeb" stroke="#98b5af" stroke-width="2"/><path d="M41 109Q83 95 126 109T212 109T298 109T379 109V214H41Z" fill="#a9d2ce" opacity=".75"/>'+(f==='submerged'?rect(153,132,114,57,'#cfac79',5)+label(160,167,'样件'):rect(100,89,220,35,'#b88956',9)+rect(165,48,91,41,'#d3d6cc',5)+label(185,75,d.mass+' kg'))+label(47,240,'排水体积 '+d.volume+' m³')+line(210,192,210,123,'marker-end="url(#'+id+'-arrow)"');
 }else if(f==='insulation'||f==='layers'){
  b=label(21,34,'两侧温差 '+d.delta+' K');const n=d.resistances.length;
  d.resistances.forEach((r,i)=>{const x=110+i*120;b+=rect(x,60,100,142,i?'#bad1c8':'#dfc294',4)+Array.from({length:9},(_,j)=>line(x+8,70+j*14,x+91,70+j*14,'opacity=".2"')).join('')+label(x+10,228,r+' K/W');});b+=line(30,130,390,130,'marker-end="url(#'+id+'-arrow)"')+label(32,111,'热流');
 }else if(f==='survey-sample'||f==='customers'){
  const total=d.groups.reduce((a,b)=>a+b,0);let x=40;b=label(40,30,'总体分层');d.groups.forEach((v,i)=>{const w=v/total*340;b+=rect(x,65,w,85,i?'#cbe5df':'#4faaa4',2)+label(x+12,115,v+'人',17);x+=w;});b+=line(210,160,210,194,'marker-end="url(#'+id+'-arrow)"')+label(101,228,'计划抽取 '+d.n+' 人');
 }else if(f==='meals'||f==='building'){
  const max=Math.max(...d.actual,...d.predicted);b=label(40,26,'实际与预测逐条比较')+line(40,205,390,205);d.actual.forEach((a,i)=>{let x=67+i*108;const p=d.predicted[i];b+=rect(x,205-a/max*145,30,a/max*145,'#4c9d96',3)+rect(x+35,205-p/max*145,30,p/max*145,'#bfdad0',3)+label(x,193-a/max*145,a,12)+label(x+35,193-p/max*145,p,12)+label(x+5,229,'第'+(i+1)+'天',12);});
 }else if(f==='conversion'||f==='saving'){
  const max=Math.max(d.a,d.b);b=label(40,30,f==='conversion'?'每组 100 人':'耗能 / kWh')+line(50,205,375,205);[d.a,d.b].forEach((v,i)=>{const h=v/max*140;b+=rect(90+i*160,205-h,73,h,i?'#69b4a6':'#bdd9ce',6)+label(105+i*160,191-h,v+(f==='conversion'?'人':''),18)+label(92+i*160,230,i?'新方案':'原方案');});
 }
 return b;
}
