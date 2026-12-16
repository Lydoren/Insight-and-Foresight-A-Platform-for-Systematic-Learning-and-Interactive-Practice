import { graphHeading } from '../components/graph-heading.js';
import {state,view,esc,link,button,knowledgeState,getSubject,learnHref,courseBy,nodeBy} from '../core/context.js';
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

function routeCanvas(subject, query, selected, matches, jump) {
 const system = computerGraphSystems[subject];
 const groups = routeGroups(system, courses, query, new Set(matches.map(node => node.courseId)));const total=groups.reduce((sum,g)=>sum+g.courses.length,0);
 if(!total)return '<div class="kv-empty"><h2>没有匹配的课程</h2><p>试试其他知识名称，或清空搜索。</p></div>';
 return '<div class="kv-route-intro"><span>'+icon('book')+'阶段导读</span>'+jump
  +'<strong>'+esc(system.description)+'</strong></div><div class="kv-route-columns">'+groups.flatMap((stage,index)=>stage.courses.length ? ['<section class="kv-stage"><header><span>'+String(index+1).padStart(2,'0')+'</span><div><h2>'+esc(stage.title)+'</h2><p>'+esc(stage.description)+'</p></div></header><div class="kv-route-courses">'+stage.courses.map(course=>{
  const complete=course.chapters.filter(ch=>state.completed.includes(course.id+'/'+ch.id)).length;
  const dependencies = (courseDependencies[course.id] || []).map(id=>courses.find(course=>course.id===id)).filter(Boolean);
  const opened=selected?.courseId===course.id;
  return '<details class="kv-route-course" '+(opened?'open':'')+'><summary><span class="kv-course-dot '+(complete===course.chapters.length?'done':'')+'"></span><strong>'+esc(course.title)+'</strong><span class="kv-chevron">⌄</span><small><span class="sr-only">已完成 </span>'+complete+' / '+course.chapters.length+' 节</small>'+routeCover(course)+'</summary><div class="kv-course-body">'+(dependencies.length?'<p>建议先学：'+dependencies.map(prior => link(learnHref(prior.id), esc(prior.title))).join('、')+'</p>':'<p>从基础概念开始。</p>')+course.chapters.map(ch=>{const node=knowledge.find(n=>n.courseId===course.id&&n.chapterId===ch.id);return node?'<button class="kv-chapter '+(selected?.id===node.id?'active':'')+'" data-action="graph-node" data-value="'+esc(node.id)+'"><span class="kv-chapter-dot '+knowledgeState(node)+'"></span>'+esc(ch.title)+'</button>':link(learnHref(course.id,ch.id),esc(ch.title));}).join('')+'</div></details>';
 }).join('')+'</div></section>'] : []).join('')+'</div>';
}
function neighborhoodCanvas(selected, jump){
 const group=conceptNeighborhood(knowledge,edges,selected?.id);if(!group.center)return '<div class="kv-empty"><h2>未找到相关知识点</h2><p>更换搜索词或学科后重试。</p></div>';
 const rows = Math.max(group.before.length,group.after.length);
 const renderColumn = (items, side) => {
   const types = new Set(items.map(({edge})=>edge.type));
   const heading = side === 'before' ? '前置知识' : types.size > 1 ? '后续学习与应用'
     : types.has('应用') ? '实际应用' : '后续学习';
   const links = items.map(({node,edge})=>'<div class="kv-neighbour-item">'+topicButton(node)
     +(types.size > 1 ? '<span class="kv-relation-label">'+(edge.type==='前置'?'以当前概念为先修':esc(edge.type))+'</span>' : '')
     +'</div>').join('');
   return '<section class="kv-neighbour-column '+side+'"><h2>'+heading+' ('+items.length+')</h2>'
     +(links ? '<div class="kv-neighbours">'+links+'</div>'
       : '<p class="kv-none">暂无直接'+(side==='before'?'先修':'后续')+'关系</p>')+'</section>';
 };
 const center = '<div class="kv-center" tabindex="-1" role="group" aria-labelledby="kv-concept"><span aria-hidden="true">'+symbol[selected.subject]+'</span>'
   +'<h2 id="kv-concept">'+esc(selected.label)+'</h2><p>'+esc(name(selected.subject))+' · 当前概念</p>'+jump+'</div>';
 return '<div class="kv-neighborhood-scroll" role="region" aria-label="概念邻域关系图"><div class="kv-neighborhood'+(rows>3?' kv-branched':'')+'">'
   +renderColumn(group.before,'before')+center+renderColumn(group.after,'after')+'</div></div>'
   +(group.related.length?'<section class="kv-related"><h2>相关联系 ('+group.related.length+')</h2><div>'
     +group.related.map(({node})=>topicButton(node)).join('')+'</div></section>':'');
}
function searchResults(matches, selected) {
  if (!matches.length) return '';
  return '<section class="kv-result-list" aria-label="匹配的知识点"><h2>' + matches.length + ' 个匹配知识点</h2><ul>'
    + matches.map(node => '<li>' + button('graph-node',
      '<strong>' + esc(node.label) + '</strong><span>' + esc(courseBy(node.courseId)?.title || name(node.subject)) + '</span>',
      'kv-result', 'data-keep-graph-search="true" data-value="' + esc(node.id) + '" aria-pressed="' + (node.id === selected?.id) + '"') + '</li>').join('')
    + '</ul></section>';
}

export function alternateGraph(mode,renderDetail,detailFirst=false){
 const route=mode==='route';const subject = route ? (computerGraphSystems[view.graphSubject] ? view.graphSubject : (nodeBy(view.graphNode)?.subject || 'cs')) : (view.graphSubject || 'all');
 const query=(view.graphSearch||'').trim().toLocaleLowerCase();
 const matches = matchKnowledgeNodes(knowledge, courses, { subject, query, subjects });
 const selected=matches.find(n=>n.id===view.graphNode)||matches.find(n=>n.id==='k-programming-variables')||matches[0];if(selected)view.graphNode=selected.id;
 const jump = knowledgeDetailJump(selected,detailFirst);
 const content = route ? routeCanvas(subject, query, selected, matches, jump)
  : (query ? searchResults(matches, selected) : '') + neighborhoodCanvas(selected, jump);
 const canvas = '<section class="kv-main" id="kg-relationship-canvas" tabindex="-1" aria-label="'
  +(route?'按阶段组织的学习路线':'当前概念的直接邻域')+'">'+content+'</section>';
 return '<div class="page wide knowledge-v2 knowledge-views">' + graphHeading(mode, subject, view.graphSearch)
  +'<div class="graph-layout kg-layout kv-layout" data-ka-layout'+(detailFirst?' data-ka-detail-first':'')+' style="--kv-accent:'+color(subject)+';--kv-soft:'+soft(subject)+'">'
  +knowledgeWorkspace(canvas,renderDetail(selected,matches),detailFirst)+'</div></div>';
}
