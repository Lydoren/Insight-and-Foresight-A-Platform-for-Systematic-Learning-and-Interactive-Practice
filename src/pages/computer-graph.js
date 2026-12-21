import { courseBy, esc, icon, link, state, view } from '../core/context.js';
import { graphDetailGate } from '../core/graph-details.js';
import { syncGraphRail } from '../components/graph-rail.js';
import { prerequisiteFocusHref } from '../tools/prerequisite-network.js';
import { knowledgeActionPanel } from '../components/knowledge-actions.js';
import {
  computerGraphCourses, computerGraphEdges, computerGraphNodes, computerGraphSubjects,
  computerModuleById, computerModules,
} from '../content/computer-roadmap.js';
import { computerConceptFocus, introductoryConcept, introductoryConcepts, projectConcept, suggestedConcept } from '../tools/computer-concept-graph.js';
import { knowledgeActions } from '../tools/knowledge-actions.js';
import { computerGroups, moduleForLesson, modulePrerequisitePath } from '../tools/computer-path.js';
import { shortNodeLabel } from '../tools/graph-layout.js';
import { matchKnowledgeNodes } from '../tools/knowledge-search.js';

const activities = [['all','全部'], ['intro','入门实操'], ['lab','可做实验'], ['code','可写代码']];
const facets = [['all', '全部'], ...computerGraphSubjects.map(subject => [subject.id, subject.title])];
const indexPageSize = 24;
const introNodes = introductoryConcepts.map(item=>item.node);
const introSet = new Set(introNodes.map(node=>node.id));
const indexNodes = [...introNodes,...computerGraphNodes.filter(node=>!introSet.has(node.id))];
const owner = node => moduleForLesson(node.courseId,node.chapterId) ?? moduleForLesson(node.courseId);
function activeConcept() {
  return view.computerGraphSelection || suggestedConcept(state.completed).id;
}

function activityIndex() {
  const entries = new Map();
  return node => {
    if (!entries.has(node.id)) {
      const {labs, chapterLabs, code, labCode, chapterCode} = knowledgeActions(node);
      const experiments = [...labs, ...chapterLabs];
      const problems = [...code, ...labCode, ...chapterCode];
      const task = introductoryConcept(node.id);
      const terms = [...experiments, ...problems].map(item => item.label);
      if (task) terms.push(task.topic, '入门实操', task.coding ? 'JavaScript Python 写代码' : '课内练习');
      entries.set(node.id, {
        intro: Boolean(task), lab: experiments.length > 0, code: problems.length > 0 || Boolean(task?.coding),
        terms: terms.join(' '),
      });
    }
    return entries.get(node.id);
  };
}

function nodeButton(node, className, explanation = '', relocate = false, label = node.label) {
  return '<button class="' + className + '" type="button" data-fg-focus="' + esc(node.id)
    + '" title="' + esc(explanation || node.label) + '" aria-label="' + (relocate ? '在图谱中定位' : '') + esc(node.label) + '"'
    + '>' + (relocate ? '定位图谱' : esc(label)) + '</button>';
}

function visibleOrbLabel(node) {
  const lead = introductoryConcept(node.id)?.topic ?? node.label.split('：')[0];
  return [...lead].length > 10 ? shortNodeLabel(node) : lead;
}

function groupPositions(entries) {
  if (entries.length === 1) return [{ ...entries[0], y: 50 }];
  return entries.slice(0, 2).map((item, index) => ({ ...item, y: index === 0 ? 26 : 74 }));
}

function stageMarkup(selection) {
  const prior = groupPositions(selection.prerequisites);
  const next = groupPositions([...selection.successors, ...selection.related.filter(item => item.direction === 'outgoing')]);
  const edges = [...prior.map(item => ['M285,' + item.y + ' C330,' + item.y + ' 310,50 365,50', false]),
    ...next.map(item => ['M635,50 C690,50 670,' + item.y + ' 715,' + item.y, item.edge.type !== '前置'])];
  const branch = (entries, side) => entries.length ? entries.map(item => '<div class="fg-stage-node fg-stage-' + side
    + '" style="--fg-node-y:' + item.y + '%">' + nodeButton(item.node, 'fg-orb fg-neighbor', item.edge.explanation, false, visibleOrbLabel(item.node)) + '</div>').join('')
    : '<span class="fg-stage-node fg-stage-' + side + '">' + (side === 'left' ? '学习起点' : '暂无后续') + '</span>';
  const {node, prerequisites, successors, related} = selection;
  const upcoming = [...successors, ...related.filter(item => item.direction === 'outgoing')];
  const background = related.filter(item => item.direction === 'incoming');
  return '<header><h2>' + icon('graph') + '概念关系</h2><a data-fg-prerequisites href="' + esc(prerequisiteFocusHref(node.id))
    + '">查看全部先修 ' + icon('arrow') + '</a></header>'
    + '<div class="fg-stage"><div class="fg-stage-labels"><span>直接先修</span><span>当前概念</span><span>后续与应用</span></div>'
    + '<div class="fg-plot"><svg class="fg-stage-edges" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">'
    + '<defs><marker id="fg-edge-arrow" viewBox="0 0 10 10" markerWidth="28" markerHeight="6" refX="9" refY="5" orient="auto" markerUnits="userSpaceOnUse">'
    + '<path fill="#92efdf" d="M0 0L10 5L0 10L2 5Z"/></marker></defs>'
    + edges.map(([path, application]) => '<path class="fg-edge-path' + (application ? ' fg-edge-application' : '') + '" d="' + path + '"/>').join('') + '</svg>'
    + branch(prior, 'left') + '<div class="fg-stage-node fg-stage-center"><span class="fg-orb fg-current" aria-current="true">'
    + esc(visibleOrbLabel(node)) + '</span></div>' + branch(next, 'right') + '</div></div>'
    + '<div class="fg-legend"><span>先修关系</span><span>应用或关联</span></div>'
    + '<details class="fg-relations"><summary>全部关系（' + (prerequisites.length + successors.length + related.length) + '）</summary>'
    + '<section><h3>直接先修</h3>' + connectList(prerequisites, '可以从这里开始') + '</section>'
    + '<section><h3>后续与应用</h3>' + connectList(upcoming, '暂无后续知识点') + '</section>'
    + (background.length ? '<section><h3>关联背景</h3>' + connectList(background) + '</section>' : '') + '</details>';
}

