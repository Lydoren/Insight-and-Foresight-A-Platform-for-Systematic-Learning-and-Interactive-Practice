import {
  edges as archiveEdges, icon, esc, link, view, current,
  courseBy, nodeBy, learnHref, button, pills, search, knowledgeState, getSubject,
} from '../core/context.js';
import { selectOverviewNodes, createGraphLayout, selectVisibleEdges, graphEdgePath, shortNodeLabel, courseLabels } from '../tools/graph-layout.js';
import { computerGraphCourses as courses, computerGraphEdges as edges, computerGraphNodes as knowledge, computerGraphSubjects as subjects, computerKnowledgeIds } from '../content/computer-roadmap.js';
import { knowledgeActions } from '../tools/knowledge-actions.js';
import {
  knowledgeActionHeader, knowledgeActionPanel, knowledgeDetailJump, knowledgeWorkspace,
} from '../components/knowledge-actions.js';
import { buildKnowledgeTree, treeNodes, treePath } from '../tools/knowledge-tree.js';
import { matchKnowledgeNodes } from '../tools/knowledge-search.js';
import { alternateGraph } from './knowledge-views.js';
import { matrixGraph } from './knowledge-matrix.js';
import { panoramaGraph } from './knowledge-panorama.js';
import { renderKnowledgeTree } from '../components/knowledge-tree.js';
import { atlasConcepts, atlasRelation, atlasRelations, fitCourseHeading } from '../tools/graph-atlas.js';
import { prerequisiteFocusHref } from '../tools/prerequisite-network.js';

const fallbackColors = { accent: '#59705a', soft: '#e7ede1' };
const statusNames = { new: '尚未学习', done: '章节已完成', review: '练习待复习' };
const visual = (id) => getSubject(id)?.visual || fallbackColors;
const subjectName = (id) => subjects.find((item) => item.id === id)?.title || '学习系列';

