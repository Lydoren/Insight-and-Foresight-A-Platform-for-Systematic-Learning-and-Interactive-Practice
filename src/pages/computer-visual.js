import { esc, icon, link } from '../components/ui.js';
import { computerVisualEntries } from '../content/computer-visual-content.js';
import { computerVisualTopics, filterComputerExperiments } from '../content/computer-visual-filters.js';
import { visualSeriesHref } from '../content/visual-experiment-series.js';
import { cacheAddress, textBytes, toHex } from '../labs/computer-observation-models.js';
import { bindPlayback } from '../labs/playback.js';
import { taylor } from '../labs/inquiry-models.js';
import { algorithmTraces, readTraceInput } from '../tools/algorithm-workbench.js';
import { normalizeComputerVisualQuery, researchExperimentHref } from '../tools/computer-visual-route.js';
import { mountTraversalComparison, traversalComparison } from '../components/traversal-comparison.js';
import { researchExperimentIndex } from '../components/research-experiment-index.js';

const topicName = id => computerVisualTopics.find(topic=>topic.id===id)?.label;
const directoryTitle = id => id==='all'?'全部实验':id==='research'?'科研实验目录':topicName(id);
const initialState = (topic,query,codeOnly=false,page=0) => ({
  topic:topicName(topic)?topic:'all',query:normalizeComputerVisualQuery(query),codeOnly,page,
});
// Keep the portal selection when the full app takes over from the lightweight entry.
const sessionKey=Symbol.for('shiji.computer-visual-session');
const { landingState, previewFrames }=globalThis[sessionKey]??={landingState:initialState(),previewFrames:new Map()};
const pageSize=12;
const binaryFrames=algorithmTraces('search',readTraceInput('search','3,8,12,20,27,37,45,60,72','37'))[1];
const sortingFrames=algorithmTraces('sort',readTraceInput('sort','4,2,6,3,5,2'))[0];

const cardIcons={start:'file',algorithm:'code',spatial:'cube',systems:'cube',build:'layers',math:'curve',research:'flask'};
// The eight squares of learning-icons/experiment-topics.webp, in order.
const topicTiles=['all','start','algorithm','spatial','systems','build','math','research'];
const shortTopic={
  all:'全部实验',start:'入门操作',algorithm:'算法结构',spatial:'二维三维',
  systems:'系统硬件',build:'开发数据',math:'数学基础',research:'科研复现',
};
const resultScenes={
  searchBenchmark:'catalogue-search-benchmark',thresholdEvaluation:'catalogue-threshold-evaluation',
  replicaRead:'catalogue-replica-read',pca:'catalogue-pca',
  reportSave:'report-save-shiji-mobile',terminalFiles:'terminal-files-shiji-mobile',
  studyMinutes:'study-minutes-shiji-mobile',diffuseLighting:'diffuse-lighting-shiji',
  kmeans:'kmeans-shiji-mobile',cableEcho:'cable-echo-shiji-mobile',
  pipelineCycle:'series-pipeline',dependencyOrder:'series-dependencies',
  gaussianElimination:'elimination-shiji-mobile',
  nearClipping:'series-clipping',
  perspectiveUv:'spatial-stage-texture',
  gradientBacktrack:'gradient-backtrack-shiji-mobile',
  journalCommit:'journal-commit-shiji-mobile',
  packetRoute:'packet-route-shiji-mobile',
  batchSavepoint:'batch-savepoint-shiji-mobile',
  boundedBuffer:'series-bounded-buffer',
  groupedValidation:'catalogue-grouped-validation',cacheAddress:'series-cache-address',
  gates:'series-logic-gates',scheduler:'scheduling-observatory-mobile',
  virtualMemoryTrace:'virtual-memory-observatory-mobile',sqlWorkbench:'sql-observatory-mobile',
  transactionReplay:'transaction-observatory-mobile',compilerTrace:'compiler-observatory-mobile',
  dnsCache:'dns-cache-observatory',affine2D:'series-transform',
  'spatial-computing':'series-projection','usability-lab':'research-card-hci',
  depthBuffer:'catalogue-depth-buffer',triangleRaster:'series-raster',intervalMerge:'interval-merge-shiji-mobile',
  ruleInference:'rule-inference-observatory',switchLearning:'switch-learning-observatory-mobile',
  binary:'series-search',sort:'series-sort',bfs:'series-traversal',routingDijkstra:'series-weighted',
};
const cacheResult={hit:'命中',fill:'调入',replace:'替换'};

