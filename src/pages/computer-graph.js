import { courseBy, esc, icon, learnHref, link, view } from '../core/context.js';
import { exerciseSticker } from '../components/exercise-sticker.js';
import {
  computerGraphCourses, computerGraphEdges, computerGraphNodes, computerGraphSubjects,
  computerModuleById, computerModules,
} from '../content/computer-roadmap.js';
import { chapterActionLinks } from '../tools/chapter-actions.js';
import { computerConceptFocus } from '../tools/computer-concept-graph.js';
import { computerGroups, moduleForLesson, modulePrerequisitePath } from '../tools/computer-path.js';
import { shortNodeLabel } from '../tools/graph-layout.js';
import { matchKnowledgeNodes } from '../tools/knowledge-search.js';

const views = [['network','关系网'],['tree','知识树'],['route','学习路线'],['neighborhood','概念邻域'],['matrix','课程矩阵'],['panorama','课程全景']];
const facets = [['all', '全部'], ...computerGraphSubjects.map(subject => [subject.id, subject.title])];
const indexPageSize = 24;

function graphTile([key, title]) {
  return link('#/map/' + key, '<img src="assets/shiji-graph-' + key + '.webp" alt="" width="128" height="106">'
    + '<span>' + title + icon('arrow') + '</span>');
}

function nodeButton(node, className, explanation = '', relocate = false, label = node.label) {
  return '<button class="' + className + '" type="button" data-fg-focus="' + esc(node.id)
    + '" title="' + esc(explanation || node.label) + '" aria-label="' + (relocate ? '在图谱中定位' : '') + esc(node.label) + '"'
    + '>' + (relocate ? '定位图谱' : esc(label)) + '</button>';
}

function visibleOrbLabel(node) {
  const lead = node.label.split('：')[0];
  return [...lead].length > 10 ? shortNodeLabel(node) : lead;
}

function groupPositions(entries) {
  if (entries.length === 1) return [{ ...entries[0], y: 50 }];
  return entries.slice(0, 2).map((item, index) => ({ ...item, y: index === 0 ? 26 : 74 }));
}

function stageMarkup(selection) {
  const prior = groupPositions(selection.prerequisites);
  const next = groupPositions([...selection.successors, ...selection.related.filter(item => item.direction === 'outgoing')]);
  const edges = [...prior.map(item => ['M 26,' + item.y + ' C 36,' + item.y + ' 39,44 44,48', false]),
    ...next.map(item => ['M 58,52 C 65,49 66,' + item.y + ' 75,' + item.y, item.edge.type !== '前置'])];
  const branch = (entries, side) => entries.map(item => '<div class="fg-stage-node fg-stage-' + side
    + '" style="--fg-node-y:' + item.y + '%">' + nodeButton(item.node, 'fg-orb fg-neighbor', item.edge.explanation, false, visibleOrbLabel(item.node)) + '</div>').join('');
  return '<div class="fg-stage-ridge" aria-hidden="true"></div><svg class="fg-stage-edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'
    + '<defs><marker id="fg-edge-arrow" viewBox="0 0 13 13" markerWidth="2" markerHeight="5" refX="11" refY="6.5" orient="auto" markerUnits="userSpaceOnUse">'
    + '<path class="fg-arrow-head" d="M0 0L13 6.5L0 13L3.5 6.5Z"/></marker></defs>'
    + edges.map(([path, application]) => '<path class="fg-edge-path' + (application ? ' fg-edge-application' : '') + '" d="' + path + '"/>').join('') + '</svg>'
    + branch(prior, 'left') + '<div class="fg-stage-node fg-stage-center"><span class="fg-orb fg-current" aria-current="true">'
    + esc(visibleOrbLabel(selection.node)) + '</span></div>' + branch(next, 'right');
}

function connectList(items, empty = '没有直接关系') {
  return items.length
    ? '<ul>' + items.map(({node, edge, direction}) => '<li>' + nodeButton(node, 'fg-inline-button', edge.explanation, false,
      direction === 'outgoing' && edge.type !== '前置' ? edge.type + ' · ' + visibleOrbLabel(node) : node.label) + '</li>').join('') + '</ul>'
    : '<p class="fg-empty-relation">' + empty + '</p>';
}

