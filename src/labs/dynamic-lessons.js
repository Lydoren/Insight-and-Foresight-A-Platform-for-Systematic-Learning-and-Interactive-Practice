const range = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const integer = (value, min, max, fallback) => Math.round(range(value, min, max, fallback));
const stepAt = (value, max) => integer(value, 0, max, 0);
const fmt = value => value === null ? '—' : Number(value.toFixed(3));

export const dynamicLabDefinitions = {
  countingProducts: {
    subject: 'math', label: '生成函数的系数卷积', instrument: true, frameInterval: 580,
    intro: '沿目标次数的斜线逐格累加，把选择表和多项式乘积对起来。',
    courseId: 'math-combinatorics', chapterId: 'math-combinatorics-generating-products',
    fields: [['a', 'A 的最大选取量', 1, 6, 1, 2, '件'], ['b', 'B 的最大选取量', 1, 6, 1, 3, '件'], ['goal', '目标总量', 0, 12, 1, 3, '件']],
    metrics: [['goal', '目标总量', '件'], ['count', '已核对的方案', '种'], ['expected', '目标系数', '']],
    formula: '[xᵏ] A(x)B(x) = Σ aᵢbⱼ，其中 i+j=k。',
    assumption: '每个位置可独立选择从 0 到给定上限的整数，每种选择权重为 1。位置 A 和 B 有各自的身份。',
    guide: '先在表上指出总量等于目标的格子。逐步核对配对，再把目标改到两个上限之和之外。',
  },
  signedRoutes: {
    subject: 'cs', label: '带负边权的逐轮松弛', instrument: true, frameInterval: 730,
    intro: '每轮只用上轮距离更新，逐步验证最多经过 k 条边的最短路。',
    courseId: 'cs-graph-algorithms', chapterId: 'cs-graph-algorithms-bellman-ford',
    fields: [['cost', '有向边 A→B', -7, 5, 1, -3, '']],
    select: ['network', '图的条件', [['acyclic', '无回边'], ['cycle', '增加 B→A（1）']], 'acyclic'],
    presets: [['无环、含负边', {cost:-3,network:'acyclic'}], ['可达负环', {cost:-3,network:'cycle'}], ['非负权', {cost:2,network:'acyclic'}]],
    metrics: [['step', '已完成轮数', '轮'], ['distance', '当前 T 的距离', ''], ['changed', '本轮更新节点', '个']],
    formula: 'dₖ(v) = min(dₖ₋₁(v), min(dₖ₋₁(u)+w(u,v)))。',
    assumption: 'S 为起点、T 为终点。前三轮覆盖不超过 3 条边的路径。第 4 轮仍能改进时，存在 S 可达的负环；本图环可通往 T。此时 T 没有有限最短值。',
    guide: '记录 T 第一次可达时的距离，再播放到第 3 轮核对。启用回边做对照，检查第 4 轮还能否降低距离。',
  },
  doubleSlit: {
    subject: 'physics', label: '双缝干涉与条纹间距', instrument: true, frameInterval: 65,
    intro: '调整波长、缝距与屏距，看条纹如何在光屏上展开。',
    courseId: 'physics-wave-optics', chapterId: 'physics-wave-optics-double-slit',
    fields: [['wavelength', '波长 λ', 400, 700, 10, 540, 'nm'], ['separation', '缝距 d', .2, .8, .05, .5, 'mm'], ['distance', '屏距 L', .8, 2, .1, 1.2, 'm']],
    metrics: [['spacing', '相邻亮纹间距', 'mm'], ['first', '探针位置', 'mm'], ['intensity', '相对光强', '']],
    formula: 'Δx ≈ λL/d；I(x)/Iₘₐₓ ≈ cos²(πx/Δx)。',
    assumption: '两个相干同偏振窄缝等强、初相相同，采用近轴近似。装置图未按比例。实际条纹还受有限缝宽的衍射包络影响。',
    guide: '先预测缝距增大时条纹如何变化，再固定一组读数与新条件比较。播放表示探针横向扫描。',
  },
  surveyWeights: {
    subject: 'data', label: '入样概率与调查权重', instrument: true, frameInterval: 820,
    intro: '根据两条观测的入样概率，比较直接求均值与使用逆概率权重。',
    courseId: 'data-survey-estimation', chapterId: 'data-survey-estimation-inclusion-weights',
    fields: [['chanceA', 'A 的入样概率', 10, 100, 5, 50, '%'], ['chanceB', 'B 的入样概率', 10, 100, 5, 25, '%'], ['valueB', 'B 的观测值', 10, 50, 5, 30, '']],
    presets: [['等概率', {chanceA:50,chanceB:50,valueB:30}], ['B 入样较少', {chanceA:50,chanceB:25,valueB:30}]],
    metrics: [['naive', '已纳入记录的均值', ''], ['total', '加权总量估计', ''], ['weighted', '加权均值', '']],
    formula: 'wᵢ=1/πᵢ；T̂=Σwᵢyᵢ；平均值估计=Σwᵢyᵢ/Σwᵢ。',
    assumption: '固定两条合成观测，A 的值为 10。π 是已知入样概率。用权重和估计总体人数得到比例形式的均值估计。播放按序纳入现有记录，不是反复抽样。',
    guide: '先按 50%、25% 手算两条记录的权重，再切换为同概率。说明哪种记录取得了较大权重，以及权重如何影响均值。',
  },
};

