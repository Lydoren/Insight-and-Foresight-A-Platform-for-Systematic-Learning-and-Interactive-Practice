import { courses, esc, icon, learnHref, link, state } from '../core/context.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { computerChapterIds, computerModuleById } from '../content/computer-roadmap.js';
import { courseDependencies } from '../content/course-system.js';
import { chapterActionLinks } from '../tools/chapter-actions.js';
import { chooseCourseContinuation } from '../tools/course-continuation.js';
import { computerDirectionResources } from '../tools/computer-direction-resources.js';
import { computerGroups, modulePrerequisitePath } from '../tools/computer-path.js';
import { studioMaterials } from '../tools/studio-materials.js';
import { calculusDirectionPreview, mountCalculusDirectionPreview } from './calculus-direction-preview.js';
import { mountOsDirectionPreview, osDirectionPreview } from './os-direction-preview.js';
import { mountNetworkDirectionPreview, networkDirectionPreview } from './network-direction-preview.js';
import { databaseDirectionPreview, mountDatabaseDirectionPreview } from './database-direction-preview.js';
import { batchStudyLinks } from '../tools/batch-study-links.js';
import { packetRouteLab, topologyProject } from '../tools/network-direction-preview.js';

const byCourse = new Map(courses.map(course=>[course.id,course]));
const moduleHref = id => '#/computer/' + id;
const sections = {
  courses: { label:'课程与先修', compact:'课程', art:'course' },
  labs: { label:'可视化实验', compact:'实验', art:'lab' },
  code: { label:'编程练习', compact:'编程', art:'code' },
  projects: { label:'应用项目', compact:'项目', art:'project' },
  research: { label:'科研方向', compact:'科研', art:'research' },
};
const labImages = {
  'spatial-computing':'shiji-spatial-observer.webp',
  depthBuffer:'depth-buffer-observatory.webp',
  diffuseLighting:'diffuse-lighting-shiji.webp',
  virtualMemoryTrace:'virtual-memory-observatory.webp',
  scheduler:'scheduling-observatory.webp',
  sqlWorkbench:'sql-observatory.webp',
  dnsCache:'dns-cache-observatory.webp',
  gitMerge:'git-merge-observatory.webp',
  kmeans:'kmeans-shiji-mobile.webp',
  cableEcho:'cable-echo-shiji-mobile.webp',
};

function jumpItems(keys, compact) {
  return keys.map(key => {
    const item = sections[key];
    return '<button type="button" data-direction-jump="' + key + '" aria-label="' + item.label
      + '" aria-controls="direction-section-' + key + '"'
      + (key === 'courses' ? ' aria-current="location"' : '') + '>'
      + (compact ? illustratedIcon(item.art) : '')
      + '<span class="cd-label">' + item.label + '</span>'
      + (compact ? '<span class="cd-label-short" aria-hidden="true">' + item.compact + '</span>' : '') + '</button>';
  }).join('');
}

function directory(module, keys) {
  const groups = computerGroups.map(([title, modules], index) =>
    '<details class="cd-direction-group" id="direction-group-' + index + '"' + (modules.includes(module) ? ' open' : '')
    + '><summary>' + esc(title) + icon('arrow') + '</summary><ul>'
    + modules.map(item => '<li><a href="' + moduleHref(item.id) + '"'
      + (module === item ? ' aria-current="page"' : '') + '>' + esc(item.title) + '</a></li>').join('')
    + '</ul></details>').join('');
  return '<aside class="cd-sidebar" aria-label="课程方向目录"><h2>本页导航</h2><nav class="cd-side-links" aria-label="本页导航">'
    + jumpItems(keys,false) + '</nav><details class="cd-directory" id="direction-picker" data-direction-directory open>'
    + '<summary><span class="cd-desktop-picker">按方向选课</span><span class="cd-mobile-picker">切换学习方向</span>'
    + icon('arrow') + '</summary><div>' + link(moduleHref('catalogue'),'搜索课程和章节 ' + icon('search'),'cd-search')
    + groups + '</div></details></aside>';
}