function focusDetails({node, prerequisites, successors, related}) {
  const course = courseBy(node.courseId);
  const chapter = course?.chapters.find(item => item.id === node.chapterId);
  const { labs, code } = chapterActionLinks(course, chapter, { conceptId: node.id, scope: 'computer' });
  const continuing = related.filter(item => item.direction === 'outgoing');
  const background = related.filter(item => item.direction === 'incoming');
  return '<p class="fg-current-label">当前知识点</p>'
    + '<h2 id="fg-current-heading" tabindex="-1">' + esc(node.label) + '</h2>'
    + '<p class="fg-definition">' + esc(node.description.split(/(?<=[。！？])\s*/u).slice(0, 2).join('')) + '</p>'
    + '<div class="fg-relations"><section><h3>直接先修</h3>' + connectList(prerequisites, '可以从这里开始') + '</section>'
    + '<section><h3>后续去向</h3>' + connectList([...successors, ...continuing], '此处没有后续知识点') + '</section></div>'
    + (background.length ? '<section class="fg-related"><h3>关联背景</h3>' + connectList(background) + '</section>' : '')
    + '<div class="fg-current-actions">' + link(learnHref(node.courseId, node.chapterId), icon('play') + '打开课程', 'fg-primary')
    + labs.map(({ label, href }) => link(href, icon('flask') + esc(label), 'fg-extra-link')).join('')
    + code.map(({ label, href }) => link(href, icon('code') + esc(label), 'fg-extra-link')).join('')
    + link('#/map/node/' + node.id, '完整知识点', 'fg-extra-link') + '</div>';
}

function dependencyTrail(id) {
  return '<nav class="cs-path cs-graph-trail" aria-label="完整先修顺序">'
    + modulePrerequisitePath(id).map(module => link('#/computer/' + module.id, esc(module.title))).join('') + '</nav>';
}

function moduleIndex() {
  const id = computerModuleById.has(view.computerGraphModule) ? view.computerGraphModule : 'algorithms';
  return '<section class="fg-module"><h2>模块依赖</h2><label for="computer-graph-module">选择目标模块</label>'
    + '<select id="computer-graph-module" data-cs-graph-module>' + computerModules.map(module =>
      '<option value="' + module.id + '"' + (module.id === id ? ' selected' : '') + '>' + esc(module.title) + '</option>').join('')
    + '</select><div data-cs-graph-trail>' + dependencyTrail(id) + '</div>'
    + '<details><summary>浏览学习模块</summary><div class="fg-module-links">' + computerGroups.map(([label, modules]) =>
      '<section><h3>' + esc(label) + '</h3><ul>' + modules.map(module => '<li>' + link('#/computer/' + module.id, esc(module.title))
        + (module.prerequisites.length ? '<span>前置 ' + esc(module.prerequisites.map(id => computerModuleById.get(id).title).join('、')) + '</span>'
          : '<span>学习起点</span>') + '</li>').join('') + '</ul></section>').join('') + '</div></details></section>';
}

function indexRow(node) {
  const module = moduleForLesson(node.courseId, node.chapterId);
  return '<li><div>' + link('#/map/node/' + node.id, esc(node.label) + ' ' + icon('arrow')) + '<span>'
    + esc(module?.title || courseBy(node.courseId)?.title || '') + '</span></div>' + nodeButton(node, 'fg-locate-button', '', true) + '</li>';
}

export function computerGraphPage() {
  const selection = computerConceptFocus(view.computerGraphSelection);
  return '<div class="page cs-main cs-graph focus-graph" data-cs-graph><header class="fg-hero">'
    + '<div class="fg-hero-copy"><h1>知识图谱</h1><p>从一个知识点出发，查清它的先修、去向与对应实验。<br>顺着所需的知识关系，找到下一节课。</p></div>'
    + '<div class="fg-hero-visual" aria-hidden="true">'
    + '<img class="fg-hero-art" src="assets/shiji-graph-observatory.webp" alt="" width="832" height="262" fetchpriority="high">'
    + exerciseSticker('retest', 'fg-hero-mascot') + '</div></header>'
    + '<form class="fg-search" data-fg-search><label for="computer-graph-query">查找知识点</label><div>'
    + icon('search') + '<input type="search" id="computer-graph-query" data-cs-graph-query value="' + esc(view.computerGraphQuery || '')
    + '" placeholder="如：数组、链表、二分查找…" maxlength="150"></div><button class="fg-primary" type="submit">搜索 ' + icon('search') + '</button></form>'
    + '<nav class="fg-view-nav" aria-label="图谱视图">' + views.map(graphTile).join('') + '</nav>'
    + '<section class="fg-focus-grid" id="fg-workbench" aria-label="知识点关系工作台"><div class="fg-stage" data-fg-stage>'
    + stageMarkup(selection) + '</div><aside class="fg-focus-details" data-fg-details aria-labelledby="fg-current-heading">'
    + focusDetails(selection) + '</aside></section>'
    + '<section class="fg-index" aria-labelledby="fg-index-heading"><header><h2 id="fg-index-heading" tabindex="-1">浏览全部知识点</h2>'
    + '<div class="fg-facets" role="group" aria-label="按领域筛选">' + facets.map(([id, title]) => '<button type="button" data-fg-subject="' + id
      + '" aria-pressed="' + (id === (view.computerGraphFacet || 'all')) + '">' + esc(title) + '</button>').join('') + '</div></header>'
    + '<p role="status" data-cs-graph-count></p><ul class="fg-index-results" data-cs-graph-results></ul>'
    + '<div class="fg-paging" data-cs-graph-paging hidden><button class="fg-extra-link" type="button" data-cs-prev>上一页</button>'
    + '<button class="fg-extra-link" type="button" data-cs-next>下一页</button></div></section>'
    + moduleIndex() + '</div>';
}