function countingProducts(p = {}, frame = 0) {
  const a = integer(p.a, 1, 6, 2), b = integer(p.b, 1, 6, 3), goal = integer(p.goal, 0, 12, 3);
  const pairs = Array.from({length:a+1}, (_,i) => [i,goal-i]).filter(([,j])=>j>=0 && j<=b);
  const totalSteps = Math.max(1,pairs.length), step = stepAt(frame,totalSteps);
  return {a,b,goal,pairs,totalSteps,step,count:Math.min(step,pairs.length),expected:pairs.length};
}

const nodes = ['S','A','B','T'];
function signedRoutes(p = {}, frame = 0) {
  const totalSteps = 4, step = stepAt(frame,totalSteps);
  const edges = [['S','A',4],['S','B',6],['A','B',integer(p.cost,-7,5,-3)],['A','T',5],['B','T',2]];
  if (p.network === 'cycle') edges.push(['B','A',1]);
  const initial = {S:0,A:null,B:null,T:null};
  const history = [{d:initial, chosen:{}, updated:[]}];
  for (let round = 1; round <= step; round++) {
    const prior = history.at(-1), d = {...prior.d}, chosen = {...prior.chosen};
    for (const [from,to,weight] of edges) {
      if (prior.d[from] === null) continue;
      const candidate = prior.d[from]+weight;
      if (d[to] === null || candidate<d[to]) {
        d[to]=candidate;
        chosen[to]=from;
      }
    }
    history.push({d,chosen,updated:nodes.filter(node=>d[node]!==prior.d[node])});
  }
  const {d,chosen,updated} = history.at(-1);
  const negativeCycle = step === totalSteps && updated.length > 0;
  return {totalSteps,step,edges,d,chosen,updated,negativeCycle,changed:updated.length,distance:negativeCycle?null:d.T};
}

function doubleSlit(p = {}, frame = 0) {
  const wavelength = range(p.wavelength,400,700,540), separation = range(p.separation,.2,.8,.5);
  const distance = range(p.distance,.8,2,1.2), spacing = wavelength * distance / separation / 1000;
  const totalSteps = 120, step = stepAt(frame,totalSteps);
  const first = -5 + 10 * step / totalSteps;
  const intensityAt = x => Math.cos(Math.PI*x/spacing)**2;
  return {step,totalSteps,spacing,first,intensity:intensityAt(first),wavelength,separation,distance,
    points:Array.from({length:301},(_,i)=>{const x=-5+i/30;return intensityAt(x);})};
}

function surveyWeights(p = {}, frame = 0) {
  const totalSteps=2, step=stepAt(frame,totalSteps);
  const values = [10,range(p.valueB,10,50,30)];
  const weights = [100/range(p.chanceA,10,100,50),100/range(p.chanceB,10,100,25)];
  const included = values.slice(0,step);
  const total = included.reduce((sum,y,i)=>sum+y*weights[i],0);
  const expandedN = weights.slice(0,step).reduce((sum,weight)=>sum+weight,0);
  return {totalSteps,step,values,weights,total,expandedN,
    naive:step?included.reduce((sum,y)=>sum+y,0)/step:null,weighted:step?total/expandedN:null};
}

export const dynamicLabModels = {countingProducts,signedRoutes,doubleSlit,surveyWeights};