function prerequisiteBand(module) {
  const deps = ids => ids.map(id=>link(moduleHref(id),esc(computerModuleById.get(id).title) + icon('arrow'))).join('');
  const direct = module.prerequisites;
  const advanced = module.advancedPrerequisites || [];
  const path = modulePrerequisitePath(module.id);
  if (!direct.length && !advanced.length) return '';
  return '<div class="cd-prereqs"><div><h3>前置模块</h3>' + deps(direct) + '</div>'
    + (advanced.length ? '<div><h3>进阶补修</h3>' + deps(advanced) + '</div>' : '') + '</div>'
    + (path.length > 2 ? '<details class="cd-sequence" id="direction-prerequisite-path"><summary>完整先修顺序 ' + icon('arrow') + '</summary>'
      + '<nav aria-label="模块先修顺序">' + path.map(item=>item === module ? '<strong>' + esc(item.title) + '</strong>'
        : link(moduleHref(item.id),esc(item.title))).join('') + '</nav></details>' : '');
}

function chapterLine(course, chapter) {
  const { labs, code } = chapterActionLinks(course,chapter,{scope:'computer'});
  const quick = (prefix, items) => items.map(item => '<a class="cd-chapter-action" href="' + esc(item.href)
    + '" aria-label="' + esc(prefix + ' · ' + item.label) + '">' + (items.length > 1 ? esc(item.label) : prefix) + '</a>').join('');
  const studio = studioMaterials(chapter).map(({ href, label }) =>
    link(href, esc(label), 'cd-chapter-action')).join('');
  return '<li>' + link(learnHref(course.id,chapter.id),icon('book') + esc(chapter.title),'cd-chapter')
    + '<div>' + quick('实验',labs) + quick('写代码',code) + studio + '</div></li>';
}

function courseCard(course, position, completedKeys) {
  const chapters = course.chapters.filter(chapter => computerChapterIds.has(chapter.id));
  const { next, label, done } = chooseCourseContinuation(course.id, chapters, completedKeys, state.lastLesson);
  const prereqs = (courseDependencies[course.id] || []).map(id=>byCourse.get(id)).filter(Boolean);
  const focused = course.id === 'cs-graphics' ? chapters.find(chapter=>chapter.id === 'cs-graphics-diffuse-lighting') : chapters[1];
  const preview = position === 0 && chapters.length
    ? '<ul class="cd-preview">' + [...new Set([chapters[0], focused || chapters[0]])].map(chapter=>chapterLine(course,chapter)).join('') + '</ul>'
    : '';
  const start = next ? link(learnHref(course.id,next.id),icon('play') + (label === '开始课程' ? '从第一章开始' : label),'cd-start-course') : '';
  return '<article class="cd-course-card">' + start + '<details class="cd-course" id="direction-course-' + course.id + '">'
    + '<summary data-roadmap-course aria-label="查看课程 ' + esc(course.title) + '">'
    + '<span class="cd-course-name">' + illustratedIcon('course') + '<strong>' + esc(course.title) + '</strong></span>'
    + '<span class="cd-course-toggle">查看章节 ' + icon('arrow') + '</span></summary>'
    + '<div class="cd-course-body"><p>' + esc(course.outcome || course.summary) + '</p>'
    + '<p><strong>已完成 ' + done + ' / ' + chapters.length + ' 节</strong></p>'
    + (prereqs.length ? '<div class="cd-course-prior"><strong>课程先修</strong>'
      + prereqs.map(prior=>link(learnHref(prior.id),esc(prior.title))).join('') + '</div>' : '')
    + '<ol>' + chapters.map(chapter=>chapterLine(course,chapter)).join('') + '</ol></div></details>' + preview + '</article>';
}

function resourceCard(item, key) {
  const sourceImage = key === 'labs' ? labImages[item.id] : null;
  const art = sourceImage ? '<img class="cd-resource-art" src="assets/' + sourceImage + '" alt="" loading="lazy" width="152" height="86">'
    : illustratedIcon(sections[key].art);
  return '<li class="cd-resource" data-direction-entry="' + esc(item.id) + '"><a href="' + esc(item.href) + '">'
    + art + '<span>' + esc(item.label) + '</span>' + icon('arrow') + '</a>'
    + (item.chapter && item.lessonHref ? link(item.lessonHref,esc(item.chapter.title),'cd-source-lesson') : '')
    + (item.detail ? '<p>' + esc(item.detail) + '</p>' : '') + '</li>';
}