function renderSVG(nodes, selected, layout, visibleEdges, expanded) {
  const connected = new Set([selected?.id, ...edges.filter((edge) => edge.from === selected?.id || edge.to === selected?.id).flatMap((edge) => [edge.from, edge.to])]);
  const zoom = Math.max(.6, Math.min(2, Number(view.graphZoom) || 1));
  const arrowColors = [['prior','#ffc976'], ['application','#d7b1ff']];
  const markers = arrowColors.map(([id,color]) => `<marker id="kg-arrow-${id}" markerWidth="7" markerHeight="7"
    refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7" fill="${color}"/></marker>`).join('');
  const symbols = { math: '∑', cs: '&lt;/&gt;', physics: 'φ', data: '▥' };
  const panels = layout.panels.map(({ subject, x, y, width, height, count, courseCount }) => `<g class="kg-cluster" data-subject="${subject.id}" style="--cluster-color:${visual(subject.id).accent}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="19" fill="${visual(subject.id).soft}"/><circle cx="${x + 33}" cy="${y + 31}" r="18" fill="${visual(subject.id).accent}"/><text class="kg-cluster-symbol ${subject.id}" x="${x + 33}" y="${y + 37}" text-anchor="middle">${symbols[subject.id]}</text><text class="kg-cluster-title" x="${x + 61}" y="${y + 37}" fill="${visual(subject.id).accent}">${esc(subject.title)}</text><text class="kg-cluster-count" x="${x + width - 18}" y="${y + 36}" text-anchor="end">${count} 个知识点 / ${courseCount} 门课程</text></g>`).join('');
  const groups = layout.groups.map(({ course, x, y, width, height }) => `<g class="kg-course-group" data-course="${course.id}" style="--course-color:${visual(course.subject).accent}"><title>${esc(course.title)}</title><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12"/><text x="${x + 10}" y="${y + 23}">${esc(fitCourseHeading(courseLabels[course.id] || course.title,width))}</text></g>`).join('');
  const connections = [...visibleEdges].sort((a, b) => Number(a.from === selected?.id || a.to === selected?.id) - Number(b.from === selected?.id || b.to === selected?.id)).map((edge) => {
    const from = nodeBy(edge.from), to = nodeBy(edge.to);
    const active = edge.from === selected?.id || edge.to === selected?.id;
    const cross = from.subject !== to.subject;
    const relationNames = {前置:'prior',应用:'application',关联:'association'};
    return `<path class="kg-edge${active ? ' is-active' : ''}${cross ? ' is-cross' : ''}${from.courseId === to.courseId ? ' is-course' : ''}" data-from="${edge.from}" data-to="${edge.to}" data-atlas-relation="${relationNames[edge.type]}" d="${graphEdgePath(layout.points.get(edge.from), layout.points.get(edge.to))}" ${edge.type === '关联' ? 'stroke-dasharray="4 4"' : `marker-end="url(#kg-arrow-${relationNames[edge.type]})"`}><title>${esc(from.label)}${edge.type === '关联' ? ' ↔ ' : ' → '}${esc(to.label)} · ${esc(edge.type)}${edge.explanation ? '：' + esc(edge.explanation) : ''}</title></path>`;
  }).join('');
  const items = nodes.map((node) => {
    const point = layout.points.get(node.id), colors = visual(node.subject);
    const active = selected?.id === node.id, status = knowledgeState(node);
    return `<g class="graph-node kg-node${active ? ' is-selected' : ''}${connected.has(node.id) ? ' is-connected' : ''}" role="button" tabindex="0" aria-label="${esc(node.label)}，${esc(subjectName(node.subject))}，${statusNames[status]}" aria-pressed="${active}" data-action="graph-node" data-value="${node.id}" data-subject="${node.subject}" style="--node-color:${colors.accent};--node-soft:${colors.soft}"><title>${esc(node.label)} · ${esc(courseBy(node.courseId)?.title || subjectName(node.subject))}</title><rect class="kg-node-hit" x="${point.x - 13}" y="${point.y - 15}" width="${point.width}" height="30" rx="15"/><circle class="kg-node-halo" cx="${point.x}" cy="${point.y}" r="12"/><circle class="kg-node-dot" cx="${point.x}" cy="${point.y}" r="8" fill="${colors.accent}"/><text class="kg-node-label" x="${point.x + 14}" y="${point.y + 4.4}">${esc(shortNodeLabel(node))}</text>${status !== 'new' ? `<circle class="kg-status-dot ${status}" cx="${point.x + 6}" cy="${point.y - 6}" r="3.5"/>` : ''}</g>`;
  }).join('');
  return `<svg class="graph-svg kg-svg${expanded ? ' is-expanded' : ''}${layout.compact ? ' is-compact' : ''}${layout.panels.length === 1 ? ' is-single-subject' : ''}" viewBox="0 0 ${layout.width} ${layout.height}" width="${layout.width}" height="${layout.height}" style="--kg-zoom:${zoom};--kg-min-width:${layout.panels.length === 1 ? 700 : 900}px" aria-label="${nodes.length}个知识点，${layout.groups.length}门课程，${visibleEdges.length}条实际知识关系；使用Tab选择知识点，按回车或空格查看详情"><defs>${markers}</defs>${panels}${groups}<g class="kg-edges">${connections}</g><g class="kg-nodes">${items}</g></svg>`;
}

