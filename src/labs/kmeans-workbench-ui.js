import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { compareKmeansStarts, encodeKmeansConfig, kmeansDatasets, kmeansTrace } from '../tools/kmeans-trace.js';
import { kmeansCodingHref } from '../tools/coding-lab-bridge.js';
import { bindPlayback } from './playback.js';

const route = '#/experiments/kmeans';
const course = '#/learn/data-clustering/clustering-kmeans';
const validation = '#/learn/data-clustering/clustering-validation';
const colors = ['#58e9e2', '#ffd067', '#beafff'];
const phases = {initial:'初始', assignment:'分配', update:'更新'};
const number = new Intl.NumberFormat('zh-CN', {maximumFractionDigits:3, useGrouping:false});
const fmt = value => number.format(value === 0 ? 0 : value);
const location = point => '(' + fmt(point.x) + ', ' + fmt(point.y) + ')';
const term = value => value<0 ? '(−'+fmt(-value)+')' : fmt(value);

export const kmeansDefinition = {
  label:'聚类质心推演',
  subject:'data',
  intro:'逐步分配样本与移动质心，对照同一组数据在不同初始位置下的结果。',
};

export function kmeansPage(back, related) {
  return '<div class="page kmeans-page" data-lab="kmeans" data-kmeans-lab>'
    + '<header class="kmeans-hero"><div class="kmeans-hero-copy"><h1>聚类质心推演</h1>'
    + '<p>看样本怎样归组，<br class="kmeans-mobile-break">再看质心怎样移动。</p>'
    + '<a class="kmeans-course" data-km-course href="'+course+'">‹ 聚类课程<span> · 分配与更新中心</span></a>'
    + '</div><picture class="kmeans-art"><source media="(max-width: 700px)" srcset="assets/kmeans-shiji-mobile.webp" width="490" height="270">'
    + '<img src="assets/kmeans-shiji.webp" width="710" height="237" alt="拾迹用圆规比较星图上几个点的位置" fetchpriority="high"></picture></header>'
    + '<div id="simulation-host"></div>'
    + (back ? '<nav aria-label="课程来源" class="kmeans-source">'+back+'</nav>' : '') + related + '</div>';
}

export function kmeansThumbnail() {
  return '<img src="assets/kmeans-shiji-mobile.webp" width="130" height="72" alt="" loading="lazy">';
}

