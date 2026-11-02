import { esc } from './ui.js';
import { courseArt } from './course-art.js';

const svg = (label, body) => '<svg viewBox="0 0 600 230" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + '</title>' + body + '</svg>';
const line = (x1,y1,x2,y2,extra='') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
const text = (x,y,value,extra='') => `<text x="${x}" y="${y}" ${extra}>${esc(value)}</text>`;
const grid = () => '<g class="qf-grid">' + Array.from({length:12},(_,i)=>line(40+i*45,20,40+i*45,200)).join('') + Array.from({length:5},(_,i)=>line(40,20+i*45,550,20+i*45)).join('') + '</g>';
const table = (heads, rows) => '<table><thead><tr>' + heads.map(x=>'<th scope="col">'+esc(x)+'</th>').join('') + '</tr></thead><tbody>' + rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const cards = (items) => '<div class="qf-values">' + items.map(([name,value])=>'<div><small>'+esc(name)+'</small><strong>'+esc(value)+'</strong></div>').join('') + '</div>';

function figureFor(question) {
  if(question.id.startsWith('qn-'))return {label:'学习主题',body:courseArt(question.courseId)};
  if(question.id.startsWith('qa-')) return advancedFigure(question);
  if (question.id === 'q-math-units') return {
    label: '容量刻度', body: svg('量杯已知容量750毫升；换算关系1升等于1000毫升',
      '<defs><linearGradient id="qf-measuring-glass"><stop stop-color="#e0efe9" stop-opacity=".7"/><stop offset=".3" stop-color="#ffffff" stop-opacity=".2"/><stop offset=".8" stop-color="#8fb3aa" stop-opacity=".28"/><stop offset="1" stop-color="#c5e0da" stop-opacity=".7"/></linearGradient><linearGradient id="qf-measuring-water"><stop stop-color="#a6c8bb"/><stop offset=".5" stop-color="#dcebe3"/><stop offset="1" stop-color="#83ada0"/></linearGradient></defs><ellipse cx="275" cy="203" rx="93" ry="9" fill="#264c3918"/><path d="M200 30V190Q275 211 350 190V30" fill="url(#qf-measuring-glass)" stroke="#8fa79d" stroke-width="2"/><path d="M201 72V189Q275 208 349 189V72Z" fill="url(#qf-measuring-water)"/><ellipse cx="275" cy="72" rx="74" ry="11" fill="#d7e9e0" stroke="#8cae9e"/><ellipse cx="275" cy="30" rx="75" ry="11" fill="#ffffff45" stroke="#8fa79d"/><path d="M214 42V182" stroke="white" opacity=".75" stroke-width="5"/>'
      + [250,500,750,1000].map((v,i)=>line(332,150-i*39,350,150-i*39)+text(368,155-i*39,v+' mL')).join('')
      + text(60,55,'已知容量')+text(60,86,'750 mL','class="qf-em"')+text(60,150,'换算关系')+text(60,180,'1 L = 1000 mL')) };
  if (question.id === 'q-math-function') return { label:'函数关系', body: cards([['函数','y = 3x + 2'],['起点 x','2'],['终点 x','5']]) };
  if (question.id === 'q-geometry-distance' || question.chapterId === 'geometry-distance' || question.chapterId === 'clustering-distance') {
    const old=question.id==='q-geometry-distance'||question.chapterId==='clustering-distance';
    const a=old?[0,0]:[1,2], b=old?[3,4]:[4,6];
    const px=point=>[160+point[0]*30,215-point[1]*30];
    const [ax,ay]=px(a), [bx,by]=px(b);
    return { label:'坐标示意', body: svg('两个点的横向差3、纵向差4，虚线为坐标投影',grid()
      + '<g class="qf-axes">'+line(100,215,500,215)+line(160,220,160,20)+'</g>'
      + `<path class="qf-main" d="M${ax} ${ay}L${bx} ${by}"/><path class="qf-dashed" d="M${ax} ${ay}H${bx}V${by}"/>`
      + `<circle cx="${ax}" cy="${ay}" r="6" class="qf-dot" data-coordinate="${a}"/><circle cx="${bx}" cy="${by}" r="6" class="qf-dot" data-coordinate="${b}"/>`
      + text(ax-90,ay-8,old?'A (0, 0)':'A (1, 2)')+text(bx+16,by+3,old?'B (3, 4)':'B (4, 6)')
      +text((ax+bx)/2-30,ay-9,'Δx = 3')+text(bx+18,(ay+by)/2,'Δy = 4')+text(475,204,'x')+text(140,25,'y')) };
  }
  if (question.id==='qx-derivative-1') {
    const pts=Array.from({length:81},(_,i)=>{const x=-1+i*0.05;return `${140+x*100},${200-x*x*18}`;}).join(' ');
    return {label:'函数图像',body:svg('函数y等于x平方；标出点(2,4)，虚线是该点的切线',grid()+ '<g class="qf-axes">'+line(40,200,560,200)+line(140,210,140,20)+'</g><polyline class="qf-main" points="'+pts+'"/>'
      +'<path class="qf-dashed" d="M240 200L480 27.2"/><circle class="qf-dot" cx="340" cy="128" r="6"/>'+text(356,126,'(2, 4)')+text(436,55,'y = x²')
      +[-1,0,1,2,3].map(x=>line(140+x*100,200,140+x*100,204)+text(135+x*100,222,String(x))).join('')
      +[2,4,6,8].map(y=>line(136,200-y*18,140,200-y*18)+text(115,205-y*18,String(y))).join('')+text(550,219,'x')+text(120,20,'y'))};
  }
  if(question.id==='q-programming-type') return {label:'待验证的输入', body: `<pre class="qf-code"><code><span>01</span> const raw = input.value;
<span>02</span> const count = Number(raw);
<span>03</span> // 人数：1 到 100 的整数</code></pre>`+cards([['输入一','20'],['输入二','2.5'],['输入三','−1'],['输入四','空文本']])};
  if(question.id==='qx-programming-control-1') return {label:'循环追踪',body:`<pre class="qf-code"><code><span>01</span> let total = 0;
<span>02</span> for (const n of [2, 4, 6]) {
<span>03</span>   total += n;
<span>04</span> }</code></pre>`+cards([['第 1 次 n','2'],['第 2 次 n','4'],['第 3 次 n','6'],['最终 total','?']])};
  if(question.chapterId==='binary-search') return {label:'有序数组与索引',body:svg('数组2、5、8、12、17、21、30；中间索引3对应12', '<defs><linearGradient id="qf-array" x2="0" y2="1"><stop stop-color="#fafdff"/><stop offset="1" stop-color="#dce7f4"/></linearGradient></defs>'+[2,5,8,12,17,21,30].map((v,i)=>'<rect x="'+(34+i*76)+'" y="65" width="66" height="70" rx="7" fill="'+(i===3?'#f2e6ce':'url(#qf-array)')+'" stroke="'+(i===3?'#bc9855':'#adc0d7')+'"/>'+text(62+i*76,48,String(i))+text(53+i*76,109,String(v),'class="qf-em"')).join('')+'<path class="qf-main" d="M295 178V146L289 155M295 146L301 155"/>'+text(242,207,'mid = 3'))};
  if(question.id==='p-q-displacement') return {label:'运动路径',body:svg('第一段沿正方向6米，第二段反向2米；起点与终点按真实比例绘制',grid()
    +line(70,170,520,170,'class="qf-axes"')+'<path d="M90 75H450L437 68M450 75L437 82" class="qf-main"/><path d="M450 122H330L343 115M330 122L343 129" class="qf-main qf-return"/>'
    +text(210,57,'第一段 +6 m')+text(340,105,'第二段 −2 m')+text(75,195,'起点')+text(312,195,'终点')+'<circle class="qf-dot" cx="90" cy="170" r="5"/><circle class="qf-dot" cx="330" cy="170" r="5"/>')};
  if(question.id==='p-q-force'||question.id==='qx-motion-forces-1')return {label:'研究对象与受力',body:forceCart(question.id==='qx-motion-forces-1')};
  if(question.id==='d-q-unit')return {label:'访问记录',body:table(['记录','访客标识'],[['1','同学 A'],['2','同学 A'],['3','同学 A'],['4','同学 B']])};
  if(question.id==='qx-confusion-matrix-1')return {label:'预测为正的20个样本',body:'<div class="qf-material-pair"><div><div class="qf-count-dots" role="img" aria-label="20个样本，16个实际为正、4个实际为负">'+Array.from({length:20},(_,i)=>'<i class="'+(i>=16?'false':'')+'"></i>').join('')+'</div><p class="qf-caption">青色：实际为正16例 · 金色：实际为负4例</p></div>'+table(['预测结果','实际为正','实际为负'],[['正','16','4']])+'</div>'};
  if(question.id==='qx-class-imbalance-1')return {label:'样本组成',body:'<div class="qf-distribution"><div style="width:99%">负例 990</div><span style="width:1%"></span></div><p class="qf-caption">正例 10 · 总样本 1000</p>'};
  if(question.id==='qx-regression-fit-1')return {label:'模型与输入',body:cards([['预测模型','ŷ = 2x + 1'],['本次输入','x = 4'],['模型输出','ŷ = ?']])};
  if(question.id==='qx-data-regression-application-1')return {label:'误差记录',body:table(['样本','模型 A 绝对误差','模型 B 绝对误差'],[['1','1','2'],['2','1','2'],['3','4','2']])};
  if(question.id==='qx-probability-events-2')return {label:'等可能结果',body:cards([['点数','1'],['点数','2'],['点数','3'],['点数','4'],['点数','5'],['点数','6']])};
  if(question.chapterId==='numerical-integral')return {label:'面积示意',body:svg('直线y等于x在0到2之间形成三角形，端点高度0和2',grid()+'<path d="M130 190H430V50Z" class="qf-fill"/><path d="M130 190L430 50" class="qf-main"/>'+text(110,213,'0')+text(425,213,'2')+text(449,57,'f(2) = 2')+text(280,95,'f(x) = x'))};
  if(question.chapterId==='clustering-kmeans')return {label:'一维样本',body:svg('一维数轴上2、4、9三个点，位置按数值绘制',line(70,130,530,130,'class="qf-axes"')+[2,4,9].map(v=>'<circle class="qf-dot" cx="'+(70+v*44)+'" cy="130" r="8"/>'+text(65+v*44,165,String(v))).join(''))};
  return null;
}

