import { disciplineArt } from '../components/discipline-art.js';
import { transferTasks } from '../content/transfer.js';
import { studies } from '../content/studies.js';
import { diagnosticCases } from '../content/diagnostics.js';
import { modelCases } from '../content/model-cases.js';
import { teachingPlans } from '../content/teaching-plans.js';
import { walkthroughs } from '../content/walkthroughs.js';
import { specialties } from '../content/specialties.js';
import { lessonExtensions } from '../content/lesson-extensions.js';
import { courses, knowledge, questions, projects, state, view, labDefinitions, miniSVG, esc, icon, link, title, crumb, button, pills, search, getSubject, subjectList, saveState, downloadText, notify, learnHref } from '../core/context.js';
import { buildSearchIndex, searchIndex, noteSearchEntries } from '../tools/search-index.js';
import { prepareDataset, analyzePair, sampleCSV } from '../tools/analysis-model.js';
import { csvExport } from '../tools/data-analysis.js';

const types=[['all','全部'],['courses','课程'],['chapters','章节'],['knowledge','知识点'],['labs','实验'],['questions','练习'],['transfers','迁移训练'],['projects','项目'],['studies','专题研习'],['diagnostics','问题诊断'],['models','模型检验'],['practicum','综合实训'],['walkthroughs','分步推演'],['specialties','学科专项'],['notes','笔记']];
const typeName=id=>types.find(x=>x[0]===id)?.[1]||id;
let contentIndex;
export function searchPage(){
  const query=view.globalSearch||'', kind=view.searchType||'all';
  if (query.trim() && !contentIndex) contentIndex = buildSearchIndex({courses,knowledge,questions,projects,labs:labDefinitions,transfers:transferTasks,studies,diagnostics:diagnosticCases,modelCases,teachingPlans,walkthroughs,lessonExtensions,specialties,subjects:subjectList});
  const found = query.trim() ? searchIndex(contentIndex.concat(noteSearchEntries(courses,subjectList,state.notes)),query,kind) : [];
  const groups=types.slice(1).map(([id,label])=>[id,label,found.filter(x=>x.type===id)]).filter(x=>x[2].length);
  return '<div class="page search-page"><div class="search-page-head"><h1>搜索</h1>'+search('global-search','搜索课程、知识点、实验或笔记',query)+'</div>'+pills(types,kind,'search-type')+'<div class="search-layout"><section aria-live="polite">'+(!query.trim()?'<div class="empty">输入一个概念、问题或课程名称，找到相连的学习内容。</div>':!found.length?'<div class="empty">没有找到“'+esc(query)+'”，试试更短的关键词。</div>':'<p class="small">找到 '+found.length+' 条结果</p>'+groups.map(([id,label,items])=>'<section class="search-group"><div class="section-head"><h2>'+label+' <small>'+items.length+'</small></h2>'+(items.length>8?button('search-type','查看全部','text-button','data-value="'+id+'"'):'')+'</div>'+items.slice(0,kind==='all'?8:80).map(item=>'<a class="search-result '+esc(item.subject||'')+'" href="'+esc(item.href)+'">'+(id==='courses'||id==='labs'?'<div class="result-visual">'+miniSVG(id==='labs'?item.id:({math:'function',cs:'binary',physics:'motion',data:'regression'}[item.subject]))+'</div>':'')+'<div><h3>'+esc(item.title)+'</h3><p>'+esc(item.text.slice(0,145))+(item.text.length>145?'…':'')+'</p></div><span class="result-subject">'+esc(getSubject(item.subject)?.title||'跨学科')+'</span>'+icon('arrow')+'</a>').join('')+(kind!=='all'&&items.length>80?'<p class="small">已显示前 80 条，请增加关键词缩小范围。</p>':'')+'</section>').join(''))+'</section><aside><div class="panel"><h2>常用入口</h2><div class="search-shortcuts">'+subjectList.map(s=>link('#/series/'+s.id,miniSVG({math:'function',cs:'matrix',physics:'pendulum',data:'regression'}[s.id])+'<strong>'+esc(s.title)+'</strong>','shortcut '+s.id)).join('')+'</div></div><div class="panel"><h3>继续探索</h3>'+link('#/map',icon('graph')+'知识图谱','search-shortcut-link')+link('#/pathways',icon('graph')+'学习路径规划','search-shortcut-link')+link('#/analysis',icon('chart')+'数据分析','search-shortcut-link')+link('#/me/notes',icon('notes')+'我的笔记','search-shortcut-link')+'</div></aside></div></div>';
}

