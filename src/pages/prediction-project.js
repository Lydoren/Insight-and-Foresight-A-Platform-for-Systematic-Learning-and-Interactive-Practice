import {predictionWorkspace,mountPredictionWorkspace} from '../../assets/prediction-training/player.mjs';
import {checkedPredictionOptions,readPredictionData} from '../../assets/prediction-training/model.mjs';
import {downloadPrediction} from '../tools/prediction-project-download.js';
import {icon,link} from '../components/ui.js';

const key='shiji:prediction-training:v1';
const sections=[['input','导入数据'],['train','训练轨迹'],['holdout','留出评估'],['export','离线复现']];

export function predictionProjectHero() {
  return '<div class="prediction-opening"><header class="prediction-hero"><picture>'
    +'<source media="(max-width:660px)" srcset="assets/studio-prediction-hero-mobile.jpg">'
    +'<img src="assets/studio-prediction-hero.jpg" width="716" height="277" fetchpriority="high" alt="拾迹用怀表和一串递降的玻璃标记核对耗时"></picture>'
    +'<div><h1>任务耗时预测实作</h1><p><span class="prediction-copy-wide">用训练数据学会预测，用独立留出核对误差</span><span class="prediction-copy-compact">留出一段，独立核对</span></p></div></header>'
    +'<nav class="prediction-nav" aria-label="任务耗时预测工作区">'+sections.map(([id,label],index)=>
      '<button type="button" data-prediction-jump="'+id+'"'+(index===0?' aria-current="location"':'')+'>'+label+'</button>').join('')
    +'</nav></div>';
}

export function predictionProjectLayout() {
  return predictionWorkspace()+'<div class="prediction-learning-links">'
    +link('#/experiments/gradientBacktrack','进入梯度回溯实验 '+icon('arrow'))
    +link('#/computer/path/prediction-training','返回梯度与预测学习路线 '+icon('arrow'))+'</div>';
}

export function mountPredictionProject(root,signal) {
  let state={};
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved){readPredictionData(saved.source);checkedPredictionOptions(saved.options);state=saved;}
  }catch{}
  mountPredictionWorkspace(root,{...state,signal,deliver:downloadPrediction,save(value){
    try{localStorage.setItem(key,JSON.stringify(value));}catch{}
  }});
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-prediction-jump]');
    if(!button)return;
    const target=root.querySelector('#prediction-'+button.dataset.predictionJump+'-title');
    for(const node of root.querySelectorAll('[data-prediction-jump]'))node.removeAttribute('aria-current');
    button.setAttribute('aria-current','location');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  },{signal});
}
