import { esc, icon, link } from '../components/ui.js';
import { exerciseSticker } from '../components/exercise-sticker.js';
import { hashIndexCodingHref } from '../tools/coding-lab-bridge.js';
import { encodeHashIndex, formatHashIndexCommands, hashIndexSamples, hashIndexTrace, readHashIndex } from '../tools/hash-index.js';
import { bindPlayback } from './playback.js';

export const hashIndexDefinition = {
  label: '哈希索引推演台',
  subject: 'cs',
  intro: '从起始槽位逐个探查，观察查找为何会越过删除标记。',
};

const sampleLabels = { deletion:'越过删除位', update:'更新已有键', full:'满表探查' };
const phaseNames = { initial:'准备探查', probe:'探查槽位', write:'更新槽位', complete:'操作完成' };

export function hashIndexPage(back, related) {
  return '<div class="page hi-page" data-lab="hashIndex">'
    + '<header class="hi-hero"><div><nav aria-label="实验位置">'
    + link('#/computer-visual/catalogue/algorithm',icon('flask')+'可视化实验','text-link')
    + '<span aria-hidden="true">/</span><span>数据结构</span>'+back+'</nav>'
    + '<h1>哈希索引推演台</h1><p>跟着探查路径找到包裹。</p></div>'
    + exerciseSticker('hash-probe','hi-mascot')+'</header>'
    + '<section aria-label="哈希索引实验"><div id="simulation-host"></div></section>'
    + related+'</div>';
}

function slotMarkup(slots, active, visited) {
  return slots.map((slot,index) => {
    const state = slot?.state ?? 'empty';
    const classes = 'hi-slot hi-'+state+(index===active?' hi-active':'')+(visited.has(index)?' hi-visited':'');
    const description = state==='occupied'
      ? '<strong>编号 <span>'+slot.key+'</span></strong><span>柜位 '+esc(slot.value)+'</span>'
      : '<strong>'+(state==='deleted'?'删除标记':'空位')+'</strong>';
    return '<li class="'+classes+'" data-hi-slot="'+index+'"><span class="hi-slot-number">'+index+'</span>'
      + '<div>'+icon(state==='deleted'?'minus':'cube')+description+'</div></li>';
  }).join('');
}

export function hashIndexThumbnail() {
  const {capacity,source} = hashIndexSamples.deletion;
  const frame = hashIndexTrace(readHashIndex(capacity,source)).find(row=>row.operation===5&&row.phase==='complete');
  return '<ol class="hi-slots hi-thumbnail" aria-label="删除后的快递柜索引">'+slotMarkup(frame.slots,4,new Set([2,3,4]))+'</ol>';
}

function editor() {
  return '<details class="hi-editor" open><summary><span>操作清单</span></summary><form data-hi-form novalidate>'
    + '<div class="hi-presets" role="group" aria-label="预设操作">'
    + Object.entries(sampleLabels).map(([id,label])=>'<button type="button" data-hi-preset="'+id+'" aria-pressed="false">'+label+'</button>').join('')
    + '</div><label class="hi-capacity" for="hi-capacity">槽位数<input id="hi-capacity" type="number" min="3" max="11" step="1"></label>'
    + '<label for="hi-commands">操作序列（每行一条）</label>'
    + '<textarea id="hi-commands" rows="9" maxlength="512" spellcheck="false" autocomplete="off" aria-describedby="hi-operations-help"></textarea>'
    + '<p id="hi-operations-help">例如「登记 2 A1」、「查找 2」或「删除 2」。</p>'
    + '<button type="submit" class="hi-primary">'+icon('play')+'应用操作</button>'
    + '<p data-hi-error role="alert" hidden></p></form></details>';
}