function connectList(items, empty = '没有直接关系') {
  return items.length
    ? '<ul>' + items.map(({node, edge, direction}) => '<li>' + nodeButton(node, 'fg-inline-button', edge.explanation, false,
      direction === 'outgoing' && edge.type !== '前置' ? edge.type + ' · ' + node.label : node.label) + '<p>' + esc(edge.explanation) + '</p></li>').join('') + '</ul>'
    : '<p class="fg-empty-relation">' + empty + '</p>';
}

function definition(node) {
  return node.description?.split(/(?<=[。！？])\s*/u).slice(0, 2).join('') ?? '正在读取概念讲解…';
}

function focusDetails({node}) {
  const task = introductoryConcept(node.id);
  const actions = knowledgeActions(node);
  if (task) {
    const caption = task.coding ? '课内写代码' : '入门实操';
    actions.course = {...actions.course, caption, label:task.topic};
  }
  const recommended = suggestedConcept(state.completed);
  const resume = node.id===recommended.id ? '' : '<button type="button" class="fg-extra-link" data-fg-resume>'
    + '回到学习进度' + icon('arrow') + '</button>';
  const project = node.id===projectConcept.id;
  const onward = project ? link('#/computer/path/first-project','任务看板项目路线 '+icon('arrow'),'fg-project') : '';
  return '<div class="fg-intro"><h2 id="fg-current-heading" tabindex="-1">' + icon('book') + esc(node.label) + '</h2>'
    + '<p class="fg-definition">' + esc(definition(node)) + '</p></div>'
    + knowledgeActionPanel(actions) + onward
    + '<div class="fg-detail-links">' + link('#/map/node/' + node.id, '查看完整知识点 ' + icon('arrow'), 'fg-more') + resume + '</div>';
}

function dependencyTrail(id) {
  return '<nav class="cs-path cs-graph-trail" aria-label="完整先修顺序">'
    + modulePrerequisitePath(id).map(module => link('#/computer/' + module.id, esc(module.title))).join('') + '</nav>';
}

function moduleIndex(node) {
  const id = computerModuleById.has(view.computerGraphModule) ? view.computerGraphModule : owner(node)?.id || 'foundations';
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
  const module = owner(node);
  const task = introductoryConcept(node.id);
  const status = task && state.completed.includes(node.courseId+'/'+node.chapterId) ? '已学' : '待学';
  return '<li><div>' + link('#/map/node/' + node.id, esc(node.label) + ' ' + icon('arrow')) + '<span>'
    + esc(task ? task.group+' '+task.number+' · '+(task.coding?'课内写代码':'入门实操')+' · '+status : module?.title || courseBy(node.courseId)?.title || '') + '</span></div>' + nodeButton(node, 'fg-locate-button', '', true) + '</li>';
}