function catalogueArt(topic, className) {
  const offset=100*Math.max(0,topicTiles.indexOf(topic))/(topicTiles.length-1);
  return '<img class="'+className+' cv-topic-tile" src="assets/learning-icons/experiment-topics.webp"'
    +' style="object-position:'+offset+'% center" width="112" height="112" alt="" decoding="async">';
}

function tile(value, className='') {
  return '<span class="cv-tile '+className+'">'+esc(value)+'</span>';
}

function curveValue(frame) {
  const state=taylor({x:1,order:3},20+10*frame);
  const px=x=>30+(x+2.5)*50;
  const py=y=>75-43*y;
  const points=state.points.filter(item=>item.x>=-2.5&&item.x<=2.5);
  const path=key=>points.map((item,i)=>(i?'L':'M')+px(item.x).toFixed(2)+','+py(item[key]).toFixed(2)).join(' ');
  const x=px(state.at);
  return '<svg viewBox="0 0 300 150" class="cv-curve" role="img" aria-label="正弦与三阶泰勒近似的叠图，竖线表示当前取样位置">'
    +'<path d="M30 20V126H280M30 75H280" fill="none" stroke="#b8b3cc"/>'
    +'<path d="'+path('exact')+'" fill="none" stroke="#6141a6" stroke-width="3"/>'
    +'<path d="'+path('y')+'" fill="none" stroke="#9c671a" stroke-dasharray="5 4" stroke-width="2"/>'
    +'<line x1="'+x+'" y1="19" x2="'+x+'" y2="125" stroke="#5b4486" stroke-width="1.5"/>'
    +'<circle cx="'+x+'" cy="'+py(state.cursor)+'" r="4" fill="#9c671a"/>'
    +'</svg><p class="cv-frame-note">x = '+state.at.toFixed(1)+' · 绝对误差 '+Math.abs(state.cursor-Math.sin(state.at)).toFixed(3)+'</p>';
}

function cachePreview(frame) {
  const state=cacheAddress({lineBytes:4,workload:'stride'},frame);
  const rows=[
    ['步', state.addresses.map((_,index)=>index+1)],
    ['地址', state.addresses],
    ['结果', state.addresses.map((_,index)=>cacheResult[state.history[index]?.outcome]??'—')],
  ];
  return '<table class="cv-cache-table" aria-label="四字节缓存行访问记录"><tbody>'
    +rows.map(([label,values])=>'<tr><th scope="row">'+esc(label)+'</th>'+values.map((value,index)=>
      '<td'+(frame>0&&index===frame-1?' class="is-current"':'')+'>'+esc(value)+'</td>').join('')+'</tr>').join('')
    +'</tbody></table><p class="cv-frame-note">'
    +(state.active?'第 '+state.active.row+' 行 · 标签 '+state.active.tag+' · '+cacheResult[state.active.outcome]:'四行缓存为空')
    +'</p>';
}

function textPreview(frame) {
  const state=textBytes({sample:'mixed'},frame);
  const character=state.active?.character??'—';
  const point=state.active?'U+'+toHex(state.active.codePoint,4):'—';
  return '<ol class="cv-byte-flow" aria-label="字符、码点和字节的转换过程">'
    +'<li><strong>字符</strong>'+tile(character,state.active?'is-available':'')+'</li>'
    +'<li><strong>码点</strong>'+tile(point,state.active?'is-available':'')+'</li>'
    +'<li><strong>字节流</strong><div class="cv-tiles">'+(state.bytes.length
      ?state.bytes.map((byte,index)=>tile(toHex(byte),index>=state.active.start?'is-current':'is-available')).join('')
      :'<span>等待写入字节</span>')+'</div></li></ol>'
    +'<p class="cv-frame-note">'+(state.active?'已写入 '+state.byteCount+' 字节':'文字依次读取')+'</p>';
}

