import { transferTasks } from '../content/transfer.js';
import { studies } from '../content/studies.js';
import { diagnosticCases } from '../content/diagnostics.js';
import { modelCases } from '../content/model-cases.js';
import { experimentDesigns } from '../tools/experiment-design.js';
import { traceModes } from '../tools/algorithm-workbench.js';
import { teachingPlans } from '../content/teaching-plans.js';
import { walkthroughs } from '../content/walkthroughs.js';
import { specialties } from '../content/specialties.js';
import { lessonExtensions } from '../content/lesson-extensions.js';
import { computerExperimentAliases, spatialExperiment } from '../content/computer-visual-data.js';
import { codingExercises } from '../content/coding-exercises.js';
import { codingLanguages } from '../tools/coding-workspace.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { projectCover, runnableProjects } from '../components/studio-project-index.js';
import { searchTrail } from '../tools/search-navigation.js';
import { computerModules, computerCurriculumCourseIds, computerChapterIds, computerKnowledgeIds, computerProjectIds, computerLabIds } from '../content/computer-roadmap.js';
import { computerLearningPaths } from '../content/computer-learning-paths.js';
import { courses, knowledge, questions, projects, state, saveState, view, labDefinitions, esc, icon, link, button, pills, subjectList } from '../core/context.js';
import { analysisPage, handleAnalysisAction, handleAnalysisChange } from './analysis-workbench.js';

export { analysisPage, handleAnalysisChange as handleToolsChange };
import { buildSearchIndex, noteSearchEntries } from '../tools/search-index.js';
import { buildScopedSearch, normalizeSearchScope, searchScopes } from '../tools/search-scopes.js';
import { labLessons } from '../labs/course-labs.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { extensionDefinitions } from '../labs/extension-config.js';