function board(canSave) {
  return '<section class="hi-board" aria-labelledby="hi-board-title"><h2 id="hi-board-title">索引槽位</h2>'
    + '<div class="hi-board-content"><dl class="hi-metrics"><div><dt>在存</dt><dd data-hi-occupied></dd></div>'
    + '<div><dt>删除标记</dt><dd data-hi-deleted></dd></div><div><dt>本次探查</dt><dd data-hi-probes></dd></div></dl>'
    + '<div class="hi-timeline" role="group" aria-label="哈希索引播放控制">'
    + '<button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" class="hi-primary" data-playback="play" aria-pressed="false">播放</button>'
    + '<button type="button" data-playback="next">下一步</button>'
    + '<div class="hi-progress"><label class="sr-only" for="hi-step">逐步进度</label>'
    + '<input id="hi-step" data-playback-range type="range" min="0" max="0" value="0">'
    + '<output for="hi-step" data-playback-position>0 / 0</output></div></div>'
    + '<ol class="hi-slots" data-hi-slots aria-label="按下标排列的索引槽位"></ol>'
    + '<div class="hi-track"><h3>探查路径</h3><ol data-hi-path aria-label="本次检查的槽位"></ol></div>'
    + '<div class="hi-reading"><strong data-hi-phase></strong><p data-hi-message></p></div>'
    + '<section class="hi-results" aria-labelledby="hi-result-title"><h3 id="hi-result-title">操作结果</h3>'
    + '<p data-hi-none>尚未完成操作。</p><table data-hi-table hidden><thead><tr><th scope="col">操作</th><th scope="col">探查</th>'
    + '<th scope="col">结果</th></tr></thead><tbody></tbody></table></section>'
    + '<div class="hi-actions"><a class="button secondary" data-hi-code href="#/code/parcel-hash-index">'+icon('code')
    + '用这组操作写代码</a><button type="button" data-hi-share>'+icon('route')+'复制回放链接</button>'
    + (canSave?'<button type="button" data-hi-save>保存实验记录</button>':'')+'</div>'
    + '<input data-hi-share-field aria-label="回放链接" readonly hidden><p data-hi-status role="status" hidden></p>'
    + '</div></section>';
}

function describeResult(command, result) {
  if (command.type==='put') return result===null?'没有可用槽位':'写入槽位 '+result;
  if (command.type==='get') return result===null?'未找到':'柜位 '+result;
  return result?'已设置删除标记':'未找到';
}