const previews=[
  {id:'sort',label:'排序算法',group:'algorithm',heading:'插入排序',
    intro:'跟踪比较与交换，观察等值元素能否维持原来的顺序。',max:sortingFrames.length-1,draw:frame=>{
      const state=sortingFrames[frame];
      return '<ol class="cv-sort-bars" aria-label="当前顺序">'+state.values.map(({value,index},position)=>
        '<li class="'+(state.focus.includes(position)?'is-current':'')+'" aria-label="'+value+'，原位置 '+(index+1)+'">'
        +'<span style="--bar-size:'+(100*value/6)+'%">'+value+'<sub>'+(index+1)+'</sub></span></li>').join('')
        +'</ol><p class="cv-frame-note">'+state.counts.map(([key,value])=>key+' '+value).join(' · ')+'</p>';
    }},
  {id:'cacheAddress',label:'计算机硬件',group:'systems',heading:'缓存交替访问 0 和 16',
    intro:'把地址拆成标签、索引和偏移，观察两个地址为什么争用同一行。',max:8,draw:cachePreview},
  {id:'textBytes',label:'字符编码（UTF-8）',group:'start',heading:'A、汉、😀 写入 UTF-8',
    intro:'逐个读出码点和字节，理解文本文件如何保存字符。',max:3,draw:textPreview},
  {id:'taylor',label:'函数与曲线',group:'math',heading:'正弦与三阶近似',
    intro:'移动取样线，比较正弦函数离展开点远近不同时的近似误差。',max:4,draw:curveValue},
  {id:'binary',label:'查找算法',group:'algorithm',heading:'二分查找 · 目标 37',
    intro:'高亮每次读取的位置，追踪候选区间怎样缩小。',max:binaryFrames.length-1,draw:frame=>{
      const state=binaryFrames[frame];
      return '<div class="cv-tiles cv-binary">'+state.values.map((value,index)=>tile(value,
        state.focus.includes(index)?'is-current':index>=state.low&&index<state.high?'is-available':'is-past')).join('')
        +'</div><p class="cv-frame-note">'+esc(state.result||'候选区间 ['+state.low+', '+state.high+')')+'</p>'
        +'<p class="cv-frame-note">'+esc(state.message)+'</p>';
    }},
];

function resultCards(entries, standalone, filters) {
  if(!entries.length)return '<div class="cv-empty"><p>没有符合条件的实验。试试更短的关键词。</p>'
    +'<button type="button" data-cv-reset class="button">查看全部实验</button></div>';
  return entries.map((item,index)=>{
    const scene=resultScenes[item.id];
    const source=index<2&&filters?.topic!=='research'?'src':'data-cv-src';
    const art=!standalone?icon(cardIcons[item.topic]):scene
      ?'<img class="cv-result-art cv-result-scene'+(scene.startsWith('catalogue-')?' cv-research-scene':'')
        +'" '+source+'="assets/'+scene+'.webp" width="144" height="102" alt="" decoding="async">'
      :catalogueArt(item.topic,'cv-result-art');
    const courseLine=esc(item.course)+(item.course!==item.title&&item.title?' · '+esc(item.title):'');
    const actions='<div class="cv-result-actions">'
      +link(researchExperimentHref(item.observation, filters),standalone?icon('play')+'打开实验':'打开实验 '+icon('arrow'),'cv-open')
      +(item.chapter?link(item.chapter,(standalone?icon('book'):'')+'看配套课','cv-minor'):'')
      +(item.code?link(item.code,icon('code')+'写代码','cv-minor cv-code-action'):'')
      +(item.practice&&(!standalone||!item.code)?link(item.practice,'做配套题','cv-minor'):'')
      +(standalone&&item.graph?'<a class="cv-minor cv-result-graph" href="'+esc(item.graph)
        +'" aria-label="查看'+esc(item.label)+'的知识点">'+icon('graph')+'图谱</a>':'')
      +'</div>';
    return '<article class="cv-list-card cv-'+item.topic+'" data-cv-lab="'+item.id+'">'
      +'<div class="cv-list-heading">'+art+'<div><h3>'+esc(item.label)+'</h3>'
      +'<p>'+((standalone&&item.intro)?esc(item.intro):courseLine)+'</p></div></div>'
      +actions+'</article>';
  }).join('');
}

