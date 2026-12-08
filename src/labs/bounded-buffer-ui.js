import { icon,link } from '../components/ui.js';
import { experimentScene } from '../components/experiment-scene.js';
import { downloadText } from '../core/download.js';
import { bindPlayback,playbackMarkup } from './playback.js';
import {
  boundedBufferCodingHref,boundedBufferFrames,boundedBufferPresets,boundedBufferReplayHref,
  bufferActors,validBoundedBufferInput,
} from '../tools/bounded-buffer.js';

export const boundedBufferDefinition = {
  subject:'cs', label:'唤醒后再检查',
  intro:'在有界缓冲区逐步调度四名线程，核对释放锁、通知、重新获锁以及醒后的条件检查。',
};
const lesson='#/learn/cs-concurrent/cs-concurrent-bounded-buffer';
const initial=boundedBufferPresets[0].input;
const firstVisibleStep=6;
const methods={while:'循环重检',if:'跳过重检'};
const phaseLabels=['待获取锁','持锁初检','条件等待','已通知 · 待锁','重新持锁','操作完 · 待释放'];
let instance=0;

const actorName=actor=>bufferActors[actor]+' · '+(actor<2?'消费者':'生产者');

function codeLink(step) {
  return '<a class="bb-code" data-bb-code href="'+boundedBufferCodingHref(initial,step)+'">'
    +icon('code')+'用代码复算'+icon('arrow')+'</a>';
}

export function boundedBufferPage(back,related,seriesBack) {
  return '<article class="page bb-page" data-lab="boundedBuffer"><nav class="bb-breadcrumb" aria-label="实验位置">'
    +(seriesBack || link('#/computer-visual/series/systems',icon('route')+'系统实验系列','text-link'))+back+'</nav>'
    +'<header class="bb-hero"><div class="bb-hero-copy"><div class="bb-hero-heading"><h1>唤醒后再检查</h1>'
    +'<p>一次通知之后，谁能拿到锁？</p></div><div class="bb-actions">'
    +link(lesson,icon('book')+'学习原理','bb-primary')+codeLink(firstVisibleStep)+'</div></div>'
    +experimentScene('boundedBuffer')
    +'</header><div id="simulation-host"></div>'+related+'</article>';
}

export function boundedBufferThumbnail() {
  return '<img src="assets/series-bounded-buffer.webp" width="469" height="384" alt="" loading="lazy" decoding="async">';
}

export function boundedBufferLessonPreview() {
  const frames=boundedBufferFrames(initial);
  const events=[[4,'A、B 条件等待','wait'],[6,'P 发出通知','notify'],
    [11,'B 重新持锁','relock'],[12,'B 再次等待','retry']];
  return '<section class="bb-lesson-steps" aria-labelledby="bb-lesson-steps-title">'
    +'<h2 id="bb-lesson-steps-title">通知之后，按顺序观察</h2>'
    +'<ol>'+events.map(([step,title,art])=>{
      const {owner,buffer}=frames[step].result;
      const detail=(owner===-1?'锁空闲':bufferActors[owner]+' 持锁')+' · '
        +(buffer.length?'队列含 '+buffer.join('、'):'队列为空');
      return '<li><a data-bb-step-link="'+step+'" href="'+boundedBufferReplayHref(initial,step)+'">'
        +'<strong>第 '+step+' 步 · '+title+'</strong><span>'+detail+'</span>'
        +'<img src="assets/buffer-lesson-'+art+'.webp" width="224" height="103" alt="" loading="lazy" decoding="async">'
        +'</a></li>';
    }).join('')+'</ol></section>';
}