export function questionFigure(question) {
  if (question.id.startsWith('qr-')) return '';
  const figure=figureFor(question);
  if(!figure)return '';
  return '<figure class="pv-question-figure subject-'+esc(question.subject)+'"><figcaption>'+esc(figure.label)+'</figcaption>'+figure.body+'</figure>';
}

function forceCart(resistance) {
  return svg('质量2千克的小车，向右'+(resistance?'推力6牛顿、向左阻力2牛顿':'合力6牛顿')+'，竖直方向平衡',
    '<defs><linearGradient id="qf-wood" x2="0" y2="1"><stop stop-color="#ead6b1"/><stop offset=".5" stop-color="#ceb084"/><stop offset="1" stop-color="#b9986a"/></linearGradient><radialGradient id="qf-tire"><stop stop-color="#d6d7cf"/><stop offset=".32" stop-color="#777e79"/><stop offset=".58" stop-color="#c3c5bc"/><stop offset=".67" stop-color="#555e58"/><stop offset="1" stop-color="#303d36"/></radialGradient></defs>'
    +'<ellipse cx="300" cy="187" rx="153" ry="9" fill="#43504314"/><path d="M85 186H520" stroke="#8d958b"/>'
    +Array.from({length:20},(_,i)=>line(90+i*21,188,82+i*21,198,'opacity=".2"')).join('')
    +'<rect x="190" y="98" width="225" height="65" rx="3" fill="url(#qf-wood)" stroke="#8f795b"/>'
    +Array.from({length:7},(_,i)=>line(200,106+i*7,405,106+i*7,'stroke="#9b794b" opacity=".13"')).join('')
    +'<rect x="187" y="98" width="8" height="66" rx="2" fill="#879088"/><rect x="410" y="98" width="8" height="66" rx="2" fill="#879088"/>'
    +[230,376].map(x=>'<circle cx="'+x+'" cy="165" r="23" fill="url(#qf-tire)" stroke="#3e4941"/><circle cx="'+x+'" cy="165" r="6" fill="#c9cec7" stroke="#515f56"/>').join('')
    +text(267,132,'m = 2 kg','font-style="italic"')
    +'<path d="M418 123H510L500 117M510 123L500 129" fill="none" stroke="#507ea2" stroke-width="3"/>'+text(443,104,resistance?'6 N':'合力 6 N')
    +(resistance?'<path d="M187 123H110L120 117M110 123L120 129" fill="none" stroke="#ab6f55" stroke-width="3"/>'+text(119,104,'2 N'):'')
    +'<path d="M300 98V37L294 47M300 37L306 47M300 151V211L294 201M300 211L306 201" fill="none" stroke="#b58a48" stroke-width="2"/>'+text(312,43,'N')+text(312,214,'mg'));
}

