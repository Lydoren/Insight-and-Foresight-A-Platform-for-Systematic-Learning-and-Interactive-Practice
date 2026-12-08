import { disciplineArt } from '../components/discipline-art.js';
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
import { runnableProjects } from '../components/studio-project-index.js';
import { searchTrail } from '../tools/search-navigation.js';
import { computerModules, computerCurriculumCourseIds, computerChapterIds, computerKnowledgeIds, computerProjectIds, computerLabIds } from '../content/computer-roadmap.js';
import { computerLearningPaths } from '../content/computer-learning-paths.js';
import { courses, knowledge, questions, projects, state, view, labDefinitions, esc, icon, link, title, crumb, button, pills, subjectList, saveState, downloadText, notify, learnHref } from '../core/context.js';
import { buildSearchIndex, noteSearchEntries } from '../tools/search-index.js';
import { buildScopedSearch, normalizeSearchScope, searchScopes } from '../tools/search-scopes.js';
import { prepareDataset, analyzePair, sampleCSV } from '../tools/analysis-model.js';
import { csvExport } from '../tools/data-analysis.js';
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
    }, ...runnableProjects.map(({ id, title, deliverable, href }) => ({
      type:'projects', id:'studio-' + id, title,
      text:deliverable + ' ' + (projectTerms[id] ?? ''), href, subject:'cs',
    }))],
    includeQuestionExplanations: false,
  });
}

