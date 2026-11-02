import {
  subjects, courses, knowledge, edges, questions, icon, esc, link, view, labNames,
  courseBy, nodeBy, learnHref, button, pills, search, knowledgeState, getSubject,
} from '../core/context.js';
import { selectOverviewNodes, createGraphLayout, selectVisibleEdges, graphEdgePath, shortNodeLabel, courseLabels } from '../tools/graph-layout.js';
import { buildKnowledgeTree, treeNodes, treePath } from '../tools/knowledge-tree.js';
import { alternateGraph } from './knowledge-views.js';
import { matrixGraph } from './knowledge-matrix.js';
import { panoramaGraph } from './knowledge-panorama.js';
import { renderKnowledgeTree } from '../components/knowledge-tree.js';

const fallbackColors = { accent: '#59705a', soft: '#e7ede1' };
const statusNames = { new: '尚未学习', done: '章节已完成', review: '练习待复习' };
const visual = (id) => getSubject(id)?.visual || fallbackColors;
const subjectName = (id) => subjects.find((item) => item.id === id)?.title || '学习系列';

function renderSVG(nodes, selected, layout, visibleEdges, expanded) {
  const connected = new Set([selected?.id, ...edges.filter((edge) => edge.from === selected?.id || edge.to === selected?.id).flatMap((edge) => [edge.from, edge.to])]);
  const zoom = Math.max(.6, Math.min(2, Number(view.graphZoom) || 1));
  const markers = subjects.map((subject) => `<marker id="kg-arrow-${subject.id}" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L6 3L0 6" fill="${visual(subject.id).accent}"/></marker>`).join('');
  const symbols = { math: '∑', cs: '&lt;/&gt;', physics: 'φ', data: '▥' };
  const panels = layout.panels.map(({ subject, x, y, width, height, count, courseCount }) => `<g class="kg-cluster" data-subject="${subject.id}" style="--cluster-color:${visual(subject.id).accent}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="19" fill="${visual(subject.id).soft}"/><circle cx="${x + 33}" cy="${y + 31}" r="18" fill="${visual(subject.id).accent}"/><text class="kg-cluster-symbol ${subject.id}" x="${x + 33}" y="${y + 37}" text-anchor="middle">${symbols[subject.id]}</text><text class="kg-cluster-title" x="${x + 61}" y="${y + 37}" fill="${visual(subject.id).accent}">${esc(subject.title)}</text><text class="kg-cluster-count" x="${x + width - 18}" y="${y + 36}" text-anchor="end">${count} 个知识点 / ${courseCount} 门课程</text></g>`).join('');
  const groups = layout.groups.map(({ course, index, x, y, width, height }) => `<g class="kg-course-group" data-course="${course.id}" style="--course-color:${visual(course.subject).accent}"><title>${esc(course.title)}</title><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12"/><text x="${x + 10}" y="${y + 23}">${index}. ${esc(courseLabels[course.id] || course.title)}</text></g>`).join('');
  const connections = [...visibleEdges].sort((a, b) => Number(a.from === selected?.id || a.to === selected?.id) - Number(b.from === selected?.id || b.to === selected?.id)).map((edge) => {
    const from = nodeBy(edge.from), to = nodeBy(edge.to);
    const active = edge.from === selected?.id || edge.to === selected?.id;
    const cross = from.subject !== to.subject;
    return `<path class="kg-edge${active ? ' is-active' : ''}${cross ? ' is-cross' : ''}${from.courseId === to.courseId ? ' is-course' : ''}" data-from="${edge.from}" data-to="${edge.to}" d="${graphEdgePath(layout.points.get(edge.from), layout.points.get(edge.to))}" stroke="${visual(to.subject).accent}" ${edge.type === '关联' ? 'stroke-dasharray="4 4"' : `marker-end="url(#kg-arrow-${to.subject})"`}><title>${esc(from.label)}${edge.type === '关联' ? ' ↔ ' : ' → '}${esc(to.label)} · ${esc(edge.type)}${edge.explanation ? '：' + esc(edge.explanation) : ''}</title></path>`;
  }).join('');
  const items = nodes.map((node) => {
    const point = layout.points.get(node.id), colors = visual(node.subject);
    const active = selected?.id === node.id, status = knowledgeState(node);
    return `<g class="graph-node kg-node${active ? ' is-selected' : ''}${connected.has(node.id) ? ' is-connected' : ''}" role="button" tabindex="0" aria-label="${esc(node.label)}，${esc(subjectName(node.subject))}，${statusNames[status]}" aria-pressed="${active}" data-action="graph-node" data-value="${node.id}" data-subject="${node.subject}" style="--node-color:${colors.accent};--node-soft:${colors.soft}"><title>${esc(node.label)} · ${esc(courseBy(node.courseId)?.title || subjectName(node.subject))}</title><rect class="kg-node-hit" x="${point.x - 13}" y="${point.y - 15}" width="${point.width}" height="30" rx="15"/><circle class="kg-node-halo" cx="${point.x}" cy="${point.y}" r="12"/><circle class="kg-node-dot" cx="${point.x}" cy="${point.y}" r="8" fill="${colors.accent}"/><text class="kg-node-label" x="${point.x + 14}" y="${point.y + 4.4}">${esc(shortNodeLabel(node))}</text>${status !== 'new' ? `<circle class="kg-status-dot ${status}" cx="${point.x + 6}" cy="${point.y - 6}" r="3.5"/>` : ''}</g>`;
  }).join('');
  return `<svg class="graph-svg kg-svg${expanded ? ' is-expanded' : ''}${layout.compact ? ' is-compact' : ''}${layout.panels.length === 1 ? ' is-single-subject' : ''}" viewBox="0 0 ${layout.width} ${layout.height}" width="${layout.width}" height="${layout.height}" style="--kg-zoom:${zoom};--kg-min-width:${layout.panels.length === 1 ? 700 : 900}px" aria-label="${nodes.length}个知识点，${layout.groups.length}门课程，${visibleEdges.length}条实际知识关系；使用Tab选择知识点，按回车或空格查看详情"><defs>${markers}</defs>${panels}${groups}<g class="kg-edges">${connections}</g><g class="kg-nodes">${items}</g></svg>`;
}

