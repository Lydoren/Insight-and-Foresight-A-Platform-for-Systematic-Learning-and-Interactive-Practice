import { esc, icon, link } from '../components/ui.js';
import { parseMemoryTrace, simulateVirtualMemory, virtualMemoryScenarios } from '../tools/virtual-memory.js';
import { pagingCodingHref, pagingExerciseId } from '../tools/paging-coding-bridge.js';
import { bindPlayback } from './playback.js';

const type = 'virtualMemoryTrace';
const scenarioDefault = virtualMemoryScenarios[0];
const codingHref = '#/code/' + pagingExerciseId;
const policies = ['FIFO', 'LRU'];
const capacities = [2, 3, 4];
const outcomeLabels = {
  resident: '已驻留', fault: '缺页后访问', protected: '写入被拒绝',
  unmapped: '未映射', range: '地址越界',
};

export const virtualMemoryDefinition = { label: '虚拟内存推演台', subject: 'cs' };

export function virtualMemoryPage(back, related) {
  return '<div class="page memory-page" data-lab="' + type + '">'
    + '<nav class="vm-crumb" aria-label="实验位置">' + link('#/computer-visual', icon('flask') + '可视化实验', 'text-link')
    + '<span aria-hidden="true">/</span><span aria-current="page">虚拟内存推演台</span>' + back + '</nav>'
    + '<header class="vm-hero"><div><h1>虚拟内存<wbr>推演台</h1>'
    + '<p>逐步追踪一条地址<span class="vm-intro-wide">，区分查表、缺页与访问拒绝</span>。</p></div>'
    + '<picture><source media="(max-width:600px)" srcset="assets/virtual-memory-observatory-mobile.webp">'
    + '<img src="assets/virtual-memory-observatory.webp" width="986" height="225" alt="" fetchpriority="high"></picture></header>'
    + '<div id="simulation-host"></div>' + related + '</div>';
}

export function virtualMemoryThumbnail() {
  return '<img class="vm-thumbnail" src="assets/virtual-memory-observatory.webp" width="986" height="225" loading="lazy" alt="虚拟页到物理页框的映射">';
}

const accessLabel = access => access.op + access.address;
const display = value => value ?? '—';
const tabular = (labels, rows) => '<table><thead><tr>'
  + labels.map(label => '<th scope="col">' + label + '</th>').join('') + '</tr></thead><tbody>'
  + rows + '</tbody></table>';
const row = (values, tone = '') => '<tr class="' + tone + '"><th scope="row">' + values[0] + '</th>'
  + values.slice(1).map(value => '<td>' + value + '</td>').join('') + '</tr>';

function explanation(state) {
  if (!state.access) return '选择「下一步」开始。物理页框和 TLB 都为空。';
  if (state.outcome === 'range') return '地址超出 0–127，CPU 在查询 TLB 之前就拒绝了这次访问。';
  if (state.outcome === 'unmapped') return 'TLB 未命中。页表没有为虚拟页 ' + state.page + ' 建立映射，访问在这里停止。';
  if (state.outcome === 'protected') return '虚拟页 ' + state.page + ' 只读，写请求被拒绝。没有装页，也没有写入物理内存。';
  if (state.outcome === 'fault') {
    const replacement = state.evicted === null ? '使用空闲页框' : '换出虚拟页 ' + state.evicted + ' 并清除它的 TLB 条目';
    return '虚拟页 ' + state.page + ' 合法但尚未驻留。系统' + replacement + '，装入新页后重试。';
  }
  return state.tlbResult === 'hit'
    ? 'TLB 命中，直接使用已经缓存的映射。'
    : 'TLB 未命中，但页表显示这页已在内存中。填入 TLB 后继续，没有触发缺页。';
}

function stages(state) {
  const cpu = state.outcome === 'range' ? '地址越界' : state.access ? (state.access.op === 'W' ? '写入 ' : '读取 ') + state.access.address : '等待请求';
  const tlb = state.tlbResult === 'hit' ? '命中' : state.tlbResult === 'miss' ? '未命中' : '尚未查询';
  let table = '尚未查询';
  if (state.tlbResult === 'hit') table = '无需查表';
  if (state.tlbResult === 'miss') table = {
    fault: '未驻留，装入页面', resident: '已驻留，更新 TLB', protected: '只读，拒绝写入', unmapped: '没有映射',
  }[state.outcome];
  const memory = state.physicalAddress === null ? '未访问' : '页框 ' + state.frame;
  const selected = state.outcome === 'range' ? 0 : state.tlbResult === 'hit' ? 1 : state.tlbResult === 'miss' ? 2 : -1;
  const blocked = ['protected', 'unmapped', 'range'].includes(state.outcome);
  const visited = [Boolean(state.access), Boolean(state.tlbResult), state.tlbResult === 'miss', state.physicalAddress !== null];
  const steps = [['cube', 'CPU 请求', cpu], ['layers', 'TLB', tlb], ['file', '页表', table], ['data', '物理内存', memory]];
  return steps.map(([glyph, label, status], index) => {
    const tone = index === selected ? (blocked ? ' vm-blocked' : ' vm-active') : visited[index] ? ' vm-visited' : '';
    return '<li class="vm-station' + tone + '">' + icon(glyph) + '<div><strong>' + label + '</strong><span>' + status + '</span></div></li>';
  }).join('');
}