function workspace(embedded) {
  const options = Object.entries(kmeansDatasets).map(([id,{label}])=>'<option value="'+id+'">'+esc(label)+'</option>').join('');
  const phaseList = Object.entries(phases).map(([id,label])=>'<li data-km-stage="'+id+'">'+label+'</li>').join('');
  return '<section class="kmeans-bench" aria-label="K-means 单步实验">'
    + '<div class="kmeans-toolbar"><label class="kmeans-dataset"><span>样本数据</span><select data-km-dataset>'
    + options + '<option value="custom" hidden>自定义样本</option></select></label>'
    + '<div class="kmeans-count" role="group" aria-label="设定簇数"><button type="button" data-km-count="2" aria-pressed="true">2 簇</button>'
    + '<button type="button" data-km-count="3" aria-pressed="false">3 簇</button></div>'
    + '<details class="kmeans-edit" data-km-edit><summary>'+icon('settings')+'编辑数据</summary><form class="kmeans-edit-body" novalidate>'
    + '<label>样本坐标<textarea name="points" rows="5" maxlength="420" spellcheck="false"></textarea></label>'
    + '<p>每行填一组 x, y。坐标是 −18 至 18 的整数，按行标作 A 至 X，最多 24 个样本。</p>'
    + '<label>初始质心取哪些样本<input name="seeds" data-km-seeds maxlength="24" aria-describedby="km-seed-help" autocomplete="off" spellcheck="false"></label>'
    + '<p id="km-seed-help">按质心顺序填入样本编号，例如 A, E。不同编号的样本可以处于同一位置。</p>'
    + '<button type="submit" class="kmeans-selected">应用坐标与质心</button><p role="alert" data-km-error></p></form></details></div>'
    + '<div class="kmeans-board"><section class="kmeans-plot" aria-labelledby="km-plot-title"><h2 id="km-plot-title" class="kmeans-card-title">样本坐标</h2>'
    + '<div class="kmeans-chart" data-km-chart-box><svg data-km-chart role="img" aria-label="二维样本和质心。可在当前步骤选择样本读数。">'
    + '<g data-km-grid></g><g data-km-lines></g><g data-km-points></g><g data-km-centers></g></svg></div></section>'
    + '<div class="kmeans-play" role="group" aria-label="聚类步进控制"><div class="kmeans-play-buttons">'
    + '<button type="button" aria-label="上一步" data-playback="previous"><span class="kmeans-play-short" aria-hidden="true">‹</span><span class="kmeans-play-long">上一步</span></button>'
    + '<button type="button" data-playback="play" class="kmeans-selected" aria-pressed="false">▶ 播放</button>'
    + '<button type="button" aria-label="下一步" data-playback="next"><span class="kmeans-play-short" aria-hidden="true">›</span><span class="kmeans-play-long">下一步</span></button></div>'
    + '<label class="kmeans-seek"><span>步骤 <output data-playback-position></output></span>'
    + '<input data-playback-range type="range" min="0" value="0" step="1"></label></div>'
    + '<section class="kmeans-step" aria-label="当前步骤"><h2 class="kmeans-card-title">当前步骤</h2><ol class="kmeans-phases">'+phaseList+'</ol>'
    + '<p class="kmeans-phase-note" data-km-phase aria-live="polite"></p>'
    + '<div class="kmeans-readout"><div class="kmeans-readout-title"><h3 data-km-distance-title>到质心的平方距离</h3>'
    + '<select data-km-point aria-label="选择要计算距离的样本"></select></div><div data-km-distances></div></div>'
    + '<div class="kmeans-readout"><div class="kmeans-readout-title"><h3>簇内平方和</h3><output data-km-loss aria-label="总簇内平方和"></output></div>'
    + '<div data-km-cluster-errors></div></div><div class="kmeans-readout" data-km-movement hidden>'
    + '<div class="kmeans-readout-title"><h3>本轮质心移动</h3></div><div data-km-center-deltas></div></div></section></div>'
    + '<section data-km-compare class="kmeans-compare"><h2>同一数据，两组起点</h2>'
    + '<p>固定样本与簇数，分别选用两组初始质心，比较停止时的分组与误差。</p>'
    + '<div class="kmeans-run-grid"><button type="button" data-km-run="a" aria-pressed="true"><strong>初始方案 A</strong><span data-km-run-detail="a"></span></button>'
    + '<button type="button" data-km-run="b" aria-pressed="false"><strong>初始方案 B</strong><span data-km-run-detail="b"></span></button></div>'
    + '<p data-km-compare-note></p><div class="kmeans-links"><a data-km-code href="#/code/kmeans-iteration">写代码完成一轮分配与更新</a>'
    + '<a data-km-replay href="'+route+'">'+(embedded?'打开当前实验步骤':'打开当前步骤的复现链接')+'</a>'
    + '<button type="button" data-km-export>导出两组轨迹 CSV</button>'+link(validation,'继续学组数与稳定性')
    + (embedded ? '' : link(route+'/classic','经典样本与实验记录')) + '</div></section></section>';
}

function axisStep(span) {
  const scale = 10 ** Math.floor(Math.log10(span));
  return ([1, 2, 5, 10].find(multiple=>span <= multiple * scale))*scale;
}