function conceptRelations(selected, sourceEdges) {
  const relationships = sourceEdges.filter(edge => edge.from === selected.id || edge.to === selected.id);
  const groups = [
    ['直接先修', relationships.filter(edge => edge.type === '前置' && edge.to === selected.id)],
    ['后续学习', relationships.filter(edge => edge.type === '前置' && edge.from === selected.id)],
    ['应用联系', relationships.filter(edge => edge.type === '应用')],
    ['其他直接关联', relationships.filter(edge => edge.type === '关联')],
  ];
  function item(edge) {
    const incoming = edge.to === selected.id;
    const other = nodeBy(incoming ? edge.from : edge.to);
    if (!other) return '';
    const direction = edge.type === '应用'
      ? '<span class="ka-relation-direction">' + (incoming ? '应用于本节' : '应用到') + '</span>'
      : '';
    return '<li class="kg-connection">' + direction
      + link('#/map/node/' + other.id, esc(other.label) + icon('arrow'))
      + (edge.explanation ? '<p>' + esc(edge.explanation) + '</p>' : '') + '</li>';
  }
  const groupsMarkup = groups.map(([title, items]) => {
    if (!items.length) return '';
    const extra = items.length - 3;
    return '<section class="ka-relation-group"><h4>' + title + '</h4>'
      + '<ul>' + items.slice(0, 3).map(item).join('') + '</ul>'
      + (extra > 0 ? '<details><summary>展开其余 ' + extra + ' 条</summary><ul>'
        + items.slice(3).map(item).join('') + '</ul></details>' : '') + '</section>';
  }).join('');
  return groupsMarkup ? '<section class="ka-relations"><h3>直接关系</h3>' + groupsMarkup + '</section>' : '';
}

function renderDetail(selected, nodes, { showCanvas = true, atlas = false } = {}) {
  if (!selected) return '<aside class="graph-detail kg-detail"><div class="kg-detail-empty">'
    + icon('search') + '<h2>换个关键词试试</h2></div></aside>';
  const colors = visual(selected.subject);
  const course = courseBy(selected.courseId);
  const chapter = course?.chapters.find(item => item.id === selected.chapterId);
  const inScope = computerKnowledgeIds.has(selected.id);
  const resources = knowledgeActions(selected);
  const selectedIndex = nodes.findIndex(node => node.id === selected.id);
  const navigation = nodes.length > 1 && selectedIndex >= 0 ? '<div class="kg-detail-nav">'
    + button('graph-node', '‹ 上一个', 'secondary',
      'data-value="' + esc(nodes[(selectedIndex - 1 + nodes.length) % nodes.length].id) + '" aria-label="查看上一个知识点"')
    + button('graph-node', '下一个 ›', 'secondary',
      'data-value="' + esc(nodes[(selectedIndex + 1) % nodes.length].id) + '" aria-label="查看下一个知识点"') + '</div>' : '';
  const topics = !atlas && selected.topics?.length ? '<h3>本章深入推导</h3><ul>'
    + selected.topics.map(topic => '<li>' + link(learnHref(selected.courseId, selected.chapterId) + '/' + topic.id,
      esc(topic.title) + ' ' + icon('arrow'), 'text-link') + '</li>').join('') + '</ul>' : '';
  const atlasLink = atlas && inScope
    ? link(prerequisiteFocusHref(selected.id), icon('graph') + '在先修关系网打开', 'ka-canvas-link') : '';
  const pending = selected.description === null;
  const description = atlas ? (selected.description || '').split(/(?<=[。！？])\s*/u).slice(0,2).join('') : selected.description;
  return '<aside class="graph-detail kg-detail ka-panel" id="kg-node-detail" tabindex="-1" aria-labelledby="kg-detail-heading"'
    + ' style="--detail-color:' + colors.accent + ';--detail-soft:' + colors.soft + '">'
    + knowledgeActionHeader(selected.label, { id: 'kg-detail-heading',
      tag: inScope ? course?.title : '归档 · ' + (course?.title || subjectName(selected.subject)),
      status: statusNames[knowledgeState(selected)],
    })
    + '<div class="ka-body">' + knowledgeActionPanel(resources)
    + atlasLink
    + (!atlas && showCanvas ? button('graph-canvas', icon('graph') + '查看关系图' + icon('arrow'), 'ka-canvas-link') : '')
    + '<section class="kg-definition"><h3>概念定义</h3>'
    + (pending ? '<p data-kg-pending>正在读取概念讲解…</p>' : '<p>' + esc(description) + '</p>')
    + (chapter?.formula ? '<h3 class="kg-formula-label">核心公式</h3><div class="kg-formula">' + esc(chapter.formula) + '</div>' : '')
    + topics + '</section>'
    + conceptRelations(selected, inScope ? edges : archiveEdges)
    + (!atlas && (pending || chapter?.example)
      ? '<section' + (pending ? ' data-kg-example hidden' : '') + '><h3>理解与应用</h3><p>' + esc(chapter?.example ?? '') + '</p></section>'
      : '')
    + '<div class="ka-detail-footer">' + link('#/pathways/' + selected.subject + '/' + selected.id, '规划到这里的学习路径', 'text-link')
    + navigation + '</div></div></aside>';
}

