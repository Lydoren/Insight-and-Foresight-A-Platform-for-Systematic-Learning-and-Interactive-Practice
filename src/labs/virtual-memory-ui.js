import { esc, icon, link } from '../components/ui.js';
import { defaultTlbCapacity, memoryForecast, memoryPageSize, otherTlbCapacity, parseMemoryTrace, simulateVirtualMemory,
  tlbCapacities, virtualMemoryScenarios } from '../tools/virtual-memory.js';
import { pagingCodingHref, pagingExerciseId, pagingReplayHref } from '../tools/paging-coding-bridge.js';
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
const forecastTlb = { hit: '命中', miss: '未命中', skipped: '未查询' };
const forecastAccess = { resident: '已驻留', fault: '缺页', denied: '拒绝访问' };

export const virtualMemoryDefinition = { label: '虚拟内存推演台', subject: 'cs' };

export function virtualMemoryPage(back, related) {
  return '<div class="page memory-page" data-lab="' + type + '">'
    + '<header class="vm-hero"><div><h1>虚拟内存<wbr>推演台</h1>'
    + '<p>拆分地址，分清快表未命中和缺页。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/virtual-memory-address-path-mobile.webp">'
    + '<img src="assets/virtual-memory-address-path.webp" width="642" height="186" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="vm-crumb" aria-label="实验位置">' + link('#/computer-visual', icon('flask') + '可视化实验', 'text-link') + back + '</nav>'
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

function stateTables(state, tlbCapacity) {
  const activePage = value => value === state.page ? 'vm-row-active' : '';
  const tlb = state.tlb.map(({page, frame}) => row([page, frame], activePage(page))).join('')
    || '<tr><td colspan="2">当前没有缓存条目</td></tr>';
  const pages = state.pages.map(({page, writable, frame}) =>
    row([page, writable ? '读写' : '只读', frame ?? '未驻留'], activePage(page))).join('');
  const frames = state.frames.map((page, frame) =>
    row([frame, page ?? '空闲'], frame === state.frame ? 'vm-row-active' : '')).join('');
  return '<section><h3>TLB（' + tlbCapacity + ' 条）</h3>' + tabular(['虚拟页', '页框'], tlb) + '</section>'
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

const options = entries => entries.map(([key, label]) => '<option value="' + esc(key) + '">' + esc(label) + '</option>').join('');
const selectable = (id, label, contents) => '<label for="' + id + '"><span>' + label + '</span><select id="' + id + '">' + contents + '</select></label>';

function settings() {
  return '<section class="vm-settings" aria-label="实验设置"><form data-vm-form>'
    + selectable('vm-scenario', '访问记录', options([...virtualMemoryScenarios.map(({ id, title }) => [id, title]), ['custom', '自定义记录']]))
    + selectable('vm-capacity', '页框数', options(capacities.map(count => [count, count])))
    + selectable('vm-tlb-capacity', 'TLB 条数', options(tlbCapacities.map(count => [count, count])))
    + selectable('vm-policy', '替换策略', options(policies.map(policy => [policy, policy])))
    + '<details class="vm-custom"><summary>编辑读写地址</summary><div><label class="sr-only" for="vm-trace">读写地址记录</label>'
    + '<textarea id="vm-trace" rows="2" maxlength="240" aria-describedby="vm-format vm-input-message" spellcheck="false"></textarea>'
    + '<p id="vm-format">R 表示读，W 表示写。例 R2 W18</p><button type="submit" data-vm-apply>应用访问记录</button>'
    + '<p id="vm-input-message" class="vm-input-message" role="status"></p></div></details></form></section>';
}

function forecastControls() {
  return '<section class="vm-forecast" aria-labelledby="vm-forecast-heading"><h2 id="vm-forecast-heading">预测下一次访问</h2>'
    + '<p data-vm-forecast-question></p><form data-vm-forecast-form>'
    + selectable('vm-forecast-tlb', 'TLB', options([['', '选择结果'], ...Object.entries(forecastTlb)]))
    + selectable('vm-forecast-access', '访问结果', options([['', '选择结果'], ...Object.entries(forecastAccess)]))
    + '<button type="submit" data-vm-forecast-check>核对</button><p class="vm-forecast-result" data-vm-forecast-result role="status"></p></form></section>';
}

function tlbControls() {
  return '<section class="vm-tlb-compare" aria-labelledby="vm-tlb-compare-heading"><h2 id="vm-tlb-compare-heading">比较 TLB 条数</h2>'
    + '<p>地址序列、页框数与页面替换策略相同，只改变 TLB 条数。</p>'
    + '<div class="vm-compare-controls">' + selectable('vm-tlb-comparison-capacity', '对照条数', options(tlbCapacities.map(count => [count, count])))
    + '<label class="vm-tlb-scope"><input type="checkbox" data-vm-full-trace>查看整条记录</label></div>'
    + '<div class="vm-tlb-summary" data-vm-tlb-compare></div><p class="vm-compare-note" data-vm-tlb-note></p></section>';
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
    + '<p class="vm-feedback" data-vm-feedback role="status"></p><p class="vm-address-formula" data-vm-address-formula></p>'
    + '<details class="vm-ledger"><summary>查看快表、页表和页框</summary><div class="vm-state-tables" data-vm-tables></div></details></section>'
    + forecastControls() + tlbControls()
    + '<section class="vm-history" aria-labelledby="vm-history-heading"><h2 id="vm-history-heading">访问记录</h2>'
    + '<dl class="vm-metrics">' + metrics.map(([key,label]) =>
      '<div><dt>' + label + '</dt><dd data-vm-metric="' + key + '">0</dd></div>').join('') + '</dl>'
    + '<div data-vm-history></div></section>'
    + '<section class="vm-compare" aria-labelledby="vm-compare-heading"><h2 id="vm-compare-heading">用同一记录比较缺页</h2>'
    + '<p>下表重放完整记录。FIFO 淘汰最早装入的页，LRU 淘汰最长时间未使用的页。</p>'
    + '<div data-vm-comparison></div><p>练习采用 FIFO，用本次记录中允许访问的页核对缺页和淘汰次序。</p>'
    + '<a class="vm-code text-link" data-vm-code href="' + codingHref + '">用本次记录编写 FIFO 缺页计数器 ' + icon('arrow') + '</a></section>'
    + '<section class="vm-notes"><h2>观察与记录</h2><p>每页 16 字节，TLB 按最近使用顺序保存地址翻译。虚拟页 0–4 有映射，其中页 1 只读。</p>'
    + '<p>在「分页、缺页和写保护」使用 3 个页框和 2 条 TLB，比较第 3、4、6 步。哪两步查了页表，为什么只有一步缺页？</p>'
    + '<p>本实验采用单进程和单级页表，装页过程忽略外存读写延迟。</p>'
    + '<div class="vm-share"><button type="button" data-vm-share>复制当前帧链接</button><button type="button" data-playback="reset">重置到第一步</button>'
    + '<input data-vm-share-url aria-label="实验链接" readonly hidden><p data-vm-share-status role="status"></p></div>'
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
  let tlbCapacity = tlbCapacities.find(value => value === session?.parameters?.tlbCapacity) ?? defaultTlbCapacity;
  let compareTlbCapacity = tlbCapacities.find(value => value !== tlbCapacity && value === session?.parameters?.compareTlbCapacity)
    ?? otherTlbCapacity(tlbCapacity);
  const run = size => simulateVirtualMemory(accesses, { frameCount, policy, tlbCapacity: size });
  let snapshots = run(tlbCapacity);
  let comparisonSnapshots = run(compareTlbCapacity);
  let disposed = false;
  let gradedForecast = null;
  let forecastAtStep = null;
  host.innerHTML = '<div class="vm-lab">' + settings() + workspace(onSave) + '</div>';
  const root = host.firstElementChild;
  const browser = root.ownerDocument.defaultView;
  const q = selector => root.querySelector(selector);
  const form = q('[data-vm-form]');
  const traceInput = q('#vm-trace');
  const scenarioInput = q('#vm-scenario');
  const capacityInput = q('#vm-capacity');
  const tlbInput = q('#vm-tlb-capacity');
  const policyInput = q('#vm-policy');
  const compareInput = q('#vm-tlb-comparison-capacity');
  const scope = q('[data-vm-full-trace]');
  const forecastForm = q('[data-vm-forecast-form]');
  const forecastTlbInput = q('#vm-forecast-tlb');
  const forecastAccessInput = q('#vm-forecast-access');
  const forecastStatus = q('[data-vm-forecast-result]');
  const note = q('#vm-note');
  const message = q('#vm-input-message');
  const codingLink = q('[data-vm-code]');
  const feedback = q('[data-vm-feedback]');
  const sequence = q('[data-vm-sequence]');
  const details = q('.vm-custom');
  const ledger = q('.vm-ledger');
  const narrow = browser.matchMedia('(max-width:780px)');
  const setLedgerVisibility = () => { ledger.open = !narrow.matches; };
  setLedgerVisibility();
  narrow.addEventListener('change', setLedgerVisibility);
  traceInput.value = trace;
  scenarioInput.value = trace === preset.trace ? preset.id : 'custom';
  details.open = scenarioInput.value === 'custom';
  capacityInput.value = String(frameCount);
  tlbInput.value = String(tlbCapacity);
  policyInput.value = policy;
  note.value = typeof session?.observation === 'string' ? session.observation : '';

  function updateComparison() {
    const rows = capacities.map(capacity => row([capacity, ...policies.map(candidate =>
      simulateVirtualMemory(accesses, {frameCount:capacity, policy:candidate}).at(-1).stats.faults)],
    capacity === frameCount ? 'vm-row-active' : '')).join('');
    q('[data-vm-comparison]').innerHTML = tabular(['页框数', 'FIFO 缺页', 'LRU 缺页'], rows);
  }

  function syncComparisonInput() {
    for (const option of compareInput.options) option.disabled = Number(option.value) === tlbCapacity;
    compareInput.value = String(compareTlbCapacity);
  }

  function renderTlbComparison(step) {
    const index = scope.checked ? snapshots.length - 1 : step;
    const groups = [[tlbCapacity, snapshots[index]], [compareTlbCapacity, comparisonSnapshots[index]]];
    q('[data-vm-tlb-compare]').innerHTML = groups.map(([size, frame]) => '<section><h3>TLB ' + size + ' 条</h3><dl>'
      + [['命中', 'tlbHits'], ['未命中', 'tlbMisses'], ['缺页', 'faults']].map(([label,key]) =>
        '<div><dt>' + label + '</dt><dd data-vm-tlb-count="' + key + '">' + frame.stats[key] + '</dd></div>').join('')
      + '</dl></section>').join('');
    const [original, compare] = groups.map(([, frame]) => frame.stats.tlbMisses);
    const delta = compare - original;
    q('[data-vm-tlb-note]').textContent = (scope.checked ? '整条记录。' : '截至第 ' + step + ' 步。')
      + (delta === 0 ? '两组 TLB 未命中次数相同。' : '对照组的 TLB 未命中' + (delta < 0 ? '少 ' : '多 ') + Math.abs(delta) + ' 次。')
      + '缺页次数相同。';
  }

  function renderForecast(step) {
    const next = snapshots[step + 1];
    q('[data-vm-forecast-question]').textContent = next
      ? '第 ' + next.step + ' 步是 ' + (next.access.op === 'W' ? '写入' : '读取') + '地址 ' + next.access.address + '。' : '已到末帧。回到前一步可以继续预测。';
    if (forecastAtStep !== step) {
      forecastAtStep = step;
      forecastTlbInput.value = '';
      forecastAccessInput.value = '';
    }
    for (const control of [forecastTlbInput, forecastAccessInput, q('[data-vm-forecast-check]')]) control.disabled = !next;
    forecastStatus.textContent = gradedForecast?.step === step ? gradedForecast.text : '';
  }

  function answerForecast(event) {
    event.preventDefault();
    const next = snapshots[playback.state().step + 1];
    if (!next) return;
    if (!forecastTlbInput.value || !forecastAccessInput.value) {
      forecastStatus.textContent = '请选择快表和访问的两个结果。';
      return;
    }
    const actual = memoryForecast(next);
    const correct = forecastTlbInput.value === actual.tlb && forecastAccessInput.value === actual.outcome;
    gradedForecast = { step: next.step, text: '第 ' + next.step + ' 步' + (correct ? '预测正确。' : '预测有偏差。')
      + 'TLB ' + forecastTlb[actual.tlb] + '，访问结果为' + forecastAccess[actual.outcome] + '。' };
    playback.seek(next.step);
  }

  function updateSequence() {
    sequence.innerHTML = accesses.map((access,index) => '<li><button type="button" data-vm-step="'
      + (index + 1) + '" aria-label="第 ' + (index + 1) + ' 步，' + (access.op === 'W' ? '写入' : '读取') + '地址 '
      + access.address + '">' + accessLabel(access) + '</button></li>').join('');
  }

  const parameters = () => ({
    scenario: virtualMemoryScenarios.find(item => item.trace === trace)?.id ?? 'custom', trace, frameCount, policy, tlbCapacity, compareTlbCapacity,
  });

  updateSequence();
  updateComparison();
  syncComparisonInput();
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
        if (position === step) {
          button.setAttribute('aria-current', 'step');
          const list = sequence.getBoundingClientRect(), active = button.getBoundingClientRect();
          if (active.right > list.right) sequence.scrollLeft += active.right - list.right;
          if (active.left < list.left) sequence.scrollLeft -= list.left - active.left;
        }
        else button.removeAttribute('aria-current');
      }
      for (const [index, value] of [snapshot.access?.address, snapshot.page, snapshot.offset, snapshot.physicalAddress].entries()) {
        q('[data-vm-address="' + index + '"]').textContent = display(value);
      }
      q('[data-vm-stages]').innerHTML = stages(snapshot);
      q('[data-vm-tables]').innerHTML = stateTables(snapshot, tlbCapacity);
      feedback.dataset.outcome = snapshot.outcome ?? 'waiting';
      feedback.textContent = explanation(snapshot);
      q('[data-vm-address-formula]').textContent = snapshot.physicalAddress === null ? '' :
        '物理地址 = ' + snapshot.frame + ' × ' + memoryPageSize + ' + ' + snapshot.offset + ' = ' + snapshot.physicalAddress;
      for (const [key,value] of Object.entries(snapshot.stats)) q('[data-vm-metric="' + key + '"]').textContent = value;
      q('[data-vm-history]').innerHTML = tabular(['步', '地址', '结果', '换出页', '物理地址'], historyRows(snapshots,step));
      renderTlbComparison(step);
      renderForecast(step);
    },
  });

  function rebuild(step) {
    // Pause against the previous timeline before replacing its length.
    playback.pause();
    snapshots = run(tlbCapacity);
    comparisonSnapshots = run(compareTlbCapacity);
    gradedForecast = null;
    forecastAtStep = null;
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
    accesses = result.accesses;
    trace = accesses.map(accessLabel).join(' ');
    traceInput.value = trace;
    scenarioInput.value = virtualMemoryScenarios.find(item => item.trace === trace)?.id ?? 'custom';
    message.textContent = '已载入 ' + accesses.length + ' 次访问。';
    delete message.dataset.invalid;
    traceInput.removeAttribute('aria-invalid');
    updateSequence();
    rebuild(0);
  }

  function change(event) {
    if (event.target === scenarioInput) {
      const scenario = virtualMemoryScenarios.find(item => item.id === scenarioInput.value);
      if (!scenario) { details.open = true; traceInput.focus(); return; }
      traceInput.value = scenario.trace;
      applyTrace();
    } else if ([capacityInput, tlbInput, policyInput].includes(event.target)) {
      frameCount = Number(capacityInput.value);
      tlbCapacity = Number(tlbInput.value);
      policy = policyInput.value;
      if (tlbCapacity === compareTlbCapacity) compareTlbCapacity = otherTlbCapacity(tlbCapacity);
      syncComparisonInput();
      rebuild(playback.state().step);
    }
  }

  function draft() {
    scenarioInput.value = 'custom';
    message.textContent = '点击「应用访问记录」更新推演。';
    delete message.dataset.invalid;
    traceInput.removeAttribute('aria-invalid');
  }

  function changeComparison() {
    compareTlbCapacity = Number(compareInput.value);
    comparisonSnapshots = run(compareTlbCapacity);
    const step = playback.state().step;
    codingLink.href = pagingCodingHref(parameters(), step) ?? codingHref;
    renderTlbComparison(step);
  }

  const showComparisonScope = () => renderTlbComparison(playback.state().step);

  async function copyShareLink() {
    playback.pause();
    const href = pagingReplayHref(parameters(), playback.state().step);
    if (!href) return;
    const address = new URL(href, browser.location.href).href;
    const shareField = q('[data-vm-share-url]');
    const shareStatus = q('[data-vm-share-status]');
    try {
      await browser.navigator.clipboard.writeText(address);
      shareField.hidden = true;
      shareStatus.textContent = '已复制当前帧和实验设置。';
    } catch {
      shareField.hidden = false;
      shareField.value = address;
      shareField.focus();
      shareField.select();
      shareStatus.textContent = '链接已选中，可以手动复制。';
    }
  }

  async function click(event) {
    const stepButton = event.target.closest('[data-vm-step]');
    if (stepButton) {
      playback.seek(Number(stepButton.dataset.vmStep));
      return;
    }
    if (event.target.closest('[data-vm-share]')) { await copyShareLink(); return; }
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
  forecastForm.addEventListener('submit', answerForecast);
  compareInput.addEventListener('change', changeComparison);
  scope.addEventListener('change', showComparisonScope);
  return () => {
    onSuspend?.({parameters:parameters(), step:playback.state().step, observation:note.value});
    disposed = true;
    playback.dispose();
    narrow.removeEventListener('change', setLedgerVisibility);
    form.removeEventListener('submit', applyTrace);
    form.removeEventListener('change', change);
    traceInput.removeEventListener('input', draft);
    root.removeEventListener('click', click);
    forecastForm.removeEventListener('submit', answerForecast);
    compareInput.removeEventListener('change', changeComparison);
    scope.removeEventListener('change', showComparisonScope);
  };
}