function editorMarkup() {
  return '<details class="bb-editor"><summary>'+icon('settings')+'改调度</summary>'
    +'<div class="bb-presets" aria-label="调度预设" role="group">'
    +boundedBufferPresets.map(({id,label})=>'<button data-bb-preset="'+id+'" type="button" aria-pressed="false">'+label+'</button>').join('')
    +'</div><form data-bb-form novalidate>'
    +'<label>缓冲区容量<select data-bb-capacity><option>1</option><option>2</option><option>3</option><option>4</option></select></label>'
    +'<label>初始值<input data-bb-initial type="text" maxlength="30" placeholder="留空即为空队列" autocomplete="off" inputmode="text"></label>'
    +'<label>调度序列<textarea data-bb-schedule maxlength="120" rows="3" spellcheck="false"></textarea></label>'
    +'<p class="bb-help" data-bb-help>每个字母推进一步。A、B 取值，P、Q 放值。</p>'
    +'<button type="submit" data-bb-apply class="bb-primary">'+icon('check')+'应用调度</button>'
    +'<p data-bb-status role="status"></p></form></details>';
}

function markup(id,inline,canSave) {
  return '<div class="bb-workbench">'
    +(inline?'<div class="bb-actions">'+codeLink(0)+'</div>':'')
    +'<div class="bb-layout"><div class="bb-player"><div class="bb-modes" role="group" aria-label="等待策略">'
    +Object.entries(methods).map(([mode,label])=>'<button type="button" data-bb-mode="'+mode+'" aria-pressed="false">'+label+'</button>').join('')
    +'</div><section class="bb-board" aria-label="当前缓冲区与线程状态"><header>'
    +'<h2>第 <span data-bb-current="0">0</span> 步</h2><span>当前持锁者 <strong data-bb-owner="-1">无</strong></span>'
    +'</header><div class="bb-board-main"><section class="bb-queue"><h3>缓冲区</h3><div data-bb-slots></div>'
    +'<p data-bb-occupancy></p></section><div class="bb-actors" data-bb-actors></div></div></section>'
    +playbackMarkup(id)
    +'<div class="bb-event">'+icon('idea')+'<p role="status" data-bb-event></p></div>'
    +'<div class="bb-compare" data-bb-compare aria-label="同一调度下的两种结果"></div>'
    +'<output hidden data-bb-result></output></div>'+editorMarkup()+'</div>'
    +'<div class="bb-footer"><a class="text-link" data-bb-replay>'+icon('route')+'本步回放</a>'
    +'<button type="button" data-bb-download>'+icon('download')+'下载调度记录</button></div>'
    +'<p data-bb-download-status role="status"></p>'
    +(canSave?'<details class="bb-notes"><summary>记录你的观察</summary>'
      +'<label for="'+id+'-note">写下被通知与重新持锁分别发生在哪一步。</label>'
      +'<textarea id="'+id+'-note" data-bb-note maxlength="800" rows="2"></textarea>'
      +'<button type="button" data-bb-save>保存实验记录</button><p data-bb-save-status role="status"></p></details>':'')+'</div>';
}

function actionText(event) {
  const {type,actor,taking,wakes,value,owner,bypass}=event;
  if (type==='start') return '按输入的调度顺序，每回合只推进一名线程。';
  const name=bufferActors[actor];
  if (type==='acquire') return name+' 取得互斥锁，下一次被调度时检查条件。';
  if (type==='reacquire') return name+' 已收到通知并重新取得锁。下一步才会进入原来的读写流程。';
  if (type==='busy') return name+' 尝试获得互斥锁，'+bufferActors[owner]+' 尚未释放，线程状态未变。';
  if (type==='release') return name+' 释放互斥锁。其他可运行线程现在可以竞争。';
  if (type==='sleeping') return name+' 仍在条件等待中，这次调度无法推进。';
  const condition=taking?'缓冲区为空':'缓冲区已满';
  if (type==='wait') return name+' 初检发现'+condition+'，原子释放锁并等待。';
  if (type==='again') return name+' 醒后重检发现'+condition+'，原子释放锁并再次等待。';
  if (type==='fault') return name+' 醒后跳过检查，尝试'+(taking?'空取':'满写')+'。模拟器记下错误，缓冲区保持原样。';
  const operation=bypass?'跳过重检后':'';
  const moved=taking?'取出 ':'放入 ';
  const notify=wakes.length?'。唤醒 '+wakes.map(index=>bufferActors[index]).join('、')+'，它们仍要竞争锁':'';
  return name+' '+operation+moved+value+notify+'。'+name+' 仍持有锁。';
}