function graphModeSwitch() {
 const mode=view.graphMode||'network';
 const items=[['network','关系网'],['tree','知识树'],['route','学习路线'],['neighborhood','概念邻域'],['matrix','联系矩阵'],['panorama','学科全景']];
 return '<div class="kg-view-switch" aria-label="图谱视图">'+link('#/map','图谱索引')+link(prerequisiteFocusHref(computerKnowledgeIds.has(view.graphNode) ? view.graphNode : null),'先修聚焦')+items.map(([id,label])=>button('graph-view',label,mode===id?'active':'','data-value="'+id+'" aria-pressed="'+(mode===id)+'"')).join('')+'</div>';
}

function treeGraph(activeSubject, query, detailFirst) {
  const tree = buildKnowledgeTree(subjects, courses, knowledge, { subject: activeSubject, query, subjects });
  const nodes = treeNodes(tree);
  const selected = nodes.find(node => node.id === view.graphNode) || nodes[0] || null;
  if (selected) view.graphNode = selected.id;
  if (!Array.isArray(view.graphTreeOpen)) view.graphTreeOpen = treePath(selected);
  const display = renderKnowledgeTree(tree, { selectedId: selected?.id, opened: view.graphTreeOpen,
    searching: Boolean(query), statusOf: knowledgeState, colorsOf: visual });
  const canvas = `<div class="kg-map-column" id="kg-relationship-canvas" tabindex="-1"><div class="kt-canvas"><div class="kt-toolbar"><span>学科 / 课程 / 章节</span><div>${button('tree-expand', '展开全部', 'text-link')}${button('tree-collapse', '收起课程', 'text-link')}</div></div>${display}</div></div>`;
  return `<div class="page wide knowledge-v2 knowledge-tree-page">
    <header class="kg-page-heading"><div><h1>知识图谱</h1></div><div class="kg-total"><strong>${knowledge.length}</strong><span>个知识点<small>${courses.length} 门课程 · ${subjects.length} 类课程</small></span></div></header>
    <div class="kg-view-bar">${graphModeSwitch()}${search('graph-search', '搜索知识点或课程', view.graphSearch || '')}</div>
    <div class="kg-filter-bar">${pills([['all', '整个体系'], ...subjects.map(item => [item.id, item.title])], activeSubject, 'graph-subject')}<span class="kt-result-count">${query ? '匹配 ' : ''}${nodes.length} 个知识点</span></div>
    ${knowledgeDetailJump(selected, detailFirst)}
    <div class="graph-layout kg-layout kt-layout" data-ka-layout${detailFirst ? ' data-ka-detail-first' : ''}>${knowledgeWorkspace(canvas, renderDetail(selected, nodes), detailFirst)}</div>
  </div>`;
}

function atlasHero() {
  return '<header class="atlas-hero"><div><h1>完整关系图</h1><p>按课程查看知识点和真实关系。</p></div>'
    + '<picture><source media="(max-width: 760px)" srcset="assets/shiji-atlas-hero-mobile.webp">'
    + '<img src="assets/shiji-atlas-hero.webp" width="872" height="214" alt="" fetchpriority="high"></picture></header>';
}

