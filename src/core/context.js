import { notify } from './notify.js';
import { courses, subjects, knowledge, edges, questions, projects } from '../content/index.js';
import { loadState, saveState, exportJSON, downloadText } from './storage.js';
import { mountSimulation, miniSVG, labDefinitions } from '../labs/index.js';
import { icon, esc, link, missing, button, pills, search } from '../components/ui.js';
import { knowledgeStatus } from './learning-progress.js';

export { courses, subjects, knowledge, edges, questions, projects, loadState, saveState, exportJSON, downloadText, mountSimulation, miniSVG, icon, esc, link, missing, button, pills, search };
export { subjectList, subjectRegistry, subjectVisuals, getSubject, isSubjectId, subjectOptions } from './subjects.js';
export { view } from './view-state.js';
export { current } from './route-segments.js';

export const state = loadState();
export const main=document.querySelector('#main');
export const labNames=Object.fromEntries(Object.entries(labDefinitions).map(([id,lab])=>[id,lab.label]));
export { labDefinitions };
export const courseBy=id=>courses.find(c=>c.id===id);
export const nodeBy=id=>knowledge.find(n=>n.id===id);
export const lessonKey=(c,ch)=>c.id+'/'+ch.id;
export const learnHref=(courseId,chapterId)=>'#/learn/'+courseId+'/'+(chapterId||courseBy(courseId)?.chapters[0]?.id||'');
export const hintText=s=>'<p class="small">'+esc(s)+'</p>';
export const title=(heading,subtitle,tools='')=>'<div class="page-heading"><div><h1>'+heading+'</h1><p>'+subtitle+'</p></div>'+tools+'</div>';
export const crumb=items=>'<div class="breadcrumb">'+items.map((x,i)=>(i?'<span>/</span>':'')+(x[1]?link(x[1],esc(x[0])):'<span>'+esc(x[0])+'</span>')).join('')+'</div>';
export const simFor=c=>c.chapters.find(ch=>ch.simulation)?.simulation||({math:'function',cs:'binary',physics:'motion',data:'regression'}[c.subject]||'function');
export const chapterOf=n=>courseBy(n?.courseId)?.chapters.find(ch=>ch.id===n?.chapterId);
export const firstLesson=subject=>{const c=courses.find(c=>c.subject===subject);return learnHref(c.id,c.chapters[0].id)};
export function lastHref(){const l=state.lastLesson;if(typeof l==='string')return '#/learn/'+l;if(l&&courseBy(l.courseId))return learnHref(l.courseId,l.chapterId);return learnHref('math-calculus','derivative');}
export { notify };
export function persist(message){const ok=saveState(state);if(message)notify(ok?message:'当前浏览器无法保存数据，请使用数据导出保留本次记录。');}


const questionConcepts = new Map(questions.map(({id,concept}) => [id,concept]));
export const knowledgeState = node => knowledgeStatus(state, questionConcepts, node);

export function applySettings(){document.body.classList.toggle('large-text',state.settings.largeText);document.body.classList.toggle('reduce-motion',state.settings.reducedMotion);}
