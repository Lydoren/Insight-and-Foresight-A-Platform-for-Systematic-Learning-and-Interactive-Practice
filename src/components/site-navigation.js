import { esc, icon, link } from './ui.js';
import { illustratedIcon, smallIllustratedIcon } from './illustrated-icon.js';
import { visualSeriesLocation } from './visual-series-return.js';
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
const sectionLinks = {
  'computer-visual': visualRailGroups.flatMap(([, links]) => links),
  computer: [
    ['路线总览', '#/computer', 'course'], ['计算机基础', '#/computer/foundations', 'home'],
    ['全部课程与章节', '#/computer/catalogue', 'search'],
    ['数据结构与算法', '#/computer/algorithms', 'graph'],
    ['操作系统', '#/computer/systems', 'course'],
    ['组成与体系结构', '#/computer/hardware', 'lab'],
    ['计算机网络', '#/computer/networks', 'graph'],
    ['数据库方向', '#/computer/data', 'data'],
    ['线性代数', '#/computer/linear-algebra', 'course'], ['微积分', '#/computer/calculus', 'course'],
  ],
  map: graphRailGroups.flatMap(([, links]) => links),
  'computer-studio/project': [
    ['项目总览', '#/computer-studio/project', 'project'],
    ['答题学习页', '#/computer-studio/project/quiz', 'practice', '#/project/learning-web'],
    ['浏览器任务看板', '#/computer-studio/project/browser', 'project'],
    ['学习记录服务', '#/computer-studio/project/service', 'practice'],
    ['传感器采集', '#/computer-studio/project/sensor', 'lab'],
    ['表达式编译器实作', '#/computer-studio/project/compiler', 'code'],
    ['图片尺寸工具', '#/computer-studio/project/image-tool', 'image-resize', '#/project/image-tool'],
    ['任务取舍实作', '#/computer-studio/project/planner', 'calendar', '#/project/schedule'],
    ['数据看板实作', '#/computer-studio/project/dashboard', 'data', '#/project/dashboard'],
    ['三维展台渲染', '#/computer-studio/project/render-stage', 'lab'],
    ['任务耗时预测', '#/computer-studio/project/prediction', 'data'],
    ['可恢复记录簿', '#/computer-studio/project/journal', 'practice'],
    ['教学拓扑验收', '#/computer-studio/project/topology', 'graph'],
    ['器材领用批次', '#/computer-studio/project/batch', 'data'],
  ],
  research: [
    ['复现实验目录', researchHref, 'lab'], ['可用性复测', '#/usability-lab', 'research'],
    ['研究课程与路线', '#/computer/research', 'course'],
    ['变量与对照设计', '#/experiment-design', 'graph'], ['可复现分析', '#/reproduce', 'practice'],
  ],
};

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

function mountGroupedRail(rail, title, graph) {
  const groupIcon = (href, art) => graph && href !== '#/map' && href !== '#/map/network/focus'
    ? '<img src="assets/shiji-graph-' + art + '.webp" alt="" width="28" height="24" loading="lazy">'
    : icon(art);
  const groups = (graph ? graphRailGroups : visualRailGroups).map(([name, links], index) => {
    const label = 'lab-rail-group-' + index;
    return '<div class="lab-rail-group" role="group" aria-labelledby="' + label + '">'
      + '<p id="' + label + '">' + esc(name) + '</p><ul>' + links.map(([text, href, art]) =>
        '<li><a href="' + href + '"' + (graph ? ' data-map-route="' + href + '"' : '') + '>' + groupIcon(href, art) + '<span>' + esc(text) + '</span></a></li>').join('') + '</ul></div>';
  }).join('');
  rail.innerHTML = '<nav class="lab-rail-nav" aria-label="' + esc(title) + '页面索引">'
    + '<div class="lab-rail-title" aria-hidden="true">' + icon(graph ? 'graph' : 'flask') + '<strong>' + esc(title) + '</strong></div>'
    + '<button type="button" class="lab-rail-toggle" aria-expanded="false" aria-controls="lab-rail-links">'
    + icon('layers') + '<strong>' + (graph ? '图谱索引' : '实验索引') + '</strong><span class="lab-rail-current"></span><span class="lab-rail-chevron" aria-hidden="true"></span></button>'
    + '<div class="lab-rail-groups" id="lab-rail-links">' + groups + '</div>'
    + '<div class="lab-rail-guide" aria-hidden="true"><img src="assets/shiji-stickers/lab-observe.webp" alt="" width="235" height="250" loading="lazy" decoding="async"></div></nav>';
  const nav = rail.querySelector('nav');
  const toggle = nav.querySelector('.lab-rail-toggle');
  const isExpanded = () => toggle.getAttribute('aria-expanded') === 'true';
  const setExpanded = expanded => toggle.setAttribute('aria-expanded', String(expanded));
  const isOpenOnCompactLayout = () => isExpanded() && toggle.getClientRects().length > 0;
  const close = () => {
    setExpanded(false);
    toggle.focus({ preventScroll: true });
  };
  toggle.addEventListener('click', () => setExpanded(!isExpanded()));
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
  const doc = header.ownerDocument;
  const rail = doc.getElementById('site-section-rail');
  if (!rail) return;
  const links = sectionLinks[section];
  rail.hidden = !links;
  if (!links) return;
  if (rail.dataset.section !== section) {
    const title = navItems.find(([id]) => id === section)[1];
    rail.dataset.section = section;
    if (section === 'computer-visual' || section === 'map') mountGroupedRail(rail, title, section === 'map');
    else rail.innerHTML = '<nav aria-label="' + esc(title) + '页面索引"><p>' + illustratedIcon(navIcons[section])
      + '<strong>' + esc(title) + '</strong></p>' + links.map(([label, href, art]) =>
        '<a href="' + href + '">' + illustratedIcon(art) + '<span>' + esc(label) + '</span></a>').join('') + '</nav>';
  }
  const isVisual = section === 'computer-visual';
  const activeHref = isVisual ? visualRailCurrentHref(hash) : currentSectionLink(links, hash)?.[1];
  for (const anchor of rail.querySelectorAll('a')) {
    if ((anchor.getAttribute('data-map-route') || anchor.getAttribute('href')) === activeHref) anchor.setAttribute('aria-current', 'location');
    else anchor.removeAttribute('aria-current');
  }
  if (isVisual || section === 'map') {
    rail.querySelector('.lab-rail-current').textContent = links.find(([, href]) => href === activeHref)?.[0] ?? '';
    if (rail.dataset.sectionRoute !== hash) {
      rail.querySelector('.lab-rail-toggle').setAttribute('aria-expanded', 'false');
      rail.dataset.sectionRoute = hash;
    }
  }
}

export function updateSiteNavigation(header,footer,items,section) {
  const hash = header.ownerDocument.defaultView.location.hash || '#/home';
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
      +'<img src="assets/shiji-compass.webp" alt="" width="49" height="49"><span class="brand-full">'+esc(siteName)+'</span><span class="brand-short">'+esc(shortSiteName)+'</span></a>'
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