function resultRow({ item, trail, key }, selected, opened) {
  let [label, glyph, action] = resultTypes[item.type];
  if (item.type === 'projects' && item.href.startsWith('#/project/')) {
    label = '工作簿';
    action = '打开工作簿';
  }
  const kind = normalizeSearchScope(item.type);
  const title = item.type === 'labs' && item.id === 'binary' ? '二分查找可视化' : item.title;
  const summary = item.text && item.text !== item.title ? esc(item.text.slice(0, 104)) + (item.text.length > 104 ? '…' : '') : '';
  const scene = item.type !== 'notes' && resultScenes.get(item.href);
  const projectArt = item.type === 'projects' && runnableProjects.find(project => project.href === item.href);
  const src = scene ? 'assets/' + scene + '.webp' : projectArt
    ? projectArt.cardArt ?? 'assets/studio-project-card-' + projectArt.id + '.webp' : '';
  const art = src ? '<img class="sw-preview-scene" src="' + esc(src) + '" width="252" height="106" alt="" loading="lazy">'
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
  return '<ul class="sw-result-list">' + rows.map(row => resultRow(row, row === selected, opened)).join('') + '</ul>' + resultPages(result);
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
  const rows = result.items.map(item => ({ item, trail: searchTrail(item), key: item.type + ':' + item.href }));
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
const tool={text:sampleCSV,name:'学习时长示例',header:true,delimiter:'auto',dataset:prepareDataset(sampleCSV,{name:'学习时长示例'}),x:1,y:2,tab:'preview',error:'',loadTicket:0};
const fmt=value=>value===null||value===undefined||!Number.isFinite(value)?'—':value!==0&&(Math.abs(value)<0.0001||Math.abs(value)>=1e7)?value.toExponential(4):Number(value.toPrecision(5)).toLocaleString('zh-CN',{maximumFractionDigits:8});
function options(){return tool.dataset.headers.map((name,i)=>'<option value="'+i+'">'+esc(name)+' · '+(i+1)+'</option>');}
function selectColumn(id,current){return '<select id="'+id+'">'+options().map((x,i)=>i===current?x.replace('<option ','<option selected '):x).join('')+'</select>';}
function scatter(pair){
  const points=pair.points;
  if(!points.length)return '<div class="empty">所选两列没有完整的数值配对。</div>';
  let minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
  const dx=(maxX-minX)||Math.max(Math.abs(minX)*.1,1),dy=(maxY-minY)||Math.max(Math.abs(minY)*.1,1);
  minX-=dx*.08;maxX+=dx*.08;minY-=dy*.12;maxY+=dy*.12;
  const px=x=>54+(x-minX)/(maxX-minX)*440, py=y=>268-(y-minY)/(maxY-minY)*228;
  const grid=Array.from({length:5},(_,i)=>{const x=minX+(maxX-minX)*i/4,y=minY+(maxY-minY)*i/4;return '<path d="M'+px(x)+' 40V268M54 '+py(y)+'H494" stroke="#dce5df"/><text x="'+px(x)+'" y="291" text-anchor="middle">'+fmt(x)+'</text><text x="47" y="'+(py(y)+4)+'" text-anchor="end">'+fmt(y)+'</text>';}).join('');
  const stride=Math.max(1,Math.ceil(points.length/1000));
  return '<svg class="analysis-chart" viewBox="0 0 540 324" role="img" aria-label="所选两列的散点与回归直线"><defs><clipPath id="analysis-plot"><rect x="54" y="40" width="440" height="228"/></clipPath></defs>'+grid+'<g clip-path="url(#analysis-plot)">'+(pair.model?'<line x1="'+px(minX)+'" y1="'+py(pair.model.slope*minX+pair.model.intercept)+'" x2="'+px(maxX)+'" y2="'+py(pair.model.slope*maxX+pair.model.intercept)+'" stroke="#479e9e" stroke-width="2.5"/>':'')+points.filter((_,i)=>i%stride===0).map(p=>'<circle cx="'+px(p.x)+'" cy="'+py(p.y)+'" r="4.5" fill="#286b59" opacity=".8"><title>'+esc(fmt(p.x)+', '+fmt(p.y))+'</title></circle>').join('')+'</g><text x="270" y="318" text-anchor="middle">X · '+esc(tool.dataset.headers[tool.x])+'</text><text x="54" y="23">Y · '+esc(tool.dataset.headers[tool.y])+'</text></svg>'+(stride>1?'<p class="small">图中等距抽取 '+Math.ceil(points.length/stride)+' 点；统计使用全部 '+points.length+' 个有效配对。</p>':'');
}
function tableHTML(){
  const d=tool.dataset;
  if(tool.tab==='stats')return '<div class="table-scroll"><table><thead><tr><th>列名</th><th>数值</th><th>缺失</th><th>非数值</th><th>均值</th><th>中位数</th><th>样本标准差</th></tr></thead><tbody>'+d.headers.map((h,i)=>{const s=d.summaries[i];return '<tr><th>'+esc(h)+'</th><td>'+s.numericCount+'</td><td>'+s.emptyCount+'</td><td>'+s.nonNumericCount+'</td><td>'+fmt(s.mean)+'</td><td>'+fmt(s.median)+'</td><td>'+fmt(s.sampleStdDev)+'</td></tr>';}).join('')+'</tbody></table></div><p class="small">均值与样本标准差只使用有效数值；样本标准差使用 n−1，少于 2 个数值时不计算。</p>';
  return '<div class="table-scroll"><table><thead><tr>'+d.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+d.rows.slice(0,12).map(r=>'<tr>'+r.map(v=>'<td'+(!v.trim()?' class="missing-value"':'')+'>'+(!v.trim()?'—':esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="small">共 '+d.rows.length+' 行、'+d.headers.length+' 列'+(d.rows.length>12?'，预览前 12 行':'')+'。保留原值，空值不视为 0。</p>';
}
export function analysisPage(){
  const pair=analyzePair(tool.dataset,tool.x,tool.y),m=pair.model;
  return '<div class="page analysis-page">'+crumb([['实验中心','#/experiments'],['数据分析']])+'<div class="analysis-heading">'+title('数据分析','整理数据、查看分布，并检验变量之间的关系。')+'<div class="analysis-art validation-art" aria-hidden="true">'+disciplineArt('data', 'validation')+'</div></div><div class="analysis-workbench"><section class="analysis-data"><div class="button-row"><label class="button primary">'+icon('upload')+'导入 CSV<input id="analysis-file" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" class="sr-only"></label>'+button('analysis-sample','使用示例')+button('analysis-export','导出数据')+'</div><div class="analysis-options"><label><input id="analysis-header" type="checkbox" '+(tool.header?'checked':'')+'> 首行为列名</label><label>分隔符 <select id="analysis-delimiter"><option value="auto" '+(tool.delimiter==='auto'?'selected':'')+'>自动识别</option><option value="," '+(tool.delimiter===','?'selected':'')+'>逗号</option><option value="tab" '+(tool.delimiter==='\t'?'selected':'')+'>制表符</option></select></label></div>'+(tool.error?'<p class="notice amber" role="alert">'+esc(tool.error)+' 当前仍展示上次成功读取的数据。</p>':'')+'<p class="small">'+esc(tool.dataset.name)+' · 支持 UTF-8 CSV / TSV，最多 2 MB、10,000 行。文件不上传，分析记录仅保存摘要。</p>'+pills([['preview','数据预览'],['stats','描述统计']],tool.tab,'analysis-tab')+tableHTML()+'<div class="data-quality"><div><small>完整配对</small><strong>'+pair.valid+' / '+tool.dataset.rows.length+'</strong></div><div><small>排除的不完整行</small><strong>'+pair.excluded+'</strong></div><p>关系分析仅使用 X 与 Y 都为有效数值的行。</p></div></section><section class="analysis-relation"><h2>关系分析</h2><div class="analysis-columns"><label>X 列（自变量）'+selectColumn('analysis-x',tool.x)+'</label><label>Y 列（因变量）'+selectColumn('analysis-y',tool.y)+'</label></div>'+scatter(pair)+(pair.error?'<p class="notice amber">'+esc(pair.error)+'</p>':'')+'<div class="analysis-results"><div><small>决定系数 R²</small><strong>'+fmt(m?.rSquared)+'</strong></div><div><small>回归方程</small><strong class="mono">'+(m?'y = '+fmt(m.slope)+'x '+(m.intercept<0?'− ':'+ ')+fmt(Math.abs(m.intercept)):'—')+'</strong></div></div><p class="small">采用含截距的一元最小二乘回归。相关关系不能单独证明因果；模型不应直接外推到样本范围之外。'+(m&&m.rSquared===null?' Y 值恒定，R² 未定义。':'')+'</p><div class="button-row">'+button('analysis-save','保存分析记录','secondary',!m?'disabled':'')+button('analysis-report','导出报告','primary',!m?'disabled':'')+'</div></section></div><section class="analysis-related"><h3>相关知识</h3><div>'+[['math-probability','均值与方差'],['data-regression','回归与预测'],['data-quality','数据定义与质量']].map(([id,label])=>{const c=courses.find(c=>c.id===id)||courses.find(c=>c.title.includes(label.slice(0,2)));return c?link(learnHref(c.id),icon('book')+'<span>'+esc(c.title)+'</span>'+icon('arrow')):'';}).join('')+'</div></section></div>';
}
function parseCurrent(){
  try{const d=prepareDataset(tool.text,{header:tool.header,delimiter:tool.delimiter,name:tool.name});tool.dataset=d;tool.error='';const nums=d.summaries.map((s,i)=>[s.numericCount,i]).filter(item=>item[0]>0);tool.x=nums[0]?.[1]||0;tool.y=nums.find(x=>x[1]!==tool.x)?.[1]??0;}
  catch(error){tool.error=error.message;}
}
function reportText(pair){
  return '# 数据分析记录\n\n数据：'+tool.dataset.name+'\n\n行数：'+tool.dataset.rows.length+'；完整数值配对：'+pair.valid+'；排除：'+pair.excluded+'\n\nX（第 '+(tool.x+1)+' 列）：'+tool.dataset.headers[tool.x]+'\n\nY（第 '+(tool.y+1)+' 列）：'+tool.dataset.headers[tool.y]+'\n\ny = '+fmt(pair.model.slope)+'x + ('+fmt(pair.model.intercept)+')\n\nR²：'+fmt(pair.model.rSquared)+'\n\n方法：含截距的一元最小二乘回归。空值及非数值配对被排除；未修改原数据。相关不等于因果，外推须另行验证。\n\n生成时间：'+new Date().toISOString()+'\n';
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
  if(!action.startsWith('analysis-'))return false;
  if(action==='analysis-sample'){tool.loadTicket++;Object.assign(tool,{text:sampleCSV,name:'学习时长示例',header:true,delimiter:'auto',dataset:prepareDataset(sampleCSV,{name:'学习时长示例'}),x:1,y:2,error:''});render();}
  if(action==='analysis-tab'){tool.tab=value;render();}
  if(action==='analysis-export'){notify(downloadText('数据.csv',csvExport([tool.dataset.headers,...tool.dataset.rows],{bom:true}),'text/csv')?'数据已导出':'下载失败，请稍后重试');}
  if(action==='analysis-report'||action==='analysis-save'){
    const pair=analyzePair(tool.dataset,tool.x,tool.y);if(!pair.model){notify(pair.error);return true;}
    const summary=reportText(pair);
    if(action==='analysis-report')notify(downloadText('数据分析报告.md',summary,'text/markdown')?'分析报告已导出':'下载失败，请稍后重试');
    else {state.analysisRecords.push({id:'analysis-'+(globalThis.crypto?.randomUUID?.()||Date.now()),title:tool.dataset.headers[tool.x]+' 与 '+tool.dataset.headers[tool.y],at:new Date().toISOString(),sourceName:tool.dataset.name,rowCount:tool.dataset.rows.length,xColumn:tool.dataset.headers[tool.x],yColumn:tool.dataset.headers[tool.y],summary,parameters:{xIndex:tool.x,yIndex:tool.y,valid:pair.valid,excluded:pair.excluded,slope:pair.model.slope,intercept:pair.model.intercept,rSquared:pair.model.rSquared}});notify(saveState(state)?'分析摘要已保存到我的作品':'保存失败，请导出报告保留结果');}
  }
  return true;
}

export function handleToolsSubmit(event,replaceSearchRoute) {
  if (event.target?.id !== 'search-workbench-form') return false;
  event.preventDefault();
  replaceSearchRoute(currentSearchHref());
  globalThis.document?.getElementById(view.globalSearch?.trim() ? 'computer-search-results' : 'global-search')?.focus();
  return true;
}
export function handleToolsChange(event,render){
  const el=event.target;
  if(!el.id?.startsWith('analysis-'))return false;
  if(el.id==='analysis-file'){
    const file=el.files?.[0];if(!file)return true;
    const ticket=++tool.loadTicket;
    if(file.size>2*1024*1024){tool.error='文件超过 2 MB，请先筛选需要的数据。';render();return true;}
    file.text().then(text=>{if(ticket!==tool.loadTicket)return;tool.text=text;tool.name=file.name;parseCurrent();if(location.hash.startsWith('#/analysis'))render();}).catch(()=>{if(ticket!==tool.loadTicket)return;tool.error='无法读取文件，请重新选择 UTF-8 CSV。';if(location.hash.startsWith('#/analysis'))render();});
    return true;
  }
  if(el.id==='analysis-header'){tool.header=el.checked;parseCurrent();}
  if(el.id==='analysis-delimiter'){tool.delimiter=el.value==='tab'?'\t':el.value;parseCurrent();}
  if(el.id==='analysis-x')tool.x=Number(el.value);
  if(el.id==='analysis-y')tool.y=Number(el.value);
  render();return true;
}