const scopes = [{ id:'all', label:'全部', icon:'search' }, ...searchScopes];
const searchKeywordLimit = 120;
const scopeLabels = { study:'课程', experiments:'实验', practice:'编程', projects:'项目', notes:'笔记' };
const relationActions = {
  course:'打开课程', lab:'观察实验', graph:'查看图谱',
  code:'动手编程', project:'进入项目', practice:'练习操作',
};
const projectTerms = {
  quiz:'单选题 数值题 测验 小测 HTML 离线 误差 题目',
  browser:'看板 待办 本地存储 HTML 表单 任务筛选',
  service:'后端 HTTP REST API 数据持久化 幂等 Node.js JSON 日志',
  'image-tool':'裁切 留边 PNG 输出 图片调整 透明',
  sensor:'Arduino Uno 传感器校准 ADC 采样 毫伏 CSV',
  compiler:'编译器 语法树 栈指令 常量折叠 Node.js',
  planner:'任务排程 动态规划 背包 最优化 枚举 双算法',
  'dashboard-studio':'数据看板 筛选 分组 指标 CSV TSV 数据面板 均值 数据质量',
  'render-stage':'三维 渲染器 软光栅 纹理 UV 像素 软件渲染 展台 深度 透视 3D PPM',
  prediction:'任务耗时 线性回归 模型预测 MAE 留出 训练 复现 学习率 特征缩放',
  batch:'器材领用 批次验收 SQLite 保存点 回执 条件扣减 回滚 WAL Node.js',
  topology:'教学拓扑 验收 路由表 逐跳路由 CIDR TTL 网络 主备 对照 Node.js',
  journal:'可恢复记录簿 事务提交 写入日志 应用日志 恢复前缀 CRC32 截断 原子 持久化 重启',
};
const destinations = [
  ['code', '学会编程基础', '#/computer/programming'],
  ['graph', '看算法怎样运行', '#/computer-visual/traversal'],
  ['practice', '练一道代码题', '#/code'],
  ['project', '做第一个项目', '#/computer-studio/project'],
];
const resultTypes = {
  courses:['课程','course','打开课程'], routes:['路线','course','查看路线'],
  chapters:['课程','course','打开课程'], knowledge:['知识点','graph','查看图谱'],
  studies:['专题','research','打开专题'], labs:['实验','lab','进入实验'],
  traces:['算法','graph','打开工作台'], walkthroughs:['推演','graph','查看推演'],
  models:['模型','data','核对模型'], designs:['实验','lab','设计实验'],
  diagnostics:['诊断','lab','开始诊断'], coding:['代码题','code','打开练习'],
  questions:['练习','practice','打开练习'], specialties:['专项','practice','打开专项'],
  projects:['项目','project','打开项目'], transfers:['应用','project','开始训练'],
  practicum:['实训','project','开始实训'], notes:['笔记','notes','回到章节'],
};
const resultScenes = new Map([
  ['#/learn/cs-algorithms/binary-search', 'search-binary-lesson'],
  ['#/experiments/binary', 'search-binary-experiment'],
  ['#/experiments/avlRotation', 'search-nav-avl'],
  ['#/code/first-sensor-reading', 'search-binary-exercise'],
  ['#/experiments/groupedValidation', 'grouped-validation-shiji-mobile'],
  ['#/experiments/pca', 'pca-shiji-workbench-mobile'],
  ['#/experiments/reportSave', 'report-save-shiji-mobile'],
  ['#/experiments/terminalFiles', 'terminal-files-shiji-mobile'],
  ['#/spatial-computing', 'series-spatial-mobile'],
  ['#/computer-visual/series/spatial', 'spatial-series-stage-mobile'],
  ['#/experiments/perspectiveUv', 'spatial-stage-texture'],
  ['#/experiments/gradientBacktrack', 'gradient-backtrack-shiji-mobile'],
  ['#/computer/calculus', 'calculus-observatory-mobile'],
  ['#/computer/systems', 'os-direction-observatory-mobile'],
  ['#/experiments/journalCommit', 'journal-commit-shiji-mobile'],
  ['#/computer/networks', 'network-direction-observatory-mobile'],
  ['#/experiments/packetRoute', 'packet-route-shiji-mobile'],
  ['#/computer/data', 'database-direction-observatory-mobile'],
  ['#/experiments/batchSavepoint', 'batch-savepoint-shiji-mobile'],
  ['#/learn/cs-db-batch-delivery/cs-db-batch-delivery-savepoint', 'batch-savepoint-lesson-observatory'],
  ['#/learn/cs-packet-delivery/cs-packet-delivery-hop-by-hop', 'packet-delivery-lesson-observatory'],
]);
const scopedCourses = courses.filter(course => computerCurriculumCourseIds.has(course.id)).map(course => ({
  ...course,
  chapters: course.chapters.filter(chapter => computerChapterIds.has(chapter.id)),
}));
const inComputer = item => item.subject === 'cs';
let contentIndex;