function makePlot(points, width, height) {
  const margin = {left:39, right:26, top:25, bottom:30};
  const xs = points.map(({x})=>x);
  const ys = points.map(({y})=>y);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const unit = Math.min(plotWidth/Math.max(5, xMax-xMin+2), plotHeight/Math.max(5, yMax-yMin+2));
  const xStart = (xMax+xMin-plotWidth/unit)/2;
  const yStart = (yMax+yMin-plotHeight/unit)/2;
  const x = value => margin.left + unit*(value-xStart);
  const y = value => height-margin.bottom - unit*(value-yStart);
  const step = Math.max(1,axisStep(42/unit));
  const grid = (start,size,render) => {
    const first = Math.ceil(start / step);
    const last = Math.floor((start+size/unit) / step);
    return Array.from({length:Math.max(0,last-first+1)},(_,index)=>render(step*(first+index))).join('');
  };
  const gridX = grid(xStart,plotWidth,value=>'<path class="kmeans-grid" d="M'+x(value)+','+margin.top+'V'+(height-margin.bottom)+'"/>'
    +'<text class="kmeans-axis-label" x="'+x(value)+'" y="'+(height-8)+'" text-anchor="middle">'+fmt(value)+'</text>');
  const gridY = grid(yStart,plotHeight,value=>'<path class="kmeans-grid" d="M'+margin.left+','+y(value)+'H'+(width-margin.right)+'"/>'
    +'<text class="kmeans-axis-label" x="'+(margin.left-7)+'" y="'+(y(value)+5)+'" text-anchor="end">'+fmt(value)+'</text>');
  return {x,y,grid:gridX+gridY+'<path class="kmeans-axis" d="M'+margin.left+','+(margin.top-4)+'V'+(height-margin.bottom)+'H'+(width-margin.right+7)+'"/>'
    +'<text class="kmeans-axis-label" x="'+(width-16)+'" y="'+(height-margin.bottom+4)+'">x</text><text class="kmeans-axis-label" x="'+(margin.left-4)+'" y="16">y</text>'};
}

function sampleSymbol(group, color) {
  if (group===1) return '<path d="M0,-6 6,0 0,6 -6,0Z" fill="'+color+'"/>';
  if (group===2) return '<rect x="-5" y="-5" width="10" height="10" rx="1" fill="'+color+'"/>';
  return '<circle r="5.5" fill="'+color+'"/>';
}

function chartDraw(chart, plot, plan, frame, selected) {
  const {x,y} = plot;
  const sample = plan.points[selected];
  const toSample = frame.centers.map((center,index)=>'<path class="kmeans-plot-line" d="M'+x(sample.x)+','+y(sample.y)
    +'L'+x(center.x)+','+y(center.y)+'" stroke="'+colors[index]+'" opacity="'+(frame.labels?.[selected]===index?'.96':'.69')+'"/>');
  const movements = frame.phase==='update' ? frame.centers.map((center,index)=>{
    const before = frame.previousCenters[index];
    return '<circle cx="'+x(before.x)+'" cy="'+y(before.y)+'" r="8" fill="none" stroke="'+colors[index]+'" opacity=".55"/>'
      +'<path class="kmeans-plot-line kmeans-trail" d="M'+x(before.x)+','+y(before.y)+'L'+x(center.x)+','+y(center.y)+'" stroke="'+colors[index]+'"/>';
  }) : [];
  chart.querySelector('[data-km-lines]').innerHTML = [...movements,...toSample].join('');
  const ordered = plan.points.map((point,index)=>({point,index})).filter(({index})=>index!==selected);
  ordered.push({point:sample,index:selected});
  chart.querySelector('[data-km-points]').innerHTML = ordered.map(({point,index})=>{
    const cluster = frame.labels?.[index];
    const color = colors[cluster] ?? '#c9d6e4';
    return '<g class="kmeans-sample" data-km-sample="'+esc(point.id)+'" transform="translate('+x(point.x)+' '+y(point.y)+')">'
      +'<circle class="kmeans-point-halo" r="12"/>'+sampleSymbol(cluster,color)+(index===selected?'<circle r="10" fill="none" stroke="#fff8ed" stroke-width="1.8"/>'
      +'<text class="kmeans-plot-label" x="11" y="17">'+esc(point.id)+'</text>':'')
      +'<title>'+esc(point.id)+' '+location(point)+'</title></g>';
  }).join('');
  const container = chart.querySelector('[data-km-centers]');
  if (container.children.length!==frame.centers.length) {
    container.innerHTML = frame.centers.map((_,index)=>'<g class="kmeans-centroid" style="color:'+colors[index]+'">'
      +'<path d="M0,-12 L2.5,-2.5 12,0 2.5,2.5 0,12 -2.5,2.5 -12,0 -2.5,-2.5Z" fill="currentColor" stroke="#fff9df" stroke-width="1.1"/>'
      +'<text class="kmeans-plot-label" x="12" y="-9">C'+(index+1)+'</text></g>').join('');
  }
  frame.centers.forEach((center,index)=>{container.children[index].style.transform='translate('+x(center.x)+'px, '+y(center.y)+'px)';});
}

