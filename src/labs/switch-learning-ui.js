import { esc, icon, link } from '../components/ui.js';
import { bindPlayback } from './playback.js';
import { matchesSwitchPrediction, switchFrames, switchOutcomeLabels, switchPorts } from './switch-learning.js';

export const switchLearningDefinition={label:'交换机学习台',subject:'cs'};
const type='switchLearning';
const max=switchFrames.length-1;
const coordinates=[
  {station:[310,44], near:[310,133], far:[310,72], label:[380,102]},
  {station:[546,168],near:[392,168], far:[518,168],label:[455,141]},
  {station:[310,292],near:[310,203], far:[310,264],label:[380,245]},
  {station:[74,168], near:[228,168], far:[102,168],label:[161,141]},
];

export function switchLearningPage(back, related) {
  return '<div class="page switch-learning-page" data-lab="switchLearning">'
    +'<header class="sl-hero"><div><h1>交换机学习台</h1><p>先猜帧的出口，再看交换机怎样学习。</p></div>'
    +'<picture><source media="(max-width:600px)" srcset="assets/switch-learning-observatory-mobile.webp">'
    +'<img src="assets/switch-learning-observatory.webp" width="1580" height="527" alt=""></picture></header>'
    +'<div id="simulation-host"></div>'+back+related+'</div>';
}

export function switchLearningThumbnail() {
  return '<svg viewBox="0 0 180 110" role="img" aria-label="一台交换机连接四个端口">'
    +'<g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round">'
    +'<path d="M90 38V20m0 52v18M66 55H33m81 0h33"/><rect x="66" y="38" width="48" height="34" rx="7"/>'
    +'<circle cx="90" cy="15" r="6"/><circle cx="90" cy="96" r="6"/><circle cx="25" cy="55" r="6"/>'
    +'<circle cx="155" cy="55" r="6"/></g></svg>';
}

const frameName=frame=>frame.source+' → '+frame.destination;
const portNames=ports=>ports.map(port=>'端口 '+port).join('、')||'无出口';

function diagram(state) {
  const frame=state.frame??switchFrames[1].frame;
  const label='四个端口，A 接端口 1、B 接端口 2、C 接端口 3、D 接端口 4。'
    +(state.frame?'已发送 '+frameName(frame)+'。实际出口 '+portNames(state.egress)+'。':'准备发送 '+frameName(frame)+'。');
  const ports=switchPorts.map(({port,station},index)=>{
    const position=coordinates[index];
    const input=frame.ingress===port;
    const output=state.egress.includes(port);
    const tone=input?' is-input':output?' is-output':'';
    const start=input?position.far:position.near;
    const end=input?position.near:position.far;
    const arrow=state.frame&&(input||output)?' marker-end="url(#sl-arrow-'+(input?'input':'output')+')"':'';
    return '<g class="sl-link'+tone+'" data-sl-port="'+port+'"><line x1="'+start[0]+'" y1="'+start[1]+'" x2="'+end[0]+'" y2="'+end[1]+'"'+arrow+'/>'
      +'<text class="sl-port-name" x="'+position.label[0]+'" y="'+position.label[1]+'">端口 '+port+'</text>'
      +'<g class="sl-station" transform="translate('+position.station.join(' ')+')"><circle r="26"/><text y="1">'+station+'</text></g></g>';
  }).join('');
  const arrow=(id,color)=>'<marker id="sl-arrow-'+id+'" viewBox="0 0 10 10" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" refX="8" refY="5" orient="auto">'
    +'<path d="M0 0 10 5 0 10z" fill="'+color+'"/></marker>';
  return '<svg class="sl-diagram" viewBox="0 0 620 336" role="img" aria-label="'+esc(label)+'"><defs>'
    +arrow('input','#ffcd72')+arrow('output','#75e1ff')+'</defs>'+ports
    +'<rect class="sl-switch-body" x="228" y="133" width="164" height="70" rx="12"/>'
    +'<path class="sl-switch-glyph" d="M276 154h67m-12-9 12 9-12 9m13 2h-67m12-9-12 9 12 9"/>'
    +[256,284,312,340].map(x=>'<rect class="sl-switch-socket" x="'+x+'" y="178" width="20" height="13" rx="2"/>').join('')+'</svg>';
}