function computerSearchIndex() {
  const routes = computerModules.map(module => ({
    type: 'routes', id: module.id, title: module.title, text: module.goal, subject: 'cs',
    href: '#/computer/' + module.id,
  }));
  routes.push({ type: 'routes', id: 'typing', title: '打字训练', text: '键盘指法、字符、常用符号与代码输入。',
    subject: 'cs', href: '#/computer-studio/typing' });
  routes.push({ type:'routes', id:'spatial-series', title:'二维／三维空间实验', text:'坐标 投影 近面裁剪 覆盖 深度 纹理 光照 2D 3D 渲染',
    subject:'cs', href:'#/computer-visual/series/spatial' });
  routes.push(...computerLearningPaths.map(path => ({
    type: 'routes', id: 'goal-' + path.id, title: path.title, text: path.outcome,
    subject: 'cs', href: '#/computer/path/' + path.id,
  })));
  const exercises = codingExercises.map(exercise => ({
    type: 'coding', id: exercise.id, title: exercise.title,
    text: [exercise.summary, exercise.task, ...Object.keys(exercise.starters).map(id=>codingLanguages[id]), '编程练习'].join(' '),
    href: '#/code/' + exercise.id, subject: 'cs',
  }));
  const labs = Object.fromEntries(Object.entries(labDefinitions).filter(([id]) => computerLabIds.has(id)).map(([id, lab]) => [
    id, {
      ...lab,
      description: lab.intro || advancedDefinitions[id]?.intro || extensionDefinitions[id]?.intro || lab.description
        || (id === 'binary' ? '调整目标值，逐步观察中点比较、候选区间缩小和最后的查找结果。' : ''),
      searchTerms: [computerExperimentAliases(id),
        id === 'avlRotation' ? 'AVL 平衡二叉搜索树 LL RR LR RL 旋转 高度缓存 中间子树' : '',
        id === 'huffmanBuild' ? '哈夫曼 霍夫曼 Huffman 前缀码 编码 译码 压缩' : '',
        ...labLessons(id).filter(({ chapter }) => computerChapterIds.has(chapter.id))
        .flatMap(({ course, chapter }) => [course.title, chapter.title])].filter(Boolean),
    },
  ]));
  return buildSearchIndex({
    subjects: subjectList,
    courses: scopedCourses,
    knowledge: knowledge.filter(node => computerKnowledgeIds.has(node.id)),
    questions: questions.filter(question => computerChapterIds.has(question.chapterId)),
    projects: projects.filter(project => computerProjectIds.has(project.id)),
    labs,
    transfers: transferTasks.filter(inComputer),
    studies: studies.filter(inComputer),
    diagnostics: diagnosticCases.filter(inComputer),
    modelCases: { cs: modelCases.cs },
    experimentDesigns: { cs: experimentDesigns.cs },
    traceModes,
    teachingPlans: { cs: teachingPlans.cs },
    walkthroughs: { cs: walkthroughs.cs },
    lessonExtensions: lessonExtensions.filter(item => computerChapterIds.has(item.chapterId)),
    specialties: { cs: specialties.cs },
    additions: [...routes, ...exercises, {
      type:'labs', id:spatialExperiment.id, title:spatialExperiment.label,
      text:spatialExperiment.description, href:spatialExperiment.observation, subject:'cs',
    }, {
      type:'labs', id:'data-analysis', title:'数据分析台', text:'导入 CSV TSV，核对缺失和非数值，同组联动散点图和回归残差，导出配对结果与分析报告。', href:'#/analysis', subject:'cs',
    }, ...runnableProjects.map(({ id, title, deliverable, href }) => ({
      type:'projects', id:'studio-' + id, title,
      text:deliverable + ' ' + (projectTerms[id] ?? ''), href, subject:'cs',
    }))],
    includeQuestionExplanations: false,
  });
}

function resultRow({ item, trail, key, project }, selected, opened, useProjectSheet) {
  let [label, glyph, action] = resultTypes[item.type];
  if (item.type === 'projects' && item.href.startsWith('#/project/')) {
    label = '工作簿';
    action = '打开工作簿';
  }
  const kind = normalizeSearchScope(item.type);
  const title = item.type === 'labs' && item.id === 'binary' ? '二分查找可视化' : item.title;
  const summary = item.text && item.text !== item.title ? esc(item.text.slice(0, 104)) + (item.text.length > 104 ? '…' : '') : '';
  const scene = item.type !== 'notes' && resultScenes.get(item.href);
  const src = scene ? 'assets/' + scene + '.webp' : project?.cardArt;
  const art = project && useProjectSheet ? projectCover(project.id)
    : src ? '<img class="sw-preview-scene" src="' + esc(src) + '" width="252" height="106" alt="" loading="lazy">'
    : illustratedIcon(glyph);
  return '<li class="sw-result-row"' + (selected ? ' data-sw-current' : '') + '><div class="sw-result-box">'
    + '<a class="sw-result sw-result-' + kind + '" href="' + esc(item.href) + '">'
    + '<span class="sw-result-art">' + art + '</span><div class="sw-result-copy">'
    + '<div class="sw-result-heading"><span class="sw-result-kind">' + esc(label) + '</span><h3>' + esc(title) + '</h3></div>'
    + (summary ? '<p>' + summary + '</p>' : '') + '<span class="sw-result-action">' + esc(action) + icon('arrow') + '</span></div></a>'
    + (trail.length ? button('search-preview', '关联资源 ' + icon('arrow'), 'sw-preview-trigger',
      'data-value="' + esc(key) + '" aria-label="' + esc(title + ' 的关联资源') + '" aria-controls="sw-related-panel"'
      + (selected ? ' aria-current="true"' : '') + (selected && opened ? ' data-sw-open' : '')) : '')
    + '</div></li>';
}

