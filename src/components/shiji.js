import { stickerSrc } from './exercise-sticker.js';

const cues={
  learn:['predict','先预测下一步，再对照实际结果','打开可视化实验','#/computer-visual'],
  experiments:['inspect','观察读数在哪里改变','回到可视化目录','#/computer-visual'],
  'experiments/ruleInference':['connect','沿前提连线追到结论'],
  'experiments/switchLearning':['predict','先选可能的出口，再核对换了哪些表项'],
  map:['connect','沿先修关系找到需要补学的章节','课程路线','#/computer'],
  'algorithm-workbench':['compare','把两种算法停在同一步，看看差别从哪里开始'],
  'computer-studio':['type','对照目标内容，核对容易混淆的键位','学习计算机基础','#/computer/foundations'],
  'computer-studio/project':['deploy','用交付清单核对自己的作品','查看软件工程课程','#/computer/engineering'],
  'computer-visual':['predict','先猜结果，再改变一个条件','打开课程路线','#/computer'],
  'experiment-design':['research','记录改动的条件和观测到的结果','打开可视化实验','#/computer-visual'],
  repair:['debug','找出第一处出错的步骤，再试一道同类题','回到练习','#/practice'],
  computer:['connect','按先修关系找到下一门课'],
  'computer/research':['research','保留实验条件和原始记录，方便重跑时核对'],
  me:['reflect','用笔记回顾自己的学习过程','查看课程路线','#/computer'],
  search:['inspect','用具体概念或实验名查找','浏览课程路线','#/computer'],
};

const sequence=[
  ['predict','拾迹先预测一次变化。'],
  ['debug','拾迹发现光路断开，逐步查找原因。'],
  ['connect','拾迹把相邻的步骤连成一条路径。'],
  ['compare','拾迹用相同条件对照两次结果。'],
  ['type','拾迹用键盘输入下一组条件。'],
  ['read-code','拾迹逐行核对代码。'],
  ['verify','拾迹核验读数和预测。'],
  ['research','拾迹固定其他条件，再测量一次。'],
  ['dock','拾迹把通过核验的模块装进交付装置。'],
  ['reflect','拾迹把走过的步骤记录下来。'],
];
const stickers = {
  welcome:'match', predict:'think', inspect:'inspect-cube', connect:'retest',
  compare:'compare-notes', research:'timing', debug:'retry', verify:'match',
  type:'focus-typing', 'read-code':'read-code', deploy:'celebrate-release', dock:'dock', reflect:'match',
};
const homeStickers = { predict:'hypothesis', debug:'surprised-branch', type:'focus-typing',
  inspect:'inspect-cube', compare:'compare-notes', research:'inspect-cube', dock:'celebrate-release' };
const asset=(pose,route)=>stickerSrc((route==='home' && homeStickers[pose]) || stickers[pose] || 'try');

export function mountShiji(root,route,segment) {
  let host=root.querySelector('[data-shiji]');
  const cue=cues[route+'/'+segment] || cues[route];
  if(!host&&cue){
    const page=root.querySelector('.page');
    if(!page)return ()=>{};
    host=document.createElement('aside');
    host.className='shiji-cue';
    host.dataset.shiji=cue[0];
    const image=document.createElement('img');
    image.className='shiji-motion-art shiji-art';
    image.alt='';
    image.loading='lazy';
    image.decoding='async';
    image.fetchPriority='low';
    image.src=asset(cue[0],route);
    const body=document.createElement('div');
    const title=document.createElement('strong');
    title.textContent=cue[1];
    body.append(title);
    if(cue[3]){
      const link=document.createElement('a');
      link.href=cue[3];
      link.textContent=cue[2]+' →';
      body.append(link);
    }
    const message=document.createElement('span');
    message.className='shiji-feedback';
    message.setAttribute('role','status');
    body.append(message);
    host.append(image,body);
    if(route==='learn'){
      (page.querySelector('.lesson-aside')||page).append(host);
    }else if(route==='experiments'&&segment==='ruleInference'){
      (page.querySelector('.ri-return')||page).append(host);
    }else{
      page.append(host);
    }
  }
  if(!host)return ()=>{};
  const image=host.querySelector('.shiji-motion-art');
  if(!image)return ()=>{};
  const original=host.querySelector('[data-shiji-still]');
  const play=host.querySelector('[data-shiji-play]');
  const status=host.querySelector('[role="status"]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ctrl=new AbortController(),options={signal:ctrl.signal};
  let timer=0, index=0, running=false;
  const still=()=>reduced.matches||document.body.classList.contains('reduce-motion');
  let animation;
  function show(pose,message='') {
    image.hidden=false;
    if(original)original.hidden=true;
    image.src=asset(pose,route);
    host.dataset.pose=pose;
    if(status)status.textContent=message;
    animation?.cancel();
    if(!still())animation=image.animate?.([
      { opacity:.45, transform:'translateY(6px)' },
      { opacity:1, transform:'translateY(0)' },
    ],{duration:320,easing:'ease-out'});
  }
  function stop(){
    clearTimeout(timer);timer=0;running=false;
    if(play){play.setAttribute('aria-pressed','false');play.textContent='看拾迹行动';}
  }
  function tick(){
    show(...sequence[index++]);
    if(index<sequence.length)timer=setTimeout(tick,850);
    else stop();
  }
  play?.addEventListener('click',()=>{
    if(running){stop();return;}
    if(still()){
      show(...sequence[index%sequence.length]);
      index++;
      return;
    }
    index=0;running=true;
    play.setAttribute('aria-pressed','true');play.textContent='暂停拾迹动作';
    tick();
  },options);
  root.addEventListener('shiji-result',event=>{
    if(typeof event.detail?.correct!=='boolean')return;
    stop();
    const {correct,activity}=event.detail;
    show(correct?(activity==='project'?'deploy':'verify'):'debug',
      correct?(activity==='project'?'交付清单已完成。':'已核对，可以继续。'):'回到出现差异的那一步，再试一次。');
  },options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},options);
  function respectMotion(){if(still()){stop();animation?.cancel();}}
  reduced.addEventListener?.('change',respectMotion,options);
  const motion=new MutationObserver(respectMotion);
  motion.observe(document.body,{attributes:true,attributeFilter:['class']});
  return ()=>{stop();animation?.cancel();motion.disconnect();ctrl.abort();};
}
