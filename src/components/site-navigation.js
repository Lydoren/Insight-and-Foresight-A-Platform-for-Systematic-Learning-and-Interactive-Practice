import { shellArt } from './shell-art.js';
import { esc, icon, link, sectionIcon } from './ui.js';
import { smallIllustratedIcon } from './illustrated-icon.js';
import { courseSectionIndex } from '../content/course-section-index.js';
import { visualSeriesLocation } from './visual-series-return.js';
import { traceTopics } from '../content/trace-topics.js';
import { siteName, shortSiteName } from '../core/brand.js';

const researchHref = '#/computer-visual/catalogue/research';
export const navItems = [
  ['home','首页'], ['computer-visual','可视化实验'], ['computer','课程路线'],
  ['map','知识图谱'], ['practice','编程练习'], ['computer-studio/project','项目开发'], ['research','科研复现'],
];

const navIcons = { home:'home', computer:'course', 'computer-visual':'lab', map:'graph',
  practice:'practice', 'computer-studio/project':'project', research:'research' };
const compactLabels = { home:'首页', 'computer-visual':'实验', computer:'课程', map:'图谱',
  practice:'编程', 'computer-studio/project':'项目', research:'科研' };

const visualOverview = '#/computer-visual';
const visualCatalogue = visualOverview + '/catalogue';
const visualRailGroups = [
  ['浏览实验', [
    ['实验总览', visualOverview, 'play'],
    ['实验目录', visualCatalogue, 'book'],
  ]],
  ['专题系列', [
    ['算法可视化', visualOverview + '/series/algorithms', 'graph', '#/algorithm-workbench'],
    ['二维与三维', visualOverview + '/series/spatial', 'cube', '#/spatial-computing'],
    ['系统与硬件', visualOverview + '/series/systems', 'settings'],
  ]],
  ['独立工作台', [
    ['数据分析台', '#/analysis', 'chart'],
    ['报文逐跳', '#/experiments/packetRoute', 'route'],
    ['保存点实验', '#/experiments/batchSavepoint', 'save'],
  ]],
];
const traceRailGroups = [
  ['', [['学习路径', visualOverview + '/series/algorithms', 'route']]],
  ['算法对照', Object.entries(traceTopics).map(([key, [title, , glyph]]) =>
    [title, '#/algorithm-workbench/' + key, glyph])],
  ['更多实验', [['二维与三维', '#/spatial-computing', 'cube'], ['实验目录', visualCatalogue, 'book']]],
];
const graphRailGroups = [
  ['看概念', [
    ['概念导航', '#/map', 'target'],
    ['先修关系网', '#/map/network/focus', 'route'],
    ['完整关系图', '#/map/network', 'network'],
    ['概念邻域', '#/map/neighborhood', 'neighborhood'],
  ]],
  ['看课程', [
    ['知识树', '#/map/tree', 'tree'],
    ['学习路线', '#/map/route', 'route'],
    ['课程全景', '#/map/panorama', 'panorama'],
    ['课程矩阵', '#/map/matrix', 'matrix'],
  ]],
];
const project = '#/computer-studio/project';
const projectRailGroups = [
  ['', [['项目总览', project, 'tiles', '#/projects']]],
  ['应用开发', [
    ['网页任务看板', project + '/browser', 'monitor'],
    ['答题学习页', project + '/quiz', 'hat', '#/project/learning-web'],
    ['图片尺寸工具', project + '/image-tool', 'picture', '#/project/image-tool'],
    ['三维展台渲染', project + '/render-stage', 'cube'],
    ['任务取舍', project + '/planner', 'calendar', '#/project/schedule'],
  ]],
  ['服务与数据', [
    ['学习记录服务', project + '/service', 'database'],
    ['数据看板', project + '/dashboard', 'data', '#/project/dashboard'],
    ['任务耗时预测', project + '/prediction', 'chart'],
    ['器材领用批次', project + '/batch', 'table'],
  ]],
  ['系统与硬件', [
    ['传感器采集', project + '/sensor', 'chip'],
    ['表达式编译器', project + '/compiler', 'terminal'],
    ['可恢复记录簿', project + '/journal', 'save'],
    ['教学拓扑验收', project + '/topology', 'graph'],
  ]],
];
const researchRailGroups = [
  ['做研究', [
    ['研究路线', '#/computer/research', 'rocket'],
    ['复现实验目录', researchHref, 'flask'],
    ['可用性复测', '#/usability-lab', 'notes'],
  ]],
  ['设计与分析', [
    ['变量与对照', '#/experiment-design', 'sliders'],
    ['可复现分析', '#/reproduce', 'chart'],
  ]],
];