function relatedPanel(item, trail, opened) {
  return '<aside class="sw-related" id="sw-related-panel" aria-labelledby="sw-related-title"' + (opened ? ' data-sw-open' : '') + '>'
    + '<header><h2 id="sw-related-title" tabindex="-1">' + icon('layers') + '围绕这项继续学习</h2>'
    + '<p>' + esc(item.title) + '</p>' + button('search-preview-close', '收起 ' + icon('close'), 'sw-preview-close',
      'aria-label="收起关联资源"') + '</header><ul class="sw-related-list">'
    + trail.map(({ kind, title, href }) => '<li>' + link(href, illustratedIcon(kind)
      + '<span><strong>' + esc(relationActions[kind]) + '</strong><span>' + esc(title) + '</span></span>' + icon('arrow')) + '</li>').join('')
    + '</ul></aside>';
}

function resultPages({page, pageCount}) {
  if (pageCount <= 1) return '';
  const first = Math.max(1, Math.min(page - 2, pageCount - 4));
  const last = Math.min(first + 4, pageCount);
  const pageButton = (target, label, ariaLabel, disabled = false) => button('search-page', label, 'sw-page-button',
    'data-value="' + target + '" aria-label="' + ariaLabel + '"' + (target === page && !disabled ? ' aria-current="page"' : '')
    + (disabled ? ' disabled' : ''));
  const numbered = Array.from({length:last - first + 1}, (_, i) => {
    const target = first + i;
    return pageButton(target, target, '第 ' + target + ' 页');
  }).join('');
  return '<nav class="sw-pagination" aria-label="搜索结果分页">' + pageButton(page - 1, '‹', '上一页', page === 1)
    + numbered + pageButton(page + 1, '›', '下一页', page === pageCount) + '</nav>';
}

function searchResults(result, keyword, rows, selected, opened) {
  if (!keyword) {
    const popular = ['AVL', '二分查找', 'Python', '空间计算', '答题学习页'];
    return '<div class="sw-empty"><h3>常用搜索</h3>' + pills(popular.map(term => [term, term]), '', 'search-keyword') + '</div>';
  }
  if (!result.total) {
    const broader = result.scope !== 'all' && result.counts.all > 0;
    return '<div class="sw-empty sw-empty--no-match"><img src="assets/search-nav-empty.webp" width="192" height="192" alt="">'
      + '<div class="sw-empty-copy"><h3>没有找到相关内容</h3><p>“' + esc(keyword) + '”'
      + (broader ? '在当前分类中没有匹配项。' : '没有匹配项，试试更短的关键词。') + '</p><div class="sw-empty-actions">'
      + (broader ? button('search-type', '在全部内容中查看 ' + result.counts.all + ' 条结果', 'button sw-revise', 'data-value="all"')
        : button('search-focus', '更换关键词', 'button sw-revise')
          + link('#/computer-visual', '浏览可视化实验', 'button sw-browse'))
      + '</div></div></div>';
  }
  // A single mobile preview costs much less than the entire project gallery.
  const useProjectSheet = rows.filter(row => row.project).length >= 4;
  return '<ul class="sw-result-list">' + rows.map(row => resultRow(row, row === selected, opened, useProjectSheet)).join('') + '</ul>' + resultPages(result);
}

function resetSearchPreview() {
  view.searchPreviewKey = '';
  view.searchPreviewOpen = false;
}