export function mountHashIndex(host, { session, onSuspend, onSave } = {}) {
  const root=document.createElement('div');
  root.className='hi-workbench';
  root.innerHTML=editor()+board(typeof onSave==='function');
  host.replaceChildren(root);
  const q=selector=>root.querySelector(selector);
  const input=q('#hi-commands');
  const capacity=q('#hi-capacity');
  const panel=q('.hi-editor');
  const sourceError=q('[data-hi-error]');
  const replayField=q('[data-hi-share-field]');
  const notice=q('[data-hi-status]');
  const table=q('[data-hi-table]');
  const presets=[...root.querySelectorAll('[data-hi-preset]')];
  const controller=new AbortController();
  const options={signal:controller.signal};
  let applied=readHashIndex(hashIndexSamples.deletion.capacity,hashIndexSamples.deletion.source);
  let frames=hashIndexTrace(applied);
  let saving=false;
  if (session?.parameters) {
    try {
      const restored=session.parameters;
      const next=readHashIndex(restored.capacity,formatHashIndexCommands(restored.operations));
      frames=hashIndexTrace(next);
      applied=next;
    } catch {}
  }
  panel.open=!globalThis.matchMedia('(max-width: 760px)').matches;

  function setInput() {
    input.value=formatHashIndexCommands(applied.operations);
    capacity.value=String(applied.capacity);
    for (const preset of presets) {
      const sample=hashIndexSamples[preset.dataset.hiPreset];
      preset.setAttribute('aria-pressed',String(sample.capacity===applied.capacity&&sample.source===input.value));
    }
    q('[data-hi-code]').href=hashIndexCodingHref(applied);
    sourceError.hidden=true;
    notice.hidden=true;
    replayField.hidden=true;
  }
  setInput();

  function showFrame(step) {
    const frame=frames[step];
    const operation=applied.operations[frame.operation-1];
    const probes=frames.slice(0,step+1).filter(row=>row.phase==='probe'&&row.operation===frame.operation);
    root.dataset.hiPhase=frame.phase;
    const slots=q('[data-hi-slots]');
    slots.style.setProperty('--hi-columns',String(frame.slots.length>8?Math.ceil(frame.slots.length/2):frame.slots.length));
    slots.innerHTML=slotMarkup(frame.slots,frame.index,new Set(probes.map(row=>row.index)));
    q('[data-hi-path]').innerHTML=probes.length?probes.map(probe=>
      '<li'+(probe.slots[probe.index]?.state==='deleted'?' class="hi-path-deleted"':'')+'>'
      +'<span class="hi-path-index">'+probe.index+'</span></li>').join('')
      : '<li class="hi-no-path">尚未探查</li>';
    q('[data-hi-occupied]').textContent=frame.slots.filter(slot=>slot?.state==='occupied').length;
    q('[data-hi-deleted]').textContent=frame.slots.filter(slot=>slot?.state==='deleted').length;
    q('[data-hi-probes]').textContent=frame.probes;
    q('[data-hi-phase]').textContent=operation?formatHashIndexCommands([operation])+' · '+phaseNames[frame.phase]:phaseNames[frame.phase];
    q('[data-hi-message]').textContent=frame.message;
    table.tBodies[0].innerHTML=frame.report.map(({probes,result},index) => {
      const command=applied.operations[index];
      return '<tr><th scope="row">'+esc(formatHashIndexCommands([command]))+'</th><td>'+probes+'</td><td>'
        +esc(describeResult(command,result))+'</td></tr>';
    }).join('');
    table.hidden=frame.report.length===0;
    q('[data-hi-none]').hidden=!table.hidden;
  }

  const playback=bindPlayback(root,{
    getMax:()=>frames.length-1, initialStep:session?.step, interval:510, onFrame:showFrame,
  });

  function apply(size,source) {
    try {
      const next=readHashIndex(size,source);
      const trace=hashIndexTrace(next);
      applied=next;
      frames=trace;
      setInput();
      playback.reset();
    } catch (problem) {
      playback.pause();
      sourceError.textContent=problem.message;
      sourceError.hidden=false;
    }
  }

  q('[data-hi-form]').addEventListener('submit',event=>{
    event.preventDefault();
    apply(capacity.valueAsNumber,input.value);
  },options);
  for (const preset of presets) {
    preset.addEventListener('click',()=>{
      const sample=hashIndexSamples[preset.dataset.hiPreset];
      apply(sample.capacity,sample.source);
    },options);
  }
  q('[data-hi-form]').addEventListener('input',()=>{
    sourceError.hidden=true;
    for (const preset of presets) preset.setAttribute('aria-pressed','false');
  },options);
  q('[data-hi-code]').addEventListener('click',event=>{
    if (capacity.valueAsNumber===applied.capacity&&input.value===formatHashIndexCommands(applied.operations)) return;
    event.preventDefault();
    panel.open=true;
    sourceError.textContent='操作清单已有改动。请先应用，再用这组操作写代码。';
    sourceError.hidden=false;
    input.focus();
  },options);
  q('[data-hi-share]').addEventListener('click',async ()=>{
    const hash='#/experiments/hashIndex/replay/'+encodeHashIndex(applied)+'/'+playback.state().step;
    const href=new URL(hash,document.baseURI).href;
    notice.hidden=false;
    try {
      await navigator.clipboard.writeText(href);
      replayField.hidden=true;
      notice.textContent='已复制当前帧的回放链接。';
    } catch {
      replayField.hidden=false;
      replayField.value=href;
      replayField.select();
      notice.textContent='可以复制已选中的回放链接。';
    }
  },options);
  q('[data-hi-save]')?.addEventListener('click',async event=>{
    if (saving) return;
    const button=event.currentTarget;
    const step=playback.state().step;
    const { slots,report,totalProbes }=frames[step];
    saving=true;
    button.disabled=true;
    notice.hidden=false;
    try {
      if (await onSave({type:'hashIndex',parameters:applied,result:{step,slots,report,totalProbes}})===false) {
        throw new Error('保存失败');
      }
      notice.textContent='已保存索引操作和当前帧。';
    } catch {
      notice.textContent='当前浏览器未能保存。可以复制回放链接。';
    } finally {
      button.disabled=false;
      saving=false;
    }
  },options);
  return ()=>{
    onSuspend?.({parameters:applied,step:playback.state().step,speed:1,observation:''});
    controller.abort();
    playback.dispose();
    root.remove();
  };
}
