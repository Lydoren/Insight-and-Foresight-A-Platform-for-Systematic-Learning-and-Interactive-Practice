import {projects,state,view,esc,link,icon,button,crumb,nodeBy,learnHref,getSubject,saveState,notify,downloadText,missing} from '../core/context.js';
import {projectCheckGuides} from '../content/project-checks.js';
import {projectArt} from '../components/project-art.js';
import {workflowStages,projectBriefs,workflowValue,noteKey,evaluateProject,projectRecordText} from '../tools/project-workflow.js';

function field(record,key,label,placeholder=''){
 return '<label class="pw-field"><span>'+esc(label)+'</span><textarea data-project-field="'+key+'" maxlength="12000" placeholder="'+esc(placeholder)+'">'+esc(workflowValue(record,key))+'</textarea></label>';
}
function checkReference(example) {
 if (!example) return '';
 return '<details class="pw-example"><summary>参考条件与判读</summary><dl>'
  + [['条件', example.conditions], ['预期', example.expected], ['判读', example.interpretation]]
   .map(([label, value]) => '<dt>'+label+'</dt><dd>'+esc(value)+'</dd>').join('')
  + '</dl></details>';
}

function checks(record, rows, guide) {
 const descriptions = [
  ['case', '输入与条件', '记录具体输入和边界条件'],
  ['expected', '预期结果', '在执行前写出期望'],
  ['actual', '实际结果', '记录实际观察或计算，附复核依据'],
 ];
 const verdicts = [['pending', '待检查'], ['pass', '符合预期'], ['fail', '需要修正']];
 const sections = rows.map((row, index) => {
  const example = guide?.cases[index];
  const title = '检查 '+(index+1)+(example ? ' · '+esc(example.title) : '');
  const fields = descriptions.map(([key, label, placeholder]) =>
   field(record, 'test-'+index+'-'+key, label, placeholder)).join('');
  const options = verdicts.map(([value, label]) =>
   '<option value="'+value+'"'+(row.verdict===value?' selected':'')+'>'+label+'</option>').join('');
  return '<section class="pw-check-row"><h3>'+title+'</h3>'+checkReference(example)+fields
   + '<label class="pw-verdict"><span>自查结论</span><select data-project-field="test-'+index
   + '-verdict"><option value="">未填写</option>'+options+'</select></label></section>';
 }).join('');
 const validationLink = guide?.validationSubject
  ? '<p>'+link('#/validate/'+guide.validationSubject, '到验证工作台练习 '+icon('arrow'))+'</p>'
  : '';
 return '<p class="pw-check-intro">选一项适合你的作品的检查，先写预期再执行。可以使用参考情境，或替换成自己的输入。</p>'
  + validationLink+'<div class="pw-checks">'+sections+'</div>';
}