const themes = {
  math: ['#f3f6eb','#57745b','#173e33'],
  cs: ['#eff5f9','#7798b9','#254b71'],
  physics: ['#f8eddb','#b88f63','#6d4524'],
  data: ['#ecf6f3','#79a9a5','#185c63'],
};
let serial=0;
const txt=(x,y,value,more='')=>`<text x="${x}" y="${y}" ${more}>${value}</text>`;
function canvas(subject,description,draw) {
  const id='lesson-lab-'+ ++serial, [paper,grid,ink]=themes[subject];
  return `<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 680 365" role="img" aria-label="${description}">
    <defs>
      <pattern id="${id}-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="${grid}" stroke-opacity=".19"/></pattern>
      <radialGradient id="${id}-ink" cx=".34" cy=".28"><stop stop-color="#ebf9f8"/><stop offset=".42" stop-color="${grid}"/><stop offset="1" stop-color="${ink}"/></radialGradient>
      <linearGradient id="${id}-brass" x1="0" y1="0" x2=".9" y2=".2"><stop stop-color="#5c3a24"/><stop offset=".35" stop-color="#d4a552"/><stop offset=".53" stop-color="#ffe0a7"/><stop offset="1" stop-color="#865a2c"/></linearGradient>
      <marker id="${id}-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z" fill="#42698a"/></marker>
    </defs>
    <rect x="0" y="0" width="680" height="365" rx="10" fill="${paper}"/><rect x="18" y="18" width="644" height="329" fill="url(#${id}-grid)"/>
    <g fill="${ink}" font-family="NotoSC,sans-serif" font-size="17">${draw(id)}</g></svg>`;
}

function productVisual(_p,r) {
  const width=54,height=33, left=157, top=73;
  return canvas('math',`总量 ${r.goal}，已核对 ${r.count} 种，共 ${r.expected} 种`,()=>
    txt(54,49,'A 选取量 ↓　B 选取量 →')+Array.from({length:r.b+1},(_,j)=>txt(left+j*width+27,64,j,'text-anchor="middle"')).join('')
    +Array.from({length:r.a+1},(_,i)=>txt(left-16,top+i*height+22,i,'text-anchor="end"')
      +Array.from({length:r.b+1},(_,j)=>{
        const cell=i+j===r.goal, check=i<=(r.pairs[r.count-1]?.[0]??-1);
        const x=left+j*width,y=top+i*height;
        return `<rect class="${cell&&i===r.pairs[r.count-1]?.[0]?'dynamic-step-flash':''}" x="${x}" y="${y}" width="${width}" height="${height}" fill="${cell?(check?'#8dbd78':'#d6edcc'):'#f9faf4'}" stroke="#b8c6b0"/>`
          +txt(x+27,y+22,cell&&check?'✓ 1':'1','text-anchor="middle"');
      }).join('')).join('')
    +txt(54,331,`总量 ${r.goal}　已核对 ${r.count} / ${r.expected} 种`,'font-weight="600"'));
}

const positions = {S:[83,180],A:[284,82],B:[284,268],T:[593,180]};
function routeVisual(_p,r) {
  return canvas('cs',`第 ${r.step} 轮，终点距离 ${r.negativeCycle?'因负环无下界':fmt(r.distance)}`, id=>
    r.edges.map(([from,to,weight])=>{
      const [x,y]=positions[from],[X,Y]=positions[to],n=Math.hypot(X-x,Y-y);
      const dx=(X-x)/n,dy=(Y-y)/n;
      const shift = (from==='A'&&to==='B'||from==='B'&&to==='A')?11:0;
      const sx=x+dx*35-dy*shift,sy=y+dy*35+dx*shift;
      const ex=X-dx*37-dy*shift,ey=Y-dy*37+dx*shift;
      const picked=r.chosen[to]===from;
      return `<path d="M${sx} ${sy}L${ex} ${ey}" stroke="${weight<0?'#a45532':picked?'#1e7fc0':'#7991a7'}" stroke-width="${picked?4:2}" marker-end="url(#${id}-arrow)" fill="none"/>`
        +txt((sx+ex)/2-dy*15,(sy+ey)/2+dx*15,weight,'font-weight="700" text-anchor="middle" paint-order="stroke" stroke="#eff5f9" stroke-width="4"');
    }).join('')+nodes.map(node=>{
      const [x,y]=positions[node], active=r.updated.includes(node);
      return `<circle class="${active?'dynamic-step-flash':''}" cx="${x}" cy="${y}" r="34" fill="${active?'#c1e9f7':'#d4e5f2'}" stroke="${active?'#1a82ba':'#577999'}" stroke-width="${active?4:2}"/>`
        +txt(x,y-2,node,'text-anchor="middle" font-size="22" font-weight="650"')+txt(x,y+20,fmt(r.d[node]),'text-anchor="middle"');
    }).join('')+txt(44,337,r.negativeCycle?'第 4 轮仍可改进 · T 的最短代价无有限下界':`第 ${r.step} 轮 · 本轮更新 ${r.changed} 个节点`,'font-weight="600"'));
}

