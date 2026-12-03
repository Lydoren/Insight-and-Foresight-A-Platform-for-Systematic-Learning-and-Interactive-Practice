import { esc, icon, link } from '../components/ui.js';
import { parseTransactionSchedule, simulateTransactions, transactionReplayScenarios } from '../tools/transaction-replay.js';
import { storeTransactionCodingCase } from '../tools/coding-lab-bridge.js';
import { bindPlayback } from './playback.js';

export const transactionReplayDefinition = {label:'事务并发推演台',subject:'cs'};
const scenarios = transactionReplayScenarios;
const modes = {'read-committed':'读已提交',snapshot:'固定事务快照'};
const labels = {begin:'开始',read:'读取',set:'写入',add:'增减',reserve:'预订',commit:'提交',rollback:'回滚'};
const shortLabels = {read:'读',set:'写'};
const states = {idle:'未开始',active:'正在执行',committed:'已提交','rolled-back':'已回滚',aborted:'已中止'};
const rowLabels = {stock:'库存',balanceA:'账户 A',balanceB:'账户 B',dutyA:'A 值班',dutyB:'B 值班'};
const keyLabel = key => Object.hasOwn(rowLabels,key) ? rowLabels[key] : key;

const entries = {
  'database-transaction':{id:'rollback'},
  'cs-database-transfer':{id:'reservation'},
  'cs-database-application':{id:'reservation'},
  'cs-software-design-state-invariants':{id:'reservation'},
  'cs-engineering-application':{id:'write-skew',mode:'snapshot'},
  'cs-db-internals-read-snapshots':{id:'repeat-read',mode:'snapshot'},
  'cs-db-internals-write-skew':{id:'write-skew',mode:'snapshot'},
  'data-pipeline-reproducible-release':{id:'repeat-read',mode:'snapshot'},
};

export function transactionReplayPage(back,related) {
  return '<div class="page transaction-page" data-lab="transactionReplay"><nav class="tx-crumb" aria-label="实验位置">'
    + link('#/computer-visual',icon('flask')+'可视化实验','text-link')
    + '<span aria-hidden="true">/</span><span aria-current="page">事务并发推演台</span>'+back+'</nav>'
    + '<header class="tx-hero"><div><h1><span>事务并发</span><wbr>推演台</h1>'
    + '<p><span class="tx-wide-intro">看两条事务何时看见同一份数据。</span><span class="tx-mobile-intro">谁能看见哪一版？</span></p></div>'
    + '<picture><source media="(max-width:600px)" srcset="assets/transaction-observatory-mobile.webp">'
    + '<img src="assets/transaction-observatory.webp" width="985" height="329" alt="" fetchpriority="high"></picture></header>'
    + '<div id="simulation-host"></div>'+related+'</div>';
}

export function transactionReplayThumbnail() {
  return '<img class="tx-thumbnail" src="assets/transaction-observatory.webp" width="985" height="329" loading="lazy" alt="并行事务的两份版本记录">';
}

function settings() {
  return '<details class="tx-settings"><summary>'+icon('settings')+'并发设置</summary>'
    + '<label for="tx-case">案例</label><select id="tx-case">'
    +scenarios.map(({id,title})=>'<option value="'+esc(id)+'">'+esc(title)+'</option>').join('')+'</select>'
    + '<fieldset><legend>可见性模式</legend><div class="tx-modes">'
    +Object.entries(modes).map(([value,label])=>'<label><input type="radio" name="tx-mode" value="'+value+'"><span>'+label+'</span></label>').join('')+'</div></fieldset>'
    + '<section class="tx-initial"><h2>初始记录</h2><dl data-tx-initial></dl><p data-tx-guide></p></section>'
    + '<details class="tx-editor"><summary>编辑操作顺序</summary><form data-tx-form>'
    + '<label class="sr-only" for="tx-schedule">操作顺序</label><textarea id="tx-schedule" rows="10" maxlength="900" aria-describedby="tx-syntax tx-edit-status" spellcheck="false"></textarea>'
    + '<p id="tx-syntax">每行指定会话及操作，例如 <code>T1 READ stock</code>。可写开始、读、写、增减、条件预订、提交和回滚。</p>'
    + '<details><summary>查看命令格式</summary><pre>T1 BEGIN\nT1 READ stock\nT1 SET stock 2\nT1 ADD stock -1\nT1 RESERVE stock 3 0\nT1 COMMIT\nT1 ROLLBACK</pre>'
    + '<p>RESERVE 最后两个数字依次是预订数量和预期行版本。使用「初始记录」中的行名。</p></details>'
    + '<button type="submit">应用操作顺序</button><p id="tx-edit-status" role="status"></p></form></details></details>';
}