function stateTables(state) {
  const activePage = value => value === state.page ? 'vm-row-active' : '';
  const tlb = state.tlb.map(({page, frame}) => row([page, frame], activePage(page))).join('')
    || '<tr><td colspan="2">当前没有缓存条目</td></tr>';
  const pages = state.pages.map(({page, writable, frame}) =>
    row([page, writable ? '读写' : '只读', frame ?? '未驻留'], activePage(page))).join('');
  const frames = state.frames.map((page, frame) =>
    row([frame, page ?? '空闲'], frame === state.frame ? 'vm-row-active' : '')).join('');
  return '<section><h3>TLB 缓存</h3>' + tabular(['虚拟页', '页框'], tlb) + '</section>'
    + '<section><h3>页表</h3>' + tabular(['虚拟页', '权限', '页框'], pages) + '</section>'
    + '<section><h3>物理页框</h3>' + tabular(['页框', '驻留虚拟页'], frames) + '</section>';
}

function historyRows(snapshots, step) {
  return snapshots.slice(1, step + 1).map(item => {
    const result = outcomeLabels[item.outcome];
    return row([item.step, accessLabel(item.access), result, display(item.evicted), display(item.physicalAddress)],
      item.step === step ? 'vm-row-active' : '');
  }).join('') || '<tr><td colspan="5">执行第一步后，这里会记录结果。</td></tr>';
}

function settings() {
  return '<details class="vm-settings"><summary>' + icon('settings') + '<span>实验设置</span></summary>'
    + '<form data-vm-form><label for="vm-scenario">访问记录</label><select id="vm-scenario">'
    + virtualMemoryScenarios.map(({id, title}) => '<option value="' + esc(id) + '">' + esc(title) + '</option>').join('')
    + '<option value="custom">自定义记录</option></select>'
    + '<label class="sr-only" for="vm-trace">读写地址记录</label><textarea id="vm-trace" rows="2" maxlength="240" aria-describedby="vm-format vm-input-message" spellcheck="false"></textarea>'
    + '<p id="vm-format">R 表示读，W 表示写。例 R2 W18</p><button type="submit" data-vm-apply>应用访问记录</button>'
    + '<p id="vm-input-message" class="vm-input-message" role="status"></p>'
    + '<label for="vm-capacity">页框数</label><select id="vm-capacity">'
    + capacities.map(count => '<option value="' + count + '">' + count + '</option>').join('') + '</select>'
    + '<fieldset><legend>替换策略</legend><div>' + policies.map(policy => '<label><input type="radio" name="vm-policy" value="' + policy + '">' + policy + '</label>').join('') + '</div></fieldset>'
    + '<button type="button" data-playback="reset">' + icon('refresh') + '重置实验</button></form></details>';
}

