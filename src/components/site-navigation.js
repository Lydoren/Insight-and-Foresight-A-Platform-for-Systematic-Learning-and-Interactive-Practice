import { esc, icon, link } from './ui.js';
import { illustratedIcon } from './illustrated-icon.js';
import { siteName, shortSiteName } from '../core/brand.js';

const navIcons={home:'home',computer:'course','computer-visual':'lab',map:'graph',practice:'practice','computer-studio/project':'project'};
const compactLabels={home:'首页',computer:'课程','computer-visual':'实验',map:'图谱',practice:'练习'};

function navigationLink(id,label,displayLabel=label) {
  const name=esc(label);
  const attributes=displayLabel===label?'':' aria-label="'+name+'"';
  const href=id==='practice'?'#/code/catalogue':'#/'+id;
  return `<a href="${href}" data-site-section="${id}"${attributes}>${illustratedIcon(navIcons[id])}<span>${esc(displayLabel)}</span></a>`;
}

export function updateSiteNavigation(header,footer,items,section) {
  if (!header.querySelector('.site-navigation')) {
    const links = items.map(([id,label])=>navigationLink(id,label)).join('');
    const compact = items.filter(([id])=>Object.hasOwn(compactLabels,id))
      .map(([id,label])=>navigationLink(id,label,compactLabels[id])).join('');
    header.innerHTML = '<div class="header-inner site-navigation">'
      +'<a class="brand" href="#/home" aria-label="'+esc(siteName)+'">'
      +'<span class="brand-full">'+esc(siteName)+'</span><span class="brand-short">'+esc(shortSiteName)+'</span></a>'
      +'<nav class="main-nav" aria-label="主要导航">'+links+'</nav>'
      +link('#/search',illustratedIcon('search')+'<span class="sr-only">全站搜索</span>','header-search')
      +'<a href="#/computer-studio/project" data-site-section="computer-studio/project" class="mobile-project-link">项目开发</a>'
      +'<a class="user-link" href="#/me" data-site-section="me">'+illustratedIcon('notes')+'<span>我的学习</span></a>'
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