function queueSlots(size,buffer) {
  return Array.from({length:size},(_,index)=>{
    const item=buffer[index];
    return '<span class="bb-slot" data-bb-slot="'+(item===undefined?'empty':'filled')+'">'
      +(item===undefined?'<span aria-label="空槽">—</span>':item)+'</span>';
  }).join('');
}

function actorCards(phases,owner,active) {
  return phases.map((phase,index)=>
    '<section class="bb-actor" data-bb-actor="'+index+'" data-bb-phase="'+phase+'" data-bb-active="'+(active===index)+'">'
    +'<h3>'+actorName(index)+'</h3><p>'+phaseLabels[phase]+'</p>'
    +(owner===index?'<span class="bb-owner-badge">持锁</span>':'')
    +'</section>').join('');
}

function summaries(input) {
  return Object.entries(methods).map(([mode,label])=>{
    const {result}=boundedBufferFrames({...input,mode}).at(-1);
    const sleeping=result.phases.reduce((count,phase)=>count+Number(phase===2),0);
    const faults=result.faults.map(([step,actor])=>'第 '+step+' 步 '+bufferActors[actor]).join('、');
    return '<section data-bb-outcome="'+mode+'"><h3>'+label+' · 调度结束</h3>'
      +'<p>成功取出 '+result.consumed.length+' 项，仍在条件等待 '+sleeping+' 个。</p>'
      +'<p data-bb-faults="'+result.faults.length+'">'+(faults?'越界请求 '+faults:'越界请求 0 次')+'</p></section>';
  }).join('');
}

const split = text => text.trim().normalize('NFKC').split(/[\s,，]+/u).filter(Boolean);
function readEditor(values) {
  const initial=split(values.initial);
  const commands=values.commands.toUpperCase().replaceAll('→',' ').replaceAll('->',' ');
  const schedule=split(commands).map(letter=>bufferActors.indexOf(letter));
  if (initial.some(value=>!/^\d+$/u.test(value))) return null;
  return {...values.input,capacity:Number(values.capacity),initial:initial.map(Number),schedule};
}

