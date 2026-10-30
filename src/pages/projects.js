import {
  projects, downloadText, icon, esc, link, state, view, courseBy, nodeBy, learnHref,
  button, title, pills, crumb, persist, missing, subjectList, getSubject,
} from '../core/context.js';
import { workspaceHero } from '../components/workspace-hero.js';
import { projectArt } from '../components/project-art.js';

function projectSubjectIds(project) {
  if (getSubject(project.subject)) return [project.subject];
  const related = new Set((project.concepts || []).map(nodeBy).filter(Boolean).map((node) => node.subject));
  return subjectList.filter((subject) => related.has(subject.id)).map((subject) => subject.id);
}
function projectSubjectLabel(project) {
  return projectSubjectIds(project).map((id) => getSubject(id).title).join(' × ') || '跨学科实践';
}
function projectTheme(project, preferredSubject) {
  const subjectIds = projectSubjectIds(project);
  const visual = getSubject(subjectIds.includes(preferredSubject) ? preferredSubject : subjectIds[0])?.visual;
  return 'style="--learning-accent:' + esc(visual?.accent || '#59705a')
    + ';--learning-soft:' + esc(visual?.soft || '#e7ede1') + '"';
}
const projectIntroductions = {
  all: '从具体问题出发，记录方案、验证过程与结果，让所学成为可以检查的作品。',
  math: '用数量、比例与模型理解问题，以计算和验证支持自己的判断。',
  cs: '从需求到实现，练习清晰的交互、可核对的计算与独立测试。',
  physics: '从运动与测量出发，说明模型假设，核对计算、误差和适用条件。',
  data: '明确比较口径，检查预测误差，用数据与不确定性表达有边界的结论。',
};

function projectRecordLabel(project) {
  const record = state.projects[project.id];
  if (record?.complete) return '<span class="project-card-status is-complete">工作簿已完成</span>';
  const noted = Object.values(record?.notes || {}).filter(note => typeof note === 'string' && note.trim()).length;
  return noted ? '<span class="project-card-status">已记录 ' + noted + ' 个阶段</span>' : '';
}

export function projectCatalog() {
  const selected = view.projectSubject === 'all' || getSubject(view.projectSubject) ? view.projectSubject : 'all';
  const list = projects.filter((project) => selected === 'all' || projectSubjectIds(project).includes(selected));
  if (selected === 'cs') {
    const order = ['learning-web','dashboard','image-tool','schedule','survey'];
    list.sort((a,b) => order.indexOf(a.id) - order.indexOf(b.id));
  }
  const theme = getSubject(selected)?.visual || getSubject('math').visual;
  const cards = list.map((project) => '<article class="project-card-v4" ' + projectTheme(project, selected)
    + '><a class="project-card-link" href="#/project/' + esc(project.id) + '"><div class="project-card-art">'
    + projectArt(project.id) + '</div><div class="project-card-copy"><div class="project-card-overline"><span class="project-card-subject">'
    + icon(getSubject(projectSubjectIds(project)[0])?.visual.icon || 'cube') + esc(projectSubjectLabel(project)) + '</span>'
    + projectRecordLabel(project) + '</div><h2>' + esc(project.title) + '</h2><p class="project-card-summary">' + esc(project.summary)
    + '</p><div class="project-card-tags">' + project.tags.map((tag) => '<span>' + esc(tag) + '</span>').join('') + '</div>'
    + '<div class="project-card-footer"><span class="project-card-duration">' + icon('clock') + esc(project.duration) + '</span>'
    + '<span class="project-card-open">' + (state.projects[project.id] ? '继续项目' : '查看项目') + icon('arrow') + '</span></div></div></a></article>').join('');
  return '<div class="page projects-v4 project-catalog-v4" style="--learning-accent:' + theme.accent + ';--learning-soft:' + theme.soft + '">'
    + workspaceHero({ title:'项目实践', description:'把理解变成一件可以检查的作品。', subject:selected, kicker:'从问题出发 · 在实践中验证', actions:'<span class="project-hero-note">' + esc(projectIntroductions[selected]) + '</span>' })
    + '<div class="project-toolbar-v4">' + pills([['all', '全部项目'], ...subjectList.map((subject) => [subject.id, subject.title])], selected, 'project-subject')
    + '<p class="project-result-count" role="status">' + (selected === 'all' ? '四个学习系列' : esc(getSubject(selected).title)) + ' · ' + list.length + ' 个项目</p></div>'
    + (list.length ? '<div class="project-grid-v4' + (list.length === 2 ? ' is-pair' : '') + '">' + cards + '</div>' : '<div class="panel empty"><h2>当前学科还没有项目</h2><p>可以选择其他学科，继续探索。</p></div>')
    + '<p class="project-workbook-note">记录方案、验证过程与结果。工作簿保存学习记录，作品由你在实践中完成。</p></div>';
}