function nodeLink(node) {
  return link('#/map/node/' + node.id, `<span class="kg-link-dot" style="--node-color:${visual(node.subject).accent}"></span><span>${esc(node.label)}<small>${esc(subjectName(node.subject))}</small></span>${icon('arrow')}`, 'kg-detail-link');
}

function renderDetail(selected, nodes) {
  if (!selected) return '<aside class="graph-detail kg-detail"><div class="kg-detail-empty">' + icon('search') + '<h2>换个关键词试试</h2><p>可以搜索概念名称、定义或课程名称。</p></div></aside>';
  const colors = visual(selected.subject), course = courseBy(selected.courseId);
  const chapter = course?.chapters.find((item) => item.id === selected.chapterId);
  const prerequisites = (selected.prerequisites || []).map(nodeBy).filter(Boolean);
  const relatedQuestions = questions.filter((question) => question.concept === selected.id);
  const connections = edges.filter((edge) => edge.from === selected.id || edge.to === selected.id);
  const crossConnections = connections.filter((edge) => nodeBy(edge.from)?.subject !== nodeBy(edge.to)?.subject);
  const learningLink = learnHref(selected.courseId, selected.chapterId);
  const connectionItems = [...crossConnections, ...connections.filter((edge) => !crossConnections.includes(edge))];
  const selectedIndex = nodes.findIndex(node => node.id === selected.id);
  const navigation = nodes.length > 1 ? `<div class="kg-detail-nav">${button('graph-node', '‹ 上一个', 'secondary', `data-value="${nodes[(selectedIndex - 1 + nodes.length) % nodes.length].id}" aria-label="查看上一个知识点"`)}${button('graph-node', '下一个 ›', 'secondary', `data-value="${nodes[(selectedIndex + 1) % nodes.length].id}" aria-label="查看下一个知识点"`)}</div>` : '';
  return `<aside class="graph-detail kg-detail" aria-label="知识点详情" style="--detail-color:${colors.accent};--detail-soft:${colors.soft}">
    <div class="kg-detail-top"><h2>知识点详情</h2>${navigation}</div>
    <header class="kg-detail-heading"><span class="kg-detail-symbol"></span><div><span class="kg-detail-kicker">当前知识点</span><h2>${esc(selected.label)}</h2><span class="kg-subject-tag">${esc(subjectName(selected.subject))}</span><span class="kg-subject-tag">${esc(course?.title || "课程")}</span></div></header>
    <section class="kg-definition"><h3>概念定义</h3><p>${esc(selected.description)}</p>${chapter?.formula ? `<h3 class="kg-formula-label">核心公式</h3><div class="kg-formula">${esc(chapter.formula)}</div>` : ''}<span class="kg-learning-status ${knowledgeState(selected)}"><i></i>${statusNames[knowledgeState(selected)]}</span></section>
    <section><h3>前置知识 <span>${prerequisites.length}</span></h3><div class="kg-detail-links">${prerequisites.length ? prerequisites.map(nodeLink).join('') : '<p class="kg-empty-note">本节可从基础解释开始学习。</p>'}</div></section>
    <section><h3>关联课程</h3>${link(learningLink, icon('book') + `<span>${esc(course?.title || '查看课程')}<small>${esc(chapter?.title || selected.label)}</small></span>` + icon('arrow'), 'kg-detail-link')}</section>
    <section><h3>动手理解</h3><div class="kg-detail-links">${selected.experiment ? link('#/experiments/' + selected.experiment, icon('flask') + `<span>${esc(labNames[selected.experiment] || selected.label + '实验')}<small>调整参数，观察变化</small></span>` + icon('arrow'), 'kg-detail-link') : ''}${link(relatedQuestions.length ? '#/practice/concept/' + selected.id : '#/practice/' + selected.subject, icon('check') + `<span>${relatedQuestions.length ? '练习这个知识点' : '浏览本学科练习'}<small>${relatedQuestions.length ? relatedQuestions.length + ' 道相关练习' : '从已有题目中继续巩固'}</small></span>` + icon('arrow'), 'kg-detail-link')}</div></section>
    ${connectionItems.length ? `<section><h3>知识如何相连 <span>${connections.length}</span></h3><div class="kg-connections">${connectionItems.slice(0, 6).map((edge) => {
      const other = nodeBy(edge.from === selected.id ? edge.to : edge.from), incoming = edge.to === selected.id;
      return `<div class="kg-connection"><div><span class="kg-edge-type">${edge.type === '关联' ? '相关联系' : incoming ? edge.type === '前置' ? '从这里开始' : '应用于本节' : edge.type === '前置' ? '接下来学习' : '应用到'}</span>${link('#/map/node/' + other.id, esc(other.label) + icon('arrow'))}</div>${edge.explanation ? `<p>${esc(edge.explanation)}</p>` : ''}</div>`;
    }).join('')}</div>${connectionItems.length > 6 ? `<details class="kg-more-connections"><summary>其余 ${connectionItems.length - 6} 条联系</summary>${connectionItems.slice(6).map((edge) => {
      const other = nodeBy(edge.from === selected.id ? edge.to : edge.from);
      return nodeLink(other) + (edge.explanation ? `<p>${esc(edge.explanation)}</p>` : '');
    }).join('')}</details>` : ''}</section>` : ''}
    ${chapter?.example ? `<section><h3>理解与应用</h3><p>${esc(chapter.example)}</p></section>` : ''}
    ${link(learningLink, '前往学习 ' + icon('arrow'), 'button primary kg-start')}
  </aside>`;
}