export function computerGraphPage() {
  const selection = computerConceptFocus(activeConcept());
  return '<div class="page cs-main cs-graph focus-graph" data-cs-graph><header class="fg-hero">'
    + '<picture><source media="(max-width:680px)" srcset="assets/shiji-graph-observatory-mobile.webp">'
    + '<img src="assets/shiji-graph-observatory.webp" alt="" width="1440" height="358" fetchpriority="high"></picture>'
    + '<h1>知识图谱</h1><form class="fg-search" data-fg-search>'
    + icon('search') + '<input type="search" id="computer-graph-query" aria-label="查找知识点" data-cs-graph-query value="' + esc(view.computerGraphQuery || '')
    + '" placeholder="搜索知识点、课程或题目" maxlength="150"><button type="submit">搜索</button></form></header>'
    + '<section class="fg-focus-grid" id="fg-workbench" aria-label="知识点关系工作台"><div class="fg-board" data-fg-stage>'
    + stageMarkup(selection) + '</div><aside class="fg-focus-details" data-fg-details aria-labelledby="fg-current-heading">'
    + focusDetails(selection) + '</aside></section>'
    + '<section class="fg-index" aria-labelledby="fg-index-heading"><header><h2 id="fg-index-heading" tabindex="-1">浏览全部知识点</h2>'
    + '<div class="fg-facets fg-activities" role="group" aria-label="按实作筛选">' + activities.map(([id, title]) =>
      '<button type="button" data-fg-activity="' + id + '" aria-pressed="' + (id === (view.computerGraphActivity || 'all')) + '">' + title + '</button>').join('') + '</div>'
    + '<div class="fg-facets" role="group" aria-label="按领域筛选">' + facets.map(([id, title]) => '<button type="button" data-fg-subject="' + id
      + '" aria-pressed="' + (id === (view.computerGraphFacet || 'all')) + '">' + esc(title) + '</button>').join('') + '</div></header>'
    + '<p role="status" data-cs-graph-count></p><ul class="fg-index-results" data-cs-graph-results></ul>'
    + '<div class="fg-paging" data-cs-graph-paging hidden><button class="fg-extra-link" type="button" data-cs-prev>上一页</button>'
    + '<button class="fg-extra-link" type="button" data-cs-next>下一页</button></div></section>'
    + moduleIndex(selection.node) + '</div>';
}

export function mountComputerGraph(root, prepareDetails) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const { defer } = graphDetailGate(root, controller.signal, prepareDetails);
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
  const activityButtons = [...root.querySelectorAll('[data-fg-activity]')];
  const activityFor = activityIndex();
  let activity = activities.some(([id]) => id === view.computerGraphActivity) ? view.computerGraphActivity : 'all';
  let page = view.computerGraphPage || 0;
  const sync = node => {
    view.graphNode = node.id;
    syncGraphRail(root, node.id);
  };
  sync(computerConceptFocus(activeConcept()).node);

  // Labels, relations and practice links are available immediately. Keep
  // interactions live while full-text search and definitions arrive together.
  function renderIndex() {
    const query = input.value.trim();
    const { node } = computerConceptFocus(view.graphNode);
    const incomplete = defer(Boolean(query) || node.description === null, renderIndex);
    const text = details.querySelector('.fg-definition');
    if (node.description !== null && text.textContent !== definition(node)) text.textContent = definition(node);
    const matches = matchKnowledgeNodes(indexNodes, computerGraphCourses, {
      query, subject, subjects: computerGraphSubjects, extraTerms: node => activityFor(node).terms,
    }).filter(node => activity === 'all' || activityFor(node)[activity]);
    if (query) {
      const rank = node => node.label === query ? 0 : node.label.includes(query) ? 1 : 2;
      matches.sort((a,b) => rank(a) - rank(b));
    }
    page = Math.max(0, Math.min(Math.ceil(matches.length / indexPageSize) - 1, page));
    view.computerGraphPage = page;
    const start = page * indexPageSize;
    const end = Math.min(start + indexPageSize, matches.length);
    counter.textContent = matches.length
      ? (query ? '找到 ' : '') + matches.length + ' 个知识点，显示第 ' + (start + 1) + '–' + end + ' 个'
      : '找到 0 个知识点';
    if (!query && subject === 'all' && activity === 'all') counter.textContent += ' · ' + computerGraphEdges.length + ' 条知识关系';
    if (incomplete && query) counter.textContent = '全文检索待完成 · 已匹配 ' + matches.length + ' 个知识点';
    results.innerHTML = matches.length ? matches.slice(start, end).map(indexRow).join('')
      : incomplete ? '' : '<li>没有匹配概念，试试课程名或更短的关键词。</li>';
    paging.hidden = matches.length <= indexPageSize;
    previous.disabled = page === 0;
    next.disabled = end >= matches.length;
    for (const item of activityButtons) item.setAttribute('aria-pressed', String(item.dataset.fgActivity === activity));
    for (const item of filterButtons) item.setAttribute('aria-pressed', String(item.dataset.fgSubject === subject));
  }

  function selectNode(id, jump) {
    const selected = computerConceptFocus(id);
    view.computerGraphSelection = selected.node.id===suggestedConcept(state.completed).id ? null : selected.node.id;
    sync(selected.node);
    if (!view.computerGraphModule) {
      const id = owner(selected.node)?.id;
      if (id) {
        root.querySelector('[data-cs-graph-module]').value = id;
        root.querySelector('[data-cs-graph-trail]').innerHTML = dependencyTrail(id);
      }
    }
    stage.innerHTML = stageMarkup(selected);
    details.innerHTML = focusDetails(selected);
    if (prepareDetails) renderIndex();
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
    if (event.target.closest('[data-fg-resume]')) {
      view.computerGraphModule = null;
      selectNode(suggestedConcept(state.completed).id, true);
      return;
    }
    const pick = event.target.closest('[data-fg-focus]');
    if (pick) selectNode(pick.dataset.fgFocus, Boolean(pick.closest('[data-cs-graph-results]')));
    const action = event.target.closest('[data-fg-activity]');
    if (action) {
      view.computerGraphActivity = activity = action.dataset.fgActivity;
      page = 0;
      renderIndex();
    }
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