function previewCards(entries) {
  const byId=new Map(entries.map(item=>[item.id,item]));
  return previews.filter(item=>byId.has(item.id)).map(item=>{
    const associated=byId.get(item.id);
    const frame=previewFrames.get(item.id)??0;
    return '<article class="cv-feature cv-'+item.group+'" data-cv-preview="'+item.id+'">'
      +'<div class="cv-feature-copy"><h3><span class="cv-feature-icon">'+icon(cardIcons[item.group])+'</span>'
      +esc(item.label)+'</h3>'
      +'<p>'+esc(item.intro)+'</p>'
      +'</div><div class="cv-preview-panel"><h4>'+esc(item.heading)+'</h4><div data-cv-diagram>'+item.draw(frame)+'</div>'
      +'<div class="cv-preview-controls" role="group" aria-label="'+esc(item.label+'预览控制')+'">'
      +'<button type="button" data-playback="previous" aria-label="上一帧">‹</button>'
      +'<button type="button" data-playback="play" aria-pressed="false" aria-label="播放预览">▶</button>'
      +'<button type="button" data-playback="next" aria-label="下一帧">›</button>'
      +'<output data-playback-position>'+(frame+' / '+item.max)+'</output>'
      +'<input data-playback-range aria-label="预览进度" type="range" min="0" max="'+item.max+'" value="'+frame+'" step="1">'
      +'</div></div>'+link(associated.observation,'进入实验 '+icon('arrow'),'button cv-open')+'</article>';
  }).join('');
}

const countText=(total,page)=>{
  if(total<=pageSize)return total+' 项实验';
  return (page*pageSize+1)+'–'+Math.min(total,(page+1)*pageSize)+' / '+total+' 项实验';
};

const launches = [
  { id:'algorithms', title:'算法可视化', subtitle:'用动画看懂查找、排序与选路', iconName:'graph', href:visualSeriesHref('algorithms') },
  { id:'spatial', title:'二维／三维空间', subtitle:'从坐标变换到纹理与光照', iconName:'cube', href:visualSeriesHref('spatial') },
  { id:'systems', title:'系统与硬件', subtitle:'从逻辑门走到缓存与调度', iconName:'settings', href:visualSeriesHref('systems') },
  { id:'rules', title:'规则推理', subtitle:'沿事实与规则推到结论', iconName:'route', href:'#/experiments/ruleInference' },
];
const experimentShortcuts = [
  ['code','二分查找与代码','#/algorithm-workbench/search'],
  ['curve','排序过程对照','#/algorithm-workbench/sort'],
  ['route','A* 寻路与启发式','#/algorithm-workbench/astar'],
  ['route','加权最短路','#/computer-visual/traversal/weighted'],
];

function visualLaunches() {
  return '<nav class="cv-launches" aria-label="直达可视化实验">'+launches.map(({id,title,subtitle,iconName,href})=>{
    const label='cv-launch-'+id;
    const image='assets/visual-door-'+id;
    const heading=id==='spatial'?'二维／<wbr>三维空间':esc(title);
    return '<a href="'+href+'" class="cv-launch cv-launch-'+id+'" aria-labelledby="'+label+'" aria-describedby="'+label+'-description">'
      +'<picture class="cv-launch-art"><source media="(max-width:650px)" srcset="'+image+'-mobile.webp" width="384" height="120">'
      +'<img src="'+image+'.webp" width="248" height="150" alt="" decoding="async"></picture>'
      +'<span class="cv-launch-copy"><strong id="'+label+'">'+icon(iconName)+heading+'</strong>'
      +'<span id="'+label+'-description">'+esc(subtitle)+'</span></span></a>';
  }).join('')+'</nav>';
}