function graphModeSwitch() {
 const mode=view.graphMode||'network';
 const items=[['network','关系网'],['tree','知识树'],['route','学习路线'],['neighborhood','概念邻域'],['matrix','联系矩阵'],['panorama','学科全景']];
 return '<div class="kg-view-switch" aria-label="图谱视图">'+items.map(([id,label])=>button('graph-view',label,mode===id?'active':'','data-value="'+id+'" aria-pressed="'+(mode===id)+'"')).join('')+'</div>';
}

function treeGraph(activeSubject, query) {
  const tree = buildKnowledgeTree(subjects, courses, knowledge, { subject: activeSubject, query });
  const nodes = treeNodes(tree);
  const selected = nodes.find(node => node.id === view.graphNode) || nodes[0] || null;
  if (selected) view.graphNode = selected.id;
  if (!Array.isArray(view.graphTreeOpen)) view.graphTreeOpen = treePath(selected);
  const display = renderKnowledgeTree(tree, { selectedId: selected?.id, opened: view.graphTreeOpen,
    searching: Boolean(query), statusOf: knowledgeState, colorsOf: visual });
  return `<div class="page wide knowledge-v2 knowledge-tree-page">
    <header class="kg-page-heading"><div><span class="kg-eyebrow">连接所学 · 理解所用</span><h1>知识图谱</h1><p>看清知识的层次，也看见彼此的联系。</p></div><div class="kg-total"><strong>${knowledge.length}</strong><span>个知识点<small>${courses.length} 门课程 · ${subjects.length} 个学习系列</small></span></div></header>
    <div class="kg-view-bar">${graphModeSwitch()}${search('graph-search', '搜索知识点或课程', view.graphSearch || '')}</div>
    <div class="kg-filter-bar">${pills([['all', '全部学科'], ...subjects.map(item => [item.id, item.title])], activeSubject, 'graph-subject')}<span class="kt-result-count">${query ? '匹配 ' : ''}${nodes.length} 个知识点</span></div>
    <div class="graph-layout kg-layout kt-layout"><div class="kg-map-column"><div class="kt-canvas"><div class="kt-toolbar"><span>学科 / 课程 / 章节</span><div>${button('tree-expand', '展开全部', 'text-link')}${button('tree-collapse', '收起课程', 'text-link')}</div></div>${display}</div><p class="kt-note">树状视图按课程组织知识。先修关系与跨学科联系可在知识点详情或关系网中查看。</p></div>${renderDetail(selected, nodes)}</div>
  </div>`;
}

