import { stageWorkspace, mountStageWorkspace } from '../../assets/render-stage/player.mjs';
import { checkedStagePacket } from '../../assets/render-stage/model.mjs';
import { downloadRenderStage } from '../tools/render-stage-project-download.js';
import { icon, link } from '../components/ui.js';

const key='shiji:render-stage:v1';
const sections=[['edit','场景编辑'],['view','双视图'],['pixel','像素证据'],['export','离线交付']];

export function renderStageProjectHero() {
  return '<div class="stage-opening"><header class="stage-hero">'
    + '<picture><source media="(max-width:660px)" srcset="assets/studio-render-stage-hero-mobile.jpg">'
    + '<img src="assets/studio-render-stage-hero.jpg" width="827" height="261" fetchpriority="high" alt="拾迹把金色像素放在紫、青两块棋盘展板前"></picture>'
    + '<div><h1>三维展台渲染实作</h1><p>旋转场景，追踪每一个像素</p></div></header>'
    + '<nav class="stage-nav" aria-label="三维展台工作区">'
    + sections.map(([id,title],index)=>'<button type="button" data-stage-jump="'+id+'"'
      + (index===0 ? ' aria-current="location"' : '')+'>'+title+'</button>').join('')+'</nav></div>';
}

export function renderStageProjectLayout() {
  return stageWorkspace() + '<div class="stage-learning-links">'
    + link('#/experiments/perspectiveUv','打开透视 UV 实验 '+icon('arrow'))
    + link('#/learn/cs-texture-mapping','学习从投影到纹理 '+icon('arrow'))+'</div>';
}

export function mountRenderStageProject(root,signal) {
  let packet;
  try {
    const stored=localStorage.getItem(key);
    if (stored) packet=checkedStagePacket(JSON.parse(stored));
  } catch { packet=undefined; }
  const options={signal,deliver:downloadRenderStage,save(value){
    try { localStorage.setItem(key,JSON.stringify(value)); } catch {}
  }};
  mountStageWorkspace(root,{...options,packet});
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-stage-jump]');
    if(!button) return;
    const heading=root.querySelector('#stage-'+button.dataset.stageJump+'-title');
    for(const item of root.querySelectorAll('[data-stage-jump]')) item.removeAttribute('aria-current');
    button.setAttribute('aria-current','location');
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start'});
  },{signal});
}
