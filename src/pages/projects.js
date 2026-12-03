import { renderProjectWorkbook } from './project-workbook.js';
import { esc } from '../core/context.js';

export const surveyRows=[['S001',5,'自主学习',4],['S002',8,'课堂学习',5],['S003',3,'混合学习',3],['S004',null,'自主学习',4],['S005',6,'混合学习',2],['S006',4,'课堂学习',4]];
export function surveyData(p){return surveyRows.filter(r=>p.strategy!=='drop'||r[1]!==null).map(r=>r[1]===null&&p.strategy==='fill'&&p.fill!=null&&Number.isFinite(Number(p.fill))&&p.fill!==''&&Number(p.fill)>=0&&Number(p.fill)<=168?[r[0],Number(p.fill),r[2],r[3]]:[...r]);}
export function surveyStats(p){const rows=surveyData(p),valid=rows.filter(r=>r[1]!==null);return {rows,valid:valid.length,mean:valid.length?valid.reduce((s,r)=>s+r[1],0)/valid.length:0,missing:rows.filter(r=>r[1]===null).length};}
export function surveyTable(p){return '<div class="table-scroll"><table><thead><tr><th>编号</th><th>学习时长（小时/周）</th><th>学习方式</th><th>满意度（1—5）</th></tr></thead><tbody>'+surveyData(p).map(r=>'<tr>'+r.map(v=>'<td'+(v===null?' class="missing"':'')+'>'+esc(v===null?'—':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
export function projectDetail(id){return renderProjectWorkbook(id,{surveyTable,surveyStats});}
export {saveProject,exportReport,handleProjectAction,handleProjectInput} from './project-workbook.js';