const indices = {
  'computer-visual': { groups:visualRailGroups, label:'实验索引', glyph:'flask' },
  map: { groups:graphRailGroups, label:'图谱索引', glyph:'graph' },
  computer: { groups:courseSectionIndex.groups, label:'课程索引', glyph:'compass' },
  'computer-studio/project': { groups:projectRailGroups, label:'项目索引', glyph:'cube' },
  research: { groups:researchRailGroups, label:'科研索引', glyph:'scope' },
};
const sectionLinks = Object.fromEntries(Object.entries(indices).map(([id, index]) =>
  [id,index.groups.flatMap(([,links]) => links)]));

function navigationLink(id, label, displayLabel = label) {
  const attributes = displayLabel === label ? '' : ' aria-label="' + esc(label) + '"';
  const href = id === 'practice' ? '#/code/catalogue' : id === 'research' ? researchHref : '#/' + id;
  return '<a href="' + href + '" data-site-section="' + id + '"' + attributes + '>'
    + smallIllustratedIcon(navIcons[id]) + '<span>' + esc(displayLabel) + '</span></a>';
}

const matchesRoute = (hash, href) => hash === href || hash.startsWith(href + '/');

function currentSectionLink(links, hash) {
  return links.filter(([, href,, alias]) => matchesRoute(hash, href) || alias && matchesRoute(hash, alias))
    .reduce((best, candidate) => !best || candidate[1].length > best[1].length ? candidate : best, null);
}

export function visualRailCurrentHref(hash) {
  if (matchesRoute(hash, researchHref)) return null;
  const active = currentSectionLink(sectionLinks['computer-visual'], hash)?.[1];
  if (active && active !== visualOverview) return active;
  const series = visualSeriesLocation(hash);
  if (series) return series.section;
  if (hash === '#/experiments') return visualOverview;
  if (hash.startsWith('#/experiments/')) return visualCatalogue;
  return active ?? null;
}

export function sectionRailCurrentHref(section, hash) {
  if (!Object.hasOwn(sectionLinks, section)) return null;
  if (section === 'computer-visual') return visualRailCurrentHref(hash);
  if (section === 'computer') {
    if (hash === '#/computer-studio') return '#/computer-studio/typing';
    if (matchesRoute(hash, '#/learn')) {
      const [, , course, chapter] = hash.split('/');
      const { byCourse, byChapter } = courseSectionIndex;
      const owner = byChapter[course + '/' + chapter] ?? (Object.hasOwn(byCourse, course) ? byCourse[course] : null);
      return owner ? '#/computer/' + owner : '#/computer/catalogue';
    }
  }
  return currentSectionLink(sectionLinks[section], hash)?.[1] ?? null;
}

