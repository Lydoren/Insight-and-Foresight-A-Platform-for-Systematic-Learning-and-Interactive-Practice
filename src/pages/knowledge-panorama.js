import {state,view,esc,icon,link,button,learnHref,search} from '../core/context.js';
import { computerGraphCourses as courses, computerGraphSubjects as subjects } from '../content/computer-roadmap.js';
import { computerGraphSystems } from '../content/computer-graph-systems.js';
import { courseDependencies } from '../content/course-system.js';
import {getSubject} from '../core/subjects.js';
import {buildPanorama} from '../tools/knowledge-panorama.js';

const courseIndex = new Map(courses.map(course => [course.id, course]));
const entryHref = course => learnHref(course.id, course.chapters[0].id);

export function panoramaGraph(modeSwitch) {
 const subject=subjects.some(s=>s.id===view.graphSubject)?view.graphSubject:'all';
 const model=buildPanorama(courses,computerGraphSystems,courseDependencies,{subject,query:view.graphSearch||''});
 const selected=model.nodes.find(n=>n.id===view.panoramaCourse&&n.matches)||model.nodes.find(n=>n.matches);
 const active=selected?.id, zoom=[.8,1,1.2].includes(view.panoramaZoom)?view.panoramaZoom:1;
 const edgePaths=model.edges.map(({from,to})=>{
   const start=from.x+202,end=to.x,sy=from.y+17,ey=to.y+17,focus=from.id===active||to.id===active;
   const d=from.column===to.column?`M${start} ${sy} C${start+24} ${sy},${start+24} ${ey},${start} ${ey}`:`M${start} ${sy} C${(start+end)/2} ${sy},${(start+end)/2} ${ey},${end} ${ey}`;
   return `<path d="${d}" stroke="${getSubject(from.course.subject).visual.accent}" opacity="${focus?.8:.13}" stroke-width="${focus?2.5:1.4}" fill="none"/>`;
 }).join('');
 const scene=`<div class="kp-scene" style="width:${model.width*zoom}px;height:${model.height*zoom}px"><div class="kp-scale" style="width:${model.width}px;height:${model.height}px;transform:scale(${zoom})"><svg class="kp-connections" viewBox="0 0 ${model.width} ${model.height}" aria-hidden="true">${edgePaths}</svg>${model.lanes.map(lane=>{
   const s=subjects.find(subject=>subject.id===lane.id);
   return `<section class="kp-lane" aria-label="${esc(s.title)}课程全景" style="top:${lane.y}px;height:${lane.height}px;--kp-color:${getSubject(s.id).visual.accent};--kp-soft:${getSubject(s.id).visual.soft}"><a class="kp-subject" href="#/series/${lane.id}"><span>${icon(getSubject(s.id).visual.icon)}</span><strong>${esc(s.title)}</strong></a>${lane.stages.map((stage,i)=>`<h2 class="kp-stage" style="left:${200+i*252}px">${esc(stage.title)}</h2>`).join('')}${lane.nodes.map(n=>{
     const done=n.course.chapters.filter(c=>state.completed.includes(n.id+'/'+c.id)).length;
     return `<button type="button" class="kp-node${n.id===active?' active':''}${!n.matches?' dim':''}" data-action="panorama-course" data-value="${n.id}" aria-pressed="${n.id===active}" style="left:${n.x}px;top:${n.y-lane.y}px"><i aria-hidden="true"></i><span>${esc(n.course.title)}</span>${done?'<b aria-label="已完成'+done+'章">'+done+'</b>':''}</button>`;
   }).join('')}</section>`;
 }).join('')}</div></div>`;
 const preceding=(courseDependencies[selected?.id]||[]).map(id=>courseIndex.get(id)).filter(Boolean);
 const priorLinks=preceding.map(course=>link(entryHref(course),esc(course.title))).join('、');
 const selectedSubject=subjects.find(item=>item.id===selected?.course.subject);
 const detail=selected?`<section class="kp-detail" aria-label="当前课程"><header><div><span>${esc(selectedSubject.title)} / ${esc(selected.stage)}</span><h2>${esc(selected.course.title)}</h2></div>${link(entryHref(selected.course),'进入课程 '+icon('arrow'),'button primary')}</header><p>${esc(selected.course.summary)}</p><div class="kp-detail-body"><div><h3>建议先学</h3><p>${priorLinks||'可以从本课程开始。'}</p></div><div><h3>课程章节</h3><ol>${selected.course.chapters.map(ch=>`<li>${link(learnHref(selected.id,ch.id),esc(ch.title))}${state.completed.includes(selected.id+'/'+ch.id)?'<span>已完成</span>':''}${link('#/map/node/'+ch.concepts[0],icon('graph')+'<span class="sr-only">查看'+esc(ch.title)+'的知识点</span>','kp-concept-link')}</li>`).join('')}</ol></div></div></section>`:'<p class="kp-empty">没有匹配的课程。试试课程名称或章节中的关键词。</p>';
 return `<div class="page wide knowledge-v2 knowledge-panorama"><header class="kg-page-heading"><h1>知识图谱</h1></header><div class="kg-view-bar">${modeSwitch}</div><div class="kp-toolbar"><div role="group" aria-label="选择全景学科">${[['all','整个体系'],...subjects.map(s=>[s.id,s.title])].map(([id,label])=>button('graph-subject',label,subject===id?'active':'',`data-value="${id}" aria-pressed="${subject===id}"`)).join('')}</div>${search('graph-search','搜索课程或章节',view.graphSearch||'')}<div role="group" aria-label="图谱缩放">${[.8,1,1.2].map(z=>button('panorama-zoom',Math.round(z*100)+'%',zoom===z?'active':'',`data-value="${z}" aria-pressed="${zoom===z}"`)).join('')}</div></div><p class="kp-help">连线表示课程先修关系。${view.graphSearch?` 匹配 ${model.matched} 门课程。`:''}</p><div class="kp-viewport" role="region" aria-label="课程全景，可横向滚动" tabindex="0">${scene}</div>${detail}</div>`;
}
