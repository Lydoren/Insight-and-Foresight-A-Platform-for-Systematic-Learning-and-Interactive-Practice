import {checkedBatchScenario} from '../../assets/stock-batch/model.mjs';
import {batchWorkspace,mountBatchWorkspace} from '../../assets/stock-batch/player.mjs';
import {downloadBatch} from '../tools/batch-project-download.js';
import {icon,link} from '../components/ui.js';

const key='shiji:stock-batch:v1';
const sections=[['edit','配置批次'],['evidence','事务证据'],['export','离线交付']];

export function batchProjectHero(){
  return '<div class="batch-opening"><header class="batch-hero"><picture>'
    +'<source media="(max-width:660px)" srcset="assets/studio-batch-hero-mobile.jpg">'
    +'<img src="assets/studio-batch-hero.jpg" width="805" height="278" fetchpriority="high" alt="拾迹在器材箱旁核对领用牌与库存簿"></picture>'
    +'<div><h1>器材领用批次验收</h1><p>核对扣库、保存点与对外提交</p></div></header>'
    +'<nav class="batch-project-nav" aria-label="器材领用批次工作区">'+sections.map(([id,title],index)=>
      '<button type="button" data-batch-jump="'+id+'"'+(index===0?' aria-current="location"':'')+'>'+title+'</button>').join('')
    +'</nav></div>';
}

export function batchProjectLayout(){
  return batchWorkspace()+'<div class="batch-learning-links">'
    +link('#/experiments/batchSavepoint/from/n-cs-db-batch-delivery-savepoint','打开 SQLite 批次保存点实验 '+icon('arrow'))
    +link('#/computer/path/batch-acceptance','返回批次验收学习路线 '+icon('arrow'))+'</div>';
}

export function mountBatchProject(root,signal){
  let scenario;
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved)scenario=checkedBatchScenario(saved);
  }catch{}
  mountBatchWorkspace(root,{scenario,signal,deliver:downloadBatch,save(data){
    try{localStorage.setItem(key,JSON.stringify(data));}catch{}
  }});
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-batch-jump]');
    if(!button)return;
    const target=root.querySelector('#batch-'+button.dataset.batchJump+'-title');
    for(const control of root.querySelectorAll('[data-batch-jump]'))control.removeAttribute('aria-current');
    button.setAttribute('aria-current','location');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  },{signal});
}
