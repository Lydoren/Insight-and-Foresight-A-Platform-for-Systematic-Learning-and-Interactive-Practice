import { benchScene, benchText } from './bench-scene.js';

const standard = [[0,1,1],[1,2,2],[0,2,3],[3,4,4],[2,3,6],[1,4,9]];
const scenarios = {
  standard,
  tied: [[0,1,1],[1,2,2],[0,2,2],[3,4,4],[2,3,6],[1,4,6]],
  negative: [[0,1,-2],[1,2,2],[0,2,3],[3,4,4],[2,3,6],[1,4,9]],
  disconnected: standard.slice(0,4),
};
const scenarioNames = [
  ['standard','校园五点布线'],
  ['tied','相同费用的候选边'],
  ['negative','含负权的无向图'],
  ['disconnected','缺少跨区边'],
];
const labels = ['A','B','C','D','E'];
const edgeName = ([a,b]) => labels[a]+'—'+labels[b];
const byWeight = (a,b) => (a[2]-b[2]) || (a[0]-b[0]) || (a[1]-b[1]);

export const kruskalForestDefinition = {
  subject:'cs',
  label:'Kruskal 逐边连接生成森林',
  courseId:'cs-graph-algorithms',
  chapterId:'cs-graph-algorithms-minimum-spanning-tree',
  instrument:true,
  intro:'将候选线路按费用排队。逐条查看两端的分组，分清哪些边应选、哪些边会成环。',
  fields:[],
  select:['scenario','线路条件',scenarioNames,'standard'],
  presets: [
    ['按示例布线',{scenario:'standard'}],
    ['缺跨区连边',{scenario:'disconnected'}],
  ],
  metrics:[['selectedCount','已选线路','条'],['weight','已选费用',''],['components','当前分组','组']],
  frameInterval:415,
  formula:'只接受 find(u)≠find(v) 的边。每次加入一条边会令分组数减 1。费用是已选边权之和。',
  assumption:'无向图。演示固定按费用、左端编号、右端编号处理候选，在已经连通后仍继续扫描以展示成环边。负权可以理解为一次性补助抵扣后的费用。',
  guide:'先预测 A—C 是否会被选。再切换到缺少跨区边的情形，比较终点处的分组和费用。试试同费用的情况，留意所选边改变而最优费用保持一致。',
};

function root(parent, node) {
  while (node!==parent[node]) {
    parent[node]=parent[parent[node]];
    node=parent[node];
  }
  return node;
}

function unite(parent, size, first, second) {
  if (size[first]<size[second] || (size[first]===size[second] && first>second)) {
    [first,second]=[second,first];
  }
  parent[second]=first;
  size[first]+=size[second];
}

export function kruskalForest(parameters={}, frame=0) {
  const scenario=Object.hasOwn(scenarios,parameters.scenario)?parameters.scenario:'standard';
  const queue=scenarios[scenario].map(edge=>edge.slice()).sort(byWeight);
  const totalSteps=3*queue.length;
  const step=Number.isFinite(frame)?Math.max(0,Math.min(totalSteps,Math.round(frame))):0;
  const parent=labels.map((_,i)=>i);
  const size=labels.map(()=>1);
  const selected=[],skipped=[];
  let phase='ready',active=null,representatives=null,weight=0;

  for (const [index,edge] of queue.entries()) {
    const local=step-3*index;
    if (local<=0) break;
    const [a,b,cost]=edge;
    active=edge;
    phase='candidate';
    representatives=null;
    if (local===1) break;

    const aRoot=root(parent,a), bRoot=root(parent,b);
    representatives=[labels[aRoot],labels[bRoot]];
    phase='find';
    if (local===2) break;

    if (aRoot===bRoot) {
      skipped.push(edge);
      phase='skip';
    } else {
      selected.push(edge);
      unite(parent,size,aRoot,bRoot);
      phase='accept';
      weight+=cost;
    }
  }
  const groups=new Map();
  for (const [index,label] of labels.entries()) {
    const id=root(parent,index);
    if (!groups.has(id)) groups.set(id,[]);
    groups.get(id).push(label);
  }
  const components=groups.size;
  const checked=selected.length+skipped.length;
  const explanation=phase==='ready'?'尚未选边，五个站点各自独立。':phase==='candidate'
    ? '从费用排序队列取出 '+edgeName(active)+'，权重 '+active[2]+'。'
    : phase==='find'?'比较两端分组代表 '+representatives.join(' 与 ')+'。'
      : (phase==='skip'?'两端同组，跳过 ':'两端异组，接受 ')+edgeName(active)
        +'。当前费用 '+weight+'，共 '+components+' 组。';
  const checks=step===totalSteps?[
    {label:'每选一条边少一个分组',actual:selected.length,expected:labels.length-components,pass:selected.length===labels.length-components},
    {label:'全部候选都已审查',actual:checked,expected:queue.length,pass:checked===queue.length},
  ]:[];
  return {
    scenario, step, totalSteps, queue, active, phase, representatives,
    groups:[...groups.values()], components, selected, skipped, selectedCount:selected.length, weight, checks, explanation,
  };
}

