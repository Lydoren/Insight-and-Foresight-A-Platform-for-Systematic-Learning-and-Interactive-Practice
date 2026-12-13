import {state,view,esc,link,button,pills,search,knowledgeState,getSubject,learnHref,courseBy,nodeBy} from '../core/context.js';
import { computerGraphCourses as courses, computerGraphEdges as edges, computerGraphNodes as knowledge, computerGraphSubjects as subjects } from '../content/computer-roadmap.js';
import { computerGraphSystems } from '../content/computer-graph-systems.js';
import { courseDependencies } from '../content/course-system.js';
import { icon } from '../components/ui.js';
import { knowledgeDetailJump, knowledgeWorkspace } from '../components/knowledge-actions.js';
import {conceptNeighborhood,routeGroups} from '../tools/knowledge-views.js';
import { matchKnowledgeNodes } from '../tools/knowledge-search.js';
const symbol={math:'∫',cs:'⌘',physics:'φ',data:'▥'};
const name=id=>subjects.find(subject=>subject.id===id)?.title||id;
const color=id=>getSubject(id)?.visual?.accent||'#59705a';
const soft=id=>getSubject(id)?.visual?.soft||'#e7ede1';
const topicButton=(node,cls='')=>'<button class="kv-node '+cls+'" data-action="graph-node" data-value="'+esc(node.id)+'" style="--node-color:'+color(node.subject)+';--node-soft:'+soft(node.subject)+'"><span class="kv-node-symbol" aria-hidden="true">'+symbol[node.subject]+'</span><span><strong>'+esc(node.label)+'</strong><small>'+esc(name(node.subject))+'</small></span></button>';
const courseSymbols = { cs:'code', math:'curve', physics:'wave', data:'data' };

function routeCover(course) {
  return '<span class="kv-course-art" aria-hidden="true" data-cc-art="' + esc(course.id) + '">'
    + '<span class="illustrated-icon">' + icon(courseSymbols[course.subject] || 'book') + '</span></span>';
}