function atlasFilters(activeSubject, activeCourse, relation, tabs, modeButton) {
  const filterCourses = courses.filter(course => activeSubject === 'all' || activeSubject === course.subject);
  const opt = (id, label, active) => '<option value="' + esc(id) + '"' + (active === id ? ' selected' : '') + '>' + esc(label) + '</option>';
  return '<div class="atlas-filters"><div class="kg-filter-bar">'
    + search('graph-search','搜索知识点或课程',view.graphSearch || '')
    + '<label><span id="atlas-course-label">课程</span><select id="atlas-course" aria-labelledby="atlas-course-label">' + opt('all','全部课程',activeCourse)
    + filterCourses.map(course => opt(course.id,course.title,activeCourse)).join('') + '</select></label>'
    + '<label><span id="atlas-relation-label">关系</span><select id="atlas-relation" aria-labelledby="atlas-relation-label">' + atlasRelations.map(([id,label]) => opt(id,label,relation)).join('') + '</select></label>'
    + modeButton + '</div>' + pills(tabs,activeSubject,'graph-subject') + '</div>';
}

function atlasCommands({ hasSelection }) {
  return '<div class="kg-map-footer"><div class="graph-legend kg-legend" aria-label="关系图例">'
    + '<span><i class="atlas-prior"></i>前置</span><span><i class="atlas-use"></i>应用</span><span><i class="atlas-related"></i>关联</span></div>'
    + '<div class="graph-tools kg-tools"><span class="kg-zoom-label">' + Math.round((view.graphZoom || 1)*100) + '%</span>'
    + button('zoom-out',icon('minus'),'secondary','aria-label="缩小知识图谱"')
    + button('zoom-in',icon('plus'),'secondary','aria-label="放大知识图谱"')
    + button('zoom-reset',icon('expand'),'secondary','aria-label="重置知识图谱缩放"')
    + (hasSelection ? button('atlas-locate',icon('target'),'secondary','aria-label="在图上定位当前知识点"') : '') + '</div></div>';
}

function atlasMobileGroup(nodes, selected) {
  const currentCourse = nodes.filter(node => node.courseId === selected?.courseId);
  if (!currentCourse.length) return '';
  return '<details class="atlas-mobile-group"><summary>'
    + esc(courseBy(selected.courseId)?.title || '当前课程') + '的可见知识点</summary><ul>'
    + currentCourse.map(node => '<li>' + button('graph-node',esc(node.label),node.id===selected.id?'active':'',
      'data-value="' + node.id + '" aria-pressed="' + (node.id===selected.id) + '"') + '</li>').join('')
    + '</ul></details>';
}

