import { state, esc, link, icon, missing, saveState, notify, downloadText } from '../core/context.js';
import { getSubject } from '../core/subjects.js';
import { diagnosticCases, diagnosticBy } from '../content/diagnostics.js';
import { checkDiagnostic, diagnosticMarkdown } from '../tools/diagnostics.js';
import { disciplineArt } from '../components/discipline-art.js';
import { trainingArt, trainingNavigation } from '../components/training-navigation.js';
const subjects=['math','cs','physics','data'];
function relatedLinks(subject,item) {
 if(subject!=='cs')return link('#/compare/'+subject,'动手对照方法 '+icon('arrow'))+link('#/validate/'+subject,'检验更多场景 '+icon('arrow'))+link('#/series/'+subject,'本学科课程 '+icon('arrow'));
 if(item.id==='cs-queue')return link('#/experiments/scheduler','推演进程调度 '+icon('arrow'))+link('#/code/service-queue','编程模拟打印队列 '+icon('arrow'))+link('#/computer/systems','操作系统与内存 '+icon('arrow'));
 return link('#/experiments/searchBenchmark','推演查找过程 '+icon('arrow'))+link('#/code/first-sensor-reading','编程定位首条读数 '+icon('arrow'))+link('#/computer/algorithms','数据结构与算法 '+icon('arrow'));
}
function status(item,record){return record?.checked&&checkDiagnostic(item,record).passed?'已核对':record?'草稿':'';}
export function diagnosticPage(subject='cs',id) {
 if(!subjects.includes(subject))return missing();
 const cases=diagnosticCases.filter(c=>c.subject===subject),item=id?diagnosticBy(id):cases[0];
 if(!item||item.subject!==subject)return missing();
 const record=state.diagnostics[item.id]||{},result=checkDiagnostic(item,record),visual=getSubject(subject).visual;
 const feedback=record.checked?`<section class="diagnostic-feedback" id="diagnostic-feedback" role="status"><h3>${result.passed?'原因与数值核对通过':'再检查一下依据'}</h3><p>${result.cause?'原因判断正确。':'原因判断尚不正确。'}${result.numeric?'修正数值正确。':result.valid?'修正数值尚不一致。':'请输入有效的整数或小数。'}开放解释不自动评分。</p><details><summary>查看参考推导</summary><ol>${item.reasoning.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol></details><h4>进一步验证</h4><p>${esc(item.verification)}</p></section>`:'';
 return `<div class="page diagnostic-page" data-diagnostic="${item.id}" style="--diagnostic-accent:${visual.accent};--diagnostic-soft:${visual.soft}">
 <header class="diagnostic-hero"><div><h1>问题诊断</h1><p>找到问题，验证修正。</p><span>${esc(getSubject(subject).title)}</span></div><div class="diagnostic-art">${subject==='cs'?trainingArt(item.id==='cs-queue'?'queue':'diagnose'):disciplineArt(subject)}</div></header>
 ${trainingNavigation('diagnose',subject)}
 <nav class="diagnostic-cases" aria-label="诊断案例">${cases.map(c=>link('#/diagnose/'+subject+'/'+c.id,esc(c.tab)+('<small data-diagnostic-status="'+c.id+'">'+status(c,state.diagnostics[c.id])+'</small>'),c.id===item.id?'active':'')).join('')}</nav>
 <div class="diagnostic-workbench"><article class="diagnostic-evidence"><h2>${esc(item.title)}</h2><h3>原始记录</h3><p>${esc(item.intro)}</p>${item.code?'<pre><code>'+esc(item.code)+'</code></pre>':'<div class="diagnostic-table"><table><thead><tr>'+item.headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+item.rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}<h3>有待检查的结论</h3><blockquote>${esc(item.claim)}</blockquote></article>
 <form id="diagnostic-form" class="diagnostic-answer"><fieldset><legend>你的诊断</legend>${item.choices.map((choice,i)=>`<label class="diagnostic-choice"><input type="radio" name="diagnostic-cause" value="${i}" ${record.choice===i?'checked':''}><span>${esc(choice)}</span></label>`).join('')}</fieldset><label for="diagnostic-number">${esc(item.prompt)}${item.unit?' / '+esc(item.unit):''}</label><input id="diagnostic-number" type="text" inputmode="decimal" autocomplete="off" maxlength="64" placeholder="填写修正后的数值" value="${esc(record.answer||'')}"><button type="submit" class="primary">检查诊断 ${icon('arrow')}</button>${feedback}</form></div>
 <section class="diagnostic-notebook"><details id="diagnostic-notes"><summary>我的验证记录</summary><label for="diagnostic-reflection">${esc(item.reflection)}</label><textarea id="diagnostic-reflection" maxlength="5000" placeholder="写下验证步骤与适用条件…">${esc(record.reflection||'')}</textarea></details><div class="diagnostic-actions"><p id="diagnostic-status" role="status">${record.updatedAt?'已恢复保存的记录':'填写后自动保存'}</p><button data-action="diagnostic-save" class="secondary">保存进度</button><button data-action="diagnostic-export" class="secondary">导出记录</button></div></section>
 <nav class="diagnostic-related" aria-label="继续学习">${link('#/study/'+item.study,'回到相关专题 '+icon('arrow'))}${relatedLinks(subject,item)}</nav></div>`;
}
function active(){return diagnosticBy(document.querySelector('[data-diagnostic]')?.dataset.diagnostic);}
function collect(item) {const selected=document.querySelector('input[name="diagnostic-cause"]:checked');return {...state.diagnostics[item.id],choice:selected?Number(selected.value):null,answer:(document.querySelector('#diagnostic-number')?.value||'').slice(0,64),reflection:(document.querySelector('#diagnostic-reflection')?.value||'').slice(0,5000),updatedAt:new Date().toISOString()};}
function persist(item,record){state.diagnostics[item.id]=record;const ok=saveState(state);const el=document.querySelector('#diagnostic-status');if(el)el.textContent=ok?'诊断记录已保存':'保存失败，请导出记录';return ok;}
export function handleDiagnosticInput(event) {
 if(!['diagnostic-number','diagnostic-reflection'].includes(event.target.id)&&event.target.name!=='diagnostic-cause')return;
 const item=active();if(!item)return;const record=collect(item);
 if(event.target.id!=='diagnostic-reflection'){record.checked=false;document.querySelector('#diagnostic-feedback')?.remove();const badge=document.querySelector('[data-diagnostic-status="'+item.id+'"]');if(badge)badge.textContent='草稿';}
 persist(item,record);
}
export function handleDiagnosticSubmit(event,render) {
 if(event.target.id!=='diagnostic-form')return false;event.preventDefault();const item=active();if(!item)return true;const record=collect(item);
 if(record.choice===null){notify('先选择你认为的问题原因');return true;}
 record.checked=true;const ok=persist(item,record);render();if(!ok)notify('当前浏览器未能保存，请导出记录');return true;
}
export function handleDiagnosticAction(action,el,render) {
 if(!['diagnostic-save','diagnostic-export'].includes(action))return false;
 const item=active();if(!item)return true;const record=collect(item);
 if(action==='diagnostic-export'){state.diagnostics[item.id]=record;notify(downloadText('问题诊断-'+item.id+'.md',diagnosticMarkdown(item,record),'text/markdown')?'诊断记录已导出':'导出失败，请重试');}
 else {notify(persist(item,record)?'诊断进度已保存':'保存失败，请导出记录');}
 return true;
}