function board(onSave) {
  return '<div class="tx-board"><section class="tx-timeline" aria-labelledby="tx-timeline-heading">'
    + '<div class="tx-controls"><h2 id="tx-timeline-heading">双会话回放</h2><div class="tx-buttons" role="group" aria-label="推演播放控制">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="next">下一步</button>'
    + '<button type="button" data-playback="play" aria-pressed="false">播放</button></div>'
    + '<output data-playback-position for="tx-step" aria-label="当前步数"></output></div>'
    + '<div class="tx-track"><label for="tx-step" class="sr-only">时间线进度</label><input id="tx-step" data-playback-range type="range" min="0" max="0" value="0"></div>'
    + '<div class="tx-lanes" data-tx-lanes></div><p data-tx-event class="tx-event" role="status"></p></section>'
    + '<div class="tx-sessions" data-tx-sessions aria-label="两条事务的状态"></div>'
    + '<section class="tx-history"><h2>已提交的行版本</h2><div data-tx-history></div><p data-tx-invariant hidden></p></section>'
    + '<section class="tx-compare" data-tx-compare-section hidden><h2>同一步读取对照</h2><dl data-tx-comparison></dl></section>'
    + '<section class="tx-practice"><h2>复算一行的可见版本</h2><p>用 JavaScript 或 Python，从已提交历史中找出每次读取能看到的版本。</p>'
    + '<label for="tx-row">选择记录<select id="tx-row"></select></label><p data-tx-practice-source></p>'
    + link('#/code/snapshot-visible-value/trace','用当前快照做编程练习 '+icon('arrow'),'tx-transfer')
    + (onSave ? '<button type="button" data-tx-save>保存推演记录</button><span data-tx-save-status role="status"></span>' : '') + '</section>'
    + '<section class="tx-scope"><h2>操作规则</h2><p>读已提交为每次操作读取当前的提交视图。固定事务快照在首条读写时建立，后续仍使用该视图。两种读法都优先看到自己的草稿。</p>'
    + '<p>同一行被另一条事务占用时，这次尝试停止。释放后可以在后续操作里显式重试。本实验用两条会话和提交序号演示可见性与条件写入。</p></section></div>';
}

function actionText(action) {
  const row = action.key ? ' '+keyLabel(action.key) : '';
  const amount = action.amount===undefined ? '' : ' '+action.amount;
  const condition = action.expectedVersion===undefined ? '' : '，预期 v'+action.expectedVersion;
  return labels[action.type]+row+amount+condition;
}

function timeline(actions) {
  return ['T1','T2'].map(tx => '<div class="tx-lane tx-tone-'+tx.toLowerCase()+'"><strong>'+tx+'</strong>'
    + '<ol aria-label="'+tx+' 操作时间线" style="--lane-events:'+Math.max(1,actions.length)+'">'
    + actions.map((action,index) => action.tx===tx
      ? '<li style="--column:'+(index+1)+'"><button type="button" data-tx-at="'+(index+1)+'" aria-label="第 '+(index+1)+' 步，'+tx+' '
        + esc(actionText(action))+'"><span class="tx-ordinal">'+(index+1)+'</span><span class="tx-action-label">'+labels[action.type]
        +'</span><span class="tx-action-short">'+(shortLabels[action.type]??labels[action.type])+'</span></button></li>' : '').join('')
    + '</ol></div>').join('');
}