export function sectionRailMarkup(section, traces = false) {
  if (!Object.hasOwn(indices, section)) return '';
  const { groups, label:menuLabel, glyph } = traces
    ? { groups:traceRailGroups, label:'算法索引', glyph:'layers' } : indices[section];
  const graph = section === 'map';
  const themed = !graph && section !== 'computer-visual';
  const title = navItems.find(([id]) => id === section)[1];
  const groupIcon = (href, art) => graph && href !== '#/map' && href !== '#/map/network/focus'
    ? '<img src="assets/shiji-graph-' + art + '.webp" alt="" width="28" height="24" loading="lazy">'
    : sectionIcon(art);
  const rows = groups.map(([name, links, folded], index) => {
    const label = 'lab-rail-group-' + index;
    const items = '<ul>' + links.map(([text, href, art]) =>
      '<li><a href="' + href + '"' + (graph ? ' data-map-route="' + href + '"' : '') + '>'
      + groupIcon(href, art) + '<span>' + esc(text) + '</span></a></li>').join('') + '</ul>';
    if (folded) return '<details class="lab-rail-group rail-disclosure"><summary>' + esc(name)
      + '<span class="lab-rail-chevron" aria-hidden="true"></span></summary>' + items + '</details>';
    return '<div class="lab-rail-group"' + (name ? ' role="group" aria-labelledby="' + label + '"' : '') + '>'
      + (name ? '<p id="' + label + '">' + esc(name) + '</p>' : '') + items + '</div>';
  }).join('');
  const guide = section === 'research'
    ? '<img src="assets/studio-typing-correct.webp?v=2" alt="" width="220" height="220" loading="lazy" decoding="async">'
    : themed ? '' : '<img src="assets/shiji-stickers/lab-observe.webp" alt="" width="235" height="250" loading="lazy" decoding="async">';
  return '<nav class="lab-rail-nav' + (themed ? ' section-index' : '') + '" aria-label="' + esc(title) + '页面索引">'
    + (themed ? '<div class="section-index-brand" aria-hidden="true">' + icon('flask') + esc(siteName) + '</div>' : '')
    + '<div class="lab-rail-title" aria-hidden="true">' + sectionIcon(glyph) + '<strong>' + esc(title) + '</strong></div>'
    + '<button type="button" class="lab-rail-toggle" aria-expanded="false" aria-controls="lab-rail-links">'
    + sectionIcon(themed ? 'list' : 'layers') + '<strong>' + menuLabel + '</strong>'
    + '<span class="lab-rail-current"></span><span class="lab-rail-chevron" aria-hidden="true"></span></button>'
    + '<div class="lab-rail-groups" id="lab-rail-links">' + rows + '</div>'
    + (guide ? '<div class="lab-rail-guide" aria-hidden="true">' + guide + '</div>' : '') + '</nav>';
}

// Move only the rail's own scrollbar. Lesson restore and anchor links own the page scroll.
function revealRailItem(container, item) {
  if (!item || container.scrollHeight <= container.clientHeight) return;
  const box = container.getBoundingClientRect();
  const bounds = item.getBoundingClientRect();
  if (bounds.bottom > box.bottom) container.scrollTop += bounds.bottom - box.bottom + 8;
  else if (bounds.top < box.top) container.scrollTop += bounds.top - box.top - 8;
}

function mountGroupedRail(rail, section, traces) {
  rail.innerHTML = sectionRailMarkup(section, traces);
  const nav = rail.querySelector('nav');
  const toggle = nav.querySelector('.lab-rail-toggle');
  const groups = nav.querySelector('.lab-rail-groups');
  const isExpanded = () => toggle.getAttribute('aria-expanded') === 'true';
  const setExpanded = expanded => toggle.setAttribute('aria-expanded', String(expanded));
  const isOpenOnCompactLayout = () => isExpanded() && toggle.getClientRects().length > 0;
  const close = () => {
    setExpanded(false);
    toggle.focus({ preventScroll: true });
  };
  toggle.addEventListener('click', () => {
    setExpanded(!isExpanded());
    if (!isExpanded() || !nav.classList.contains('section-index')) return;
    const selected = groups.querySelector('a[aria-current]');
    const group = selected?.closest('details');
    if (group) group.open = true;
    revealRailItem(groups, selected);
  });
  nav.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !isOpenOnCompactLayout()) return;
    event.preventDefault();
    close();
  });
  nav.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest('a') && isOpenOnCompactLayout()) close();
  });
}

