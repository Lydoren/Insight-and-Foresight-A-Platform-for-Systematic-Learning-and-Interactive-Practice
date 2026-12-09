import { esc,icon,link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { bindPlayback } from './playback.js';
import {
  formatJournalEditor,journalCommitCodingHref,journalCommitEvidence,journalCommitReplayHref,journalInitialState,
  journalPreset,journalPresets,parseJournalEditor,traceJournalCommit,traceJournalRecovery,validateJournalTransactions,
} from './journal-commit.js';

export const journalCommitDefinition={
  label:'事务日志与中断恢复',subject:'cs',
  intro:'选取落盘字节边界，核对哪些事务能够恢复，以及同编号重试是否改变状态。',
};
const reasonText={end:'扫描完成',uncommitted:'缺少已落盘的提交',partial:'尾帧截断',invalid:'遇到无效帧'};
const states={durable:'已落盘',partial:'部分落盘',buffered:'仅缓冲',planned:'待追加'};
const labels={BEGIN:'开始',SET:'写入',DEL:'移除',COMMIT:'提交'};
const relatedProject='#/computer-studio/project/journal';
const baseline=JSON.stringify(journalInitialState);

export function journalCommitPage(back='',related='') {
  const series=back.includes('data-series-return')?'':link('#/computer-visual/series/systems',icon('cube')+'系统实验','text-link');
  return '<article class="page jc-page" data-lab="journalCommit"><header class="jc-hero"><div class="jc-hero-copy">'
    + '<h1>事务日志与中断恢复</h1><p>沿持久化边界，核对哪些事务可以重放。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/journal-commit-shiji-mobile.webp">'
    + '<img src="assets/journal-commit-shiji.webp" width="651" height="210" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="jc-breadcrumb" aria-label="实验位置">'+series+back+'</nav><div id="simulation-host"></div>'+related+'</article>';
}

export function journalCommitThumbnail() {
  return '<img src="assets/journal-commit-shiji-mobile.webp" width="130" height="71" alt="" loading="lazy">';
}

function workspace() {
  return '<div class="jc-workbench"><div class="jc-setup"><div class="jc-presets" role="group" aria-label="持久日志场景">'
    + journalPresets.map(({id,label})=>'<button type="button" data-journal-preset="'+id+'" aria-pressed="false">'+label+'</button>').join('')
    + '</div><details class="jc-editor"><summary>'+icon('code')+'编辑事务</summary>'
    + '<form data-journal-editor><label for="jc-operations">事务顺序</label><textarea id="jc-operations" rows="4" spellcheck="false" maxlength="1100" aria-describedby="jc-editor-guide jc-editor-error"></textarea>'
    + '<p id="jc-editor-guide">每行一笔。<code>T1: seat=3, -queue</code> 会写入 seat 并移除 queue。</p>'
    + '<p id="jc-editor-error" role="status"></p><button type="submit" class="jc-primary">生成时间轴</button></form></details></div>'
    + '<section class="jc-timeline" aria-labelledby="jc-timeline-title"><header><h2 id="jc-timeline-title">'+icon('layers')+'日志时间轴</h2>'
    + '<div class="jc-legend" aria-label="帧状态">'+['durable','partial','buffered','planned'].map(key=>'<span data-journal-legend="'+key+'">'+states[key]+'</span>').join('')
    + '</div></header><p data-journal-phase></p><div class="jc-track" data-journal-track tabindex="0" role="region" aria-label="事务时间轴，可横向滚动"></div></section>'
    + '<div class="jc-controls"><section class="jc-cut" aria-labelledby="jc-cut-title"><h2 id="jc-cut-title">'+icon('file')+'字节断点</h2>'
    + '<label for="jc-cut-range"><span>本次可用落盘前缀</span><output for="jc-cut-range" data-journal-cut-value></output></label>'
    + '<input type="range" id="jc-cut-range" data-journal-cut min="0" max="0" value="0" aria-describedby="jc-cut-help">'
    + '<button type="button" class="jc-primary" data-journal-recover>'+icon('alert')+'模拟中断</button>'
    + '<p id="jc-cut-help" data-journal-cut-help></p></section>'
    + '<div class="jc-transport" role="group" aria-label="播放日志写入"><button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" data-playback="next">下一步</button>'
    + '<button type="button" class="jc-primary" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<label for="jc-progress"><span>步骤 <output data-playback-position></output></span>'
    + '<input type="range" id="jc-progress" data-playback-range min="0" max="0" value="0"></label></div></div>'
    + '<div class="jc-results"><section class="jc-state" aria-labelledby="jc-state-title"><h2 id="jc-state-title">恢复后状态</h2>'
    + '<p>初始键值 <code>'+esc(baseline)+'</code></p><table><thead><tr><th scope="col">键</th><th scope="col">值</th>'
    + '<th scope="col">恢复结果</th></tr></thead><tbody data-journal-state-table></tbody></table>'
    + '<pre data-journal-state aria-label="恢复后的 JSON"></pre></section>'
    + '<section class="jc-recovery" aria-labelledby="jc-recovery-title"><header><h2 id="jc-recovery-title">重放记录</h2>'
    + '<strong data-journal-reason></strong></header><dl class="jc-recovery-metrics">'
    + '<div><dt>完整有效帧</dt><dd data-journal-frames></dd></div><div><dt>有效前缀</dt><dd data-journal-valid-bytes></dd></div>'
    + '<div><dt>首次提交</dt><dd data-journal-committed></dd></div><div><dt>匹配重试</dt><dd data-journal-duplicates></dd></div>'
    + '</dl><p data-journal-reason-detail></p><pre data-journal-tail hidden aria-label="停止处的原始余字节"></pre>'
    + '<details class="jc-decoded"><summary>逐帧核对恢复器</summary><ol data-journal-events></ol></details></section></div>'
    + '<nav class="jc-links" aria-label="导出和编程练习">'
    + '<a data-journal-code class="jc-primary">'+icon('code')+'用代码恢复此断点</a><a data-journal-replay>打开当前断点</a>'
    + '<button type="button" data-journal-export>'+icon('download')+'导出恢复记录</button>'
    + link(relatedProject,'打开持久化项目','text-link')+'</nav><p data-journal-announcement role="status"></p></div>';
}

function operationTitle([op,id,key,value]) {
  if (op==='SET') return key+' = '+value;
  if (op==='DEL') return '移除 '+key;
  return op==='BEGIN'?'建立 '+id:'提交 '+id;
}

function phaseCopy(frame) {
  if(frame.phase==='start') return '日志为空。应用开始向缓冲区追加帧。';
  if(frame.phase==='begin'||frame.phase==='operation') return '追加 '+frame.record.frame[0]+' 到缓冲。文件的稳定前缀尚未改变。';
  if(frame.phase==='payload-sync') return '同步 BEGIN 和操作帧。提交帧还未追加，恢复器只能暂存这些操作。';
  if(frame.phase==='commit-buffer') return 'COMMIT 已追加到缓冲。此时中断，恢复仍按旧的落盘前缀读取。';
  return '同步 COMMIT。完整且有效的提交帧可以改变恢复后的状态。';
}

function groupRecords(plan) {
  const groups=[];
  for (const frame of plan) {
    const record=frame.record;
    if (!record) continue;
    if(record.frame[0]==='BEGIN') groups.push({id:record.frame[1],items:[]});
    groups.at(-1).items.push({...record,step:frame.step});
  }
  return groups;
}

function trackMarkup(groups,frame,cut) {
  return groups.map(({id,items},index)=>'<section class="jc-track-row"><h3>'+esc(id)+'<span>第 '+(index+1)+' 次追加</span></h3>'
    + '<ol aria-label="'+esc(id)+' 第 '+(index+1)+' 次追加的记录">'+items.map(item=>{
      const {from,to,step}=item;
      const type=to<=cut?'durable':from<cut?'partial':to<=frame.buffer.length?'buffered':'planned';
      const progress=Math.min(100,Math.max(0,(cut-from)/(to-from)*100));
      const [op]=item.frame;
      return '<li><button type="button" data-journal-record="'+step+'" data-journal-storage="'+type+'" style="--jc-cut:'+progress+'%"'
        + ' aria-label="回到追加 '+esc(id)+' '+op+'，'+states[type]+'"'
        + (frame.record?.from===from?' aria-current="step"':'')+'><strong>'+op+'</strong><span>'+esc(operationTitle(item.frame))+'</span>'
        + '<span>'+states[type]+(type==='partial'?' '+(cut-from)+' / '+(to-from)+' B':'')+'</span></button></li>';
    }).join('')+'</ol></section>').join('');
}

function stateRows(state) {
  const keys=new Set([...Object.keys(journalInitialState),...Object.keys(state)]);
  return Array.from(keys,key=>{
    const has=Object.hasOwn(state,key),unchanged=has&&Object.hasOwn(journalInitialState,key)&&state[key]===journalInitialState[key];
    return '<tr><th scope="row">'+esc(key)+'</th><td>'+(has?state[key]:'—')+'</td><td>'
      +(has?(unchanged?'与初始值相同':'已提交写入'):'已提交移除')+'</td></tr>';
  }).join('');
}

export function mountJournalCommit(host,{session,onSuspend}={}) {
  const saved=session?.parameters,fromSession=validateJournalTransactions(saved?.transactions);
  const initial=fromSession?{transactions:fromSession,step:session.step??0,cut:saved.cut}:journalPreset('complete');
  let preset=fromSession?'':'complete';
  let transactions=initial.transactions,frames=traceJournalCommit(transactions),groups=groupRecords(frames);
  let current=null,cut=0,requestedCut=initial.cut;
  host.innerHTML=workspace();
  const root=host.firstElementChild;
  const q=selector=>root.querySelector(selector);
  const editor=q('#jc-operations'), editorError=q('#jc-editor-error');
  const cutInput=q('[data-journal-cut]'), announcement=q('[data-journal-announcement]');
  const track=q('[data-journal-track]');
  const resultArea=q('.jc-results');
  const owner=root.ownerDocument.defaultView;
  const abort=new AbortController(),options={signal:abort.signal};

  function paintCut() {
    const input={initial:journalInitialState,log:current.buffer.slice(0,cut)};
    const recovery=traceJournalRecovery(input);
    const {result,tail,validBytes,issue,pendingId,events}=recovery;
    root.dataset.journalBytes=String(cut);
    cutInput.value=String(cut);
    q('[data-journal-cut-value]').value=cut+' / '+current.buffer.length+' B';
    q('[data-journal-cut-help]').textContent=current.cutMin===current.cutMax
      ? '本步没有新的同步。恢复时最多能读取已经落盘的 '+current.durable+' B。'
      : '此前已确认 '+current.cutMin+' B。可在本次写盘的 '+current.cutMin+' 至 '+current.cutMax+' B 之间选择中断。';
    const trackLeft=track.scrollLeft;
    track.innerHTML=trackMarkup(groups,current,cut);
    track.scrollLeft=trackLeft;
    const partial=track.querySelector('[data-journal-storage="partial"]');
    if (partial) {
      const visible=track.getBoundingClientRect(), tile=partial.getBoundingClientRect();
      const heading=partial.closest('.jc-track-row').querySelector('h3').getBoundingClientRect();
      if (tile.right>visible.right) track.scrollLeft+=tile.right-visible.right+8;
      else if (tile.left<heading.right+8) track.scrollLeft-=heading.right+8-tile.left;
    }
    q('[data-journal-state-table]').innerHTML=stateRows(result.state);
    q('[data-journal-state]').textContent=JSON.stringify(result.state);
    const reason=q('[data-journal-reason]');
    reason.dataset.journalReason=result.reason;
    reason.textContent=reasonText[result.reason];
    q('[data-journal-frames]').textContent=String(result.completeFrames);
    q('[data-journal-valid-bytes]').textContent=validBytes+' B';
    q('[data-journal-committed]').textContent=result.committed.join('、')||'无';
    q('[data-journal-duplicates]').textContent=result.duplicates.join('、')||'无';
    q('[data-journal-reason-detail]').textContent=(issue||'有效前缀已扫描完毕。')
      +(pendingId&&result.reason!=='uncommitted'?' 未提交的 '+pendingId+' 已丢弃。':'');
    const tailBox=q('[data-journal-tail]');
    tailBox.hidden=!tail;
    tailBox.textContent=tail;
    q('[data-journal-events]').innerHTML=events.map(({op,id,end,outcome})=>'<li><strong>'+op+' '+esc(id)+'</strong><span>至 '+end+' B · '
      +(outcome==='committed'?'首次提交并应用全部操作':outcome==='duplicate'?'已提交的相同重试，跳过更改':labels[op]+'帧通过，等待提交')
      +'</span></li>').join('');
    q('.jc-decoded').hidden=events.length===0;
    q('[data-journal-replay]').href=journalCommitReplayHref(transactions,current.step,cut);
    q('[data-journal-code]').href=journalCommitCodingHref(transactions,current.step,cut);
  }

  function paint(step) {
    const previous=current;
    current=frames[step];
    if(previous?.step!==step || requestedCut!==undefined) {
      cut=Number.isInteger(requestedCut)&&requestedCut>=current.cutMin&&requestedCut<=current.cutMax?requestedCut:current.durable;
      requestedCut=undefined;
    }
    root.dataset.journalStep=String(step);
    cutInput.min=String(current.cutMin);
    cutInput.max=String(current.cutMax);
    cutInput.disabled=current.cutMin===current.cutMax;
    q('[data-journal-phase]').textContent=phaseCopy(current);
    announcement.textContent='';
    paintCut();
  }

  function updateEditor() {
    editor.value=formatJournalEditor(transactions);
    editorError.textContent='';
    editor.removeAttribute('aria-invalid');
    for (const button of root.querySelectorAll('[data-journal-preset]')) button.setAttribute('aria-pressed',String(button.dataset.journalPreset===preset));
  }

  updateEditor();
  const playback=bindPlayback(root,{getMax:()=>frames.length-1,initialStep:initial.step,interval:1050,onFrame:paint});

  function apply(data,name) {
    transactions=data.transactions;
    frames=traceJournalCommit(transactions);
    groups=groupRecords(frames);
    preset=name;
    current=null;
    requestedCut=data.cut;
    updateEditor();
    playback.seek(data.step);
  }

  q('[data-journal-editor]').addEventListener('submit',event=>{
    event.preventDefault();
    const parsed=parseJournalEditor(editor.value);
    if (parsed.error) {
      editorError.textContent=parsed.error;
      editor.setAttribute('aria-invalid','true');
      editor.focus();
      return;
    }
    apply({transactions:parsed.transactions,step:0,cut:0},'');
  },options);
  cutInput.addEventListener('input',()=>{
    playback.pause();
    cut=Number(cutInput.value);
    announcement.textContent='';
    paintCut();
  },options);
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    if(button.dataset.journalPreset) apply(journalPreset(button.dataset.journalPreset),button.dataset.journalPreset);
    else if(button.dataset.journalRecord!==undefined) {
      const target=Number(button.dataset.journalRecord);
      const focused=owner.document.activeElement===button;
      playback.seek(target);
      if(focused) track.querySelector('[data-journal-record="'+target+'"]').focus({preventScroll:true});
    } else if(button.hasAttribute('data-journal-recover')) {
      playback.pause();
      paintCut();
      announcement.textContent='已模拟在 '+cut+' B 处中断并恢复。'+q('[data-journal-reason]').textContent+'。';
      if(!owner.matchMedia('(prefers-reduced-motion: reduce)').matches && !root.ownerDocument.body.classList.contains('reduce-motion')) {
        resultArea.animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'ease-out'});
      }
    } else if(button.hasAttribute('data-journal-export')) {
      const evidence=journalCommitEvidence(transactions,current.step,cut);
      const ok=downloadText('事务日志恢复记录.json',JSON.stringify(evidence,null,2)+'\n','application/json');
      announcement.textContent=ok?'已导出此断点的原始日志与恢复结果。':'下载未完成，请重试。';
    }
  },options);
  return ()=>{
    onSuspend?.({parameters:{transactions,cut},step:playback.state().step});
    playback.dispose();
    abort.abort();
    root.remove();
  };
}