function workspace(onSave) {
  const addressLabels = ['虚拟地址', '虚拟页号', '页内偏移', '物理地址'];
  const metrics = [['tlbHits','TLB 命中'],['tlbMisses','TLB 未命中'],['faults','缺页'],['denied','拒绝']];
  return '<div class="vm-board">'
    + '<section class="vm-timeline" aria-label="地址访问"><div class="vm-timeline-body"><h2>地址访问</h2>'
    + '<ol aria-label="访问序列" data-vm-sequence></ol><div class="vm-playback" role="group" aria-label="实验播放控制">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="next">下一步</button>'
    + '<button type="button" data-playback="play" aria-pressed="false">播放</button></div></div>'
    + '<div class="vm-track"><label for="vm-time">进度 <output data-playback-position for="vm-time">0</output></label>'
    + '<input id="vm-time" data-playback-range type="range" min="0" max="0" value="0"></div></section>'
    + '<section class="vm-map" aria-labelledby="vm-address-heading"><h2 id="vm-address-heading">地址是怎样翻译的</h2>'
    + '<dl class="vm-address-values">' + addressLabels.map((label, index) =>
      '<div><dt>' + label + '</dt><dd data-vm-address="' + index + '">—</dd></div>').join('') + '</dl>'
    + '<ol class="vm-stages" aria-label="地址访问过程" data-vm-stages></ol>'
    + '<p class="vm-feedback" data-vm-feedback role="status"></p><div class="vm-state-tables" data-vm-tables></div></section>'
    + '<section class="vm-history" aria-labelledby="vm-history-heading"><h2 id="vm-history-heading">访问记录</h2>'
    + '<dl class="vm-metrics">' + metrics.map(([key,label]) =>
      '<div><dt>' + label + '</dt><dd data-vm-metric="' + key + '">0</dd></div>').join('') + '</dl>'
    + '<div data-vm-history></div></section>'
    + '<section class="vm-compare" aria-labelledby="vm-compare-heading"><h2 id="vm-compare-heading">用同一记录比较缺页</h2>'
    + '<p>下表重放完整记录。FIFO 淘汰最早装入的页，LRU 淘汰最长时间未使用的页。</p>'
    + '<div data-vm-comparison></div><p>练习采用 FIFO，用本次记录中允许访问的页核对缺页和淘汰次序。</p>'
    + '<a class="vm-code text-link" data-vm-code href="' + codingHref + '">用本次记录编写 FIFO 缺页计数器 ' + icon('arrow') + '</a></section>'
    + '<section class="vm-notes"><h2>观察与记录</h2><p>每页 16 字节，TLB 保留最近使用的两个翻译。虚拟页 0–4 有映射，其中页 1 只读。</p>'
    + '<p>在「分页、缺页和写保护」中对照第 3、4、6 步。哪两步查了页表，为什么只有一步缺页？</p>'
    + '<p>本实验采用单进程和单级页表，装页过程忽略外存读写延迟。</p>'
    + '<label for="vm-note">记录你的判断</label><textarea id="vm-note" rows="3" maxlength="800"></textarea>'
    + (onSave ? '<button type="button" data-vm-save>保存实验记录</button><span data-vm-save-status role="status"></span>' : '') + '</section></div>';
}