function outcome(state) {
  if(!state.frame) return '<strong>准备发送 '+frameName(switchFrames[1].frame)+'</strong><span>转发表为空。</span>';
  const {frame,egress,learning}=state;
  const learned=frame.source+' → 端口 '+frame.ingress;
  const verb=learning==='refresh'?'刷新':learning==='move'?'更新':'学到';
  return '<strong>'+frameName(frame)+' · '+switchOutcomeLabels[state.outcome]+'</strong>'
    +'<span>'+verb+' '+learned+'。实际出口 '+portNames(egress)+'。</span>';
}

function table(state) {
  return state.table.length?state.table.map(({address,port})=>'<tr'+(address===state.frame.source?' class="is-learned"':'')+'>'
    +'<th scope="row">'+address+'</th><td>'+port+'</td></tr>').join(''):'<tr><td colspan="2">尚未学习任何地址</td></tr>';
}

const controls='<div class="sl-timeline" role="group" aria-label="帧播放控制">'
  +'<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="play" aria-pressed="false">▶ 播放</button>'
  +'<button type="button" data-playback="next">下一步</button><button type="button" data-playback="reset">重置</button>'
  +'<label class="sr-only" for="sl-time">帧进度</label><input id="sl-time" data-playback-range type="range" min="0" max="4" value="0" step="1">'
  +'<output data-playback-position for="sl-time">0 / 4</output></div>';

