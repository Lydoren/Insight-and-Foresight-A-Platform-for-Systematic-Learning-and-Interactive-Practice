import { esc,icon,link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { createBatchSqliteRunner } from '../tools/batch-sqlite-runner.js';
import { bindPlayback } from './playback.js';
import {
  batchDefaultInput,batchSavepointCodingHref,batchSavepointReplayHref,batchSavepointStatements,validateBatchSavepoint,
} from './batch-savepoint.js';

export const batchSavepointDefinition={
  label:'保存点与批次',subject:'cs',
  intro:'在真实 SQLite 中逐项扣减库存、写入回执，并核对保存点与外层提交的区别。',
};
const policyLabels={continue:'保留通过项','all-or-nothing':'整批回滚'};
const namedOutcomes={
  ready:'外层事务开始',opened:'已建立保存点',deducted:'库存已暂扣',insufficient:'库存不足',
  recorded:'回执已写入',duplicate:'重复编号','item-restored':'已恢复保存点','item-released':'保存点已释放',
  committed:'已提交','rolled-back':'整批已撤回',
};
const defaultRequests={duplicate:batchDefaultInput.requests,stock:[{id:'A',quantity:3},{id:'B',quantity:3},{id:'C',quantity:1}]};
const project='#/computer-studio/project/batch';

export function batchSavepointPage(back='',related='') {
  return '<article class="page bs-page" data-lab="batchSavepoint"><header class="bs-hero"><div class="bs-hero-copy">'
    + '<h1>保存点与批次</h1><p>逐项写入、局部撤销，再观察整批提交。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/batch-savepoint-shiji-mobile.webp">'
    + '<img src="assets/batch-savepoint-shiji.webp" width="807" height="233" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="bs-breadcrumb" aria-label="实验位置">'
    + (back.includes('data-series-return')?'':link('#/computer-visual/series/systems',icon('cube')+'系统实验','text-link'))
    + back+'</nav><div id="simulation-host"></div>'+related+'</article>';
}

export function batchSavepointThumbnail() {
  return '<img src="assets/batch-savepoint-shiji-mobile.webp" width="130" height="52" alt="" loading="lazy">';
}

function workbench() {
  return '<div class="bs-workbench"><section class="bs-setup" aria-label="批次策略与输入">'
    + '<div class="bs-policies" role="group" aria-label="外层事务策略">'
    + Object.entries(policyLabels).map(([id,label])=>'<button type="button" data-batch-policy="'+id+'" aria-pressed="false">'+label+'</button>').join('')
    + '</div><dl class="bs-seed"><div><dt>初始库存</dt><dd data-batch-initial></dd></div></dl>'
    + '<details class="bs-editor"><summary>'+icon('code')+'编辑批次</summary><form data-batch-editor>'
    + '<label class="bs-initial-field">初始库存 <input name="stock" type="number" min="0" max="1000" step="1" inputmode="numeric" required></label>'
    + '<div class="bs-examples" role="group" aria-label="请求样例"><button type="button" data-batch-example="duplicate">重复编号</button>'
    + '<button type="button" data-batch-example="stock">库存不足</button></div>'
    + '<label for="bs-requests">有序请求</label><textarea id="bs-requests" name="requests" rows="4" maxlength="200" spellcheck="false" aria-describedby="bs-edit-guide"></textarea>'
    + '<p id="bs-edit-guide">每行一个编号和数量，例如 <code>A 3</code>。最多八项，空白表示空批次。</p>'
    + '<p data-batch-error role="status"></p><button type="submit" class="bs-primary">运行批次</button></form></details></section>'
    + '<div class="bs-status-line"><p data-batch-engine role="status"></p><button type="button" data-batch-retry hidden>重试 SQLite</button></div>'
    + '<div class="bs-layout"><section class="bs-process" aria-labelledby="bs-process-title"><header>'
    + '<h2 id="bs-process-title">'+icon('layers')+'事务过程</h2><p data-batch-stage></p></header>'
    + '<ol data-batch-tape aria-label="请求处理顺序"></ol>'
    + '<dl class="bs-inventory"><div><dt>当前连接库存</dt><dd data-batch-internal>—</dd></div>'
    + '<div><dt>已提交库存</dt><dd data-batch-committed>—</dd></div></dl></section>'
    + '<section class="bs-sql" aria-labelledby="bs-sql-title"><header><h2 id="bs-sql-title">本步 SQL</h2>'
    + '<strong data-batch-outcome></strong></header><pre data-batch-sql>等待 SQLite 运行</pre>'
    + '<p data-batch-bind></p><p data-batch-description></p></section>'
    + '<div class="bs-transport" role="group" aria-label="逐步播放真实 SQL">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="next">下一步</button>'
    + '<button type="button" class="bs-primary" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<label for="bs-progress"><span>步骤 <output data-playback-position></output></span>'
    + '<input type="range" id="bs-progress" data-playback-range min="0" value="0"></label></div></div>'
    + '<section class="bs-results" aria-labelledby="bs-results-title"><header><h2 id="bs-results-title">回执与库存</h2>'
    + '<button type="button" data-batch-final>查看最终结果</button></header>'
    + '<div class="bs-result-grid"><div><table><thead><tr><th scope="col">请求</th><th scope="col">数量</th>'
    + '<th scope="col">观察结果</th></tr></thead><tbody data-batch-rows></tbody></table></div>'
    + '<div class="bs-receipts"><div><strong>当前连接回执</strong><pre data-batch-receipts>—</pre></div>'
    + '<div><strong>已提交回执</strong><pre data-batch-committed-receipts>—</pre></div></div></div></section>'
    + '<nav class="bs-links" aria-label="复现与编程练习"><a class="bs-primary" data-batch-code hidden>'+icon('code')+'用代码复算批次</a>'
    + '<a data-batch-replay hidden>打开当前帧</a><button type="button" data-batch-export disabled>'
    + icon('download')+'导出 SQLite 记录</button>'+link(project,'打开批次交付实作','text-link')+'</nav>'
    + '<p data-batch-export-status role="status"></p></div>';
}

function parseEditor(text) {
  const requests=[];
  for (const [index,line] of text.split(/\r?\n/u).entries()) {
    if(!line.trim()) continue;
    const match=/^\s*([A-Za-z][A-Za-z0-9_-]{0,15})\s+([1-9]\d{0,3})\s*$/u.exec(line);
    if(!match||Number(match[2])>1000) return {error:'第 '+(index+1)+' 行请填写有效编号和 1 至 1000 的整数数量。'};
    requests.push({id:match[1],quantity:Number(match[2])});
  }
  if(requests.length>8) return {error:'每批最多八项请求。'};
  return {requests};
}

function frameDescription(frame) {
  switch(frame.outcome) {
    case 'ready': return '开启外层事务，先读初始库存与空回执。';
    case 'opened': return '保存点记录本项开始前的状态，供这项失败时恢复。';
    case 'deducted': return '条件 UPDATE 改了 1 行。本连接暂时看到扣减，再尝试写回执。';
    case 'insufficient': return '条件 UPDATE 改了 0 行，库存不足，本项跳过回执插入。';
    case 'recorded': return '本连接可以读取新回执。等外层 COMMIT 后才进入已提交状态。';
    case 'duplicate': return 'SQLite UNIQUE 约束拒绝回执。前一步扣减仍暂存在本连接，下一步恢复保存点。';
    case 'item-restored': return 'ROLLBACK TO 撤销本项扣减和其他局部修改。此前通过的请求仍在外层事务里。';
    case 'item-released': return 'RELEASE 结束本项的保存点作用域。当前连接和已提交读数仍按外层边界区分。';
    case 'committed': return '外层 COMMIT 成功，连接内库存和回执成为已提交结果。';
    case 'rolled-back': return '外层 ROLLBACK 撤销本批所有更改。后续请求没有执行。';
    default: return '';
  }
}

function requestStates(requests,observed,frame) {
  const currentStatus=frame.outcome;
  return requests.map((request,index)=>{
    const events=observed.filter(event=>event.index===index);
    const failure=events.find(event=>event.outcome==='insufficient'||event.outcome==='duplicate');
    const written=events.some(event=>event.outcome==='recorded');
    const begin=events[0]?.step;
    let status='pending',text='待执行';
    if(!events.length && currentStatus==='rolled-back') {
      status='cancelled';text='首败后未执行';
    } else if(failure) {
      status='failed';text=namedOutcomes[failure.outcome];
    } else if(written) {
      status=currentStatus==='rolled-back'?'cancelled':'done';
      text=currentStatus==='rolled-back'?'整批已撤回':currentStatus==='committed'?'已提交':'已暂存';
    } else if(events.length) { status='active';text='执行中'; }
    return {request,index,begin,status,text};
  });
}

function compactReceipts(receipts) { return JSON.stringify(receipts); }
const formatRequests=items=>items.map(({id,quantity})=>id+' '+quantity).join('\n');

export function mountBatchSavepoint(host,{session,onSuspend}={}) {
  const restored=validateBatchSavepoint(session?.parameters?.input);
  let input=restored??batchDefaultInput;
  let completed=null,frames=[],frameIndex=0,runNumber=0,lastStart=restored?session.step??0:0;
  const runner=createBatchSqliteRunner();
  host.innerHTML=workbench();
  const root=host.firstElementChild;
  const q=selector=>root.querySelector(selector);
  const editor=q('[data-batch-editor]');
  const engine=q('[data-batch-engine]');
  const controller=new AbortController(),options={signal:controller.signal};
  const browser=root.ownerDocument.defaultView;

  function prepareEditor() {
    editor.elements.stock.value=String(input.initial);
    editor.elements.requests.value=formatRequests(input.requests);
    q('[data-batch-initial]').textContent=String(input.initial);
    q('[data-batch-error]').textContent='';
    for (const button of root.querySelectorAll('[data-batch-policy]')) button.setAttribute('aria-pressed',String(button.dataset.batchPolicy===input.policy));
  }

  function paint(step) {
    if(!frames.length) return;
    const old=frameIndex;
    frameIndex=step;
    const frame=frames[step];
    root.dataset.batchStep=String(step);
    root.dataset.batchPhase=frame.phase;
    const current=q('[data-batch-outcome]');
    current.dataset.batchOutcome=frame.outcome;
    current.textContent=namedOutcomes[frame.outcome];
    q('[data-batch-stage]').textContent=frame.request?'第 '+(frame.index+1)+' 项 · '+frame.request.id:'外层事务';
    q('[data-batch-internal]').textContent=String(frame.remaining);
    q('[data-batch-committed]').textContent=String(frame.committedRemaining);
    q('[data-batch-sql]').textContent=batchSavepointStatements[frame.phase];
    q('[data-batch-bind]').textContent=frame.phase==='update'?'绑定数量 '+frame.request.quantity+' · 受影响 '+frame.changedRows+' 行'
      :frame.phase==='receipt'?'绑定编号 '+frame.request.id+'、数量 '+frame.request.quantity:'';
    q('[data-batch-description]').textContent=frameDescription(frame);
    q('[data-batch-receipts]').textContent=compactReceipts(frame.receipts);
    q('[data-batch-committed-receipts]').textContent=compactReceipts(frame.committedReceipts);
    const states=requestStates(input.requests,frames.slice(0,step+1),frame);
    q('[data-batch-tape]').innerHTML=states.map(({request,index,begin,status,text})=>'<li>'
      + '<button type="button" data-batch-request="'+index+'" data-batch-item-status="'+status+'"'
      + (begin===undefined?' disabled':' data-batch-start="'+begin+'"')
      + (frame.index===index?' aria-current="step"':'')+'><strong>'+esc(request.id)+' × '+request.quantity
      + '</strong><span>'+text+'</span></button></li>').join('');
    q('[data-batch-rows]').innerHTML=states.map(({request,status,text})=>'<tr data-batch-row-status="'+status+'"><th scope="row">'
      + esc(request.id)+'</th><td>'+request.quantity+'</td><td>'+text+'</td></tr>').join('')
      ||'<tr><td colspan="3">空批次没有请求。</td></tr>';
    q('[data-batch-final]').disabled=step===frames.length-1;
    q('[data-batch-replay]').href=batchSavepointReplayHref(input,step);
    q('[data-batch-code]').href=batchSavepointCodingHref(input,step);
    q('[data-batch-export-status]').textContent='';
    if(old!==step && !browser.matchMedia('(prefers-reduced-motion: reduce)').matches
        && !root.ownerDocument.body.classList.contains('reduce-motion')) {
      q('[data-batch-internal]').animate([{opacity:.57,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:280,easing:'ease-out'});
    }
  }

  function enable(enabled) {
    q('[data-playback="play"]').disabled=!enabled;
    q('[data-playback-range]').disabled=!enabled;
    q('[data-batch-export]').disabled=!enabled;
    q('[data-batch-code]').hidden=!enabled;
    q('[data-batch-replay]').hidden=!enabled;
    if(!enabled) {
      q('[data-batch-final]').disabled=true;
      root.removeAttribute('data-batch-step');
      root.removeAttribute('data-batch-phase');
      for (const field of ['internal','committed','receipts','committed-receipts']) q('[data-batch-'+field+']').textContent='—';
      for (const field of ['stage','description','bind','tape','rows','outcome']) q('[data-batch-'+field+']').textContent='';
      q('[data-batch-sql]').textContent='等待 SQLite 运行';
      q('[data-batch-export-status]').textContent='';
    }
  }

  prepareEditor();
  const playback=bindPlayback(root,{getMax:()=>Math.max(0,frames.length-1),interval:1010,onFrame:paint});

  async function run(next,startAt=0) {
    const request=++runNumber;
    runner.stop();
    input=next;
    frameIndex=0;
    lastStart=startAt;
    completed=null;
    frames=[];
    prepareEditor();
    playback.seek(0);
    enable(false);
    q('[data-batch-retry]').hidden=true;
    engine.dataset.batchEngine='loading';
    engine.textContent='正在启动 SQLite 并核对批次。';
    const response=await runner.run(next);
    if(request!==runNumber||controller.signal.aborted) return;
    if(!response.ok) {
      engine.dataset.batchEngine='error';
      engine.textContent=response.error||'SQLite 未返回可核对的结果。';
      q('[data-batch-retry]').hidden=false;
      return;
    }
    completed=response;
    frames=response.frames;
    engine.dataset.batchEngine='verified';
    engine.textContent='SQLite WASM '+response.version+' · 已核对 '+frames.length+' 个读数';
    enable(true);
    playback.seek(startAt);
  }

  editor.addEventListener('submit',event=>{
    event.preventDefault();
    const requests=parseEditor(editor.elements.requests.value);
    if(requests.error) {
      q('[data-batch-error]').textContent=requests.error;
      editor.elements.requests.focus();
      return;
    }
    const next=validateBatchSavepoint({initial:editor.elements.stock.valueAsNumber,policy:input.policy,requests:requests.requests});
    if(next) void run(next);
    else q('[data-batch-error]').textContent='请检查初始库存、请求编号与数量。';
  },options);
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    if(button.dataset.batchPolicy&&button.dataset.batchPolicy!==input.policy) void run({...input,policy:button.dataset.batchPolicy});
    else if(button.dataset.batchExample) void run({...input,initial:5,requests:defaultRequests[button.dataset.batchExample]});
    else if(button.dataset.batchStart!==undefined) {
      const focused=browser.document.activeElement===button;
      const index=button.dataset.batchRequest;
      playback.seek(Number(button.dataset.batchStart));
      if(focused) q('[data-batch-request="'+index+'"]').focus({preventScroll:true});
    } else if(button.hasAttribute('data-batch-final')) playback.seek(frames.length-1);
    else if(button.hasAttribute('data-batch-retry')) void run(input,lastStart);
    else if(button.hasAttribute('data-batch-export')&&completed) {
      const evidence={experiment:'batchSavepoint',version:1,engine:'SQLite WASM',sqliteVersion:completed.version,
        input,step:frameIndex,replay:batchSavepointReplayHref(input,frameIndex),observed:frames.slice(0,frameIndex+1),result:completed.result};
      const ok=downloadText('SQLite保存点与批次记录.json',JSON.stringify(evidence,null,2)+'\n','application/json');
      q('[data-batch-export-status]').textContent=ok?'已导出本批次、SQLite 实际读数与回放链接。':'下载未完成，请重试。';
    }
  },options);
  void run(input,lastStart);
  return ()=>{
    onSuspend?.({parameters:{input},step:frames.length?frameIndex:lastStart});
    controller.abort();
    playback.dispose();
    runner.dispose();
    root.remove();
  };
}