export function mountBoundedBuffer(host,{session,onSave,onSuspend}={}) {
  const page=host.closest('.bb-page');
  const restored=session?.parameters?.input;
  let input=validBoundedBufferInput(restored)?restored:initial;
  let frames=boundedBufferFrames(input);
  let saving=false, disposed=false;
  const id='bounded-buffer-'+(++instance);
  host.innerHTML=markup(id,!page,onSave);
  const root=host.firstElementChild;
  const q=selector=>root.querySelector(selector);
  const code=(page??root).querySelector('[data-bb-code]');
  const editor=q('.bb-editor');
  const editStatus=q('[data-bb-status]');
  const note=q('[data-bb-note]');
  q('[data-bb-help]').id=id+'-schedule-help';
  q('[data-bb-schedule]').setAttribute('aria-describedby',id+'-schedule-help');
  q('.lab-timeline').prepend(q('[data-playback="previous"]'),q('[data-playback="next"]'));
  q('[data-playback="reset"]').textContent='↺ 重置';
  editor.open=root.clientWidth>745;
  if (note) note.value=session?.observation??'';

  function renderFrame(step) {
    const {result,event}=frames[step], {owner,phases,buffer}=result;
    const current=q('[data-bb-current]');
    current.dataset.bbCurrent=String(step);
    current.textContent=String(step);
    const lock=q('[data-bb-owner]');
    lock.dataset.bbOwner=String(owner);
    lock.textContent=owner===-1?'空闲':actorName(owner);
    q('[data-bb-slots]').innerHTML=queueSlots(input.capacity,buffer);
    q('[data-bb-occupancy]').textContent='已用 '+buffer.length+' / '+input.capacity+' 槽';
    q('[data-bb-actors]').innerHTML=actorCards(phases,owner,event.actor);
    q('[data-bb-event]').textContent=actionText(event);
    q('[data-bb-result]').dataset.bbResult=JSON.stringify(result);
    q('[data-bb-replay]').href=boundedBufferReplayHref(input,step);
    code.href=boundedBufferCodingHref(input,step);
  }

  function updateControls() {
    for (const button of root.querySelectorAll('[data-bb-mode]')) {
      button.setAttribute('aria-pressed',String(button.dataset.bbMode===input.mode));
    }
    for (const button of root.querySelectorAll('[data-bb-preset]')) {
      const preset=boundedBufferPresets.find(item=>item.id===button.dataset.bbPreset).input;
      const match=preset.capacity===input.capacity && preset.initial.join(',')===input.initial.join(',')
        && preset.schedule.join(',')===input.schedule.join(',');
      button.setAttribute('aria-pressed',String(match));
    }
    q('[data-bb-compare]').innerHTML=summaries(input);
  }

  function writeEditor() {
    q('[data-bb-capacity]').value=String(input.capacity);
    q('[data-bb-initial]').value=input.initial.join(' ');
    q('[data-bb-schedule]').value=input.schedule.map(index=>bufferActors[index]).join(' ');
  }

  updateControls();
  writeEditor();
  const playback=bindPlayback(root,{getMax:()=>frames.length-1,onFrame:renderFrame,interval:900,
    initialStep:session?.step ?? (page?firstVisibleStep:0)});
  playback.speed(session?.speed);
  q('[data-playback-speed]').value=String(playback.state().speed);

  function setInput(next,step) {
    input=next;
    frames=boundedBufferFrames(next);
    updateControls();
    playback.seek(step);
  }

  q('[data-bb-form]').addEventListener('input',()=>{ editStatus.textContent='应用后再按新调度播放。'; });
  q('[data-bb-form]').addEventListener('submit',event=>{
    event.preventDefault();
    const next=readEditor({input,capacity:q('[data-bb-capacity]').value,initial:q('[data-bb-initial]').value,
      commands:q('[data-bb-schedule]').value});
    if (!validBoundedBufferInput(next)) {
      editStatus.textContent='初始值须为 0 至 20 的整数，数量不得超过容量。调度最多 26 个 A、B、P、Q。';
      return;
    }
    setInput(next,0);
    editStatus.textContent='已应用调度。';
  });

  root.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const preset=boundedBufferPresets.find(item=>item.id===button.dataset.bbPreset);
    const mode=button.dataset.bbMode;
    if (preset) {
      setInput({...preset.input,mode:input.mode},0);
      writeEditor();
      editStatus.textContent='已载入「'+preset.label+'」。';
    } else if (Object.hasOwn(methods,mode) && mode!==input.mode) {
      setInput({...input,mode},playback.state().step);
    } else if (button.hasAttribute('data-bb-download')) {
      playback.pause();
      const {step}=playback.state();
      const doc={kind:'shiji-bounded-buffer',version:1,input,step,frames};
      const ok=downloadText('缓冲区调度记录.json',JSON.stringify(doc,null,2)+'\n','application/json');
      q('[data-bb-download-status]').textContent=ok?'已下载调度和逐步状态。':'当前无法下载记录。';
    } else if (onSave && button.hasAttribute('data-bb-save') && !saving) {
      playback.pause();
      const {step}=playback.state();
      const status=q('[data-bb-save-status]');
      saving=true;
      button.disabled=true;
      try {
        const saved=await onSave({type:'boundedBuffer',parameters:{input},
          result:{ ...frames[step].result,step,observation:note.value.trim() }});
        if (!disposed) status.textContent=saved===false?'保存失败，请下载记录。':'已保存调度和当前步骤。';
      } catch {
        if (!disposed) status.textContent='暂时无法保存。';
      } finally {
        saving=false;
        if (!disposed) button.disabled=false;
      }
    }
  });

  return ()=>{
    disposed=true;
    const {step,speed}=playback.state();
    onSuspend?.({parameters:{input},step,speed,observation:note?.value??''});
    playback.dispose();
    root.remove();
  };
}