function routeCanvas(subject, query, selected, matches) {
 const system = computerGraphSystems[subject];
 const groups = routeGroups(system, courses, query, new Set(matches.map(node => node.courseId)));const total=groups.reduce((sum,g)=>sum+g.courses.length,0);
 if(!total)return '<div class="kv-empty"><h2>没有匹配的课程</h2><p>试试其他知识名称，或清空搜索。</p></div>';
 return '<div class="kv-route-intro"><strong>'+esc(system.description)+'</strong></div><div class="kv-route-columns">'+groups.flatMap((stage,index)=>stage.courses.length ? ['<section class="kv-stage"><header><span>'+String(index+1).padStart(2,'0')+'</span><div><h2>'+esc(stage.title)+'</h2><p>'+esc(stage.description)+'</p></div></header><div class="kv-route-courses">'+stage.courses.map(course=>{
  const complete=course.chapters.filter(ch=>state.completed.includes(course.id+'/'+ch.id)).length;
  const dependencies = (courseDependencies[course.id] || []).map(id=>courses.find(course=>course.id===id)).filter(Boolean);
  const opened=selected?.courseId===course.id;
  return '<details class="kv-route-course" '+(opened?'open':'')+'><summary><span class="kv-course-dot '+(complete===course.chapters.length?'done':'')+'"></span><strong>'+esc(course.title)+'</strong><span class="kv-chevron">⌄</span><small>'+course.chapters.length+' 节 · 已完成 '+complete+'</small>'+routeCover(course)+'</summary><div class="kv-course-body">'+(dependencies.length?'<p>建议先学：'+dependencies.map(prior => link(learnHref(prior.id), esc(prior.title))).join('、')+'</p>':'<p>从基础概念开始。</p>')+course.chapters.map(ch=>{const node=knowledge.find(n=>n.courseId===course.id&&n.chapterId===ch.id);return node?'<button class="kv-chapter '+(selected?.id===node.id?'active':'')+'" data-action="graph-node" data-value="'+esc(node.id)+'"><span class="kv-chapter-dot '+knowledgeState(node)+'"></span>'+esc(ch.title)+'</button>':link(learnHref(course.id,ch.id),esc(ch.title));}).join('')+'</div></details>';
 }).join('')+'</div></section>'] : []).join('')+'</div>';
}
function neighborhoodCanvas(selected){
 const group=conceptNeighborhood(knowledge,edges,selected?.id);if(!group.center)return '<div class="kv-empty"><h2>未找到相关知识点</h2><p>更换搜索词或学科后重试。</p></div>';
 const rows=Math.max(2,group.before.length,group.after.length), h=Math.max(420,rows*112+100), centerY=h/2;
 const paths=[]; const positions=(list)=>list.map((_,i)=>90+i*(h-150)/Math.max(1,list.length-1));
 for(const y of positions(group.before))paths.push('<path d="M230 '+y+' C320 '+y+' 290 '+centerY+' 365 '+centerY+'" class="kv-link-before" marker-end="url(#kv-arrow)"/>');
 for(const y of positions(group.after))paths.push('<path d="M615 '+centerY+' C690 '+centerY+' 660 '+y+' 750 '+y+'" class="kv-link-after" marker-end="url(#kv-arrow)"/>');
 const renderColumn=(items,heading,side)=>'<section class="kv-neighbour-column '+side+'"><h2>'+heading+'</h2>'+items.map(({node,edge},i)=>'<div class="kv-neighbour-item" style="top:'+positions(items)[i]+'px">'+topicButton(node)+'<small class="kv-relation-label">'+esc(edge.type)+'</small></div>').join('')+(!items.length?'<p class="kv-none">暂无直接'+(side==='before'?'先修':'后续')+'关系</p>':'')+'</section>';
 return '<div class="kv-neighborhood-scroll" tabindex="0" role="region" aria-label="概念邻域关系图"><div class="kv-neighborhood" style="height:'+h+'px"><svg class="kv-connectors" viewBox="0 0 980 '+h+'" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="kv-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10" fill="#82968c"/></marker></defs>'+paths.join('')+'</svg>'+renderColumn(group.before,'前置知识','before')+'<div class="kv-center" style="top:'+centerY+'px;--node-color:'+color(selected.subject)+';--node-soft:'+soft(selected.subject)+'"><span>'+symbol[selected.subject]+'</span><h2>'+esc(selected.label)+'</h2><p>'+esc(name(selected.subject))+' · 当前概念</p></div>'+renderColumn(group.after,'后续学习与应用','after')+'</div></div>' + (group.related.length ? '<section class="kv-related"><h2>相关联系 <span>'+group.related.length+'</span></h2><div>'+group.related.map(({node})=>topicButton(node)).join('')+'</div></section>' : '');
}
function searchResults(matches, selected) {
  if (!matches.length) return '';
  return '<section class="kv-result-list" aria-label="匹配的知识点"><h2>' + matches.length + ' 个匹配知识点</h2><ul>'
    + matches.map(node => '<li>' + button('graph-node',
      '<strong>' + esc(node.label) + '</strong><span>' + esc(courseBy(node.courseId)?.title || name(node.subject)) + '</span>',
      'kv-result', 'data-keep-graph-search="true" data-value="' + esc(node.id) + '" aria-pressed="' + (node.id === selected?.id) + '"') + '</li>').join('')
    + '</ul></section>';
}

export function alternateGraph(mode,modeSwitch,renderDetail,detailFirst=false){
 const route=mode==='route';const subject = route ? (computerGraphSystems[view.graphSubject] ? view.graphSubject : (nodeBy(view.graphNode)?.subject || 'cs')) : (view.graphSubject || 'all');
 const query=(view.graphSearch||'').trim().toLocaleLowerCase();
 const matches = matchKnowledgeNodes(knowledge, courses, { subject, query, subjects });
 const selected=matches.find(n=>n.id===view.graphNode)||matches.find(n=>n.id==='k-programming-variables')||matches[0];if(selected)view.graphNode=selected.id;
 const subjectOptions=subjects.map(subject=>[subject.id,subject.title]);
 const content = route ? routeCanvas(subject, query, selected, matches)
  : (query ? searchResults(matches, selected) : '') + neighborhoodCanvas(selected);
 const canvas = '<section class="kv-main" id="kg-relationship-canvas" tabindex="-1" aria-label="'
  +(route?'按阶段组织的学习路线':'当前概念的直接邻域')+'">'+content+'</section>';
 return '<div class="page wide knowledge-v2 knowledge-views"><header class="kg-page-heading"><div><h1>知识图谱</h1></div></header><div class="kg-view-bar">'+modeSwitch()+'</div><div class="kg-filter-bar">'+pills(route?subjectOptions:[['all','整个体系'],...subjectOptions],subject,'graph-subject')+search('graph-search','搜索知识点或课程',view.graphSearch||'')+'</div>'
  +knowledgeDetailJump(selected,detailFirst)
  +'<div class="graph-layout kg-layout kv-layout" data-ka-layout'+(detailFirst?' data-ka-detail-first':'')+' style="--kv-accent:'+color(subject)+';--kv-soft:'+soft(subject)+'">'
  +knowledgeWorkspace(canvas,renderDetail(selected,matches),detailFirst)+'</div></div>';
}