export function mountVirtualMemory(host, {session, onSave, onSuspend} = {}) {
  const preset = virtualMemoryScenarios.find(item => item.id === session?.parameters?.scenario) ?? scenarioDefault;
  let trace = typeof session?.parameters?.trace === 'string' ? session.parameters.trace : preset.trace;
  let accesses = parseMemoryTrace(trace).accesses;
  if (!accesses.length) {
    trace = scenarioDefault.trace;
    accesses = parseMemoryTrace(trace).accesses;
  }
  let frameCount = capacities.find(value => value === session?.parameters?.frameCount) ?? 3;
  let policy = policies.find(value => value === session?.parameters?.policy) ?? 'LRU';
  let snapshots = simulateVirtualMemory(accesses, {frameCount, policy});
  let disposed = false;
  host.innerHTML = '<div class="vm-lab">' + settings() + workspace(onSave) + '</div>';
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const form = q('[data-vm-form]');
  const traceInput = q('#vm-trace');
  const scenarioInput = q('#vm-scenario');
  const capacityInput = q('#vm-capacity');
  const note = q('#vm-note');
  const message = q('#vm-input-message');
  const codingLink = q('[data-vm-code]');
  const feedback = q('[data-vm-feedback]');
  const sequence = q('[data-vm-sequence]');
  const details = q('.vm-settings');
  const narrow = matchMedia('(max-width:780px)');
  const setSettingsVisibility = () => { details.open = !narrow.matches; };
  setSettingsVisibility();
  narrow.addEventListener('change', setSettingsVisibility);
  traceInput.value = trace;
  scenarioInput.value = trace === preset.trace ? preset.id : 'custom';
  capacityInput.value = String(frameCount);
  q('input[name="vm-policy"][value="' + policy + '"]').checked = true;
  note.value = typeof session?.observation === 'string' ? session.observation : '';

  function updateComparison() {
    const rows = capacities.map(capacity => row([capacity, ...policies.map(candidate =>
      simulateVirtualMemory(accesses, {frameCount:capacity, policy:candidate}).at(-1).stats.faults)],
    capacity === frameCount ? 'vm-row-active' : '')).join('');
    q('[data-vm-comparison]').innerHTML = tabular(['页框数', 'FIFO 缺页', 'LRU 缺页'], rows);
  }

  function updateSequence() {
    sequence.innerHTML = accesses.map((access,index) => '<li><button type="button" data-vm-step="'
      + (index + 1) + '" aria-label="第 ' + (index + 1) + ' 步，' + (access.op === 'W' ? '写入' : '读取') + '地址 '
      + access.address + '">' + accessLabel(access) + '</button></li>').join('');
  }

  const parameters = () => ({
    scenario: virtualMemoryScenarios.find(item => item.trace === trace)?.id ?? 'custom', trace, frameCount, policy,
  });

  updateSequence();
  updateComparison();
  const playback = bindPlayback(root, {
    getMax: () => snapshots.length - 1,
    interval: 1100,
    initialStep: session?.step,
    onFrame(step) {
      codingLink.href = pagingCodingHref(parameters(), step) ?? codingHref;
      const snapshot = snapshots[step];
      for (const button of sequence.querySelectorAll('button')) {
        const position = Number(button.dataset.vmStep);
        button.classList.toggle('vm-visited-step', position < step);
        if (position === step) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      }
      for (const [index, value] of [snapshot.access?.address, snapshot.page, snapshot.offset, snapshot.physicalAddress].entries()) {
        q('[data-vm-address="' + index + '"]').textContent = display(value);
      }
      q('[data-vm-stages]').innerHTML = stages(snapshot);
      q('[data-vm-tables]').innerHTML = stateTables(snapshot);
      feedback.dataset.outcome = snapshot.outcome ?? 'waiting';
      feedback.textContent = explanation(snapshot);
      for (const [key,value] of Object.entries(snapshot.stats)) q('[data-vm-metric="' + key + '"]').textContent = value;
      q('[data-vm-history]').innerHTML = tabular(['步', '地址', '结果', '换出页', '物理地址'], historyRows(snapshots,step));
    },
  });

  function rebuild(step) {
    // Pause against the previous timeline before replacing its length.
    playback.pause();
    snapshots = simulateVirtualMemory(accesses, {frameCount, policy});
    updateComparison();
    playback.seek(step);
  }

  function applyTrace(event) {
    event?.preventDefault();
    const result = parseMemoryTrace(traceInput.value);
    if (result.error || !result.accesses.length) {
      message.textContent = result.error || '至少输入一次地址访问。';
      message.dataset.invalid = 'true';
      traceInput.setAttribute('aria-invalid','true');
      traceInput.focus();
      return;
    }
    trace = traceInput.value.trim();
    accesses = result.accesses;
    message.textContent = '已载入 ' + accesses.length + ' 次访问。';
    delete message.dataset.invalid;
    traceInput.removeAttribute('aria-invalid');
    updateSequence();
    rebuild(0);
  }

  function change(event) {
    if (event.target === scenarioInput) {
      const scenario = virtualMemoryScenarios.find(item => item.id === scenarioInput.value);
      if (!scenario) { traceInput.focus(); return; }
      traceInput.value = scenario.trace;
      applyTrace();
    } else if (event.target === capacityInput || event.target.name === 'vm-policy') {
      frameCount = Number(capacityInput.value);
      policy = q('input[name="vm-policy"]:checked').value;
      rebuild(playback.state().step);
    }
  }

  function draft() {
    scenarioInput.value = 'custom';
    message.textContent = '点击「应用访问记录」更新推演。';
    delete message.dataset.invalid;
    traceInput.removeAttribute('aria-invalid');
  }

  async function click(event) {
    const stepButton = event.target.closest('[data-vm-step]');
    if (stepButton) {
      playback.seek(Number(stepButton.dataset.vmStep));
      return;
    }
    const save = event.target.closest('[data-vm-save]');
    if (!save || save.disabled) return;
    playback.pause();
    save.disabled = true;
    const status = q('[data-vm-save-status]');
    const snapshot = snapshots[playback.state().step];
    try {
      const saved = await onSave({type, parameters:parameters(), result:{
        step:snapshot.step, ...snapshot.stats, outcome:snapshot.outcome,
        observation:note.value.trim(),
      }});
      if (!disposed) status.textContent = saved === false ? '保存失败。' : '实验记录已保存。';
    } catch {
      if (!disposed) status.textContent = '保存失败。';
    } finally {
      if (!disposed) save.disabled = false;
    }
  }

  form.addEventListener('submit', applyTrace);
  form.addEventListener('change', change);
  traceInput.addEventListener('input', draft);
  root.addEventListener('click', click);
  return () => {
    onSuspend?.({parameters:parameters(), step:playback.state().step, observation:note.value});
    disposed = true;
    playback.dispose();
    narrow.removeEventListener('change', setSettingsVisibility);
    form.removeEventListener('submit', applyTrace);
    form.removeEventListener('change', change);
    traceInput.removeEventListener('input', draft);
    root.removeEventListener('click', click);
  };
}