const projectStageLabels = {
  survey:['理解数据','整理数据','分析与作图','解释结果','保存作品'],
  'image-tool':['确认尺寸','计算比例','实现工具','检查边界','迁移验证'],
  schedule:['定义任务','检查约束','比较组合','扰动检验','处理依赖'],
  dashboard:['明确口径','手工核对','联动界面','边界测试','独立复查'],
  model:['记录单位','核对原始值','拟合关系','独立验证','检验范围'],
  'learning-web':['核对答案','组织页面','实现反馈','键盘检查','扩展题型'],
  'p-motion-record':['核对单位','计算速度','比较图像','检验偏差','解释反向'],
  'p-measurement-design':['设定参数','理想验算','纳入仪表','比较偏差','说明限制'],
  'd-experiment-comparison':['定义指标','核对分组','比较波动','解释边界','迁移检验'],
  'd-prediction-audit':['审查时序','计算基线','评价误差','检查变化','交付复查'],
};

export const surveyRows=[['S001',5,'自主学习',4],['S002',8,'课堂学习',5],['S003',3,'混合学习',3],['S004',null,'自主学习',4],['S005',6,'混合学习',2],['S006',4,'课堂学习',4]];
export function surveyData(p){return surveyRows.filter(r=>p.strategy!=='drop'||r[1]!==null).map(r=>r[1]===null&&p.strategy==='fill'&&Number.isFinite(Number(p.fill))&&p.fill!==''?[r[0],Number(p.fill),r[2],r[3]]:[...r]);}
export function surveyStats(p){const rows=surveyData(p),valid=rows.filter(r=>r[1]!==null);return {rows,valid:valid.length,mean:valid.length?valid.reduce((s,r)=>s+r[1],0)/valid.length:0,missing:rows.filter(r=>r[1]===null).length};}
export function surveyTable(p){return '<div class="table-scroll"><table><thead><tr><th>编号</th><th>学习时长（小时/周）</th><th>学习方式</th><th>满意度（1—5）</th></tr></thead><tbody>'+surveyData(p).map(r=>'<tr>'+r.map(v=>'<td'+(v===null?' class="missing"':'')+'>'+esc(v===null?'—':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
export function projectDetail(id){const project=projects.find(p=>p.id===id);if(!project)return missing();const record=state.projects[id]||{step:0,strategy:'keep',notes:{}};const isSurvey=id==='survey';const stages=isSurvey?['理解数据','整理数据','分析与作图','解释结果','保存作品']:project.steps;let step=Math.min(record.step||0,stages.length-1);const related=project.concepts.map(nodeBy).filter(Boolean),stats=surveyStats(record);
let content='';
if(isSurvey){
content='<div class="section-head" style="margin-top:0"><h3>数据预览</h3>'+button('export-survey',icon('download')+'导出 CSV','secondary')+'</div><p class="small">原创示例数据，用于练习统计口径与缺失值处理，不代表真实调查。</p>'+surveyTable(record);
if(step===0)content+='<div class="project-task"><h3>当前任务：理解数据</h3><p>这份示例含数值与类别字段。观察缺失值的位置，并明确：六条示例记录不能代表所有学习者。</p><label for="project-note">你希望从数据中了解什么？</label><textarea id="project-note">'+esc(record.notes?.[step]||'')+'</textarea></div>';
if(step===1)content+='<div class="project-task"><h3>当前任务：检查缺失值</h3><p>处理方式会改变统计使用的记录。请给出判断依据。</p><div class="radio-row">'+[['keep','保留并标记'],['drop','排除该条记录'],['fill','补充已核实的数值']].map(([v,t])=>'<label><input type="radio" name="strategy" value="'+v+'" '+((record.strategy||'keep')===v?'checked':'')+'>'+t+'</label>').join('')+'</div>'+(record.strategy==='fill'?'<label>已核实的学习时长 <input id="survey-fill" type="number" min="0" max="168" step="0.1" value="'+esc(record.fill??'')+'" placeholder="0—168"></label><p class="small">这里只演示补充录入；实际使用时应核实来源，不能为得到某个结论随意填值。</p>':'')+'<label for="project-note">判断依据</label><textarea id="project-note">'+esc(record.notes?.[step]||'')+'</textarea></div>';
if(step===2)content+='<div class="project-task"><h3>描述统计</h3><div class="two-col"><div><small>参与均值计算的有效记录</small><h2>'+stats.valid+' 条</h2><small>未参与计算的缺失值 '+stats.missing+' 条</small></div><div><small>平均学习时长</small><h2>'+stats.mean.toFixed(2)+' <small>小时 / 周</small></h2><small>均值分母为有效记录数</small></div></div>'+stats.rows.map(r=>'<div style="display:flex;align-items:center;gap:12px;margin:8px 0;font-size:13px"><span>'+r[0]+'</span><div style="width:'+(r[1]===null?0:Math.min(r[1]/Math.max(...stats.rows.map(x=>x[1]||0),1)*75,75))+'%;height:18px;background:#789e83;border-radius:3px"></div><span>'+(r[1]===null?'缺失':r[1])+'</span></div>').join('')+'<label for="project-note">你观察到了什么？</label><textarea id="project-note">'+esc(record.notes?.[step]||'')+'</textarea></div>';
if(step===3)content+='<div class="project-task"><h3>解释结果与局限</h3><p>区分对这份数据的描述与对更大人群的推断。说明缺失值如何处理、样本为什么不能直接推广。</p><textarea id="project-note" placeholder="写出结论、依据及局限…">'+esc(record.notes?.[step]||'')+'</textarea></div>';
if(step===4)content+='<div class="project-task"><h3>保存你的分析报告</h3><p>报告包括数据口径、处理选择、统计结果以及你的解释，可继续修改。</p>'+button('export-report',icon('download')+'导出 Markdown 报告','primary','data-id="survey"')+'</div>';
}else{
content='<div class="notice">结合相关课程开展实验、整理数据或制作作品，在这里记录方案、关键步骤、验证结果和作品位置。</div><div class="project-task"><h3>本阶段记录</h3><p>写下操作过程、遇到的困难、验证方式和改进计划。</p><textarea id="project-note" style="min-height:260px" placeholder="记录你的方案、关键步骤、结果或作品链接…">'+esc(record.notes?.[step]||'')+'</textarea></div><div class="button-row" style="margin-top:20px">'+button('export-report',icon('download')+'导出项目记录','secondary','data-id="'+id+'"')+'</div>';
}
const labels = projectStageLabels[id] || stages;
const relatedCourses = related.filter((node, index) => related.findIndex(other => other.courseId === node.courseId) === index).slice(0,3);
const stageButtons = stages.map((stage,index) => button('project-step', '<span class="step-dot">' + (index + 1) + '</span><span>' + esc(labels[index]) + '</span>', index === step ? 'active' : '', 'data-value="' + index + '" data-id="' + id + '" title="' + esc(project.steps[index]) + '"' + (index === step ? ' aria-current="step"' : ''))).join('');
const stageOutline = stages.map((stage,index) => '<li class="' + (index === step ? 'active' : '') + '">' + button('project-step', '<span class="step-dot">' + (index + 1) + '</span><span><strong>' + esc(labels[index]) + '</strong><small>' + esc(project.steps[index]) + '</small></span>', '', 'data-value="' + index + '" data-id="' + id + '"' + (index === step ? ' aria-current="step"' : '')) + '</li>').join('');
const nextAction = step < stages.length - 1 ? button('project-step', '下一步 ' + icon('arrow'), 'primary', 'data-value="' + (step + 1) + '" data-id="' + id + '"') : button('finish-project', record.complete ? '工作簿已完成' : '完成工作簿', 'primary', 'data-id="' + id + '"');
return '<div class="page wide projects-v4 project-workbook-v4" ' + projectTheme(project) + '>'
  + crumb([['项目实践','#/projects'],[project.title]])
  + '<header class="project-workbook-hero"><div class="project-workbook-heading"><span class="project-workbook-eyebrow">从问题出发 · 记录与验证</span><h1>' + esc(project.title) + '</h1><p>' + esc(project.summary) + '</p><div class="project-workbook-meta"><span class="project-workbook-subject">' + esc(projectSubjectLabel(project)) + '</span><span>' + icon('clock') + esc(project.duration) + '</span></div></div><div class="project-workbook-art">' + projectArt(project.id) + '</div></header>'
  + '<nav class="project-stages" aria-label="项目阶段">' + stageButtons + '</nav>'
  + '<div class="project-layout"><aside class="panel project-outline"><h2>项目步骤</h2><ol class="stages-list">' + stageOutline + '</ol></aside>'
  + '<article class="panel project-workbook-main"><header class="project-task-heading"><span>第 ' + (step + 1) + ' / ' + stages.length + ' 阶段</span><h2>' + esc(labels[step]) + '</h2><p>' + esc(project.steps[step]) + '</p></header>'
  + content + '<footer class="project-workbook-actions"><span>输入时自动保存，可继续修改</span><div class="button-row">' + button('save-project', '保存进度', 'secondary', 'data-id="' + id + '"') + nextAction + '</div></footer></article>'
  + '<aside class="panel project-help"><div class="project-help-heading"><h2>相关知识</h2>' + link('#/map', '知识图谱 ' + icon('arrow')) + '</div><div class="project-help-links">'
  + related.map(node => link('#/map/node/' + node.id, icon('graph') + '<span>' + esc(node.label) + '<small>' + esc(courseBy(node.courseId)?.title || '') + '</small></span>', 'concept-link')).join('') + '</div>'
  + '<section class="project-related-courses"><h2>复习相关课程</h2>' + relatedCourses.map(node => link(learnHref(node.courseId,node.chapterId), icon('book') + '<span>' + esc(courseBy(node.courseId)?.title || '') + '<small>' + esc(node.label) + '</small></span>', 'concept-link')).join('') + '</section>'
  + '<section class="project-record-summary"><h2>工作簿记录</h2><p>' + (record.complete ? '工作簿已标记完成' : stages.length + ' 个阶段 · 可随时继续') + '</p><small>保存方案、验证依据与作品位置；记录可以继续完善。</small></section></aside></div></div>';
}

export function saveProject(id){const r=state.projects[id]||{step:0,strategy:'keep',notes:{}};r.notes||={};const note=document.querySelector('#project-note');if(note)r.notes[r.step||0]=note.value;const fill=document.querySelector('#survey-fill');if(fill)r.fill=fill.value;r.updated=new Date().toISOString();state.projects[id]=r;return r;}
export function exportReport(id){const p=projects.find(p=>p.id===id),r=saveProject(id);if(!p)return;const steps=id==='survey'?['理解数据','整理数据','分析与作图','解释结果','保存作品']:p.steps;let text='# '+p.title+'\n\n知微见远 · 项目实践记录\n\n'+p.summary+'\n\n';if(id==='survey'){const st=surveyStats(r);text+='## 数据与处理\n\n原创教学示例，共 '+st.rows.length+' 条记录。\n\n处理方式：'+({keep:'保留并标记',drop:'排除缺失记录',fill:'补充已核实的数值'}[r.strategy||'keep'])+'。\n\n有效学习时长记录：'+st.valid+'；均值：'+st.mean.toFixed(2)+' 小时/周。\n\n该结果仅描述示例记录，不能推断更大人群。\n\n';}text+=steps.map((s,i)=>'## '+(i+1)+'. '+s+'\n\n'+(r.notes[i]||'尚未记录。')+'\n\n').join('');downloadText(p.title+'-学习记录.md',text,'text/markdown');persist('项目记录已导出');}