export function graph() {
  if (view.graphMode === 'panorama') return panoramaGraph(graphModeSwitch());
  if (view.graphMode === 'matrix') return matrixGraph(graphModeSwitch());
  const activeSubject = subjects.some((subject) => subject.id === view.graphSubject) ? view.graphSubject : 'all';
  const query = (view.graphSearch || '').trim().toLocaleLowerCase();
  if (['route','neighborhood'].includes(view.graphMode)) return alternateGraph(view.graphMode, graphModeSwitch(), renderDetail);
  if (view.graphMode === 'tree') return treeGraph(activeSubject, query);
  const matches = knowledge.filter((node) => (activeSubject === 'all' || node.subject === activeSubject) && (!query || [node.label, shortNodeLabel(node), node.description, courseBy(node.courseId)?.title || ''].join(' ').toLocaleLowerCase().includes(query)));
  let selected = nodeBy(view.graphNode) || nodeBy('k-derivative') || knowledge[0];
  if (!matches.includes(selected)) selected = matches[0] || null;
  if (selected) view.graphNode = selected.id;
  const expanded = Boolean(view.graphAll || query || activeSubject !== 'all');
  const overview = selectOverviewNodes(knowledge, courses, edges, selected?.id);
  const nodes = expanded ? matches : overview;
  const visibleSubjects = subjects.filter((subject) => (activeSubject === 'all' || subject.id === activeSubject) && (!query || nodes.some(node => node.subject === subject.id)));
  const compact = typeof window !== 'undefined' && window.innerWidth < 1450;
  const layout = createGraphLayout(nodes, visibleSubjects, courses, { compact });
  const relationView = selectVisibleEdges(edges, nodes, { full: expanded, selectedId: selected?.id });
  const display = nodes.length ? renderSVG(nodes, selected, layout, relationView.visible, expanded) : '<div class="kg-search-empty">' + icon('search') + '<h2>暂未找到相关知识点</h2><p>试试“函数”“测量”或“预测”，也可以切换学科。</p></div>';
  const modeText = query ? '搜索结果' : activeSubject !== 'all' ? subjectName(activeSubject) + ' · 全部章节' : view.graphAll ? '完整图谱' : '课程脉络';
  const totalForSubject = subject => knowledge.filter(node => node.subject === subject).length;
  const countForSubject = subject => view.graphAll || activeSubject !== 'all' || query ? totalForSubject(subject) : overview.filter(node => node.subject === subject).length;
  const tabs = [['all', `全部学科 (${view.graphAll || query ? knowledge.length : overview.length})`], ...subjects.map(subject => [subject.id, `${subject.title} (${countForSubject(subject.id)})`])];
  const modeButton = button('graph-all', `<span>${query ? '全部匹配结果' : activeSubject !== 'all' ? '本学科已展开' : '完整图谱'}</span><i class="kg-switch${expanded ? ' is-on' : ''}"></i>`, 'secondary kg-mode', `aria-pressed="${expanded}" aria-label="${view.graphAll ? '收起为每门课程两个重点概念' : '展开全部' + knowledge.length + '个知识点'}" ${activeSubject !== 'all' || query ? 'disabled title="单学科和搜索结果已显示全部匹配知识点；切换全部学科并清空搜索后可使用此开关"' : 'title="关闭时显示每课2个概念；开启时显示全部知识点"'}`);
  return `<div class="page wide knowledge-v2">
    <header class="kg-page-heading"><div><span class="kg-eyebrow">连接所学 · 理解所用</span><h1>知识图谱</h1><p>关联核心概念，发现知识脉络，构建跨学科的系统化认知。</p></div><div class="kg-total"><strong>${knowledge.length}</strong><span>个知识点<small>${courses.length} 门课程 · ${subjects.length} 个学习系列</small></span></div></header>
    <div class="kg-view-bar">${graphModeSwitch()}</div>
    <div class="kg-filter-bar">${pills(tabs, activeSubject, 'graph-subject')}<div class="kg-filter-tools">${search('graph-search', '搜索知识点或课程', view.graphSearch || '')}${modeButton}</div></div>
    <div class="graph-layout kg-layout"><div class="kg-map-column"><div class="graph-canvas kg-canvas"><div class="kg-canvas-heading"><span><i></i>${modeText}</span><span>当前显示 <strong>${nodes.length}</strong> / ${knowledge.length} 个知识点 · ${layout.groups.length} 门课程</span></div><div class="kg-viewport" tabindex="0" role="region" aria-label="知识图谱画布，可横向和纵向滚动">${display}</div><div class="kg-map-footer"><div class="graph-legend kg-legend"><span><i class="kg-solid-line"></i>前置 / 应用</span><span><i class="kg-dashed-line"></i>关联</span><span><i class="kg-done-dot"></i>章节完成</span></div><div class="graph-tools kg-tools"><span class="kg-zoom-label">${Math.round((view.graphZoom || 1) * 100)}%</span>${button('zoom-out', icon('minus'), 'secondary', 'aria-label="缩小知识图谱"')}${button('zoom-in', icon('plus'), 'secondary', 'aria-label="放大知识图谱"')}${button('zoom-reset', icon('expand'), 'secondary', 'aria-label="重置知识图谱缩放"')}</div></div></div><div class="kg-map-note"><p>${query ? '搜索结果显示全部匹配概念。' : activeSubject !== 'all' ? '本学科全部知识点已展开。' : view.graphAll ? '完整图谱：显示全部 ' + knowledge.length + ' 个知识点。' : '课程脉络：每门课程展示 2 个重点概念，涵盖全部 ' + courses.length + ' 门课程。'}</p><p>${expanded ? '连线显示课程内部关系及当前选中概念的联系，其他跨课程连线暂时隐藏。' : '选中概念后，其真实关系高亮，其余连线弱化。'}悬停可看完整标题；详情列出全部联系。</p></div></div>${renderDetail(selected, nodes)}</div>
  </div>`;
}