const tool={text:sampleCSV,name:'学习时长示例',header:true,delimiter:'auto',dataset:prepareDataset(sampleCSV,{name:'学习时长示例'}),x:1,y:2,tab:'preview',error:'',loadTicket:0};
const fmt=value=>value===null||value===undefined||!Number.isFinite(value)?'—':value!==0&&(Math.abs(value)<0.0001||Math.abs(value)>=1e7)?value.toExponential(4):Number(value.toPrecision(5)).toLocaleString('zh-CN',{maximumFractionDigits:8});
function options(){return tool.dataset.headers.map((name,i)=>'<option value="'+i+'">'+esc(name)+' · '+(i+1)+'</option>');}
function selectColumn(id,current){return '<select id="'+id+'">'+options().map((x,i)=>i===current?x.replace('<option ','<option selected '):x).join('')+'</select>';}
function scatter(pair){
  const points=pair.points;
  if(!points.length)return '<div class="empty">所选两列没有完整的数值配对。</div>';
  let minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
  const dx=(maxX-minX)||Math.max(Math.abs(minX)*.1,1),dy=(maxY-minY)||Math.max(Math.abs(minY)*.1,1);
  minX-=dx*.08;maxX+=dx*.08;minY-=dy*.12;maxY+=dy*.12;
  const px=x=>54+(x-minX)/(maxX-minX)*440, py=y=>268-(y-minY)/(maxY-minY)*228;
  const grid=Array.from({length:5},(_,i)=>{const x=minX+(maxX-minX)*i/4,y=minY+(maxY-minY)*i/4;return '<path d="M'+px(x)+' 40V268M54 '+py(y)+'H494" stroke="#dce5df"/><text x="'+px(x)+'" y="291" text-anchor="middle">'+fmt(x)+'</text><text x="47" y="'+(py(y)+4)+'" text-anchor="end">'+fmt(y)+'</text>';}).join('');
  const stride=Math.max(1,Math.ceil(points.length/1000));
  return '<svg class="analysis-chart" viewBox="0 0 540 324" role="img" aria-label="所选两列的散点与回归直线"><defs><clipPath id="analysis-plot"><rect x="54" y="40" width="440" height="228"/></clipPath></defs>'+grid+'<g clip-path="url(#analysis-plot)">'+(pair.model?'<line x1="'+px(minX)+'" y1="'+py(pair.model.slope*minX+pair.model.intercept)+'" x2="'+px(maxX)+'" y2="'+py(pair.model.slope*maxX+pair.model.intercept)+'" stroke="#479e9e" stroke-width="2.5"/>':'')+points.filter((_,i)=>i%stride===0).map(p=>'<circle cx="'+px(p.x)+'" cy="'+py(p.y)+'" r="4.5" fill="#286b59" opacity=".8"><title>'+esc(fmt(p.x)+', '+fmt(p.y))+'</title></circle>').join('')+'</g><text x="270" y="318" text-anchor="middle">X · '+esc(tool.dataset.headers[tool.x])+'</text><text x="54" y="23">Y · '+esc(tool.dataset.headers[tool.y])+'</text></svg>'+(stride>1?'<p class="small">图中等距抽取 '+Math.ceil(points.length/stride)+' 点；统计使用全部 '+points.length+' 个有效配对。</p>':'');
}
function tableHTML(){
  const d=tool.dataset;
  if(tool.tab==='stats')return '<div class="table-scroll"><table><thead><tr><th>列名</th><th>数值</th><th>缺失</th><th>非数值</th><th>均值</th><th>中位数</th><th>样本标准差</th></tr></thead><tbody>'+d.headers.map((h,i)=>{const s=d.summaries[i];return '<tr><th>'+esc(h)+'</th><td>'+s.numericCount+'</td><td>'+s.emptyCount+'</td><td>'+s.nonNumericCount+'</td><td>'+fmt(s.mean)+'</td><td>'+fmt(s.median)+'</td><td>'+fmt(s.sampleStdDev)+'</td></tr>';}).join('')+'</tbody></table></div><p class="small">均值与样本标准差只使用有效数值；样本标准差使用 n−1，少于 2 个数值时不计算。</p>';
  return '<div class="table-scroll"><table><thead><tr>'+d.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+d.rows.slice(0,12).map(r=>'<tr>'+r.map(v=>'<td'+(!v.trim()?' class="missing-value"':'')+'>'+(!v.trim()?'—':esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="small">共 '+d.rows.length+' 行、'+d.headers.length+' 列'+(d.rows.length>12?'，预览前 12 行':'')+'。保留原值，空值不视为 0。</p>';
}
export function analysisPage(){
  const pair=analyzePair(tool.dataset,tool.x,tool.y),m=pair.model;
  return '<div class="page analysis-page">'+crumb([['实验中心','#/experiments'],['数据分析']])+'<div class="analysis-heading">'+title('数据分析','整理数据、查看分布，并检验变量之间的关系。')+'<div class="analysis-art validation-art" aria-hidden="true">'+disciplineArt('data', 'validation')+'</div></div><div class="analysis-workbench"><section class="analysis-data"><div class="button-row"><label class="button primary">'+icon('upload')+'导入 CSV<input id="analysis-file" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" class="sr-only"></label>'+button('analysis-sample','使用示例')+button('analysis-export','导出数据')+'</div><div class="analysis-options"><label><input id="analysis-header" type="checkbox" '+(tool.header?'checked':'')+'> 首行为列名</label><label>分隔符 <select id="analysis-delimiter"><option value="auto" '+(tool.delimiter==='auto'?'selected':'')+'>自动识别</option><option value="," '+(tool.delimiter===','?'selected':'')+'>逗号</option><option value="tab" '+(tool.delimiter==='\t'?'selected':'')+'>制表符</option></select></label></div>'+(tool.error?'<p class="notice amber" role="alert">'+esc(tool.error)+' 当前仍展示上次成功读取的数据。</p>':'')+'<p class="small">'+esc(tool.dataset.name)+' · 支持 UTF-8 CSV / TSV，最多 2 MB、10,000 行。文件不上传，分析记录仅保存摘要。</p>'+pills([['preview','数据预览'],['stats','描述统计']],tool.tab,'analysis-tab')+tableHTML()+'<div class="data-quality"><div><small>完整配对</small><strong>'+pair.valid+' / '+tool.dataset.rows.length+'</strong></div><div><small>排除的不完整行</small><strong>'+pair.excluded+'</strong></div><p>关系分析仅使用 X 与 Y 都为有效数值的行。</p></div></section><section class="analysis-relation"><h2>关系分析</h2><div class="analysis-columns"><label>X 列（自变量）'+selectColumn('analysis-x',tool.x)+'</label><label>Y 列（因变量）'+selectColumn('analysis-y',tool.y)+'</label></div>'+scatter(pair)+(pair.error?'<p class="notice amber">'+esc(pair.error)+'</p>':'')+'<div class="analysis-results"><div><small>决定系数 R²</small><strong>'+fmt(m?.rSquared)+'</strong></div><div><small>回归方程</small><strong class="mono">'+(m?'y = '+fmt(m.slope)+'x '+(m.intercept<0?'− ':'+ ')+fmt(Math.abs(m.intercept)):'—')+'</strong></div></div><p class="small">采用含截距的一元最小二乘回归。相关关系不能单独证明因果；模型不应直接外推到样本范围之外。'+(m&&m.rSquared===null?' Y 值恒定，R² 未定义。':'')+'</p><div class="button-row">'+button('analysis-save','保存分析记录','secondary',!m?'disabled':'')+button('analysis-report','导出报告','primary',!m?'disabled':'')+'</div></section></div><section class="analysis-related"><h3>相关知识</h3><div>'+[['math-probability','均值与方差'],['data-regression','回归与预测'],['data-quality','数据定义与质量']].map(([id,label])=>{const c=courses.find(c=>c.id===id)||courses.find(c=>c.title.includes(label.slice(0,2)));return c?link(learnHref(c.id),icon('book')+'<span>'+esc(c.title)+'</span>'+icon('arrow')):'';}).join('')+'</div></section></div>';
}
function parseCurrent(){
  try{const d=prepareDataset(tool.text,{header:tool.header,delimiter:tool.delimiter,name:tool.name});tool.dataset=d;tool.error='';const nums=d.summaries.map((s,i)=>[s.numericCount,i]).filter(item=>item[0]>0);tool.x=nums[0]?.[1]||0;tool.y=nums.find(x=>x[1]!==tool.x)?.[1]??0;}
  catch(error){tool.error=error.message;}
}
function reportText(pair){
  return '# 数据分析记录\n\n数据：'+tool.dataset.name+'\n\n行数：'+tool.dataset.rows.length+'；完整数值配对：'+pair.valid+'；排除：'+pair.excluded+'\n\nX（第 '+(tool.x+1)+' 列）：'+tool.dataset.headers[tool.x]+'\n\nY（第 '+(tool.y+1)+' 列）：'+tool.dataset.headers[tool.y]+'\n\ny = '+fmt(pair.model.slope)+'x + ('+fmt(pair.model.intercept)+')\n\nR²：'+fmt(pair.model.rSquared)+'\n\n方法：含截距的一元最小二乘回归。空值及非数值配对被排除；未修改原数据。相关不等于因果，外推须另行验证。\n\n生成时间：'+new Date().toISOString()+'\n';
}
export function handleToolsAction(action,el,render){
  const value=el.dataset.value;
  if(action==='search-type'){view.searchType=value;render();return true;}
  if(!action.startsWith('analysis-'))return false;
  if(action==='analysis-sample'){tool.loadTicket++;Object.assign(tool,{text:sampleCSV,name:'学习时长示例',header:true,delimiter:'auto',dataset:prepareDataset(sampleCSV,{name:'学习时长示例'}),x:1,y:2,error:''});render();}
  if(action==='analysis-tab'){tool.tab=value;render();}
  if(action==='analysis-export'){notify(downloadText('数据.csv',csvExport([tool.dataset.headers,...tool.dataset.rows],{bom:true}),'text/csv')?'数据已导出':'下载失败，请稍后重试');}
  if(action==='analysis-report'||action==='analysis-save'){
    const pair=analyzePair(tool.dataset,tool.x,tool.y);if(!pair.model){notify(pair.error);return true;}
    const summary=reportText(pair);
    if(action==='analysis-report')notify(downloadText('数据分析报告.md',summary,'text/markdown')?'分析报告已导出':'下载失败，请稍后重试');
    else {state.analysisRecords.push({id:'analysis-'+(globalThis.crypto?.randomUUID?.()||Date.now()),title:tool.dataset.headers[tool.x]+' 与 '+tool.dataset.headers[tool.y],at:new Date().toISOString(),sourceName:tool.dataset.name,rowCount:tool.dataset.rows.length,xColumn:tool.dataset.headers[tool.x],yColumn:tool.dataset.headers[tool.y],summary,parameters:{xIndex:tool.x,yIndex:tool.y,valid:pair.valid,excluded:pair.excluded,slope:pair.model.slope,intercept:pair.model.intercept,rSquared:pair.model.rSquared}});notify(saveState(state)?'分析摘要已保存到我的作品':'保存失败，请导出报告保留结果');}
  }
  return true;
}
export function handleToolsChange(event,render){
  const el=event.target;
  if(!el.id?.startsWith('analysis-'))return false;
  if(el.id==='analysis-file'){
    const file=el.files?.[0];if(!file)return true;
    const ticket=++tool.loadTicket;
    if(file.size>2*1024*1024){tool.error='文件超过 2 MB，请先筛选需要的数据。';render();return true;}
    file.text().then(text=>{if(ticket!==tool.loadTicket)return;tool.text=text;tool.name=file.name;parseCurrent();if(location.hash.startsWith('#/analysis'))render();}).catch(()=>{if(ticket!==tool.loadTicket)return;tool.error='无法读取文件，请重新选择 UTF-8 CSV。';if(location.hash.startsWith('#/analysis'))render();});
    return true;
  }
  if(el.id==='analysis-header'){tool.header=el.checked;parseCurrent();}
  if(el.id==='analysis-delimiter'){tool.delimiter=el.value==='tab'?'\t':el.value;parseCurrent();}
  if(el.id==='analysis-x')tool.x=Number(el.value);
  if(el.id==='analysis-y')tool.y=Number(el.value);
  render();return true;
}