export function syncSearchRoute(scope, encodedKeyword, pageToken, page) {
  view.searchType = normalizeSearchScope(scope);
  try { view.globalSearch = decodeURIComponent(encodedKeyword || '').slice(0, searchKeywordLimit); }
  catch { view.globalSearch = ''; }
  view.searchPageQuery = view.globalSearch.trim();
  view.searchPageNumber = pageToken === 'page' && /^[1-9]\d{0,3}$/u.test(page || '') ? Number(page) : 1;
  resetSearchPreview();
}

function currentSearchHref() {
  const scope = normalizeSearchScope(view.searchType);
  const keyword = view.globalSearch?.trim();
  if (keyword) return '#/search/' + scope + '/' + encodeURIComponent(keyword.toWellFormed())
    + (view.searchPageNumber > 1 ? '/page/' + view.searchPageNumber : '');
  return scope === 'all' ? '#/search' : '#/search/' + scope;
}

export function mountSearchNavigation(root, replaceSearchRoute) {
  const viewport = root.ownerDocument.defaultView;
  const width = viewport.matchMedia('(max-width: 760px)');
  const panel = root.querySelector('#sw-related-panel');
  const triggers = root.querySelectorAll('.sw-preview-trigger');
  const place = () => {
    if (!panel) return;
    const destination = root.querySelector(width.matches ? '[data-sw-current]' : '[data-sw-context-home]');
    if (destination && destination !== panel.parentElement) destination.append(panel);
    for (const trigger of triggers) {
      const displayed = trigger.hasAttribute('aria-current') && (!width.matches || panel.hasAttribute('data-sw-open'));
      trigger.setAttribute('aria-expanded', String(displayed));
    }
  };
  const preserve = event => {
    if (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
      event.target.closest('.sw-result[href], #sw-related-panel a[href]')) {
      replaceSearchRoute(currentSearchHref());
    }
  };
  const onKey = event => {
    if (event.target.id !== 'global-search' || event.key !== 'ArrowDown') return;
    const first = root.querySelector('.sw-result-list .sw-result');
    if (first) {
      event.preventDefault();
      first.focus();
    }
  };
  width.addEventListener('change', place);
  root.addEventListener('click', preserve);
  root.addEventListener('keydown', onKey);
  place();
  return () => {
    width.removeEventListener('change', place);
    root.removeEventListener('click', preserve);
    root.removeEventListener('keydown', onKey);
  };
}

