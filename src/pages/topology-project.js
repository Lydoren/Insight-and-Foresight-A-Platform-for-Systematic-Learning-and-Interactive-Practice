import {checkedTopology} from '../../assets/topology-acceptance/model.mjs';
import {mountTopologyWorkspace,topologyWorkspace} from '../../assets/topology-acceptance/player.mjs';
import {downloadTopology} from '../tools/topology-project-download.js';
import {icon,link} from '../components/ui.js';

const key='shiji:topology-acceptance:v1';
const sections=[['edit','编辑拓扑'],['flows','逐流证据'],['export','离线交付']];

export function topologyProjectHero(){
  return '<div class="topology-opening"><header class="topology-hero"><picture>'
    +'<source media="(max-width:660px)" srcset="assets/studio-topology-hero-mobile.jpg">'
    +'<img src="assets/studio-topology-hero.jpg" width="710" height="289" fetchpriority="high" alt="拾迹为四个网络节点检查链路并放下绿色标记"></picture>'
    +'<div><h1>教学拓扑验收实作</h1><p><span class="topology-copy-wide">选定静态路由，核对每一跳和 TTL</span><span class="topology-copy-compact">核对每一跳和 TTL</span></p></div></header>'
    +'<nav class="topology-nav" aria-label="拓扑验收工作区">'+sections.map(([id,title],index)=>
      '<button type="button" data-topology-jump="'+id+'"'+(index===0?' aria-current="location"':'')+'>'+title+'</button>').join('')+'</nav></div>';
}

export function topologyProjectLayout(){
  return topologyWorkspace()+'<div class="topology-learning-links">'
    +link('#/experiments/packetRoute/from/n-cs-packet-delivery-hop-by-hop','打开逐跳转发实验 '+icon('arrow'))
    +link('#/computer/path/topology-delivery','返回拓扑验收学习路线 '+icon('arrow'))+'</div>';
}

export function mountTopologyProject(root,signal){
  let state={};
  try{
    const cached=JSON.parse(localStorage.getItem(key));
    if(cached)state={data:checkedTopology(cached.data),active:cached.active};
  }catch{}
  mountTopologyWorkspace(root,{...state,signal,deliver:downloadTopology,save(value){
    try{localStorage.setItem(key,JSON.stringify(value));}catch{}
  }});
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-topology-jump]');
    if(!button)return;
    const target=root.querySelector('#topology-'+button.dataset.topologyJump+'-title');
    for(const control of root.querySelectorAll('[data-topology-jump]'))control.removeAttribute('aria-current');
    button.setAttribute('aria-current','location');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  },{signal});
}