function clusterLabel(index) {
  return '<span class="kmeans-cluster-name"><i class="kmeans-mark kmeans-mark-'+index+'" aria-hidden="true"></i>C'+(index+1)+'</span>';
}

function statusLine(frame,last,summary,sampleIndex) {
  if (frame.phase==='initial') return '从样本中选定质心。下一步按平方距离分配。';
  const round = '第 '+frame.iteration+' 轮 · ';
  const tie = frame.ties[sampleIndex].length>1;
  if (frame.phase==='assignment') {
    return round+(tie?'最短距离相同，选编号较小的 C'+(frame.labels[sampleIndex]+1)+'。':'各点进入平方距离最小的簇。');
  }
  if (last && summary.stop==='settled') return round+'分组和质心已经稳定。';
  if (last) return round+'达到迭代上限，结果可能还会变化。';
  return round+'保持当前分组，把各质心移至该簇均值。';
}

function readout(root,plan,frame,selected,index) {
  const sample = plan.points[selected];
  root.querySelector('[data-km-phase]').textContent = statusLine(frame,index===plan.frames.length-1,plan.summary,selected);
  for (const item of root.querySelectorAll('[data-km-stage]')) {
    if (item.dataset.kmStage===frame.phase) item.setAttribute('aria-current','step');
    else item.removeAttribute('aria-current');
  }
  root.querySelector('[data-km-distance-title]').textContent = '点 '+sample.id+' 到质心的平方距离';
  root.querySelector('[data-km-distances]').innerHTML = frame.centers.map((center,cluster)=>{
    const square = '('+fmt(sample.x)+' − '+term(center.x)+')² + ('+fmt(sample.y)+' − '+term(center.y)+')²';
    const distance = frame.distances[selected][cluster];
    const approx = [center.x,center.y,distance].some(value=>Math.abs(Number(fmt(value))-value)>1e-8);
    return '<div class="kmeans-distance-row">'+clusterLabel(cluster)+'<span class="kmeans-math">'+square+'</span>'
      +'<output>'+(approx?'≈ ':'')+fmt(distance)+'</output></div>';
  }).join('');
  root.querySelector('[data-km-loss]').textContent = frame.loss===null ? '待分配' : '合计 '+fmt(frame.loss);
  root.querySelector('[data-km-cluster-errors]').innerHTML = frame.centers.map((_,cluster)=>{
    const sum = frame.clusterErrors?.[cluster];
    const label = frame.loss===null ? '待分配' : frame.counts[cluster]+' 个样本'+(frame.empty.includes(cluster)?'（空簇）':'');
    return '<div class="kmeans-loss-row">'+clusterLabel(cluster)+'<span>'+label+'</span><output>'+(sum==null?'—':fmt(sum))+'</output></div>';
  }).join('');
  const movement = root.querySelector('[data-km-movement]');
  movement.hidden = frame.phase!=='update';
  if (!movement.hidden) {
    root.querySelector('[data-km-center-deltas]').innerHTML = frame.centers.map((center,cluster)=>
      '<div class="kmeans-centroid-row">'+clusterLabel(cluster)+'<span class="kmeans-math">'+(frame.empty.includes(cluster)
        ? '空簇，保留 '+location(center) : location(frame.previousCenters[cluster])+' → '+location(center))+'</span></div>').join('');
  }
}

function parsePointLines(value) {
  const rows = value.trim().split(/\r?\n/u);
  if (rows.length>24) return null;
  const pairs = rows.map(row=>/^\s*(-?\d{1,2})\s*[,，]\s*(-?\d{1,2})\s*$/u.exec(row));
  if (pairs.some(pair=>!pair || pair.slice(1).some(value=>Math.abs(Number(value))>18))) return null;
  return pairs.map((pair,index)=>({id:String.fromCharCode(65+index), x:Number(pair[1]), y:Number(pair[2])}));
}

function runDetails(summary) {
  const counts = summary.counts.map((value,index)=>'C'+(index+1)+' '+value+' 点').join('，');
  return counts+' · '+(summary.stop==='settled'?'已稳定':'达到轮次上限')+' · 平方和 '+fmt(summary.loss);
}

function selectedPoint(plan,id) {
  const index = plan.points.findIndex(point=>point.id===id);
  if (index>=0) return index;
  return Math.max(0,plan.points.findIndex(point=>!plan.config.seedIds.includes(point.id)));
}