function slitVisual(_p,r) {
  const xAt=i=>238+i*1.34, yAt=value=>316-value*70, cursor=xAt(r.step*2.5);
  const trace=r.points.map((value,i)=>(i?'L':'M')+xAt(i)+' '+yAt(value)).join(' ');
  const light = r.wavelength<450?'#9a79e6':r.wavelength<500?'#5ab3df':r.wavelength<570?'#84d273':r.wavelength<595?'#eac252':r.wavelength<620?'#e7a054':'#de6964';
  return canvas('physics',`双缝条纹间距 ${fmt(r.spacing)} 毫米，探针 ${fmt(r.first)} 毫米、相对光强 ${fmt(r.intensity)}`,id=>
    `<ellipse cx="335" cy="207" rx="292" ry="13" fill="#5a3e1d" opacity=".12"/>
      <rect x="43" y="186" width="592" height="12" rx="5" fill="url(#${id}-brass)"/>
      <path d="M126 116L508 61V176L126 123Z" fill="${light}" opacity=".19"/>
      <rect x="57" y="98" width="91" height="41" rx="10" fill="url(#${id}-brass)"/>
      <path d="M98 139V186M228 142V186M566 170V186" stroke="url(#${id}-brass)" stroke-width="13"/>
      <rect x="207" y="78" width="46" height="85" rx="5" fill="url(#${id}-brass)" stroke="#825d37"/>
      <path d="M222 96v47M237 96v47" stroke="#291f17" stroke-width="3"/>
      <rect x="449" y="50" width="178" height="130" rx="6" fill="#26382f" stroke="#a17b46" stroke-width="5"/>
      ${Array.from({length:90},(_,i)=>`<rect x="${455+i*1.83}" y="56" width="1.85" height="118" fill="${light}" opacity="${(.08+.9*r.points[Math.round(i*300/89)]).toFixed(3)}"/>`).join('')}
      <path d="M${456+161*r.step/r.totalSteps} 52V176" stroke="#f7eee0" stroke-width="2" stroke-dasharray="5 4"/>
      <path d="M238 239V316H640" stroke="#8f785e" fill="none"/>
      <path d="${trace}" stroke="#ad7328" stroke-width="2.5" fill="none"/>
      <path d="M${cursor} 241V316" stroke="#3f6958" stroke-dasharray="4 4"/>
      <circle cx="${cursor}" cy="${yAt(r.intensity)}" r="5" fill="#295a49"/>
     `+txt(238,340,'−5 mm')+txt(640,340,'+5 mm','text-anchor="end"')+txt(450,228,'光屏强度剖面','text-anchor="middle"')+txt(61,237,'双缝装置','font-weight="650"'));
}

function surveyVisual(_p,r) {
  const size = (value,x,y,color)=>value===null?'':`<rect x="${x}" y="${y}" width="${value*3.6}" height="14" rx="7" fill="${color}"/>`;
  return canvas('data',`纳入 ${r.step} 条记录，直接均值 ${fmt(r.naive)}，加权均值 ${fmt(r.weighted)}`,id=>
    [96,202].map((y,i)=>{
      const radius=23+3.9*r.weights[i];
      return `<ellipse cx="142" cy="${y}" rx="${radius+18}" ry="${radius}" fill="${i?'#eccd83':'#a6d0bd'}" opacity=".36"/>
        <circle class="${r.step===i+1?'dynamic-step-flash':''}" cx="142" cy="${y}" r="26" fill="url(#${id}-ink)" stroke="${r.step>i?'#175c63':'#afc7c0'}" stroke-width="${r.step>i?4:1}"/>`
        +txt(142,y+7,i?'B':'A','fill="#fff" text-anchor="middle" font-size="24" font-weight="650"')
        +txt(236,y-7,'观测值 '+r.values[i])+txt(236,y+21,'权重 '+fmt(r.weights[i]));
    }).join('')
    +txt(405,65,'直接均值　'+fmt(r.naive),'font-weight="650"')+size(r.naive,405,80,'#3b8c88')
    +txt(405,155,'加权均值　'+fmt(r.weighted),'font-weight="650"')+size(r.weighted,405,170,'#b08437')
    +`<path d="M405 220H585" fill="none" stroke="#779f9a"/>`
    +txt(405,246,'0')+txt(585,246,'50','text-anchor="end"')
    +txt(64,304,`已纳入 ${r.step} / 2 条　权重合计 ${fmt(r.expandedN)}`,'font-weight="650"'));
}
export const dynamicLabVisuals = {countingProducts:productVisual,signedRoutes:routeVisual,doubleSlit:slitVisual,surveyWeights:surveyVisual};