function directionSection(key, contents, classes = '') {
  return '<section class="cd-section ' + classes + '" data-direction-section="' + key
    + '" id="direction-section-' + key + '" aria-labelledby="direction-title-' + key + '">'
    + '<h2 class="cd-section-title" id="direction-title-' + key + '" tabindex="-1">' + sections[key].label + '</h2>'
    + contents + '</section>';
}

function groupedSection(key, groups) {
  if (!groups.length) return '';
  return directionSection(key,groups.map(({course,entries})=>
    '<div class="cd-resource-group"><h3>' + esc(course.title) + '</h3><ul>'
    + entries.map(item=>resourceCard(item,key)).join('') + '</ul></div>').join(''));
}

function hero(module, resources) {
  const primary = module.startHref || (module.start && learnHref(module.start.courseId,module.start.chapterId));
  const labs = resources.labs.flatMap(group=>group.entries);
  const demo = module.id === 'algorithms' ? {href:'#/algorithm-workbench'}
    : labs.find(item=>item.id === module.labId) || labs[0];
  const isCalculus = module.id==='calculus';
  const isSystems = module.id==='systems';
  const isNetwork = module.id==='networks';
  const isDatabase = module.id==='data';
  const [categoryTitle = module.category] = computerGroups.find(([,items])=>items.includes(module)) || [];
  return '<header class="cd-hero"><div class="cd-hero-copy"><nav aria-label="当前课程位置">'
    + link('#/computer','课程路线') + '<span aria-hidden="true">/</span><span>' + esc(categoryTitle) + '</span></nav>'
    + '<h1>' + esc(module.title) + '</h1><p>' + esc(isCalculus?'从变化率到模型优化'
      : isSystems?'追踪任务怎样运行、等待并写入磁盘':isNetwork?'从一跳转发走到端到端':isDatabase?'让每笔改动都有证据':module.goal) + '</p><div class="cd-hero-actions">'
    + (primary ? link(primary,icon('play') + (module.id === 'foundations' ? '开始打字训练' : '开始课程'),'cd-play') : '')
    + (demo && !isCalculus && !isSystems && !isNetwork && !isDatabase ? link(demo.href,icon('flask') + '动手实验','cd-experiment') : '')
    + (isCalculus ? link('#/experiments/gradientBacktrack/from/n-math-gradient-methods-backtracking',icon('curve')+' 步长回溯实验','cd-experiment') : '')
    + (isSystems ? link('#/computer-studio/project/journal',icon('cube')+' 恢复实作','cd-experiment') : '')
    + (isNetwork ? link(packetRouteLab,icon('flask')+' 逐跳实验','cd-experiment') : '')
    + (isNetwork ? link(topologyProject,icon('cube')+' 拓扑实作','cd-experiment cd-network-project') : '')
    + (isDatabase ? link(batchStudyLinks.project,icon('cube')+' 批次验收','cd-experiment') : '')
    + '</div></div>'
    + (isCalculus ? '<picture class="cd-hero-art"><source media="(max-width:800px)" srcset="assets/calculus-observatory-mobile.webp" width="680" height="321">'
      + '<img src="assets/calculus-observatory.webp" alt="" width="930" height="255" fetchpriority="high"></picture>'
      : isSystems ? '<picture class="cd-hero-art"><source media="(max-width:800px)" srcset="assets/os-direction-observatory-mobile.webp" width="579" height="339">'
        + '<img src="assets/os-direction-observatory.webp" alt="" width="895" height="256" fetchpriority="high"></picture>'
      : isNetwork ? '<picture class="cd-hero-art"><source media="(max-width:800px)" srcset="assets/network-direction-observatory-mobile.webp" width="622" height="410">'
        + '<img src="assets/network-direction-observatory.webp" alt="" width="944" height="262" fetchpriority="high"></picture>'
      : isDatabase ? '<picture class="cd-hero-art"><source media="(max-width:800px)" srcset="assets/database-direction-observatory-mobile.webp" width="679" height="331">'
        + '<img src="assets/database-direction-observatory.webp" alt="" width="899" height="334" fetchpriority="high"></picture>'
      : '<picture class="cd-hero-art"><source media="(max-width: 800px)" srcset="assets/direction-blueprint-shiji-mobile.webp" '
        + 'width="433" height="195"><img src="assets/direction-blueprint-shiji.webp" alt="拾迹用尺子在蓝图上画出学习路线" '
        + 'width="630" height="258" fetchpriority="high"></picture>') + '</header>';
}