function visualOverviewHero() {
  return '<header class="cv-hero">'
    +'<div class="cv-hero-art" aria-hidden="true"><picture><source media="(max-width:650px)" srcset="assets/visual-portal-hero-mobile.webp">'
    +'<img class="cv-hero-scene" src="assets/visual-portal-hero.webp" width="1400" height="496" alt="" fetchpriority="high"></picture>'
    +'<img class="cv-hero-shiji" src="assets/shiji-stickers/lab-discover.webp" width="660" height="641" alt="" decoding="async"></div>'
    +'<div class="cv-hero-copy"><h1>可视化实验</h1><p>从一次预测开始，逐帧看见计算。</p></div>'
    +'<div class="cv-hero-actions"><button type="button" data-cv-jump>'+icon('graph')+'<span>开始图搜索</span></button>'
    +link('#/computer-visual/catalogue',icon('layers')+'<span>浏览实验目录</span>','cv-hero-browse')+'</div>'
    +'<div class="cv-hero-shortcuts">'
    +link('#/algorithm-workbench/astar',icon('route')+'<span>A* 寻路</span>'+icon('arrow','cv-hero-shortcut-arrow'))
    +link('#/computer-visual/catalogue/research',icon('flask')+'<span>科研复现</span>'+icon('arrow','cv-hero-shortcut-arrow'))
    +'</div></header>';
}

function visualOverviewJumpbar() {
  return '<nav class="cv-jumpbar" aria-label="本页导航">'
    +'<button type="button" data-cv-jump data-cv-section="cv-traversal-title" aria-current="location">'+icon('graph')+'图搜索对比</button>'
    +'<button type="button" data-cv-featured-jump data-cv-section="cv-feat-heading">'+icon('curve')+'精选实验</button>'
    +'<button type="button" data-cv-directory-jump data-cv-section="cv-dir-heading">'+icon('layers')+'页内实验目录</button>'
    +'</nav>';
}

function directory(entries, state, standalone=false) {
  const results=filterComputerExperiments(entries,state.topic,state.query,state.codeOnly);
  const page=boundedPage(state.page,results.length);
  const topics=computerVisualTopics.map(({id,label})=>'<button type="button" data-cv-topic="'+id+'" aria-pressed="'
    +(id===state.topic)+'"'+(standalone?' aria-label="'+esc(label)+'"':'')+'>'
    +(standalone?catalogueArt(id,'cv-topic-art')+'<span class="cv-topic-long">'+esc(label)+'</span>'
      +'<span class="cv-topic-short" aria-hidden="true">'+esc(shortTopic[id])+'</span>':icon(cardIcons[id]??'layers')+'<span>'+esc(label)+'</span>')
    +'</button>').join('');
  const title=standalone?directoryTitle(state.topic):'实验目录';
  const codeSwitch=standalone?'<label class="cv-code-switch">有编程练习'
    +'<input type="checkbox" data-cv-code-only'+(state.codeOnly?' checked':'')+'></label>':'';
  const resultHeader='<header><h2 id="cv-dir-heading" tabindex="-1">'+title+'</h2><p data-cv-count role="status">'
    +countText(results.length,page)+'</p></header>';
  return '<div class="cv-directory-layout"><form class="cv-search-form" role="search">'+icon('search')+'<label for="cv-search" class="sr-only">搜索实验</label>'
    +'<input id="cv-search" type="search" maxlength="120" value="'+esc(state.query)+'" placeholder="搜索实验、知识点或编程题">'
    +'<button class="button primary" type="submit">搜索</button></form>'
    +'<aside class="cv-topic-sidebar"><h2>实验主题</h2>'
    +'<div class="cv-filters" role="group" aria-label="按实验主题筛选">'+topics+'</div></aside>'
    +'<section class="cv-directory" aria-labelledby="cv-dir-heading"'+(standalone?' data-cv-for-topic="'+state.topic+'"':'')+'>'
    +(standalone?'<div class="cv-directory-bar">'+resultHeader+codeSwitch+'</div>':resultHeader)
    +'<div data-cv-results class="cv-list">'
    +resultCards(results.slice(page*pageSize,(page+1)*pageSize),standalone,standalone?{...state,page}:null)+'</div>'
    +'<nav class="cv-pages" aria-label="实验目录分页"><button class="button secondary" type="button" data-cv-page="-1">上一页</button>'
    +'<span data-cv-page-label></span><button class="button secondary" type="button" data-cv-page="1">下一页</button></nav></section></div>';
}