const v = number => 'v'+number;
const valueVersion = read => read.value+' / '+(read.source==='own'?'本事务草稿':v(read.commit));
const table = (header,rows) => '<table><thead><tr>'+header.map(label=>'<th scope="col">'+label+'</th>').join('')
  +'</tr></thead><tbody>'+rows+'</tbody></table>';
const tableRow = (values,highlight=false) => '<tr'+(highlight?' class="tx-latest"':'')+'><th scope="row">'+values[0]+'</th>'
  +values.slice(1).map(value=>'<td>'+value+'</td>').join('')+'</tr>';

function renderSessions(frame, mode) {
  return frame.transactions.map(tx => {
    const read = tx.reads.at(-1);
    const readUI = read && tx.published===null
      ? '<p class="tx-read"><span>最近读取 · '+esc(keyLabel(read.key))+'</span><strong>'+esc(valueVersion(read))+'</strong></p>' : '';
    const drafts = tx.writes.map(({key,value}) => '<li>'+esc(keyLabel(key))+' <strong>'+value+'</strong></li>').join('');
    const snapshotText = tx.snapshot!==null ? v(tx.snapshot) : mode==='snapshot' ? '首次读写时建立' : '逐次取已提交版本';
    return '<section class="tx-session tx-tone-'+tx.id.toLowerCase()+'" aria-label="'+tx.id+' 状态">'
      +'<h3><span>'+tx.id+'</span> '+states[tx.status]+'</h3>'
      +(tx.published!==null ? '<p class="tx-published">发布 '+v(tx.published)+'</p>' : '')
      +readUI+(drafts?'<p>未提交草稿</p><ul>'+drafts+'</ul>':'')
      +(tx.status==='active'?'<p class="tx-snapshot">视图 '+snapshotText+'</p>':'')+'</section>';
  }).join('');
}

function renderHistory(frame) {
  const rows = frame.rows.flatMap(row => row.versions.map((version,index) =>
    tableRow([esc(keyLabel(row.key)),v(version.commit),version.value,version.tx??'初始'],index===row.versions.length-1))).join('');
  const receipts = frame.receipts.map(({tx,key,quantity,commit}) =>
      tableRow([tx,esc(keyLabel(key)),quantity,v(commit)])).join('');
  return table(['记录','版本','值','来源'],rows)
    +(receipts?'<h3>已提交预订</h3>'+table(['会话','记录','数量','版本'],receipts):'');
}

function practiceInput(frame,key) {
  const row = frame.rows.find(item=>item.key===key) ?? frame.rows[0];
  const tx = frame.transactions.find(item=>item.id === (frame.action?.tx ?? 'T1'));
  const observed = tx?.reads.filter(read=>read.key===row.key&&read.source==='committed').map(read=>read.snapshot) ?? [];
  const snapshots = observed.length?observed:[frame.clock];
  const versions = row.versions.map(({commit,value})=>({commit,value}));
  return {input:{versions,snapshots},expected:snapshots.map(snapshot=>versions.findLast(version=>version.commit<=snapshot) ?? null),
    fromRead:observed.length>0,tx:tx?.id,key:row.key};
}