function sameGroups(first, second) {
  return first.every((label,i)=>first.every((other,j)=>(label===other)===(second[i]===second[j])));
}

function exportTrace(config,runs) {
  const rows = [['方案','初始样本','步骤','轮次','阶段','质心','x','y','所属样本','簇内平方和','总簇内平方和']];
  for (const [start,plan] of Object.entries(runs)) {
    plan.frames.forEach((frame,index)=>{
      frame.centers.forEach((center,cluster)=>{
        const ids = frame.labels?.flatMap((value,point)=>value===cluster?[plan.points[point].id]:[]) ?? [];
        rows.push([start.toUpperCase(),plan.config.seedIds.join(' '),index,frame.iteration,phases[frame.phase],'C'+(cluster+1),
          center.x,center.y,ids.join(' '),frame.clusterErrors?.[cluster]??'',frame.loss??'']);
      });
    });
  }
  rows.push([],['样本','x','y'],...config.points.map(({id,x,y})=>[id,x,y]));
  return downloadText('聚类质心推演.csv','\uFEFF'+rows.map(row=>row.join(',')).join('\r\n'),'text/csv;charset=utf-8');
}

export function mountKmeans(host,{session,onSuspend}={}) {
  host.innerHTML = workspace(!host.closest('[data-kmeans-lab]'));
  const q = selector => host.querySelector(selector);
  const edit = q('[data-km-edit]');
  const form = edit.querySelector('form');
  const error = q('[data-km-error]');
  const dataset = q('[data-km-dataset]');
  const points = q('[data-km-point]');
  const chart = q('[data-km-chart]');
  const chartBox = q('[data-km-chart-box]');
  const replay = q('[data-km-replay]');
  const countButtons = [...host.querySelectorAll('[data-km-count]')];
  let plan = kmeansTrace(session?.parameters) || kmeansTrace();
  let selected = selectedPoint(plan,session?.point);
  let frameIndex = 0;
  let plot;
  let geometry = '';
  let editorChanged = false;
  let comparisonConfig = session?.comparisonConfig ?? plan.config;
  let comparison = compareKmeansStarts(comparisonConfig);

  function resizePlot() {
    const width = Math.max(240,Math.round(chartBox.clientWidth));
    const height = Math.max(145,Math.round(chartBox.clientHeight));
    const size = width+'x'+height;
    if (geometry===size) return;
    geometry = size;
    chartBox.classList.add('kmeans-no-tween');
    plot = makePlot(plan.points,width,height);
    chart.setAttribute('viewBox','0 0 '+width+' '+height);
    chart.querySelector('[data-km-grid]').innerHTML = plot.grid;
    chartDraw(chart,plot,plan,plan.frames[frameIndex],selected);
  }

  function paint(index) {
    frameIndex = index;
    chartDraw(chart,plot,plan,plan.frames[index],selected);
    readout(host,plan,plan.frames[index],selected,index);
    const token = encodeKmeansConfig(plan.config);
    replay.href = route+'/replay/'+token+'/'+index;
    q('[data-km-code]').href = kmeansCodingHref(plan.config) ?? '#/code/kmeans-iteration';
    points.value = plan.points[selected].id;
  }

  function populateEditor() {
    form.elements.points.value = plan.points.map(({x,y})=>x+', '+y).join('\n');
    form.elements.seeds.value = plan.config.seedIds.join(', ');
    error.textContent = '';
    editorChanged = false;
  }

  function refreshData() {
    const preset = kmeansDatasets[plan.config.dataset];
    const isPreset = preset && preset.points.length===plan.points.length && preset.points.every((point,index)=>{
      const other = plan.points[index];
      return point.id===other.id && point.x===other.x && point.y===other.y;
    });
    dataset.value = isPreset ? plan.config.dataset : 'custom';
    countButtons.forEach(button=>{
      const count = Number(button.dataset.kmCount);
      button.disabled = !isPreset && count>plan.points.length;
      button.setAttribute('aria-pressed',String(count===plan.config.k));
    });
    points.innerHTML = plan.points.map(point=>'<option value="'+esc(point.id)+'">'+esc(point.id)+' '+location(point)+'</option>').join('');
    for (const card of host.querySelectorAll('.kmeans-readout')) card.classList.toggle('kmeans-three',plan.config.k===3);
    for (const start of ['a','b']) {
      q('[data-km-run="'+start+'"]').setAttribute('aria-pressed',String(start===plan.config.start));
      const seeds = comparison.plans[start].config.seedIds.join('、');
      q('[data-km-run-detail="'+start+'"]').textContent = seeds+' 出发 · '+runDetails(comparison[start]);
    }
    const {a,b} = comparison;
    q('[data-km-compare-note]').textContent = sameGroups(a.labels,b.labels)
      ? '这两组起点最终得到相同的分组。簇编号互换时，样本之间的归属关系仍一致。'
      : '只换起点就改变了分组。请对照样本归属，以及两组的簇内平方和，再判断哪组结果适合你的任务。';
    populateEditor();
    geometry = '';
    chart.querySelector('[data-km-centers]').innerHTML = '';
    resizePlot();
  }

  refreshData();
  const playback = bindPlayback(host,{
    getMax:()=>plan.frames.length-1,
    interval:1590,
    initialStep:session?.step ?? 1,
    onFrame:index=>{
      if (index!==frameIndex && index>0) chartBox.classList.remove('kmeans-no-tween');
      paint(index);
    },
  });
  const observer = new ResizeObserver(resizePlot);
  observer.observe(chartBox);

  function applyPlan(next, compareAgain=true) {
    const previousPoint = plan.points[selected].id;
    plan = next;
    if (compareAgain) {
      comparisonConfig = plan.config;
      comparison = compareKmeansStarts(comparisonConfig);
    }
    selected = selectedPoint(next,previousPoint);
    frameIndex = 0;
    refreshData();
    playback.seek(1);
  }

  function changeSample(id) {
    const index = plan.points.findIndex(point=>point.id===id);
    if (index<0) return;
    selected = index;
    paint(frameIndex);
  }

  host.addEventListener('change',event=>{
    if (event.target===dataset) {
      if (dataset.value==='custom') return;
      applyPlan(kmeansTrace({dataset:dataset.value,k:plan.config.k}));
    }
    if (event.target===points) changeSample(points.value);
  });
  host.addEventListener('click',event=>{
    const sample = event.target.closest('[data-km-sample]');
    const count = event.target.closest('[data-km-count]');
    const run = event.target.closest('[data-km-run]');
    if (sample) changeSample(sample.dataset.kmSample);
    if (count && !count.disabled && Number(count.dataset.kmCount)!==plan.config.k) {
      const config = dataset.value==='custom' ? {points:plan.points,k:Number(count.dataset.kmCount)} : {dataset:dataset.value,k:Number(count.dataset.kmCount)};
      applyPlan(kmeansTrace(config));
    }
    if (run && run.dataset.kmRun!==plan.config.start) applyPlan(comparison.plans[run.dataset.kmRun],false);
    if (event.target.closest('[data-km-export]')) exportTrace(plan.config,comparison.plans);
  });
  edit.addEventListener('toggle',()=>{
    if (edit.open) {
      playback.pause();
      if (!editorChanged) populateEditor();
    }
  });
  form.addEventListener('input',()=>{editorChanged=true;});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const data = parsePointLines(form.elements.points.value);
    if (!data || data.length<plan.config.k) {
      error.textContent = '请填写 '+plan.config.k+' 至 24 行有效的整数坐标。';
      form.elements.points.focus();
      return;
    }
    const ids = form.elements.seeds.value.trim().toUpperCase().split(/[\s,，]+/u);
    if (ids.length!==plan.config.k || new Set(ids).size!==ids.length || ids.some(id=>!data.some(point=>point.id===id))) {
      error.textContent = '请填入 '+plan.config.k+' 个不同、且在这批样本中存在的编号。';
      form.elements.seeds.focus();
      return;
    }
    applyPlan(kmeansTrace({points:data,k:plan.config.k,seedIds:ids}));
    edit.open = false;
    edit.querySelector('summary').focus();
  });
  return ()=>{
    observer.disconnect();
    playback.dispose();
    onSuspend?.({parameters:plan.config,comparisonConfig,step:frameIndex,point:plan.points[selected].id});
  };
}