function updateSectionRail(header, section, hash) {
  const rail = header.ownerDocument.getElementById('site-section-rail');
  if (!rail) return;
  rail.hidden = !Object.hasOwn(indices, section);
  if (rail.hidden) {
    delete rail.dataset.sectionRoute;
    return;
  }
  const traces = section === 'computer-visual' && matchesRoute(hash, '#/algorithm-workbench');
  if (rail.dataset.section !== section || rail.hasAttribute('data-algorithms') !== traces) {
    rail.dataset.section = section;
    rail.toggleAttribute('data-algorithms', traces);
    mountGroupedRail(rail, section, traces);
    delete rail.dataset.sectionRoute;
  }
  const activeHref = traces ? '#/algorithm-workbench/' + (hash.split('/')[2] || 'search')
    : sectionRailCurrentHref(section, hash);
  let current;
  for (const anchor of rail.querySelectorAll('a')) {
    if ((anchor.getAttribute('data-map-route') || anchor.getAttribute('href')) === activeHref) {
      anchor.setAttribute('aria-current', 'location');
      current = anchor;
    } else anchor.removeAttribute('aria-current');
  }
  rail.querySelector('.lab-rail-current').textContent = current?.textContent ?? '';
  if (rail.dataset.sectionRoute !== hash) {
    const toggle = rail.querySelector('.lab-rail-toggle');
    toggle.setAttribute('aria-expanded', 'false');
    rail.dataset.sectionRoute = hash;
    if (rail.querySelector('.section-index')) {
      for (const group of rail.querySelectorAll('details')) group.open = Boolean(current && group.contains(current));
      rail.scrollTop = 0;
      if (!toggle.getClientRects().length) revealRailItem(rail, current);
    }
  }
}

export function updateSiteNavigation(header,footer,items,section) {
  const hash = header.ownerDocument.defaultView.location.hash || '#/home';
  if (matchesRoute(hash, '#/learn') || matchesRoute(hash, '#/computer-studio/typing') || hash === '#/computer-studio') section = 'computer';
  if (matchesRoute(hash, researchHref) || matchesRoute(hash, '#/computer/research')
    || matchesRoute(hash, '#/usability-lab') || matchesRoute(hash, '#/reproduce') || matchesRoute(hash, '#/experiment-design')) section = 'research';
  if (matchesRoute(hash, '#/computer-studio/project')) section = 'computer-studio/project';
  header.ownerDocument.body.dataset.learningSection = section;
  updateSectionRail(header, section, hash);
  if (!header.querySelector('.site-navigation')) {
    const links = items.map(([id,label])=>navigationLink(id,label)).join('');
    const compact = items.filter(([id])=>Object.hasOwn(compactLabels,id))
      .map(([id,label])=>navigationLink(id,label,compactLabels[id])).join('');
    header.innerHTML = '<div class="header-inner site-navigation">'
      +'<a class="brand" href="#/home" aria-label="'+esc(siteName)+'">'
      +'<img src="'+shellArt('shiji-compass.webp')+'" alt="" width="49" height="49"><span class="brand-full">'+esc(siteName)+'</span><span class="brand-short">'+esc(shortSiteName)+'</span></a>'
      +'<nav class="main-nav" aria-label="主要导航">'+links+'</nav>'
      +link('#/search',icon('search')+'<span>搜索</span>','header-search')
      +'<a class="user-link" href="#/me" data-site-section="me">'+smallIllustratedIcon('notes')+'<span>我的学习</span></a>'
      +'<nav class="site-compact-nav" aria-label="移动端导航">'+compact+'</nav></div>';
    mountNavigationLight(header.querySelector('.main-nav'));
    mountNavigationLight(header.querySelector('.site-compact-nav'));
    footer.innerHTML='<span>'+esc(siteName)+' · 可视化计算与编程实践</span>';
    mountPageTop(footer);
  }
  for (const element of header.querySelectorAll('[data-site-section]')) {
    const active=element.dataset.siteSection===section;
    element.classList.toggle('active',active);
    if(active)element.setAttribute('aria-current','page');
    else element.removeAttribute('aria-current');
  }
  footer.hidden=section==='practice';
}