function catalogueHero(isResearch) {
  if (isResearch) {
    return '<header class="cv-catalogue-hero cv-research-hero">'
      +'<h1 tabindex="-1">科研复现实验</h1>'
      +'<picture><source media="(max-width:650px)" srcset="assets/research-landing-shiji-mobile.webp" width="650" height="415">'
      +'<img src="assets/research-landing-shiji.webp" width="1224" height="584" alt="" fetchpriority="high"></picture></header>';
  }
  return '<header class="cv-catalogue-hero"><div>'
    +'<h1>实验目录</h1><p>选主题，动手做实验。</p>'
    +link('#/computer-visual','‹ 返回实验首页','cv-catalogue-return')+'</div>'
    +'<picture><source media="(max-width:650px)" srcset="assets/experiment-catalogue-shiji-mobile.webp" width="545" height="308">'
    +'<img src="assets/experiment-catalogue-shiji.webp" width="1350" height="450" alt="" fetchpriority="high"></picture></header>';
}

export function computerVisualPage({ catalogue=false, topic, query, codeOnly, page }={}) {
  const entries=computerVisualEntries();
  if(catalogue) {
    const filters=initialState(topic,query,codeOnly,page);
    const research=filters.topic==='research';
    filters.page=boundedPage(filters.page,filterComputerExperiments(entries,filters.topic,filters.query,filters.codeOnly).length);
    return '<div class="page computer-visual cv-standalone" data-computer-visual>'
      +'<div data-cv-catalogue-hero>'+catalogueHero(research)+'</div>'
      +'<div class="cv-research-index" data-cv-research-index'+(research?'':' hidden')+'>'
      +(research?researchExperimentIndex(filters):'')+'</div>'
      +directory(entries,filters,true)+'</div>';
  }
  return '<div class="page computer-visual cv-overview" data-computer-visual>'
    +visualOverviewHero()+visualLaunches()+visualOverviewJumpbar()
    +'<div class="cv-observation-content">'+traversalComparison(entries)
    +'<details class="cv-index-experiments"><summary>更多算法练习</summary><div>'
    +experimentShortcuts.map(([symbol,title,href])=>link(href,icon(symbol)+esc(title))).join('')
    +'</div></details>'
    +'<section class="cv-featured" data-cv-featured aria-labelledby="cv-feat-heading"><h2 id="cv-feat-heading" tabindex="-1">精选实验</h2>'
    +'<div class="cv-feature-grid">'+previewCards(entries)+'</div></section>'
    +directory(entries,landingState)+'</div></div>';
}

function boundedPage(page,total) {
  return Number.isSafeInteger(page) ? Math.max(0,Math.min(page,Math.ceil(total/pageSize)-1)) : 0;
}