export function computerDirectionPage(module,{ support, bridges, reference, research }) {
  const resources = computerDirectionResources(module);
  const keys = ['courses', ...['labs','code','projects'].filter(key => resources[key].length), ...(research ? ['research'] : [])];
  const catalog = module.courseIds.map(id=>byCourse.get(id)).filter(Boolean);
  const completedKeys = new Set(state.completed);
  const isCalculus=module.id==='calculus';
  const isSystems=module.id==='systems';
  const isNetwork=module.id==='networks';
  const isDatabase=module.id==='data';
  return '<div class="page cs-main cs-roadmap cd-page'+(isCalculus?' cd-calculus':isSystems?' cd-os':isNetwork?' cd-network':isDatabase?' cd-database':'')+'" data-cs-module="' + module.id + '" data-direction-page>'
    + hero(module,resources) + '<nav class="cd-jump" aria-label="当前方向入口" data-direction-nav style="--cd-jump-count:'
    + keys.length + '">' + jumpItems(keys,true) + '</nav>' + (isCalculus?calculusDirectionPreview():isSystems?osDirectionPreview():'')
    + '<div class="cd-workspace">' + directory(module,keys)
    + '<div class="cd-main rp-main">' + (isNetwork?networkDirectionPreview():isDatabase?databaseDirectionPreview():'') + directionSection('courses',prerequisiteBand(module)
      + '<div class="cd-course-list rp-course-list">' + catalog.map((course, position) => courseCard(course, position, completedKeys)).join('') + '</div>', 'cd-courses')
    + groupedSection('labs',resources.labs) + groupedSection('code',resources.code)
    + (resources.projects.length ? directionSection('projects','<ul class="cd-projects">'
      + resources.projects.map(item=>resourceCard(item,'projects')).join('') + '</ul>') : '')
    + (research ? directionSection('research',research,'rp-research') : '')
    + support + bridges + reference + '</div></div></div>';
}

export function mountComputerDirection(root, options) {
  const bar = root.querySelector('[data-direction-nav]');
  const directory = root.querySelector('[data-direction-directory]');
  const targets = [...root.querySelectorAll('[data-direction-section]')];
  const buttons = [...root.querySelectorAll('[data-direction-jump]')];
  const viewport = matchMedia('(max-width: 800px)');
  let frame;

  function syncDirectory() {
    directory.open = !viewport.matches;
  }

  function setCurrent(id) {
    for (const button of buttons) {
      if (button.dataset.directionJump === id) button.setAttribute('aria-current','location');
      else button.removeAttribute('aria-current');
    }
  }

  function syncCurrent() {
    frame = undefined;
    const threshold = bar.getBoundingClientRect().bottom + 35;
    const current = targets.findLast(section=>section.getBoundingClientRect().top <= threshold) || targets[0];
    setCurrent(current.dataset.directionSection);
  }

  function queueUpdate() {
    frame ??= requestAnimationFrame(syncCurrent);
  }

  root.addEventListener('click',event=>{
    const trigger = event.target.closest('[data-direction-jump]');
    if (!trigger) return;
    const id = trigger.dataset.directionJump;
    const heading = root.querySelector('#direction-title-' + id);
    heading.scrollIntoView({ block:'start', behavior:'instant' });
    heading.focus({ preventScroll:true });
    setCurrent(id);
  },options);
  viewport.addEventListener('change',syncDirectory,options);
  window.addEventListener('scroll',queueUpdate,{ ...options, passive:true });
  window.addEventListener('resize',queueUpdate,options);
  options.signal.addEventListener('abort',()=>{
    if (frame !== undefined) cancelAnimationFrame(frame);
  },{once:true});
  syncDirectory();
  queueUpdate();
  mountCalculusDirectionPreview(root,options);
  mountOsDirectionPreview(root,options);
  mountNetworkDirectionPreview(root,options);
  mountDatabaseDirectionPreview(root,options);
}