export function mountComputerGraph(root) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const input = root.querySelector('[data-cs-graph-query]');
  const stage = root.querySelector('[data-fg-stage]');
  const details = root.querySelector('[data-fg-details]');
  const results = root.querySelector('[data-cs-graph-results]');
  const counter = root.querySelector('[data-cs-graph-count]');
  const paging = root.querySelector('[data-cs-graph-paging]');
  const previous = root.querySelector('[data-cs-prev]');
  const next = root.querySelector('[data-cs-next]');
  const filterButtons = [...root.querySelectorAll('[data-fg-subject]')];
  let subject = facets.some(([id]) => id === view.computerGraphFacet) ? view.computerGraphFacet : 'all';
  let page = view.computerGraphPage || 0;

  function renderIndex() {
    const query = input.value.trim();
    const matches = matchKnowledgeNodes(computerGraphNodes, computerGraphCourses, { query, subject, subjects: computerGraphSubjects });
    page = Math.max(0, Math.min(Math.ceil(matches.length / indexPageSize) - 1, page));
    view.computerGraphPage = page;
    const start = page * indexPageSize;
    const end = Math.min(start + indexPageSize, matches.length);
    counter.textContent = matches.length
      ? (query ? '找到 ' : '') + matches.length + ' 个知识点，显示第 ' + (start + 1) + '–' + end + ' 个'
      : '找到 0 个知识点';
    if (!query && subject === 'all') counter.textContent += ' · ' + computerGraphEdges.length + ' 条知识关系';
    results.innerHTML = matches.length ? matches.slice(start, end).map(indexRow).join('') : '<li>没有匹配概念，试试课程名或更短的关键词。</li>';
    paging.hidden = matches.length <= indexPageSize;
    previous.disabled = page === 0;
    next.disabled = end >= matches.length;
    for (const item of filterButtons) item.setAttribute('aria-pressed', String(item.dataset.fgSubject === subject));
  }

  function selectNode(id, jump) {
    const selected = computerConceptFocus(id);
    view.computerGraphSelection = selected.node.id;
    stage.innerHTML = stageMarkup(selected);
    details.innerHTML = focusDetails(selected);
    const heading = details.querySelector('#fg-current-heading');
    if (jump) root.querySelector('#fg-workbench').scrollIntoView({ block: 'start', behavior: 'instant' });
    heading.focus({ preventScroll: true });
  }

  input.addEventListener('input', () => {
    view.computerGraphQuery = input.value;
    page = 0;
    renderIndex();
  }, options);
  root.querySelector('[data-fg-search]').addEventListener('submit', event => {
    event.preventDefault();
    renderIndex();
    const heading = root.querySelector('#fg-index-heading');
    heading.scrollIntoView({ block: 'start', behavior: 'instant' });
    heading.focus({ preventScroll: true });
  }, options);
  root.querySelector('[data-cs-graph-module]').addEventListener('change', event => {
    view.computerGraphModule = event.target.value;
    root.querySelector('[data-cs-graph-trail]').innerHTML = dependencyTrail(view.computerGraphModule);
  }, options);
  root.addEventListener('click', event => {
    const pick = event.target.closest('[data-fg-focus]');
    if (pick) selectNode(pick.dataset.fgFocus, Boolean(pick.closest('[data-cs-graph-results]')));
    const filter = event.target.closest('[data-fg-subject]');
    if (filter) {
      view.computerGraphFacet = subject = filter.dataset.fgSubject;
      page = 0;
      renderIndex();
    }
  }, options);
  previous.addEventListener('click', () => { page--; renderIndex(); }, options);
  next.addEventListener('click', () => { page++; renderIndex(); }, options);
  renderIndex();
  return () => controller.abort();
}