export function renderProjectWorkbook(id,{surveyTable,surveyStats}){
 const project=projects.find(p=>p.id===id);if(!project)return missing();
 const record=state.projects[id]||{step:0,notes:{},strategy:'keep'},step=Math.max(0,Math.min(record.step||0,4)),stage=workflowStages[step],brief=projectBriefs[id],status=evaluateProject(record);
 const related=project.concepts.map(nodeBy).filter(Boolean),subject=getSubject(project.subject)||getSubject(related[0]?.subject)||getSubject('math');
 const style='--learning-accent:'+subject.visual.accent+';--learning-soft:'+subject.visual.soft;
 const old=Object.entries(record.notes||{}).filter(([key,value])=>/^\d+$/.test(key)&&value?.trim());
 let material='';
 if(id==='survey'){
  const stats=surveyStats(record);
  material='<details class="pw-material" '+(step===2?'open':'')+'><summary>查看教学数据与处理</summary><p>原创教学示例，共6条，不代表真实调查。</p>'+surveyTable(record)+'<div class="radio-row">'+[['keep','保留缺失'],['drop','排除缺失记录'],['fill','补充核实值']].map(([value,label])=>'<label><input type="radio" name="strategy" value="'+value+'" '+((record.strategy||'keep')===value?'checked':'')+'>'+label+'</label>').join('')+'</div>'+(record.strategy==='fill'?'<label>补充时长（0—168小时）<input id="survey-fill" type="number" min="0" max="168" step="0.1" value="'+esc(record.fill??'')+'"></label>':'')+'<p class="pw-data-result">有效 '+stats.valid+' 条 · 平均 '+stats.mean.toFixed(2)+' 小时/周</p>'+button('export-survey',icon('download')+'导出 CSV','secondary')+'</details>';
 }
 const fields=stage.fields.map(([key,label],index)=>field(record,key,label,step===0?(index===0?brief.deliverable:brief.materials):step===1?(index===0?project.steps[1]:'写出可手算或独立复现的比较方案'):step===2?(index===0?project.steps[2]:'可填写文件名、作品地址或具体结果；平台不会上传文件'):index===0?'说明由哪些结果支持你的结论':'说明适用范围、未解决问题与下一步')).join('');
 return '<div class="page wide projects-v4 project-workbook-v4 pw-workspace" data-project-workbook="'+id+'" style="'+style+'">'+crumb([['项目实践','#/projects'],[project.title]])+'<header class="pw-heading"><div><h1>'+esc(project.title)+'</h1><p>'+esc(brief.deliverable)+'</p></div><span class="pw-save-status" role="status">'+(record.updated?'已保存 '+esc(new Date(record.updated).toLocaleString('zh-CN')):'尚未保存')+'</span></header><div class="pw-layout"><div class="pw-main"><nav class="pw-stages" aria-label="实践步骤">'+workflowStages.map((s,i)=>button('project-step','<span>'+(status.stages[i].complete?icon('check'):i+1)+'</span>'+s.title,i===step?'active':'','data-id="'+id+'" data-value="'+i+'"'+(i===step?' aria-current="step"':''))).join('')+'</nav><article class="pw-editor"><header><h2 tabindex="-1">'+stage.title+'</h2><p>'+esc(project.steps[step])+'</p></header>'+material+(step===3?checks(record,status.rows,projectCheckGuides[id]):'<div class="pw-fields">'+fields+'</div>')+(step===4?'<div class="pw-finish-note">'+(status.complete?'记录已齐全，可完成工作簿':'仍需完善：'+status.missing.join('、'))+'。完成表示记录流程齐全，不代表作品已通过专业审查。</div>':'')+'</article>'+(old.length?'<details class="pw-legacy"><summary>原阶段记录 · '+old.length+' 项</summary>'+old.map(([key,value])=>'<section><h3>'+esc(project.steps[Number(key)]||'原记录')+'</h3><p>'+esc(value)+'</p></section>').join('')+'</details>':'')+'</div><aside class="pw-guide"><div class="pw-art">'+projectArt(id)+'</div><section><h2>交付与验收</h2><ul>'+brief.criteria.map(item=>'<li>'+icon('check')+'<span>'+esc(item)+'</span></li>').join('')+'</ul></section><details class="pw-materials"><summary>项目材料</summary><p>'+esc(brief.materials)+'</p></details><details class="pw-example"><summary>独立检查示例</summary><dl>'+brief.example.map((value,index)=>'<dt>'+['条件','预期','复核方式'][index]+'</dt><dd>'+esc(value)+'</dd>').join('')+'</dl></details><section><h2>完成清单 <span data-project-count>'+status.count+'/5</span></h2><ul class="pw-completion">'+status.stages.map(s=>'<li data-project-stage="'+s.id+'" class="'+(s.complete?'done':'')+'">'+(s.complete?icon('check'):'<span class="pw-empty-check"></span>')+'<span>'+s.title+'</span></li>').join('')+'</ul></section><details class="pw-resources"><summary>相关课程与知识</summary>'+related.slice(0,4).map(n=>link(learnHref(n.courseId,n.chapterId),esc(n.label)+icon('arrow'))).join('')+'</details></aside></div><footer class="pw-actionbar"><div>'+button('project-step','<span class="pw-back-arrow">'+icon('arrow')+'</span>'+'上一步','secondary','data-id="'+id+'" data-value="'+Math.max(0,step-1)+'"'+(step===0?' disabled':''))+'</div><div>'+button('save-project',icon('save')+'保存草稿','secondary','data-id="'+id+'"')+(step<4?button('project-step','下一步 '+icon('arrow'),'primary','data-id="'+id+'" data-value="'+(step+1)+'"'):button('finish-project',record.complete&&status.complete?'工作簿已完成':'完成工作簿','primary','data-id="'+id+'"'))+button('export-report',icon('download')+'导出报告','secondary','data-id="'+id+'"')+'</div></footer></div>';
}
export function saveProject(id){
 const record=state.projects[id]||{step:0,strategy:'keep',notes:{}};record.notes||={};
 for(const input of document.querySelectorAll('[data-project-field]'))record.notes[noteKey(input.dataset.projectField)]=input.value;
 const fill=document.querySelector('#survey-fill');if(fill)record.fill=fill.value;
 record.updated=new Date().toISOString();state.projects[id]=record;return record;
}
function saveFeedback(record){const ok=saveState(state);const label=document.querySelector('.pw-save-status');if(label)label.textContent=ok?'已保存 '+new Date(record.updated).toLocaleTimeString('zh-CN'):'保存失败，请导出报告备份';return ok;}
function updateChecklist(record){const status=evaluateProject(record);const finish=document.querySelector('[data-action="finish-project"]');if(finish)finish.textContent=record.complete&&status.complete?'工作簿已完成':'完成工作簿';const message=document.querySelector('.pw-finish-note');if(message)message.textContent=(status.complete?'记录已齐全，可完成工作簿':'仍需完善：'+status.missing.join('、'))+'。完成表示记录流程齐全，不代表作品已通过专业审查。';const counter=document.querySelector('[data-project-count]');if(counter)counter.textContent=status.count+'/5';for(const s of status.stages){const item=document.querySelector('[data-project-stage="'+s.id+'"]');if(item){item.classList.toggle('done',s.complete);item.innerHTML=(s.complete?icon('check'):'<span class="pw-empty-check"></span>')+'<span>'+s.title+'</span>';}}}
export function handleProjectInput(event){
 if(!event.target.matches?.('[data-project-field],#survey-fill,input[name="strategy"]'))return false;
 const id=document.querySelector('[data-project-workbook]')?.dataset.projectWorkbook;if(!id)return false;
 const record=saveProject(id);if(event.target.name==='strategy')record.strategy=event.target.value;record.complete=false;saveFeedback(record);updateChecklist(record);return true;
}
export function handleProjectAction(action,el,render){
 if(action==='project-status'){view.projectStatus=el.dataset.value;render();return true;}
 if(!['project-step','save-project','finish-project','export-report'].includes(action))return false;
 const id=el.dataset.id,project=projects.find(p=>p.id===id);if(!project)return true;
 const record=saveProject(id);
 if(action==='export-report'){exportReport(id);return true;}
 if(action==='project-step'){
  const next=Number(el.dataset.value);if(!Number.isInteger(next)||next<0||next>=workflowStages.length)return true;
  if(id==='survey'&&record.strategy==='fill'&&(record.fill===''||record.fill==null||!Number.isFinite(Number(record.fill))||Number(record.fill)<0||Number(record.fill)>168)){notify('请填写 0—168 小时之间的已核实数值，或更换处理方式');return true;}
  record.step=next;
 }
 if(action==='finish-project'){const result=evaluateProject(record);if(!result.complete){notify('还需完善：'+result.missing.join('、'));return true;}record.complete=true;}
 const ok=saveFeedback(record);if(action==='save-project'){notify(ok?'项目草稿已保存':'保存失败，请导出报告备份');return true;}
 render();if(!ok)notify('保存失败，请导出报告备份');else if(action==='finish-project')notify('工作簿记录流程已完成');
 document.querySelector('.pw-editor h2')?.focus?.();return true;
}
export function exportReport(id){const p=projects.find(p=>p.id===id);if(!p)return;const r=saveProject(id);saveFeedback(r);notify(downloadText(p.title+'-实践报告.md',projectRecordText(p,r),'text/markdown')?'实践报告已导出':'当前浏览器无法导出');}
