import { esc, icon, link } from './ui.js';

const navIcons={home:'home',courses:'book',map:'graph',experiments:'flask',practice:'file',transfer:'target',practicum:'check',projects:'cube'};

export function updateSiteNavigation(header,footer,items,section) {
  if (!header.querySelector('.site-navigation')) {
    const links = items.map(([id,label])=>`<a href="#/${id}" data-site-section="${id}">${icon(navIcons[id])}<span>${esc(label)}</span></a>`).join('');
    header.innerHTML = '<div class="header-inner site-navigation">'
      +link('#/home','<img src="assets/logo.svg" alt=""><span>知微见远</span>','brand')
      +'<nav class="main-nav" aria-label="主要导航">'+links+'</nav>'
      +link('#/search','<span class="sr-only">全站搜索</span>'+icon('search'),'header-search')
      +'<a class="user-link" href="#/me" data-site-section="me">我的学习</a>'
      +link('#/me/settings','<span class="sr-only">阅读设置</span>'+icon('user'),'avatar')
      +'<details class="site-mobile-navigation"><summary>导航</summary><nav aria-label="移动端导航">'+links
      +'<a href="#/me" data-site-section="me">'+icon('user')+'我的学习</a>'
      +'<a href="#/me/settings">'+icon('notes')+'阅读设置</a></nav></details></div>';
    footer.innerHTML='<span>知微见远 · 系统学习与交互实践平台</span>';
  }
  for (const element of header.querySelectorAll('[data-site-section]')) {
    const active=element.dataset.siteSection===section;
    element.classList.toggle('active',active);
    if(active)element.setAttribute('aria-current','page');
    else element.removeAttribute('aria-current');
  }
  footer.hidden=section==='practice';
}
export function closeMobileNavigation(returnFocus=false) {
  const menu=document.querySelector('.site-mobile-navigation[open]');
  if(!menu)return;
  menu.open=false;
  if(returnFocus)menu.querySelector('summary')?.focus();
}
export function handleNavigationFocus(event) {
  const menu=document.querySelector('.site-mobile-navigation[open]');
  // Let Tab follow document order; closing the overlay must not move focus back.
  if(menu&&!menu.contains(event.target))menu.open=false;
}
export function focusPageTitle(main) {
  const heading=main.querySelector('h1');
  if (!heading) {main.focus({preventScroll:true});return;}
  heading.tabIndex=-1;
  heading.classList.add('site-route-heading');
  heading.focus({preventScroll:true});
}