export function graph() {
  const [,mode,concept]=typeof location==='undefined'?[]:current();
  const detailFirst = mode === 'node' && Boolean(concept);
  if(detailFirst){
    const archived=nodeBy(concept);
    if(archived&&!computerKnowledgeIds.has(archived.id)){
      return '<div class="page wide knowledge-v2"><header class="kg-page-heading"><h1>知识点</h1></header>'
        +link('#/map','返回知识图谱','button primary')+renderDetail(archived,[archived],{showCanvas:false})+'</div>';
    }
  }
  if (view.graphMode === 'panorama') return panoramaGraph(graphModeSwitch());
  if (view.graphMode === 'matrix') return matrixGraph(graphModeSwitch());
  const activeSubject = subjects.some((subject) => subject.id === view.graphSubject) ? view.graphSubject : 'all';
  const query = (view.graphSearch || '').trim().toLocaleLowerCase();
  if (['route','neighborhood'].includes(view.graphMode)) return alternateGraph(view.graphMode, graphModeSwitch, renderDetail, detailFirst);
  if (view.graphMode === 'tree') return treeGraph(activeSubject, query, detailFirst);
  const allMatches = query ? matchKnowledgeNodes(knowledge, courses, { query, subjects }) : knowledge;
  const activeCourse = courses.find(course => course.id === view.graphCourse &&
    (activeSubject === 'all' || course.subject === activeSubject))?.id || 'all';
  const relation = atlasRelation(view.graphRelation);
  const matches = atlasConcepts(allMatches, activeSubject, activeCourse);
  let selected = nodeBy(view.graphNode) || nodeBy('k-programming-variables') || knowledge[0];
  if (!matches.includes(selected)) selected = matches[0] || null;
  if (selected) view.graphNode = selected.id;
  const expanded = Boolean(view.graphAll || query || activeSubject !== 'all' || activeCourse !== 'all');
  const overview = selectOverviewNodes(knowledge, courses, edges, selected?.id);
  const nodes = expanded ? matches : overview;
  const visibleSubjects = subjects.filter((subject) => (activeSubject === 'all' || subject.id === activeSubject) && (!query || nodes.some(node => node.subject === subject.id)));
  const compact = typeof window !== 'undefined' && window.innerWidth < 1450;
  const layout = createGraphLayout(nodes, visibleSubjects, courses, { compact });
  const relationView = selectVisibleEdges(edges, nodes, { full: expanded, selectedId:selected?.id, relation });
  const display = nodes.length ? renderSVG(nodes, selected, layout, relationView.visible, expanded) : '<div class="kg-search-empty">' + icon('search') + '<h2>暂未找到相关知识点</h2><p>试试“进程”“矩阵”或“数据”，也可以切换课程类型。</p></div>';
  const modeText = query ? '搜索结果' : activeCourse !== 'all' ? '当前课程' : activeSubject !== 'all'
    ? subjectName(activeSubject) : view.graphAll ? '完整图谱' : '课程脉络';
  const tabNodes = expanded ? allMatches : overview;
  const tabs = [['all', `整个体系 (${tabNodes.length})`], ...subjects.map(subject => [subject.id,
    `${subject.title} (${tabNodes.filter(node => node.subject === subject.id).length})`])];
  const fullyScoped = activeSubject !== 'all' || activeCourse !== 'all' || Boolean(query);
  const modeButton = button('graph-all', `<span>${fullyScoped ? '已显示范围内全部' : view.graphAll ? '显示课程概览' : '展开全部知识点'}</span>`, 'secondary kg-mode',
    `aria-pressed="${expanded}" ${fullyScoped ? 'disabled' : ''}`);
  const share = selected ? '<div class="atlas-share" data-atlas-share>'
    + button('atlas-share', icon('link') + '复制当前知识点地址', 'secondary')
    + '<input type="url" readonly aria-label="当前知识点地址" hidden><p role="status"></p></div>' : '';
  const canvas = '<div class="kg-map-column" id="kg-relationship-canvas" tabindex="-1">'
    + '<div class="graph-canvas kg-canvas">' + atlasCommands({hasSelection:Boolean(selected)})
    + '<div class="kg-canvas-heading"><span>' + esc(modeText)
    + (activeSubject !== 'all' && !query ? ' · 本类课程知识点已展开' : '') + '</span>'
    + '<span>' + nodes.length + ' / ' + knowledge.length + ' 个知识点 · ' + layout.groups.length + ' 门课 · '
    + relationView.visible.length + ' 条关系</span></div>'
    + '<div class="kg-viewport" data-atlas-viewport tabindex="0" role="region" aria-label="知识图谱画布，可横向和纵向滚动">'
    + display + '</div>' + atlasMobileGroup(nodes,selected) + '</div>' + share + '</div>';
  return `<div class="page wide knowledge-v2 network-atlas">
    ${atlasHero()}
    <div class="kg-view-bar">${graphModeSwitch()}</div>
    ${atlasFilters(activeSubject,activeCourse,relation,tabs,modeButton)}
    ${knowledgeDetailJump(selected,detailFirst)}
    <div class="graph-layout kg-layout" data-ka-layout${detailFirst ? ' data-ka-detail-first' : ''}>
      ${knowledgeWorkspace(canvas,renderDetail(selected,nodes,{atlas:true}),detailFirst)}
    </div>
  </div>`;
}