export function mountNavigationLight(nav) {
  const { body, defaultView:viewport } = nav.ownerDocument;
  const mouse = viewport.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const reduced = viewport.matchMedia('(prefers-reduced-motion: reduce)');
  const forced = viewport.matchMedia('(forced-colors: active)');
  let frame = null;
  let x = 0;
  let y = 0;
  const enabled = () => mouse.matches && !reduced.matches && !forced.matches && !body.classList.contains('reduce-motion');

  function clear() {
    if (frame !== null) viewport.cancelAnimationFrame(frame);
    frame = null;
    nav.removeAttribute('data-nav-glow');
  }

  function illuminate() {
    frame = null;
    if (!enabled()) { clear(); return; }
    const box = nav.getBoundingClientRect();
    if (!box.width || !box.height || x < box.left || x > box.right || y < box.top || y > box.bottom) {
      clear();
      return;
    }
    nav.style.setProperty('--nav-light-x', (x - box.left).toFixed(1) + 'px');
    nav.style.setProperty('--nav-light-y', (y - box.top).toFixed(1) + 'px');
    nav.toggleAttribute('data-nav-glow', true);
  }

  nav.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    if (!enabled()) { clear(); return; }
    x = event.clientX;
    y = event.clientY;
    if (frame === null) frame = viewport.requestAnimationFrame(illuminate);
  }, { passive: true });
  nav.addEventListener('pointerleave', clear);
  nav.addEventListener('pointercancel', clear);
  for (const media of [mouse, reduced, forced]) media.addEventListener('change', clear);
}

function mountPageTop(footer) {
  const doc = footer.ownerDocument;
  const viewport = doc.defaultView;
  const button = doc.createElement('button');
  button.type = 'button';
  button.hidden = true;
  button.className = 'site-page-top';
  button.setAttribute('aria-label', '回到页首');
  button.innerHTML = icon('arrow') + '<span>回到页首</span>';
  footer.after(button);

  const controls = 'a,button,input,select,textarea,summary,[role="button"],[role="slider"],[contenteditable="true"]';
  function overlapsControl() {
    const { left, top, right, bottom } = button.getBoundingClientRect();
    const horizontal = [left + 3, (left + right) / 2, right - 3];
    const vertical = [top + 3, (top + bottom) / 2, bottom - 3];
    return horizontal.some(x => vertical.some(y => doc.elementsFromPoint(x, y).some(element => {
      const target = element.closest(controls);
      return target && target !== button;
    })));
  }

  const update = () => {
    const pastFirstScreen = viewport.scrollY > Math.max(560, viewport.innerHeight);
    if (doc.activeElement === button) return;
    button.hidden = !pastFirstScreen;
    if (button.hidden) return;
    delete button.dataset.corner;
    if (!overlapsControl()) return;
    button.dataset.corner = 'start';
    button.hidden = overlapsControl();
  };
  let scheduled = false;
  const scheduleUpdate = () => {
    if (scheduled) return;
    scheduled = true;
    viewport.requestAnimationFrame(() => {
      scheduled = false;
      update();
    });
  };
  doc.addEventListener('scroll', scheduleUpdate, { passive: true, capture: true });
  viewport.addEventListener('resize', scheduleUpdate);
  viewport.addEventListener('hashchange', scheduleUpdate);
  button.addEventListener('blur', scheduleUpdate);
  button.addEventListener('click', () => {
    viewport.scrollTo({ top: 0, behavior: 'instant' });
    focusPageTitle(doc.getElementById('main'));
    update();
  });
  scheduleUpdate();
}
export function focusPageTitle(main) {
  const heading=main.querySelector('h1');
  if (!heading) {main.focus({preventScroll:true});return;}
  heading.tabIndex=-1;
  heading.classList.add('site-route-heading');
  heading.focus({preventScroll:true});
}