export function mountTransactionReplay(host,{chapterId,session,onSave,onSuspend}={}) {
  const entry = entries[chapterId] ?? {id:'repeat-read'};
  const parameters = session?.parameters;
  let scenario = scenarios.find(item=>item.id===(parameters?.scenario??entry.id)) ?? scenarios[0];
  let mode = Object.hasOwn(modes,parameters?.mode) ? parameters.mode : entry.mode??'read-committed';
  let schedule = typeof parameters?.schedule==='string' ? parameters.schedule : scenario.schedule;
  let plan = parseTransactionSchedule(schedule,scenario.initial);
  if (plan.error) { schedule = scenario.schedule; plan = parseTransactionSchedule(schedule,scenario.initial); }
  const bothModes = () => Object.fromEntries(Object.keys(modes).map(type =>
    [type,simulateTransactions(scenario,{mode:type,actions:plan.actions})]));
  let traces = bothModes();
  let disposed = false;

  host.innerHTML = '<div class="tx-lab">'+settings()+board(onSave)+'</div>';
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const details = q('.tx-settings');
  const forms = q('[data-tx-form]');
  const scenarioSelect = q('#tx-case');
  const scheduleInput = q('#tx-schedule');
  const rowSelect = q('#tx-row');
  const status = q('#tx-edit-status');
  const traceStatus = q('[data-tx-event]');
  const lanes = q('[data-tx-lanes]');
  const narrow = matchMedia('(max-width:780px)');
  const syncDetails = () => { details.open = !narrow.matches; };
  syncDetails();
  narrow.addEventListener('change',syncDetails);

  scenarioSelect.value = scenario.id;
  scheduleInput.value = schedule;
  q('input[name="tx-mode"][value="'+mode+'"]').checked = true;

  function updateDefinition(key) {
    q('[data-tx-initial]').innerHTML = Object.entries(scenario.initial).map(([name,value]) =>
      '<div><dt>'+esc(keyLabel(name))+' <code>'+esc(name)+'</code></dt><dd>'+value+' / '+v(scenario.baseVersion)+'</dd></div>').join('');
    q('[data-tx-guide]').textContent = scenario.description;
    rowSelect.innerHTML = Object.keys(scenario.initial).map(name=>
      '<option value="'+esc(name)+'">'+esc(keyLabel(name))+'</option>').join('');
    if (key && Object.hasOwn(scenario.initial,key)) rowSelect.value = key;
    lanes.innerHTML = timeline(plan.actions);
  }
  updateDefinition(parameters?.row);

  function reportPractice(frame) {
    const offer = practiceInput(frame,rowSelect.value);
    q('[data-tx-practice-source]').textContent = offer.fromRead
      ? offer.tx+' 对'+keyLabel(offer.key)+'使用过的读取视图：'+offer.input.snapshots.map(v).join('、')+'。'
      : '用当前提交序号 '+v(offer.input.snapshots[0])+' 读取'+keyLabel(offer.key)+'。';
    return offer;
  }

  const playback = bindPlayback(root,{
    getMax: () => plan.actions.length, interval:950, initialStep:session?.step,
    onFrame(step) {
      const frame = traces[mode][step];
      const active = frame.event;
      for (const button of lanes.querySelectorAll('[data-tx-at]')) {
        const position = Number(button.dataset.txAt);
        button.classList.toggle('tx-past',position<step);
        if (position===step) button.setAttribute('aria-current','step');
        else button.removeAttribute('aria-current');
      }
      const activeButton = lanes.querySelector('[aria-current="step"]');
      if (activeButton && lanes.scrollWidth>lanes.clientWidth) {
        const windowBox = lanes.getBoundingClientRect();
        const item = activeButton.getBoundingClientRect();
        if (item.right>windowBox.right || item.left<windowBox.left) {
          lanes.scrollLeft += (item.left+item.right-windowBox.left-windowBox.right)/2;
        }
      }
      traceStatus.dataset.event = active?.kind ?? 'ready';
      const empty = plan.actions.length===0;
      traceStatus.textContent = active ? active.message : empty
        ? '没有可回放的操作。请添加操作或选择案例。' : '从初始记录开始，按「下一步」推进两个会话。';
      q('[data-playback="play"]').disabled = empty;
      q('[data-playback-range]').disabled = empty;
      q('[data-tx-sessions]').innerHTML = renderSessions(frame,mode);
      q('[data-tx-history]').innerHTML = renderHistory(frame);
      const invariant = q('[data-tx-invariant]');
      invariant.hidden = scenario.id!=='write-skew' || !step;
      if (!invariant.hidden) {
        const flags = frame.rows.map(row=>row.versions.at(-1).value);
        const onCall = flags.filter(flag=>flag===1).length;
        invariant.textContent = flags.every(flag=>flag===0||flag===1)
          ? '已提交的值班人数：'+onCall+'。'+(onCall<1?'「至少一人值班」的约束已被破坏。':'')
          : '值班标记应为 0 或 1，请检查操作顺序。';
      }
      q('[data-tx-compare-section]').hidden = frame.action?.type!=='read';
      if (frame.action?.type==='read') {
        q('[data-tx-comparison]').innerHTML = Object.entries(modes).map(([type,label])=>{
          const result = traces[type][step].event;
          return '<div><dt>'+label+'</dt><dd>'+esc(result.kind==='read'
            ? result.value+' / '+(result.commit===null?'本事务草稿':v(result.commit))
            : '未完成读取')+'</dd></div>';
        }).join('');
      }
      reportPractice(frame);
    },
  });

  const current = () => traces[mode][playback.state().step];
  const parametersForSave = () => ({mode,scenario:scenario.id,schedule,row:rowSelect.value});
  function cleanStatus() {
    status.textContent = '';
    scheduleInput.removeAttribute('aria-invalid');
  }

  function apply(event) {
    event.preventDefault();
    const parsed = parseTransactionSchedule(scheduleInput.value,scenario.initial);
    if (parsed.error) {
      status.textContent = parsed.error;
      scheduleInput.setAttribute('aria-invalid','true');
      scheduleInput.focus();
      return;
    }
    playback.pause();
    plan = parsed;
    schedule = scheduleInput.value;
    traces = bothModes();
    updateDefinition(rowSelect.value);
    cleanStatus();
    status.textContent = '已载入 '+plan.actions.length+' 条操作。';
    playback.reset();
  }

  function change(event) {
    if (event.target===scenarioSelect) {
      playback.pause();
      scenario = scenarios.find(item=>item.id===scenarioSelect.value);
      schedule = scenario.schedule;
      scheduleInput.value = schedule;
      plan = parseTransactionSchedule(schedule,scenario.initial);
      traces = bothModes();
      cleanStatus();
      updateDefinition();
      playback.reset();
    } else if (event.target.name==='tx-mode') {
      playback.pause();
      mode = event.target.value;
      playback.seek(playback.state().step);
    } else if (event.target===rowSelect) {
      reportPractice(current());
    }
  }

  async function click(event) {
    const target = event.target.closest('button,a');
    if (!target) return;
    if (target.hasAttribute('data-tx-at')) {
      playback.seek(Number(target.dataset.txAt));
    } else if (target.classList.contains('tx-transfer') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      const {input,expected} = reportPractice(current());
      storeTransactionCodingCase({input,expected});
    } else if (target.hasAttribute('data-tx-save') && !target.disabled) {
      playback.pause();
      target.disabled = true;
      const result = current();
      const saveStatus = q('[data-tx-save-status]');
      try {
        const saved = await onSave({type:'transactionReplay',parameters:parametersForSave(),
          result:{step:result.step,clock:result.clock,read:result.event,receipts:result.receipts,rows:result.rows}});
        if (!disposed) saveStatus.textContent = saved===false?'保存失败。':'推演记录已保存。';
      } catch {
        if (!disposed) saveStatus.textContent = '保存失败。';
      } finally {
        if (!disposed) target.disabled = false;
      }
    }
  }

  root.addEventListener('click',click);
  root.addEventListener('change',change);
  scheduleInput.addEventListener('input',cleanStatus);
  forms.addEventListener('submit',apply);
  return () => {
    onSuspend?.({parameters:parametersForSave(),step:playback.state().step});
    disposed = true;
    playback.dispose();
    narrow.removeEventListener('change',syncDetails);
    root.removeEventListener('click',click);
    root.removeEventListener('change',change);
    scheduleInput.removeEventListener('input',cleanStatus);
    forms.removeEventListener('submit',apply);
  };
}
