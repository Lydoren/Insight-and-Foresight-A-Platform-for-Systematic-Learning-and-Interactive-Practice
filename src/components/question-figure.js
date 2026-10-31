import { esc } from './ui.js';

const svg = (label, body) => '<svg viewBox="0 0 600 230" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + '</title>' + body + '</svg>';
const line = (x1,y1,x2,y2,extra='') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
const text = (x,y,value,extra='') => `<text x="${x}" y="${y}" ${extra}>${esc(value)}</text>`;
const grid = () => '<g class="qf-grid">' + Array.from({length:12},(_,i)=>line(40+i*45,20,40+i*45,200)).join('') + Array.from({length:5},(_,i)=>line(40,20+i*45,550,20+i*45)).join('') + '</g>';
const table = (heads, rows) => '<table><thead><tr>' + heads.map(x=>'<th scope="col">'+esc(x)+'</th>').join('') + '</tr></thead><tbody>' + rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const cards = (items) => '<div class="qf-values">' + items.map(([name,value])=>'<div><small>'+esc(name)+'</small><strong>'+esc(value)+'</strong></div>').join('') + '</div>';

function figureFor(question) {
  if (question.id === 'q-math-units') return {
    label: '容量刻度', body: svg('量杯已知容量750毫升；换算关系1升等于1000毫升',
      '<path class="qf-fill" d="M200 72H350V190H200Z"/><path class="qf-main" fill="none" d="M200 30V190H350V30"/>'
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
  if(question.chapterId==='binary-search') return {label:'有序数组',body:cards([['索引 0','2'],['索引 1','5'],['索引 2','8'],['中间项','12'],['索引 4','17'],['索引 5','21'],['索引 6','30']])};
  if(question.id==='p-q-displacement') return {label:'运动路径',body:svg('第一段沿正方向6米，第二段反向2米；起点与终点按真实比例绘制',grid()
    +line(70,170,520,170,'class="qf-axes"')+'<path d="M90 75H450L437 68M450 75L437 82" class="qf-main"/><path d="M450 122H330L343 115M330 122L343 129" class="qf-main qf-return"/>'
    +text(210,57,'第一段 +6 m')+text(340,105,'第二段 −2 m')+text(75,195,'起点')+text(312,195,'终点')+'<circle class="qf-dot" cx="90" cy="170" r="5"/><circle class="qf-dot" cx="330" cy="170" r="5"/>')};
  if(question.id==='p-q-force'||question.id==='qx-motion-forces-1') return {label:'水平受力示意',body:svg('质量2千克的小车和题目给定的水平力；竖直方向受力平衡',grid()
    +'<rect x="240" y="90" width="120" height="65" rx="6" class="qf-fill"/><circle cx="262" cy="162" r="11" class="qf-wheel"/><circle cx="337" cy="162" r="11" class="qf-wheel"/>'
    +'<path d="M360 120H485L472 113M485 120L472 127" class="qf-main"/>'+text(390,103,question.id==='p-q-force'?'合力 6 N':'推力 6 N')+text(263,128,'m = 2 kg')
    +(question.id==='qx-motion-forces-1'?'<path d="M240 120H170L183 113M170 120L183 127" class="qf-main qf-return"/>'+text(138,104,'阻力 2 N'):'')+line(70,177,530,177,'class="qf-axes"'))};
  if(question.id==='d-q-unit')return {label:'访问记录',body:table(['记录','访客标识'],[['1','同学 A'],['2','同学 A'],['3','同学 A'],['4','同学 B']])};
  if(question.id==='qx-confusion-matrix-1')return {label:'预测为正的样本',body:table(['预测结果','实际为正','实际为负'],[['正','16','4']])+'<p class="qf-caption">仅查看预测为正的 20 例，核对其中的真实情况。</p>'};
  if(question.id==='qx-class-imbalance-1')return {label:'样本组成',body:'<div class="qf-distribution"><div style="width:99%">负例 990</div><span style="width:1%"></span></div><p class="qf-caption">正例 10 · 总样本 1000</p>'};
  if(question.id==='qx-regression-fit-1')return {label:'模型与输入',body:cards([['预测模型','ŷ = 2x + 1'],['本次输入','x = 4'],['模型输出','ŷ = ?']])};
  if(question.id==='qx-data-regression-application-1')return {label:'误差记录',body:table(['样本','模型 A 绝对误差','模型 B 绝对误差'],[['1','1','2'],['2','1','2'],['3','4','2']])};
  if(question.id==='qx-probability-events-2')return {label:'等可能结果',body:cards([['点数','1'],['点数','2'],['点数','3'],['点数','4'],['点数','5'],['点数','6']])};
  if(question.chapterId==='numerical-integral')return {label:'面积示意',body:svg('直线y等于x在0到2之间形成三角形，端点高度0和2',grid()+'<path d="M130 190H430V50Z" class="qf-fill"/><path d="M130 190L430 50" class="qf-main"/>'+text(110,213,'0')+text(425,213,'2')+text(449,57,'f(2) = 2')+text(280,95,'f(x) = x'))};
  if(question.chapterId==='clustering-kmeans')return {label:'一维样本',body:svg('一维数轴上2、4、9三个点，位置按数值绘制',line(70,130,530,130,'class="qf-axes"')+[2,4,9].map(v=>'<circle class="qf-dot" cx="'+(70+v*44)+'" cy="130" r="8"/>'+text(65+v*44,165,String(v))).join(''))};
  return null;
}

export function questionFigure(question) {
  const figure=figureFor(question);
  if(!figure)return '';
  return '<figure class="pv-question-figure subject-'+esc(question.subject)+'"><figcaption>'+esc(figure.label)+'</figcaption>'+figure.body+'</figure>';
}