function advancedFigure(q) {
  const id=q.id;
  const values=(label,items)=>({label,body:cards(items)});
  if(id==='qa-trig-circle-1'||id==='qa-trig-angle-1'){
    const theta=id==='qa-trig-circle-1'?Math.PI:Math.PI*2/3;
    const x=300+80*Math.cos(theta),y=116-80*Math.sin(theta);
    return {label:'单位圆与角度',body:svg('单位圆上标记给定角度，横纵坐标均为相同尺度', '<g class="qf-axes">'+line(165,116,435,116)+line(300,218,300,10)+'</g><circle cx="300" cy="116" r="80" fill="none" stroke="#9eb19f" stroke-width="1.5"/><path class="qf-main" d="M300 116L'+x+' '+y+'"/><circle class="qf-dot" cx="'+x+'" cy="'+y+'" r="6"/>'+text(384,132,'1')+text(206,132,'−1')+text(308,37,'1')+text(447,121,'x')+text(309,17,'y')+text(60,55,id==='qa-trig-circle-1'?'θ = π':'θ = 120°'))};
  }
  if(id==='qa-trig-wave-1'){
    const points=Array.from({length:121},(_,i)=>{const t=i/20;return (70+t*72)+','+(115-65*Math.sin(2*Math.PI*t/5));}).join(' ');
    return {label:'周期信号',body:svg('y等于3sin(2πt/5)在0至6秒的曲线，横轴为秒',grid()+'<g class="qf-axes">'+line(60,115,525,115)+line(70,210,70,20)+'</g><polyline class="qf-main" points="'+points+'"/>'+[0,1,2,3,4,5,6].map(t=>text(66+t*72,218,String(t))).join('')+text(535,120,'t / s')+text(25,54,'3')+text(18,185,'−3'))};
  }
  if(id.startsWith('qa-ode-euler-')) return values('欧拉步进的输入',id.endsWith('-1')?[['方程','y′ = 2y'],['当前值','y₀ = 1'],['步长','h = 0.1']]:[['方程','y′ = 2y'],['当前值','y₁ = 1.2'],['步长','h = 0.1']]);
  if(id==='qa-math-linear-transfer-1'||id==='qa-math-linear-transfer-2')return values('两条观测约束',[['条件一','x + y = 6'],['条件二',id.endsWith('-1')?'2x + 2y = 12':'2x + 2y = 14']]);
  if(id==='qa-digital-binary-1')return {label:'位权与编码',body:svg('二进制1011的四个位，位权从左到右8、4、2、1', [1,0,1,1].map((bit,i)=>'<rect class="qf-panel" x="'+(95+i*110)+'" y="55" width="88" height="100" rx="7"/>'+text(127+i*110,105,String(bit),'class="qf-em"')+text(122+i*110,182,'× '+[8,4,2,1][i])).join(''))};
  if(id.startsWith('qa-digital-logic-'))return {label:'逻辑门',body:svg('两个输入连接逻辑门，输出等待判断','<path class="qf-main" d="M125 75H230M125 155H230M350 115H480"/><rect x="230" y="50" width="120" height="130" rx="6" fill="#e5eef9" stroke="#53769b" stroke-width="2"/>'+text(90,81,'A')+text(90,161,'B')+text(262,124,id.endsWith('-1')?'AND':'XOR')+text(490,122,'Y'))};
  if(id==='qa-network-packets-1')return values('发送链路',[['分组长度','8000 bit'],['链路速率','2 Mbit/s'],['本题忽略','额外开销']]);
  if(id.startsWith('qa-network-reliability-'))return {label:'发送、确认与重传',body:svg('发送端和接收端时间线，数据到达但确认丢失，之后重传', '<path d="M130 30V210M450 30V210" stroke="#96aabe" stroke-width="2"/>'+text(91,20,'发送端')+text(414,20,'接收端')+'<path class="qf-main" d="M130 55L450 90L438 81M450 90L435 93M450 105L310 122"/><path stroke="#ba7959" stroke-width="2" d="M297 116L310 129M310 116L297 129"/><path class="qf-dashed" d="M130 162L450 197"/>'+text(260,62,'数据')+text(330,143,'ACK 丢失')+text(258,188,'重传'))};
  if(id==='qa-cs-data-transfer-1')return {label:'重复键的配对',body:table(['左表K','可匹配右表K'],[['第1行','R1、R2、R3'],['第2行','R1、R2、R3']])};
  if(id==='qa-cs-systems-transfer-1')return values('互斥访问路径',[['命中概率','0.9'],['命中总耗时','1 ns'],['未命中总耗时','11 ns']]);
  if(id.startsWith('qa-materials-stress-'))return {label:'轴向拉力与截面',body:svg('杆件受大小相等方向相反的轴向拉力，截面A用于计算平均应力', '<defs><linearGradient id="qf-metal" x2="0" y2="1"><stop stop-color="#a5aaa4"/><stop offset=".4" stop-color="#eff0e9"/><stop offset="1" stop-color="#8b948b"/></linearGradient></defs><path class="qf-metal" d="M180 80H400L425 96V160H205L180 144Z"/><path d="M400 80V144H180M400 144L425 160" fill="none" stroke="#8d948a"/><path class="qf-main" d="M175 120H85L97 114M85 120L97 126M430 120H520L508 114M520 120L508 126"/>'+text(106,100,'F')+text(479,100,'F')+text(277,115,'截面 A')+text(203,200,id.endsWith('-1')?'F = 1000 N，A = 100 mm²':'F 不变，截面积增大'))};
  if(id==='qa-physics-circuits-transfer-1')return values('充电电路参数',[['电阻 R','2 kΩ'],['电容 C','100 μF'],['时间尺度','τ = RC']]);
  if(id==='qa-physics-waves-transfer-2'){
    const curve=(phase)=>Array.from({length:101},(_,i)=>(50+i*5)+','+(115-65*Math.sin(i/100*4*Math.PI+phase))).join(' ');
    return {label:'同频等幅反相波形',body:svg('两条振幅相等、相位相差π的正弦波，水平轴表示同一时间',grid()+'<polyline points="'+curve(0)+'" class="qf-main"/><polyline points="'+curve(Math.PI)+'" fill="none" stroke="#bd8a4d" stroke-width="2" stroke-dasharray="5 4"/>')};
  }
  if(id==='qa-fields-induction-1')return values('磁通变化',[['线圈匝数','1'],['磁通变化','0.6 Wb'],['时间间隔','0.2 s']]);
  if(id==='qa-data-quality-transfer-1')return {label:'原始记录及主体',body:table(['行','学生','分数'],[['1','A','60'],['2','A','60'],['3','A','60'],['4','B','90']])};
  if(id==='qa-collection-stratified-1')return {label:'总体构成与组均值',body:table(['层','总体比例','均值'],[['A','75%','40'],['B','25%','80']])};
  if(id==='qa-validation-metrics-1')return {label:'错误与决策成本',body:table(['类型','数量','每例成本'],[['漏报','2','10'],['误报','5','1']])};
  if(id==='qa-clustering-kmeans-1')return {label:'一维样本点',body:svg('数轴上的1、5、9，三个位置按同一数值尺度绘制',line(65,125,535,125,'class="qf-axes"')+[1,5,9].map(v=>'<circle class="qf-dot" cx="'+(75+v*45)+'" cy="125" r="8"/>'+text(70+v*45,163,String(v))).join(''))};
  if(id==='qa-data-clustering-transfer-1')return {label:'加入异常值后的原始数值',body:cards([['样本1','2'],['样本2','3'],['样本3','4'],['新增样本','100']])};
  return null;
}
