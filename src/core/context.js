import { courses, subjects, knowledge, edges, questions, projects } from '../content/index.js';
import { loadState, saveState, exportJSON, downloadText } from './storage.js';
import { mountSimulation, miniSVG, labDefinitions } from '../labs/index.js';
import { icon, esc, link } from '../components/ui.js';

export { courses, subjects, knowledge, edges, questions, projects, loadState, saveState, exportJSON, downloadText, mountSimulation, miniSVG, icon, esc, link };
export { subjectList, subjectRegistry, subjectVisuals, getSubject, isSubjectId, subjectOptions } from './subjects.js';

export const state = loadState();
let toastTimer = null;
export const view={subject:'all',level:'all',search:'',graphSearch:'',graphSubject:'all',graphZoom:1,graphNode:null,lab:'vector',practiceSubject:'math',practiceMode:'all',question:0,choice:null,checked:false,hints:0,projectSubject:'all',projectLevel:'all',noteTab:false};
export const main=document.querySelector('#main');
export const navItems=[['home','首页'],['courses','课程中心'],['map','知识图谱'],['experiments','实验中心'],['practice','练习中心'],['transfer','迁移训练'],['practicum','综合实训'],['projects','项目实践']];
export const labNames=Object.fromEntries(Object.entries(labDefinitions).map(([id,lab])=>[id,lab.label]));
export { labDefinitions };
export const current=()=>location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);
export const courseBy=id=>courses.find(c=>c.id===id);
export const nodeBy=id=>knowledge.find(n=>n.id===id);
export const lessonKey=(c,ch)=>c.id+'/'+ch.id;
export const learnHref=(courseId,chapterId)=>'#/learn/'+courseId+'/'+(chapterId||courseBy(courseId)?.chapters[0]?.id||'');
export const button=(action,text,cls='secondary',extra='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+extra+'>'+text+'</button>';
export const hintText=s=>'<p class="small">'+esc(s)+'</p>';
export const title=(heading,subtitle,tools='')=>'<div class="page-heading"><div><h1>'+heading+'</h1><p>'+subtitle+'</p></div>'+tools+'</div>';
export const pills=(items,selected,action)=>'<div class="pills">'+items.map(([id,label])=>button(action,esc(label),'pill'+(selected===id?' active':''),'data-value="'+id+'" aria-pressed="'+(selected===id)+'"')).join('')+'</div>';
export const search=(id,placeholder,value)=>'<label class="search">'+icon('search')+'<span class="sr-only">'+placeholder+'</span><input id="'+id+'" type="search" placeholder="'+placeholder+'" value="'+esc(value)+'"></label>';
export const crumb=items=>'<div class="breadcrumb">'+items.map((x,i)=>(i?'<span>/</span>':'')+(x[1]?link(x[1],esc(x[0])):'<span>'+esc(x[0])+'</span>')).join('')+'</div>';
export const simFor=c=>c.chapters.find(ch=>ch.simulation)?.simulation||({math:'function',cs:'binary',physics:'motion',data:'regression'}[c.subject]||'function');
export const chapterOf=n=>courseBy(n?.courseId)?.chapters.find(ch=>ch.id===n?.chapterId);
export const firstLesson=subject=>{const c=courses.find(c=>c.subject===subject);return learnHref(c.id,c.chapters[0].id)};
export function lastHref(){const l=state.lastLesson;if(typeof l==='string')return '#/learn/'+l;if(l&&courseBy(l.courseId))return learnHref(l.courseId,l.chapterId);return learnHref('math-calculus','derivative');}
export function notify(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500);}
export function persist(message){const ok=saveState(state);if(message)notify(ok?message:'当前浏览器无法保存数据，请使用数据导出保留本次记录。');}

export function missing(href='#/courses',label='返回课程中心'){return '<div class="error-page"><h1>找不到这个页面</h1>'+link(href,esc(label),'button primary')+link('#/home','回到首页','button')+'</div>';}

export function knowledgeState(n){if(Object.entries(state.answers).some(([id,a])=>!a.correct&&questions.find(q=>q.id===id)?.concept===n.id))return 'review';if(state.completed.includes(n.courseId+'/'+n.chapterId))return 'done';return 'new';}

export function applySettings(){document.body.classList.toggle('large-text',state.settings.largeText);document.body.classList.toggle('reduce-motion',state.settings.reducedMotion);}
