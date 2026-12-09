import { analyzePair, pairDetailRows, prepareDataset, sampleCSV } from '../tools/analysis-model.js';
import { csvExport } from '../tools/data-analysis.js';
import { button, esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { notify } from '../core/notify.js';

const sample = { text: sampleCSV, name: '学习时长示例.csv' };
const defaults = { header: true, delimiter: 'auto' };
const recordsPerPage = 10;
const statusNames = { numeric:'有效', missing:'缺失', nonnumeric:'非数值' };
const destinations = [
  ['aw-import','导入数据','import'], ['aw-records','核对记录','records'],
  ['aw-relation','散点与残差','plot'], ['aw-export','导出结果','export'],
];
const tabs = [['preview','全部记录','全部'],['valid','有效配对','有效'],['excluded','排除记录','排除'],['stats','字段统计','字段']];
const analysisSession = Symbol.for('shiji.analysis-workbench');
const tool = globalThis[analysisSession] ??= {
  applied: sample, options: { ...defaults }, pending: null, sourceOptions: { ...defaults },
  dataset: prepareDataset(sample.text, { ...defaults, name:sample.name }),
  x: 1, y: 2, selected: 1, tab: 'preview', page: 1, error: '', loadTicket: 0, reading: false,
};

const fmt = value => !Number.isFinite(value) ? '—'
  : value !== 0 && (Math.abs(value) < 0.00001 || Math.abs(value) >= 1e6)
    ? value.toExponential(3) : Number(value.toPrecision(6)).toLocaleString('zh-CN', {maximumFractionDigits: 7});
const axisLabel = value => {
  const magnitude = Math.abs(value);
  return magnitude > 0 && (magnitude < .001 || magnitude >= 10000)
    ? value.toExponential(1) : String(Number(value.toPrecision(3)));
};
const safeHeading = value => String(value).replace(/[\r\n]+/gu, ' ');
const previewText = value => esc(value.length > 140 ? value.slice(0,140)+'…' : value);
const describeRow = row => row.pointIndex !== null ? '有效配对'
  : [row.xStatus !== 'numeric' ? 'X ' + statusNames[row.xStatus] : '',
    row.yStatus !== 'numeric' ? 'Y ' + statusNames[row.yStatus] : ''].filter(Boolean).join('、');
const displayDelimiter = value => value === '\t' ? '制表符' : '逗号';

function axis(values, from, to, includeZero = false) {
  let min = includeZero ? 0 : values[0];
  let max = min;
  for (const value of values) {
    min = Math.min(min,value);
    max = Math.max(max,value);
  }
  const scale = Math.max(Math.abs(min),Math.abs(max)) || 1;
  const lo = min / scale;
  const hi = max / scale;
  const pad = Math.max((hi-lo) * .12, lo === hi ? .16 : 0);
  const edge = Number.MAX_VALUE / scale;
  const lower = Math.max(-edge,lo-pad);
  const upper = Math.min(edge,hi+pad);
  return {
    ticks: Array.from({length:5}, (_,i) => ({ value:(lower + (upper-lower)*i/4)*scale, at:from + (to-from)*i/4 })),
    at: value => from + (to-from) * (value/scale-lower) / (upper-lower),
  };
}

function pairedChart(pair, residual) {
  const { model, points, audit } = pair;
  const title = residual ? '残差图（实测 − 拟合）' : '散点图与线性拟合';
  const unavailable = residual ? !model : !points.length || tool.x === tool.y;
  if (unavailable) return '<figure class="aw-plot-empty"><figcaption>' + title + '</figcaption><p>'
    + (residual ? '拟合成功后显示残差。' : '请选择不同列并检查有效配对。') + '</p></figure>';
  const ys = residual ? model.residuals : points.map(point => point.y);
  const xv = points.map(point => point.x);
  const yv = !residual && model ? ys.concat(model.fittedValues) : ys;
  const xAxis = axis(xv, 62, 387);
  const yAxis = axis(yv, 235, 31, residual);
  const grids = xAxis.ticks.map(({at,value}) => '<path d="M'+at+' 31V235"/><text x="'+at+'" y="255" text-anchor="middle">'+axisLabel(value)+'</text>').join('')
    + yAxis.ticks.map(({at,value}) => '<path d="M62 '+at+'H387"/><text x="55" y="'+(at+4)+'" text-anchor="end">'+axisLabel(value)+'</text>').join('');
  const fitLine = () => {
    if (residual) return '<path class="aw-zero" d="M62 '+yAxis.at(0)+'H387"/>';
    if (!model) return '';
    let first = 0, last = 0;
    for (let i = 1; i < xv.length; i++) {
      if (xv[i]<xv[first]) first=i;
      if (xv[i]>xv[last]) last=i;
    }
    return '<path class="aw-fit" d="M'+xAxis.at(xv[first])+' '+yAxis.at(model.fittedValues[first])+'L'
      +xAxis.at(xv[last])+' '+yAxis.at(model.fittedValues[last])+'"/>';
  };
  const stride = Math.max(1,Math.ceil(points.length/500));
  const shown = audit.filter(({ record,pointIndex }) => pointIndex !== null && (record === tool.selected || pointIndex % stride === 0));
  const marks = shown.map(({ record,pointIndex }) => '<circle data-action="analysis-point" data-value="'+record+'" data-aw-plot-record="'+record
    +'"'+(tool.selected===record?' data-aw-picked':'')+' cx="'+xAxis.at(points[pointIndex].x)+'" cy="'+yAxis.at(ys[pointIndex])
    +'" r="'+(tool.selected===record?6:4.25)+'"><title>记录 '+record+' · '+fmt(points[pointIndex].x)+'，'+fmt(ys[pointIndex])+'</title></circle>').join('');
  return '<figure class="aw-plot'+(residual?' aw-plot-residual':'')+'"><figcaption>'+title+'</figcaption>'
    + '<svg class="analysis-chart" viewBox="0 0 405 289" role="img" aria-label="'+title+'，可在记录表中选点">'
    + '<rect class="aw-grid-bg" x="62" y="31" width="325" height="204"/><g class="aw-grid">'+grids+'</g>'
    + '<path class="aw-axis" d="M62 31V235H387"/>'+fitLine()+'<g class="aw-dots">'+marks+'</g>'
    + '<text x="225" y="281" text-anchor="middle">X</text><text x="17" y="22">'+(residual?'残差':'Y')+'</text></svg>'
    + (stride>1 ? '<p>显示 '+shown.length+' 点；拟合使用 '+points.length+' 点。</p>' : '')+'</figure>';
}

function visibleRecords(pair, tab = tool.tab) {
  if (tab === 'valid') return pair.audit.filter(row => row.pointIndex !== null);
  if (tab === 'excluded') return pair.audit.filter(row => row.pointIndex === null);
  return pair.audit;
}

function statsTable() {
  const metrics = tool.dataset.headers.map((name,i) => {
    const s = tool.dataset.summaries[i];
    return '<tr><th scope="row">'+esc(name)+' · '+(i+1)+'</th><td>'+s.numericCount+'</td><td>'+s.emptyCount+'</td><td>'
      +s.nonNumericCount+'</td><td>'+fmt(s.mean)+'</td><td>'+fmt(s.median)+'</td><td>'+fmt(s.sampleStdDev)+'</td></tr>';
  }).join('');
  return '<div class="aw-scroll" tabindex="0" aria-label="各列描述统计，可横向滚动"><table><thead><tr>'
    + ['字段','有效数值','缺失','非数值','均值','中位数','样本标准差'].map(cell=>'<th scope="col">'+cell+'</th>').join('')
    + '</tr></thead><tbody>'+metrics+'</tbody></table></div><p class="aw-note">均值和标准差按各列有效数值计算，样本标准差分母为 n − 1。</p>';
}

function recordTable(pair) {
  const all = visibleRecords(pair);
  const labelColumn = tool.dataset.summaries.findIndex((summary, index) =>
    index !== tool.x && index !== tool.y && summary.numericCount === 0 && summary.nonNumericCount > 0);
  const totalPages = Math.max(1, Math.ceil(all.length/recordsPerPage));
  tool.page = Math.min(tool.page,totalPages);
  const rowMarkup = all.slice((tool.page-1)*recordsPerPage,tool.page*recordsPerPage).map(row => {
    const original = tool.dataset.rows[row.record-1];
    const cell = (column,status) => '<td class="aw-field-'+status+'">'
      + (status==='missing'?'缺失':previewText(original[column]))+(status==='nonnumeric'?'<span>非数值</span>':'')+'</td>';
    return '<tr data-aw-table-record="'+row.record+'"'+(tool.selected===row.record?' data-aw-picked':'')
      +'><th scope="row">'+button('analysis-select',row.record,'aw-row-button',
        'data-value="'+row.record+'" aria-label="查看第 '+row.record+' 条记录" aria-pressed="'+(tool.selected===row.record)+'"')
      + '</th>'+(labelColumn>=0?'<td>'+(previewText(original[labelColumn])||'—')+'</td>':'')
      +cell(tool.x,row.xStatus)+cell(tool.y,row.yStatus)
      + (tool.tab==='excluded'?'<td>'+describeRow(row)+'</td>':'')+'</tr>';
  }).join('');
  const pagination = totalPages === 1 ? '' : '<nav class="aw-page-buttons" aria-label="数据记录分页">'
    +button('analysis-page','上一页','aw-secondary','data-value="-1"'+(tool.page===1?' disabled':''))
    +'<span>第 '+tool.page+' / '+totalPages+' 页</span>'
    +button('analysis-page','下一页','aw-secondary','data-value="1"'+(tool.page===totalPages?' disabled':''))+'</nav>';
  return '<div class="aw-scroll" tabindex="0" aria-label="核对数据记录，可横向滚动"><table><thead><tr>'
    + '<th scope="col">记录</th>'+(labelColumn>=0?'<th scope="col">'+previewText(tool.dataset.headers[labelColumn])+'</th>':'')
    + '<th scope="col" title="'+esc(tool.dataset.headers[tool.x])+'">X · '+previewText(tool.dataset.headers[tool.x])
    + '</th><th scope="col" title="'+esc(tool.dataset.headers[tool.y])+'">Y · '+previewText(tool.dataset.headers[tool.y])+'</th>'
    + (tool.tab==='excluded'?'<th scope="col">排除原因</th>':'')+'</tr></thead><tbody>'
    + (rowMarkup || '<tr><td colspan="'+(3+Number(tool.tab==='excluded')+Number(labelColumn>=0))+'">这个筛选下没有记录。</td></tr>')
    + '</tbody></table></div>'+pagination;
}

const upload = (label, id) => '<label class="aw-upload">'+icon('upload')+label+'<input id="'+id
  +'" type="file" aria-label="'+label+'" accept=".csv,.tsv,text/csv,text/tab-separated-values" class="sr-only"></label>';
const option = (value,label,selected) => '<option value="'+value+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>';

function importPanel(pair) {
  const delimiter = tool.options.delimiter;
  return '<section class="aw-import" id="aw-import" aria-labelledby="aw-import-title" tabindex="-1">'
    + '<div class="aw-import-controls"><div><h2 id="aw-import-title">导入数据</h2><strong class="aw-filename">'+esc(tool.dataset.name)+'</strong></div>'
    + upload('选择 CSV / TSV','analysis-file')+button('analysis-sample','使用示例','aw-secondary')
    + '<label class="aw-check"><input id="analysis-header" type="checkbox"'+(tool.options.header?' checked':'')+'>首行为列名</label>'
    + '<label>分隔符 <select id="analysis-delimiter">'+option('auto','自动识别',delimiter==='auto')
    + option('comma','逗号',delimiter===',')+option('tab','制表符',delimiter==='\t')+'</select></label></div>'
    + '<dl class="aw-counts"><div><dt>记录总数</dt><dd data-aw-count="total">'+tool.dataset.rows.length+'</dd></div>'
    + '<div><dt>有效配对</dt><dd data-aw-count="valid">'+pair.valid+'</dd></div>'
    + '<div><dt>排除记录</dt><dd data-aw-count="excluded">'+pair.excluded+'</dd></div></dl>'
    + (tool.reading ? '<p class="aw-note" role="status">正在读取文件…</p>' : '')
    + (tool.error ? '<p class="aw-error" role="alert">'+esc(tool.error)+' 当前显示已读入的数据。 '
      + (tool.pending ? button('analysis-dismiss','放弃此次导入','aw-secondary') : '')+'</p>' : '')
    + '<p class="aw-note">限 UTF-8 文件，最多 2 MB、10,000 条数据记录。当前分隔符为'+displayDelimiter(tool.dataset.delimiter)+'。</p></section>';
}

function columnSelector(id,label,value) {
  return '<label>'+label+'<select id="'+id+'">'+tool.dataset.headers
    .map((name,i)=>option(i,name+' · '+(i+1),i===value)).join('')+'</select></label>';
}

function relationPanel(pair) {
  const m = pair.model;
  const selected = pair.audit[tool.selected-1];
  const i = selected?.pointIndex;
  const values = i != null ? pair.points[i] : null;
  const readout = selected && '<div class="aw-readout" data-aw-selected="'+selected.record+'"><strong>记录 '+selected.record+'</strong><span>'
    + (values ? 'X '+fmt(values.x)+' · Y '+fmt(values.y)+(m?' · 拟合 '+fmt(m.fittedValues[i])+' · 残差 '+fmt(m.residuals[i]):'')
      : describeRow(selected))+'</span></div>';
  return '<section class="aw-panel aw-relation" id="aw-relation" aria-labelledby="aw-relation-title" tabindex="-1">'
    + '<header><h2 id="aw-relation-title">'+icon('chart')+'散点与残差</h2></header><div class="aw-panel-body">'
    + '<div class="aw-axes">'+columnSelector('analysis-x','选择 X 列',tool.x)+columnSelector('analysis-y','选择 Y 列',tool.y)+'</div>'
    + (pair.error?'<p class="aw-note" role="status">'+esc(pair.error)+'</p>':'')
    + '<div class="aw-plots">'+pairedChart(pair,false)+pairedChart(pair,true)+'</div>'
    + (readout||'')+'<dl class="aw-model"><div><dt>拟合直线</dt><dd>'
    + (m ? 'ŷ = '+fmt(m.slope)+'x '+(m.intercept<0?'− ':'+ ')+fmt(Math.abs(m.intercept)) : '—')
    + '</dd></div><div><dt>R²</dt><dd>'+fmt(m?.rSquared)+'</dd></div></dl>'
    + '<p class="aw-note">残差为实测 Y 减拟合 Y。拟合只使用有效配对，相关性不能直接证明因果。'
    + (m?.rSquared===null?' Y 恒定时 R² 未定义。':'')+'</p></div></section>';
}

export function analysisPage() {
  const pair = analyzePair(tool.dataset,tool.x,tool.y);
  const tabLinks = tabs.map(([id,label,short])=>button('analysis-tab','<span>'+label+'</span><span>'+short+'</span>','aw-tab',
    'data-value="'+id+'" aria-label="'+label+'" aria-pressed="'+(tool.tab===id)+'"')).join('');
  return '<div class="page analysis-page data-workbench"><header class="aw-hero"><picture>'
    + '<source media="(max-width: 760px)" srcset="assets/analysis-workbench-hero-mobile.webp">'
    + '<img src="assets/analysis-workbench-hero.webp" width="957" height="272" alt="" fetchpriority="high"></picture>'
    + '<div><h1>数据分析台</h1><p>从数据质量到散点与残差。</p>'+upload('导入文件','analysis-hero-file')+'</div></header>'
    + '<nav class="aw-nav" aria-label="分析步骤">'+destinations.map(([id,label,art])=>button('analysis-jump',
      '<img src="assets/analysis-workbench-'+art+'.webp" width="130" height="88" alt=""><span>'+label+'</span>','aw-step',
      'data-value="'+id+'" aria-controls="'+id+'"')).join('')+'</nav>'+importPanel(pair)
    + '<div class="aw-layout"><section class="aw-panel aw-records" id="aw-records" aria-labelledby="aw-records-title" tabindex="-1">'
    + '<header><h2 id="aw-records-title">'+icon('table')+'核对记录</h2></header><div class="aw-panel-body">'
    + '<div class="aw-tabs" role="group" aria-label="记录视图">'+tabLinks+'</div>'
    + (tool.tab==='stats'?statsTable():recordTable(pair))
    + '<p class="aw-note">数据序号从表头以下第一条记录起算。缺失和非数值不会作为 0 参加拟合。</p></div></section>'
    + relationPanel(pair)+'</div><section class="aw-export" id="aw-export" tabindex="-1" aria-labelledby="aw-export-title">'
    + '<h2 id="aw-export-title">导出结果</h2><div class="aw-actions">'
    + button('analysis-report',icon('file')+'导出分析报告','aw-primary',pair.model?'':'disabled')
    + button('analysis-pairs',icon('table')+'导出配对明细','aw-secondary',pair.valid?'':'disabled')
    + button('analysis-export','导出当前数据','aw-secondary')+button('analysis-save','保存分析摘要','aw-secondary',pair.model?'':'disabled')
    + '</div><nav class="aw-follow" aria-label="继续实作">'
    + link('#/learn/data-quality/observation-unit','学习数据定义与质量')
    + link('#/learn/data-cohort-metrics/data-cohort-metrics-reconcile-and-deliver','核对分组指标')
    + link('#/computer-studio/project/dashboard','打开数据看板实作 '+icon('arrow'))+'</nav></section></div>';
}

function acceptDataset(source, options) {
  tool.options = options;
  try {
    const dataset = prepareDataset(source.text, { ...options, name: source.name });
    tool.dataset=dataset;
    tool.applied=source;
    tool.sourceOptions=options;
    tool.pending=null;
    tool.error='';
    const numbers=dataset.summaries.flatMap((summary,index)=>summary.numericCount?[index]:[]);
    if (source===sample && options.header && dataset.headers.length===3) {
      tool.x=1; tool.y=2;
    } else {
      tool.x=numbers[0] ?? 0;
      tool.y=numbers[1] ?? (dataset.headers.length>1 ? (tool.x===0?1:0) : 0);
    }
    tool.tab='preview';
    tool.page=1;
    tool.selected=analyzePair(dataset,tool.x,tool.y).audit.find(row=>row.pointIndex!==null)?.record ?? 1;
  } catch (error) {
    tool.pending=source;
    tool.error=error.message || '无法读取数据。';
  }
}

function makeReport(pair) {
  const dataset = tool.dataset;
  const m = pair.model;
  return '# 数据分析记录\n\n数据：'+safeHeading(dataset.name)+'\n\n记录数：'+dataset.rows.length+'；完整配对：'+pair.valid+'；排除：'+pair.excluded
    +'\n\nX（第 '+(tool.x+1)+' 列）：'+safeHeading(dataset.headers[tool.x])
    +'\n\nY（第 '+(tool.y+1)+' 列）：'+safeHeading(dataset.headers[tool.y])
    +'\n\n斜率：'+m.slope+'；截距：'+m.intercept+'；R²：'+(m.rSquared ?? '未定义')
    +'\n\n方法：含截距的一元最小二乘。空值与非数值配对被排除。残差等于实测值减拟合值。相关性不能证明因果。\n\n生成时间：'+new Date().toISOString()+'\n';
}

function saveSummary(pair, saveRecord) {
  const dataset = tool.dataset;
  const m = pair.model;
  const record = {
    id:'analysis-'+(globalThis.crypto?.randomUUID?.()||Date.now()),title:dataset.headers[tool.x]+' 与 '+dataset.headers[tool.y],
    at:new Date().toISOString(),sourceName:dataset.name,rowCount:dataset.rows.length,xColumn:dataset.headers[tool.x],yColumn:dataset.headers[tool.y],
    summary:makeReport(pair),parameters:{xIndex:tool.x,yIndex:tool.y,valid:pair.valid,excluded:pair.excluded,slope:m.slope,intercept:m.intercept,rSquared:m.rSquared},
  };
  notify(saveRecord(record)?'分析摘要已保存到我的作品':'保存失败，请导出报告保留结果');
}

const reportDownload = (file,body,mime) => {
  notify(downloadText(file,body,mime)?'已生成下载文件':'下载失败，请重试');
};

export function handleAnalysisAction(action, el, render, saveRecord) {
  if (!action.startsWith('analysis-')) return false;
  const value=el.dataset.value;
  if (action==='analysis-jump') {
    if (destinations.some(([id])=>id===value)) document.getElementById(value)?.focus();
    return true;
  }
  if (action==='analysis-sample' || action==='analysis-dismiss') {
    tool.loadTicket++;
    tool.reading=false;
    if (action==='analysis-sample') acceptDataset(sample,{ ...defaults });
    else {
      tool.options={ ...tool.sourceOptions };
      tool.error='';
      tool.pending=null;
    }
    render();
    return true;
  }
  const pair=analyzePair(tool.dataset,tool.x,tool.y);
  if (action==='analysis-tab' && tabs.some(([id])=>id===value)) {
    tool.tab=value;
    tool.page=1;
    render();
    document.querySelector('.aw-tab[aria-pressed="true"]')?.focus({preventScroll:true});
  } else if (action==='analysis-page' && (value==='-1'||value==='1')) {
    tool.page=Math.max(1,tool.page+Number(value));
    render();
    document.getElementById('aw-records')?.focus();
  } else if (action==='analysis-select' || action==='analysis-point') {
    const number=Number(value);
    if (!Number.isInteger(number)||!pair.audit[number-1]) return true;
    tool.selected=number;
    if (action==='analysis-point') {
      tool.tab='valid';
      tool.page=Math.floor(pair.audit[number-1].pointIndex/recordsPerPage)+1;
    }
    render();
    if (action==='analysis-select') document.querySelector('.aw-row-button[aria-pressed="true"]')?.focus({preventScroll:true});
  } else if (action==='analysis-export') {
    reportDownload('数据.csv',csvExport([tool.dataset.headers,...tool.dataset.rows],{bom:true}),'text/csv');
  } else if (action==='analysis-pairs' && pair.valid) {
    reportDownload('数值配对明细.csv',csvExport(pairDetailRows(tool.dataset,pair,tool.x,tool.y),{bom:true}),'text/csv');
  } else if (action==='analysis-report' && pair.model) {
    reportDownload('数据分析报告.md',makeReport(pair),'text/markdown');
  } else if (action==='analysis-save' && pair.model) saveSummary(pair,saveRecord);
  return true;
}

export function handleAnalysisChange(event,render) {
  const el=event.target;
  if (!el.id?.startsWith('analysis-')) return false;
  if (el.id==='analysis-file' || el.id==='analysis-hero-file') {
    const file=el.files?.[0];
    if (!file) return true;
    const ticket=++tool.loadTicket;
    if (file.size>2*1024*1024) {
      tool.reading=false;
      tool.error='文件超过 2 MB，请先缩小数据范围。';
      render();
      return true;
    }
    tool.reading=true;
    tool.error='';
    render();
    file.arrayBuffer().then(buffer=>{
      if (ticket!==tool.loadTicket) return;
      const text=new TextDecoder('utf-8',{fatal:true}).decode(buffer);
      acceptDataset({ text, name:file.name },{ ...tool.options });
    }).catch(()=>{
      if (ticket===tool.loadTicket) tool.error='无法按 UTF-8 读取文件，请检查编码。';
    }).finally(()=>{
      if (ticket!==tool.loadTicket) return;
      tool.reading=false;
      if (location.hash.startsWith('#/analysis')) render();
    });
    return true;
  }
  if (el.id==='analysis-header'||el.id==='analysis-delimiter') {
    const options={ ...tool.options };
    if (el.id==='analysis-header') options.header=el.checked;
    else if (['auto','comma','tab'].includes(el.value)) options.delimiter=({auto:'auto',comma:',',tab:'\t'})[el.value];
    acceptDataset(tool.pending??tool.applied,options);
  }
  if (el.id==='analysis-x'||el.id==='analysis-y') {
    const value=Number(el.value);
    if (Number.isInteger(value) && value>=0 && value<tool.dataset.headers.length) {
      tool[el.id==='analysis-x'?'x':'y']=value;
      tool.page=1;
    }
  }
  render();
  document.getElementById(el.id)?.focus({preventScroll:true});
  return true;
}