export function searchPage() {
  const query = view.globalSearch || '';
  const keyword = query.trim();
  if (view.searchPageQuery !== keyword) {
    view.searchPageNumber = 1;
    resetSearchPreview();
  }
  view.searchPageQuery = keyword;
  if (keyword) contentIndex ||= computerSearchIndex();
  const index = keyword ? contentIndex.concat(noteSearchEntries(scopedCourses, subjectList, state.notes)) : [];
  const result = buildScopedSearch(index, keyword, view.searchType, view.searchPageNumber);
  view.searchPageNumber = result.page;
  const rows = result.items.map(item => ({
    item, trail: searchTrail(item), key: item.type + ':' + item.href,
    project: item.type === 'projects' && runnableProjects.find(project => project.href === item.href),
  }));
  const selected = rows.find(row => row.trail.length && row.key === view.searchPreviewKey)
    ?? rows.find(row => row.trail.length);
  const opened = Boolean(view.searchPreviewOpen && selected && selected.key === view.searchPreviewKey);
  const filters = scopes.map(({id,label,icon:glyph}) => {
    label = scopeLabels[id] ?? label;
    const labelForReader = keyword ? label + ' ' + result.counts[id] + ' 条' : label;
    return button('search-type', illustratedIcon(glyph) + '<span>' + esc(label) + '</span>', 'sw-filter',
      'data-value="' + id + '" aria-label="' + esc(labelForReader) + '" aria-pressed="' + (result.scope === id) + '"');
  }).join('');
  const guide = '<aside class="sw-goals" aria-labelledby="sw-goals-heading"><h2 id="sw-goals-heading">'
    + '从目标开始</h2><img class="sw-goal-art" src="assets/search-nav-goals.webp" width="430" height="268" alt=""><ul>'
    + destinations.map(([glyph,label,href]) => '<li>' + link(href, illustratedIcon(glyph) + '<span>' + esc(label) + '</span>' + icon('arrow')) + '</li>').join('')
    + '</ul></aside>';
  const count = keyword ? '<p class="sw-count" role="status">' + result.total + ' 条结果'
    + (result.pageCount > 1 && result.total ? ' · 第 ' + result.page + ' 页，共 ' + result.pageCount + ' 页' : '') + '</p>' : '';

  return '<div class="page search-workbench" data-search-navigation><header class="sw-hero">'
    + '<picture class="sw-hero-art"><source media="(max-width: 760px)" srcset="assets/search-nav-hero-mobile.webp">'
    + '<img src="assets/search-nav-hero.webp" width="799" height="318" alt="" fetchpriority="high"></picture><div class="sw-hero-content">'
    + '<h1>查找学习内容</h1><p class="sw-intro">从一个关键词，找到课程、实验和代码。</p>'
    + '<form class="sw-form" id="search-workbench-form" role="search" aria-label="搜索学习内容">'
    + '<label class="search">' + icon('search') + '<span class="sr-only">搜索关键词</span>'
    + '<input id="global-search" type="search" maxlength="' + searchKeywordLimit + '" placeholder="课程、实验、代码题" value="' + esc(query)
    + '"></label><button type="submit" class="button sw-submit">搜索</button></form>'
    + '</div></header><div class="sw-filters" role="group" aria-label="按内容类型筛选">' + filters + '</div>'
    + '<div class="sw-layout"><section class="sw-results" id="computer-search-results" aria-labelledby="sw-results-heading" tabindex="-1">'
    + '<div class="sw-results-heading"><h2 id="sw-results-heading">' + (keyword ? '“' + esc(keyword) + '”的搜索结果' : '搜索结果') + '</h2>' + count + '</div>'
    + searchResults(result, keyword, rows, selected, opened) + '</section><div class="sw-side" data-sw-context-home>'
    + (selected ? relatedPanel(selected.item, selected.trail, opened) : guide) + '</div></div></div>';
}
export function handleToolsAction(action,el,render,replaceSearchRoute){
  const value=el.dataset.value;
  if(action==='search-type'){
    view.searchType=normalizeSearchScope(value);
    view.searchPageNumber=1;
    resetSearchPreview();
    replaceSearchRoute(currentSearchHref());
    render();
    globalThis.document?.querySelector('.sw-filter[aria-pressed="true"]')?.focus({preventScroll:true});
    return true;
  }
  if(action==='search-page'){
    view.searchPageNumber=Number(value);
    resetSearchPreview();
    render();
    replaceSearchRoute(currentSearchHref());
    globalThis.document?.getElementById('computer-search-results')?.focus();
    return true;
  }
  if (action === 'search-preview' || action === 'search-preview-close') {
    if (action === 'search-preview') view.searchPreviewKey = value;
    view.searchPreviewOpen = action === 'search-preview';
    render();
    if (view.searchPreviewOpen) globalThis.document?.getElementById('sw-related-title')?.focus();
    else globalThis.document?.querySelector('[data-sw-current] .sw-preview-trigger')?.focus();
    return true;
  }
  if (action === 'search-keyword') {
    view.globalSearch = value;
    view.searchPageNumber = 1;
    replaceSearchRoute(currentSearchHref());
    render();
    globalThis.document?.getElementById('global-search')?.focus();
    return true;
  }
  if (action === 'search-focus') {
    const input = globalThis.document?.getElementById('global-search');
    input?.focus();
    input?.select();
    return true;
  }
  return handleAnalysisAction(action,el,render,record => {
    state.analysisRecords.push(record);
    return saveState(state);
  });
}

export function handleToolsSubmit(event,replaceSearchRoute) {
  if (event.target?.id !== 'search-workbench-form') return false;
  event.preventDefault();
  replaceSearchRoute(currentSearchHref());
  globalThis.document?.getElementById(view.globalSearch?.trim() ? 'computer-search-results' : 'global-search')?.focus();
  return true;
}