const nodeXY=[[450,153],[565,72],[721,148],[669,273],[480,273]];
const captions={'A—B':[496,99],'B—C':[653,99],'A—C':[585,140],'D—E':[575,295],'C—D':[710,228],'B—E':[508,238]};
const groupColors=['#d7e8e6','#f3e7ce','#dce5f3','#dce6d6','#eeded9'];
const selectedInk='#236957';
const activeInk='#c97624';

export function kruskalForestVisual(_,model) {
  const {groups,active,selected,skipped,queue,phase,representatives,step,totalSteps,weight}=model;
  const graphEdges=queue.map(edge=>{
    const [from,to,value]=edge;
    const [x1,y1]=nodeXY[from], [x2,y2]=nodeXY[to];
    const [tx,ty]=captions[edgeName(edge)];
    const chosen=selected.includes(edge), rejected=skipped.includes(edge);
    const color=chosen?selectedInk:active===edge&&!rejected?activeInk:'#798791';
    const dash=rejected?' stroke-dasharray="7 6"':'';
    const width=chosen||active===edge?'4':'1.6';
    return '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"'+dash+'/>'
      +'<rect x="'+(tx-13)+'" y="'+(ty-13)+'" width="26" height="20" rx="4" fill="#f8f2e8"/>'
      +benchText(tx,ty+3,value,'fill="'+color+'" font-size="17" text-anchor="middle" font-weight="660"');
  }).join('');
  const nodes=nodeXY.map(([x,y],index)=>{
    const label=labels[index], group=groups.findIndex(values=>values.includes(label));
    const emphasized=active&&active.slice(0,2).includes(index);
    return '<circle cx="'+x+'" cy="'+y+'" r="21" fill="'+groupColors[group]+'" stroke="'+(emphasized?activeInk:'#476d7a')+'" stroke-width="'+(emphasized?'3':'1.6')+'"/>'
      +benchText(x,y+7,label,'font-size="21" text-anchor="middle" font-weight="650"');
  }).join('');
  const legend=[[390,'已选',selectedInk,''],[490,'正在检查',activeInk,''],[626,'已跳过','#798791',' stroke-dasharray="7 6"']].map(([x,label,color,dash])=>
    '<path d="M'+x+' 321h26" stroke="'+color+'" stroke-width="3"'+dash+'/>'+benchText(x+34,326,label,'font-size="16"')
  ).join('');
  const queueText=queue.map(edge=>edgeName(edge).replace('—','')).join('  ›  ');
  const groupText=groups.map(group=>'{'+group.join('')+'}').join('   ');
  const detail=phase==='ready'?'待检查':phase==='candidate'?'读出 '+edgeName(active):phase==='find'?'查到代表 '+representatives.join(' 与 ')
    :(phase==='accept'?'接受 ':'跳过 ')+edgeName(active);
  const drawing=graphEdges+nodes+legend
    +'<path d="M383 345H785" stroke="#bacbc8" stroke-width="1"/>'
    +benchText(390,372,'候选序列','font-size="17" font-weight="640"')
    +benchText(390,400,queueText,'font-size="17" fill="#31556b"')
    +benchText(390,430,'并查集分组  '+groupText,'font-size="18"')
    +benchText(390,460,detail,'font-size="18" font-weight="660" fill="'+selectedInk+'"');
  return benchScene('kruskalForest',{
    label:'Kruskal 第 '+step+'/'+totalSteps+' 步。'+model.explanation+' 当前分组 '+groupText,
    kicker:'当前生成森林费用',value:String(weight),unit:'共 '+groups.length+' 组',
    drawing,
  });
}