export function mountComputerVisual(host,{ scenarioId, scenarioStep, catalogue=false, topic, query, codeOnly, page, onCatalogueChange }={}) {
  const root=host.matches?.('[data-computer-visual]') ? host : host.querySelector?.('[data-computer-visual]');
  if(!root)return ()=>{};
  const catalogueState=catalogue?initialState(topic,query,codeOnly,page):landingState;
  const entries=computerVisualEntries();
  const toolbar=Array.from(root.querySelectorAll('[data-cv-topic]'));
  const input=root.querySelector('#cv-search');
  const form=root.querySelector('.cv-search-form');
  const filterCode=root.querySelector('[data-cv-code-only]');
  const directoryHeading=root.querySelector('#cv-dir-heading');
  const hero=root.querySelector('[data-cv-catalogue-hero]');
  const researchIndex=root.querySelector('[data-cv-research-index]');
  const list=root.querySelector('[data-cv-results]');
  const count=root.querySelector('[data-cv-count]');
  const featured=root.querySelector('[data-cv-featured]');
  const traversal=root.querySelector('[data-traversal]');
  const traversalController=traversal?mountTraversalComparison(traversal):null;
  if(scenarioId)traversalController?.selectScenario(scenarioId,scenarioStep);
  const pager=root.querySelector('.cv-pages');
  const [previous,next]=pager.querySelectorAll('[data-cv-page]');
  const pageLabel=pager.querySelector('[data-cv-page-label]');
  const controllers=new Map();
  for(const item of previews) {
    const card=root.querySelector('[data-cv-preview="'+item.id+'"]');
    if(!card)continue;
    const drawing=card.querySelector('[data-cv-diagram]');
    const play=card.querySelector('[data-playback=play]');
    const playback=bindPlayback(card,{
      getMax:()=>item.max,
      onFrame:frame=>{
        previewFrames.set(item.id,frame);
        drawing.innerHTML=item.draw(frame);
      },
      onState:state=>{
        play.textContent=state.running?'Ⅱ':'▶';
        play.setAttribute('aria-label',state.running?'暂停预览':'播放预览');
      },
      initialStep:previewFrames.get(item.id)??0,
      interval:680,
    });
    controllers.set(item.id,{card,playback});
  }

  // A browser may fetch every lazy card on a short mobile page. Load the next
  // row just ahead of scrolling and cancel observation when filters change.
  const observer=catalogue&&typeof IntersectionObserver!=='undefined'
    ? new IntersectionObserver(entries=>{
        for(const {target,isIntersecting} of entries) {
          if(!isIntersecting||!target.isConnected||!target.dataset.cvSrc)continue;
          observer.unobserve(target);
          revealScene(target);
        }
      },{rootMargin:'300px 0px'}) : null;
  function revealScene(img) {
    img.src=img.dataset.cvSrc;
    delete img.dataset.cvSrc;
  }
  function updateResults(initial=false) {
    const results=filterComputerExperiments(entries,catalogueState.topic,catalogueState.query,catalogueState.codeOnly);
    const pages=Math.max(1,Math.ceil(results.length/pageSize));
    catalogueState.page=boundedPage(catalogueState.page,results.length);
    const page=catalogueState.page;
    observer?.disconnect();
    if(!initial)list.innerHTML=resultCards(results.slice(page*pageSize,(page+1)*pageSize),catalogue,catalogue?catalogueState:null);
    for(const img of list.querySelectorAll('img[data-cv-src]')) {
      if(observer)observer.observe(img);
      else revealScene(img);
    }
    count.textContent=countText(results.length,page);
    if(catalogue) {
      directoryHeading.textContent=directoryTitle(catalogueState.topic);
      directoryHeading.closest('[data-cv-for-topic]').dataset.cvForTopic=catalogueState.topic;
      const research=catalogueState.topic==='research';
      if(researchIndex.hidden===research) hero.innerHTML=catalogueHero(research);
      researchIndex.hidden=!research;
      if(research) {
        if(!researchIndex.firstElementChild)researchIndex.innerHTML=researchExperimentIndex(catalogueState);
        for(const anchor of researchIndex.querySelectorAll('[data-research-experiment]')) anchor.href=researchExperimentHref(anchor.dataset.researchExperiment,catalogueState);
      }
    }
    pager.hidden=pages===1;
    previous.disabled=page===0;
    next.disabled=page===pages-1;
    pageLabel.textContent='第 '+(page+1)+' / '+pages+' 页';
    for(const button of toolbar) button.setAttribute('aria-pressed',String(button.dataset.cvTopic===catalogueState.topic));
    const visible=new Set(results.map(item=>item.id));
    let hasPreview=false;
    for(const [id,{card,playback}] of controllers) {
      const show=visible.has(id)&&(id!=='binary'||catalogueState.topic!=='all'||catalogueState.query.trim()!=='');
      card.hidden=!show;
      if(!show) playback.pause();
      hasPreview||=show;
    }
    if(featured) featured.hidden=!hasPreview;
    if(traversal) {
      const showTraversal=results.some(item=>['bfs','dfs','routingDijkstra'].includes(item.id));
      traversal.hidden=!showTraversal;
      if(!showTraversal) traversalController.pause();
    }
  }

  function changeFilters(change) {
    Object.assign(catalogueState,change);
    catalogueState.page=0;
    updateResults();
    onCatalogueChange?.(catalogueState);
  }

  function resetFilters() {
    input.value='';
    if(filterCode)filterCode.checked=false;
    changeFilters({topic:'all',query:'',codeOnly:false});
  }

  function focusHeading(heading, target=heading) {
    for(const item of root.querySelectorAll('[data-cv-section]')) {
      if(item.dataset.cvSection===heading.id) item.setAttribute('aria-current','location');
      else item.removeAttribute('aria-current');
    }
    (target===input?form:target.closest('.cv-directory-bar')??target).scrollIntoView({block:'start'});
    target.focus({preventScroll:true});
  }

  function selectTopic(event) {
    const researchResources=event.target.closest('[data-research-resources]');
    if(researchResources) {
      const show=researchResources.getAttribute('aria-expanded')==='false';
      researchResources.setAttribute('aria-expanded',String(show));
      researchResources.closest('[data-research-index]').classList.toggle('rei-resources-open',show);
      if(show) researchIndex.querySelector('[data-research-action="prerequisite"]')?.focus();
      return;
    }
    if(event.target.closest('[data-cv-jump]')) {
      if(traversal.hidden) resetFilters();
      focusHeading(traversal.querySelector('h2'));
      return;
    }
    if(event.target.closest('[data-cv-featured-jump]')) {
      if(featured.hidden) resetFilters();
      focusHeading(root.querySelector('#cv-feat-heading'));
      return;
    }
    if(event.target.closest('[data-cv-directory-jump]')) {
      focusHeading(directoryHeading,input);
      return;
    }
    if(event.target.closest('[data-cv-reset]')) {
      resetFilters();
      focusHeading(directoryHeading,input);
      return;
    }
    const turn=event.target.closest('[data-cv-page]');
    if(turn){
      catalogueState.page+=Number(turn.dataset.cvPage);
      updateResults();
      onCatalogueChange?.(catalogueState);
      focusHeading(directoryHeading);
      return;
    }
    const button=event.target.closest('[data-cv-topic]');
    if(!button)return;
    const opensResearch=catalogue&&catalogueState.topic!=='research'&&button.dataset.cvTopic==='research';
    changeFilters({topic:button.dataset.cvTopic});
    if(opensResearch) focusHeading(hero.querySelector('h1'));
  }
  function search(event) {
    if(event.isComposing)return;
    const keyword=normalizeComputerVisualQuery(input.value);
    if(keyword!==catalogueState.query)changeFilters({query:keyword});
    if(event.type==='submit') {
      event.preventDefault();
      focusHeading(directoryHeading);
    }
  }
  const selectCode=()=>changeFilters({codeOnly:filterCode.checked});

  root.addEventListener('click',selectTopic);
  form.addEventListener('submit',search);
  input.addEventListener('input',search);
  input.addEventListener('compositionend',search);
  filterCode?.addEventListener('change',selectCode);
  const requestedPage=catalogueState.page;
  updateResults(true);
  if(catalogueState.page!==requestedPage) onCatalogueChange?.(catalogueState);
  return ()=>{
    observer?.disconnect();
    root.removeEventListener('click',selectTopic);
    form.removeEventListener('submit',search);
    input.removeEventListener('input',search);
    input.removeEventListener('compositionend',search);
    filterCode?.removeEventListener('change',selectCode);
    for(const {playback} of controllers.values()) playback.dispose();
    traversalController?.dispose();
  };
}