export function mountSwitchLearning(host,{onSave,onSuspend,session}={}) {
  let state=switchFrames[0];
  let chosen=new Set();
  let disposed=false;
  let checked=null;
  const buttons=switchPorts.map(({port,station})=>'<button type="button" data-sl-predict="'+port+'" aria-pressed="false">端口 '+port+' · '+station+'</button>').join('');
  host.innerHTML='<div class="sl-lab">'
    +'<nav class="sl-index" aria-label="交换机学习台导航"><button type="button" data-sl-jump="sl-predict-heading">选择出口</button>'
    +'<button type="button" data-sl-jump="sl-table-heading">查看转发表</button>'+link('#/computer-visual','实验目录')+'</nav>'
    +'<div class="sl-workspace"><section class="sl-board" aria-label="交换机与帧的去向"><div data-sl-diagram></div>'+controls
    +'<div class="sl-output" data-sl-output></div></section><aside class="sl-controls">'
    +'<section aria-labelledby="sl-predict-heading"><h2 id="sl-predict-heading" tabindex="-1">先预测出口</h2><p data-sl-upcoming></p>'
    +'<div class="sl-predict-buttons" role="group" aria-label="选择出口端口">'+buttons+'</div>'
    +'<button class="sl-check" type="button" data-sl-check>核对并发送</button>'
    +'<p class="sl-feedback" data-sl-feedback role="status"></p></section>'
    +'<section aria-labelledby="sl-table-heading" data-sl-internal-table><h2 id="sl-table-heading" tabindex="-1">转发表</h2>'
    +'<table><caption class="sr-only">交换机当前转发表</caption><thead><tr><th scope="col">地址</th><th scope="col">端口</th></tr></thead>'
    +'<tbody data-sl-table></tbody></table></section></aside></div>'
    +'<section class="sl-notes"><h2>观察与解释</h2><p>源地址写入转发表，再按目的地址选择出口。比较第一帧的未知单播与最后一帧的广播，核对它们为什么都跳过入端口。</p>'
    +'<label class="sr-only" for="sl-note">记录观察</label><textarea id="sl-note" maxlength="1200" placeholder="记录表项和实际出口…"></textarea>'
    +(onSave?'<button class="sl-check" type="button" data-sl-save>保存实验记录</button><span role="status" data-sl-save-status></span>':'')+'</section></div>';
  const root=host.querySelector('.sl-lab');
  const q=selector=>root.querySelector(selector);
  const lessonWorkspace=()=>host.closest('.lesson-switch-workspace');
  const lessonTable=()=>lessonWorkspace()?.querySelector('[data-lesson-switch-table]')??null;
  const choices=[...root.querySelectorAll('[data-sl-predict]')];
  const note=q('#sl-note');
  const localTable=q('[data-sl-table]');
  let renderedLessonTable=null;
  note.value=typeof session?.observation==='string'?session.observation:'';
  function updateButtons() {
    for(const button of choices) {
      button.disabled=state.step===max;
      button.setAttribute('aria-pressed',String(chosen.has(Number(button.dataset.slPredict))));
    }
    q('[data-sl-check]').disabled=state.step===max;
  }
  const playback=bindPlayback(root,{
    getMax:()=>max, interval:950, initialStep:session?.step,
    onFrame(step) {
      if(step!==state.step) chosen=new Set();
      state=switchFrames[step];
      const next=switchFrames[step+1]?.frame;
      q('[data-sl-diagram]').innerHTML=diagram(state);
      q('[data-sl-output]').innerHTML=outcome(state);
      const rows=table(state);
      localTable.innerHTML=rows;
      renderedLessonTable=lessonTable();
      if(renderedLessonTable) renderedLessonTable.innerHTML=rows;
      q('[data-sl-upcoming]').textContent=next?'下一帧 '+frameName(next)+'，从端口 '+next.ingress+' 进入。':'四帧均已发送，重置可重新预测。';
      const feedback=checked?.step===step?checked:null;
      q('[data-sl-feedback]').textContent=feedback?(feedback.correct?'预测正确。':'再核对入端口和目的地址。')+' 实际出口 '+portNames(state.egress)+'。':'';
      updateButtons();
    },
  });
  const appMain=lessonWorkspace()&&host.closest('#main');
  const shellObserver=appMain?new MutationObserver(()=>{
    // Lesson actions can replace the shell while retaining this mounted lab.
    const replaced=lessonTable();
    if(replaced&&replaced!==renderedLessonTable) replaced.innerHTML=table(state);
    renderedLessonTable=replaced;
  }):null;
  shellObserver?.observe(appMain,{childList:true});
  async function click(event) {
    if(event.target.closest('[data-playback="reset"]')) {
      checked=null;
      chosen.clear();
      updateButtons();
      return;
    }
    const jump=event.target.closest('[data-sl-jump]');
    if(jump) {
      const target=jump.dataset.slJump;
      const sidebarHeading=target==='sl-table-heading'&&matchMedia('(min-width:1100px)').matches
        ? lessonWorkspace()?.querySelector('#lesson-switch-table-title') : null;
      const heading=sidebarHeading??q('#'+target);
      heading.scrollIntoView({block:'start'});
      heading.focus({preventScroll:true});
      return;
    }
    const prediction=event.target.closest('[data-sl-predict]');
    if(prediction) {
      playback.pause();
      const port=Number(prediction.dataset.slPredict);
      if(chosen.has(port)) chosen.delete(port); else chosen.add(port);
      updateButtons();
      return;
    }
    if(event.target.closest('[data-sl-check]')&&state.step<max) {
      const next=switchFrames[state.step+1];
      checked={step:next.step,correct:matchesSwitchPrediction(next.egress,chosen)};
      playback.next();
      root.dispatchEvent(new CustomEvent('shiji-result',{bubbles:true,detail:{correct:checked.correct,activity:'visual'}}));
      return;
    }
    const save=event.target.closest('[data-sl-save]');
    if(!save||save.disabled) return;
    playback.pause();
    save.disabled=true;
    const status=q('[data-sl-save-status]');
    try {
      const result=await onSave({type,parameters:{scenario:'local-four'},result:{...state,observation:note.value.trim()}});
      if(!disposed) status.textContent=result===false?'保存未成功，可稍后重试。':'已保存当前帧和观察记录。';
    } catch {
      if(!disposed) status.textContent='保存未成功，可稍后重试。';
    } finally {
      if(!disposed) save.disabled=false;
    }
  }
  root.addEventListener('click',click);
  return ()=>{
    onSuspend?.({parameters:{scenario:'local-four'},step:state.step,observation:note.value});
    disposed=true;
    playback.dispose();
    shellObserver?.disconnect();
    root.removeEventListener('click',click);
  };
}
