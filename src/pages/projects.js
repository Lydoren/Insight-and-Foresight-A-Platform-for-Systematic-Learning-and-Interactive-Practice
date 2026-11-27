import { renderProjectWorkbook } from './project-workbook.js';
import { evaluateProject } from '../tools/project-workflow.js';
import {
  projects, icon, esc, link, state, view, nodeBy, button, pills, subjectList, getSubject,
} from '../core/context.js';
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
function projectRecordLabel(project) { const r=state.projects[project.id], progress=evaluateProject(r); return '<span class="project-card-status">'+(r?.complete && progress.complete?'记录已完成':progress.count+' / 5 步已记录')+'</span>'; }

export function projectCatalog() {
  const selected = view.projectSubject === 'all' || getSubject(view.projectSubject) ? view.projectSubject : 'all';
  const status=view.projectStatus||'all'; const list = projects.filter((project) => (selected === 'all' || projectSubjectIds(project).includes(selected)) && (status==='all' || (status==='done' ? state.projects[project.id]?.complete && evaluateProject(state.projects[project.id]).complete : state.projects[project.id] && !(state.projects[project.id]?.complete && evaluateProject(state.projects[project.id]).complete))));
  const recent=projects.filter(p=>state.projects[p.id]?.updated).sort((a,b)=>String(state.projects[b.id].updated).localeCompare(String(state.projects[a.id].updated)))[0];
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
    + '</p><div class="project-progress-track"><span style="width:'+evaluateProject(state.projects[project.id]).count*20+'%"></span></div>'
    + '<div class="project-card-footer"><span class="project-card-duration">' + icon('clock') + esc(project.duration) + '</span>'
    + '<span class="project-card-open">' + (state.projects[project.id] ? '继续项目' : '查看项目') + icon('arrow') + '</span></div></div></a></article>').join('');
  return '<div class="page projects-v4 project-catalog-v4" style="--learning-accent:' + theme.accent + ';--learning-soft:' + theme.soft + '">'
    + '<header class="project-catalog-hero"><div><h1>项目实践</h1><p>完成一件有依据的作品。</p>'+ (recent?link('#/project/'+recent.id,'继续上次项目 '+icon('arrow'),'button primary'):'') + '</div><div class="project-hero-art"><img src="assets/project-hero.webp" alt=""></div></header>'
    + '<div class="project-toolbar-v4">' + pills([['all', '全部项目'], ...subjectList.map((subject) => [subject.id, subject.title])], selected, 'project-subject')
    + pills([['all','全部状态'],['progress','进行中'],['done','已完成']],status,'project-status') + '<p class="project-result-count" role="status">' + (selected === 'all' ? '四个学习系列' : esc(getSubject(selected).title)) + ' · ' + list.length + ' 个项目</p></div>'
    + (list.length ? '<div class="project-grid-v4' + (list.length === 2 ? ' is-pair' : '') + '">' + cards + '</div>' : '<div class="panel empty"><h2>当前筛选下没有项目</h2>'+button('project-status','查看全部状态','secondary','data-value="all"')+'</div>')
    + '<p class="project-workbook-note">记录方案、验证过程与结果。工作簿保存学习记录，作品由你在实践中完成。</p></div>';
}

export const surveyRows=[['S001',5,'自主学习',4],['S002',8,'课堂学习',5],['S003',3,'混合学习',3],['S004',null,'自主学习',4],['S005',6,'混合学习',2],['S006',4,'课堂学习',4]];
export function surveyData(p){return surveyRows.filter(r=>p.strategy!=='drop'||r[1]!==null).map(r=>r[1]===null&&p.strategy==='fill'&&p.fill!=null&&Number.isFinite(Number(p.fill))&&p.fill!==''&&Number(p.fill)>=0&&Number(p.fill)<=168?[r[0],Number(p.fill),r[2],r[3]]:[...r]);}
export function surveyStats(p){const rows=surveyData(p),valid=rows.filter(r=>r[1]!==null);return {rows,valid:valid.length,mean:valid.length?valid.reduce((s,r)=>s+r[1],0)/valid.length:0,missing:rows.filter(r=>r[1]===null).length};}
export function surveyTable(p){return '<div class="table-scroll"><table><thead><tr><th>编号</th><th>学习时长（小时/周）</th><th>学习方式</th><th>满意度（1—5）</th></tr></thead><tbody>'+surveyData(p).map(r=>'<tr>'+r.map(v=>'<td'+(v===null?' class="missing"':'')+'>'+esc(v===null?'—':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
export function projectDetail(id){return renderProjectWorkbook(id,{surveyTable,surveyStats});}
export {saveProject,exportReport,handleProjectAction,handleProjectInput} from './project-workbook.js';
