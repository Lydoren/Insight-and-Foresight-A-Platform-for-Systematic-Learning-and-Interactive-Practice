import { esc, icon, link } from '../components/ui.js';
import { bindPlayback } from './playback.js';
import { readStackQueueTape, stackQueueLimit, stackQueueOperationText, stackQueuePresets, stackQueueReplayHref,
  stackQueueTapeText, traceStackAndQueue } from '../tools/stack-queue-tape.js';

const modes = {
  stack: { title: '栈 · 后进先出', label: '栈', head: '栈顶', reason: '后加入的元素先取出' },
  queue: { title: '队列 · 先进先出', label: '队列', head: '队首', reason: '先加入的元素先取出' },
};

export function stackQueuePage(back, related) {
  return '<article class="page sq-page" data-lab="stack"><header class="sq-hero"><div><h1>栈与队列</h1><p>同样的操作，看看谁先离开。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/stack-queue-operations-mobile.webp">'
    + '<img src="assets/stack-queue-operations.webp" width="732" height="175" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="sq-crumb" aria-label="实验位置">' + link('#/computer-visual/series/algorithms', icon('graph') + '算法可视化', 'text-link')
    + back + '</nav><div id="simulation-host"></div>' + related + '</article>';
}

function option(value, text) {
  return '<option value="' + esc(value) + '">' + esc(text) + '</option>';
}

function workspace(onSave) {
  return '<div class="sq-lab"><section class="sq-setup" aria-label="输入操作"><form data-sq-setup>'
    + '<label for="sq-preset">案例<select id="sq-preset">' + stackQueuePresets.map(({id,label}) => option(id,label)).join('')
    + option('custom','自定义操作') + '</select></label><label class="sq-tape" for="sq-tape">操作记录<input id="sq-tape" maxlength="200" spellcheck="false" aria-describedby="sq-syntax sq-error"></label>'
    + '<button type="submit" class="sq-primary">应用操作</button><p id="sq-syntax">+A 加入 A，- 取出一项。</p><p id="sq-error" role="status"></p></form>'
    + '<form data-sq-append><label for="sq-item">元素名称<input id="sq-item" maxlength="6" placeholder="例如 D" autocomplete="off"></label>'
    + '<button type="submit">追加加入</button><button type="button" data-sq-take>追加取出</button></form><p class="sq-scenario" data-sq-scenario></p></section>'
    + '<div class="sq-live"><section class="sq-timeline" aria-label="操作时间线"><h2>操作时间线</h2>'
    + '<ol class="sq-operations" aria-label="逐步选择操作" data-sq-operations></ol>'
    + '<div class="sq-transport" role="group" aria-label="播放控制"><button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" class="sq-primary" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<button type="button" data-playback="next">下一步</button><label for="sq-progress">进度 <output data-playback-position>0</output>'
    + '<input type="range" id="sq-progress" data-playback-range min="0" max="0" value="0"></label></div></section>'
    + '<div class="sq-lanes" data-sq-lanes></div></div>'
    + '<div class="sq-lower"><section class="sq-prediction" aria-labelledby="sq-forecast-heading"><h2 id="sq-forecast-heading">预测下一次取出</h2>'
    + '<p data-sq-question></p><form data-sq-forecast><div><label for="sq-guess-stack">栈会取出</label><select id="sq-guess-stack"></select></div>'
    + '<div><label for="sq-guess-queue">队列会取出</label><select id="sq-guess-queue"></select></div>'
    + '<button type="submit" class="sq-primary" data-sq-check>核对预测</button><button type="button" data-sq-jump>跳到下次取出前</button></form>'
    + '<p data-sq-result role="status"></p></section><section class="sq-history" aria-labelledby="sq-history-heading">'
    + '<h2 id="sq-history-heading">已取出</h2><div data-sq-history></div></section></div>'
    + '<section class="sq-actions" aria-label="分享和练习"><div>'
    + '<button type="button" data-sq-share>复制当前帧链接</button><button type="button" data-playback="reset">回到开头</button>'
    + link('#/specialty/cs/stack-brackets','练习括号匹配 ' + icon('arrow'))
    + link('#/code/expression-stack-machine','编写栈指令执行器 ' + icon('arrow')) + '</div>'
    + '<input aria-label="当前帧链接" data-sq-url readonly hidden><p data-sq-share-status role="status"></p>'
    + (onSave ? '<label for="sq-observation">记录你的判断</label><textarea id="sq-observation" rows="2" maxlength="800"></textarea>'
      + '<button type="button" data-sq-save>保存实验记录</button><p data-sq-save-status role="status"></p>' : '') + '</section></div>';
}

const sameName = (items, target) => items.filter(item => item.value === target.value).length > 1;
const displayItem = (item, items) => item ? item.value + (sameName(items,item) ? '（第 ' + item.number + ' 项）' : '') : '无';
const takeValue = item => item ? String(item.number) : 'empty';

function lane(mode, frame) {
  const state = frame[mode];
  const stack = mode === 'stack';
  const items = stack ? state.items.slice().reverse() : state.items;
  const head = items[0];
  const readout = items.length ? items.map(({value}) => value).join('、') : '无';
  const cells = items.length ? items.map((item,index) => '<li' + (index === 0 ? ' class="sq-head"' : '')
    + (item.number === frame.added?.number ? ' data-sq-added' : '') + '><strong>' + esc(item.value)
    + '</strong><span>第 ' + item.number + ' 项</span></li>').join('') : '<li class="sq-empty">空</li>';
  const title = modes[mode];
  return '<section class="sq-lane" data-sq-mode="' + mode + '" aria-labelledby="sq-title-' + mode + '">'
    + '<h2 id="sq-title-' + mode + '">' + title.title + '</h2><div class="sq-lane-body"><div class="sq-vessel">'
    + '<ol aria-label="' + (stack ? '栈顶到栈底' : '队首到队尾') + '">' + cells + '</ol></div>'
    + '<dl><div><dt>' + title.head + '</dt><dd data-sq-head>' + esc(displayItem(head,items)) + '</dd></div>'
    + '<div><dt>' + (stack ? '栈顶到栈底' : '队首到队尾') + '</dt><dd>' + esc(readout) + '</dd></div></dl></div>'
    + (frame.operation?.kind === 'take' ? '<p class="sq-last">本步取出 <strong data-sq-taken>' + esc(displayItem(state.taken,[...state.items,...state.removed]))
      + '</strong>' + (state.taken ? '' : ' · 空结构') + '</p>' : '') + '</section>';
}

function fromSession(session) {
  const parameters = session?.parameters;
  if (typeof parameters?.tape === 'string') {
    const { operations, error } = readStackQueueTape(parameters.tape);
    if (!error) return { operations, step: session?.step ?? 0 };
  }
  if (Number.isInteger(parameters?.count) && Number.isInteger(parameters?.removals)) {
    const count = Math.max(1,Math.min(8,parameters.count));
    const takes = Math.max(0,Math.min(8,parameters.removals));
    const operations = Array.from({length:count}, (_,i) => ({kind:'add',value:String(i + 1)}));
    operations.push(...Array.from({length:takes}, () => ({kind:'take'})));
    return { operations, step: operations.length };
  }
  return { operations: readStackQueueTape(stackQueuePresets[0].tape).operations, step: 0 };
}

export function mountStackQueue(host, { session, onSave, onSuspend } = {}) {
  const starting = fromSession(session);
  let operations = starting.operations;
  let frames = traceStackAndQueue(operations);
  let prediction = null;
  let renderedStep = null;
  let disposed = false;
  host.innerHTML = workspace(onSave);
  const root = host.firstElementChild;
  const browser = root.ownerDocument.defaultView;
  const listener = new AbortController();
  const opts = { signal: listener.signal };
  const q = selector => root.querySelector(selector);
  const tape = q('#sq-tape'), preset = q('#sq-preset'), error = q('#sq-error'), item = q('#sq-item');
  const sequence = q('[data-sq-operations]');
  const forecast = { stack: q('#sq-guess-stack'), queue: q('#sq-guess-queue') };
  const result = q('[data-sq-result]');
  const observation = q('#sq-observation');
  if (observation) observation.value = session?.observation ?? '';

  function paintInput() {
    const normalized = stackQueueTapeText(operations);
    const match = stackQueuePresets.find(candidate => candidate.tape === normalized);
    tape.value = normalized;
    preset.value = match?.id ?? 'custom';
    q('[data-sq-scenario]').textContent = match?.description ?? '';
    sequence.innerHTML = operations.map((operation,i) => '<li><button type="button" data-sq-step="' + (i + 1)
      + '" aria-label="第 ' + (i + 1) + ' 步，' + (operation.kind === 'take' ? '取出' : '加入 ' + esc(operation.value))
      + '">' + esc(stackQueueOperationText(operation)) + '</button></li>').join('');
  }

  function paintPrediction(step) {
    const current = frames[step];
    const next = operations[step];
    const canPredict = next?.kind === 'take';
    q('[data-sq-question]').textContent = canPredict ? '第 ' + (step + 1) + ' 步要取出一项。两边各会取出什么？'
      : next ? '下一步是加入。播放到取出前可预测结果。' : '已到末帧，可以回到先前的取出步骤。';
    q('[data-sq-check]').disabled = !canPredict;
    q('[data-sq-jump]').disabled = !operations.slice(step).some(operation => operation.kind === 'take');
    for (const [mode, input] of Object.entries(forecast)) {
      if (renderedStep !== step) {
        const { items } = current[mode];
        input.innerHTML = option('','选择结果') + option('empty','无')
          + items.map(target => option(target.number,displayItem(target,items))).join('');
      }
      input.disabled = !canPredict;
    }
    renderedStep = step;
    result.textContent = prediction?.step === step ? prediction.message : '';
  }

  paintInput();
  const playback = bindPlayback(root, { getMax: () => operations.length, initialStep: starting.step, interval:840,
    onFrame(step) {
      const current = frames[step];
      for (const button of sequence.querySelectorAll('button')) {
        const position = Number(button.dataset.sqStep);
        button.classList.toggle('sq-done', position < step);
        button.classList.toggle('sq-next', position === step + 1);
        if (position === step) {
          button.setAttribute('aria-current','step');
          const rail = sequence.getBoundingClientRect(), active = button.getBoundingClientRect();
          if (active.right > rail.right) sequence.scrollLeft += active.right - rail.right;
          if (active.left < rail.left) sequence.scrollLeft -= rail.left - active.left;
        } else button.removeAttribute('aria-current');
      }
      q('[data-sq-lanes]').innerHTML = Object.keys(modes).map(mode => lane(mode,current)).join('');
      q('[data-sq-history]').innerHTML = Object.entries(modes).map(([mode,{label}]) => '<p><strong>' + label + '</strong> '
        + (current[mode].removed.map(entry => esc(displayItem(entry,current[mode].removed))).join(' → ') || '无')
        + ' <span>空取 ' + current[mode].emptyTakes + ' 次</span></p>').join('');
      paintPrediction(step);
    },
  });

  function apply(next, step) {
    operations = next;
    frames = traceStackAndQueue(operations);
    prediction = null;
    renderedStep = null;
    tape.removeAttribute('aria-invalid');
    error.textContent = '';
    paintInput();
    playback.seek(step);
  }

  function append(operation) {
    if (operations.length >= stackQueueLimit) { error.textContent = '最多可追加到 ' + stackQueueLimit + ' 步。'; return; }
    if (tape.value.trim() !== stackQueueTapeText(operations)) { error.textContent = '请先应用正在编辑的操作记录。'; return; }
    apply([...operations,operation],operations.length + 1);
  }

  q('[data-sq-setup]').addEventListener('submit', event => {
    event.preventDefault();
    const { operations: next, error: problem } = readStackQueueTape(tape.value);
    if (problem) { error.textContent = problem; tape.setAttribute('aria-invalid','true'); tape.focus(); return; }
    apply(next,0);
  },opts);
  preset.addEventListener('change', () => {
    const example = stackQueuePresets.find(({id}) => id === preset.value);
    if (example) apply(readStackQueueTape(example.tape).operations,0);
    else tape.focus();
  },opts);
  tape.addEventListener('input', () => { preset.value = 'custom'; tape.removeAttribute('aria-invalid'); error.textContent = ''; },opts);
  q('[data-sq-append]').addEventListener('submit', event => {
    event.preventDefault();
    const { operations: next, error: problem } = readStackQueueTape('+' + item.value.trim());
    if (problem || next.length !== 1 || next[0].kind !== 'add') { error.textContent = '请先输入一个合法的元素名称。'; item.focus(); return; }
    append(next[0]);
  },opts);
  q('[data-sq-take]').addEventListener('click', () => append({kind:'take'}),opts);
  q('[data-sq-jump]').addEventListener('click', () => {
    const nextIndex = operations.findIndex((operation,index) => index >= playback.state().step && operation.kind === 'take');
    if (nextIndex >= 0) playback.seek(nextIndex);
  },opts);
  q('[data-sq-forecast]').addEventListener('submit', event => {
    event.preventDefault();
    const step = playback.state().step + 1, next = frames[step];
    if (next?.operation.kind !== 'take') return;
    if (!forecast.stack.value || !forecast.queue.value) { result.textContent = '请选择两边的结果。'; return; }
    const correct = Object.keys(modes).every(mode => forecast[mode].value === takeValue(next[mode].taken));
    prediction = { step, message: (correct ? '预测正确。' : '预测有偏差。') + Object.entries(modes).map(([mode,{label,reason}]) => {
      const state = next[mode];
      return label + '取出 ' + displayItem(state.taken,[...state.items,...state.removed]) + '。' + (state.taken ? reason : '结构为空，没有元素被移除') + '。';
    }).join('') };
    playback.seek(step);
  },opts);
  sequence.addEventListener('click', event => {
    const at = event.target.closest('[data-sq-step]');
    if (at) playback.seek(Number(at.dataset.sqStep));
  },opts);

  q('[data-sq-share]').addEventListener('click', async () => {
    playback.pause();
    const field = q('[data-sq-url]'), status = q('[data-sq-share-status]');
    const address = new URL(stackQueueReplayHref(operations,playback.state().step),browser.location.href).href;
    try { await browser.navigator.clipboard.writeText(address); field.hidden = true; status.textContent = '已复制操作记录和当前步骤。'; }
    catch { field.value = address; field.hidden = false; field.focus(); field.select(); status.textContent = '链接已选中，可以手动复制。'; }
  },opts);
  q('[data-sq-save]')?.addEventListener('click', async event => {
    playback.pause();
    const button = event.currentTarget, status = q('[data-sq-save-status]');
    button.disabled = true;
    try {
      const step = playback.state().step;
      const saved = await onSave({type:'stack',parameters:{tape:stackQueueTapeText(operations)}, result:{ ...frames[step], observation:observation.value.trim() }});
      if (!disposed) status.textContent = saved === false ? '保存失败。' : '实验记录已保存。';
    } catch { if (!disposed) status.textContent = '保存失败。'; }
    finally { if (!disposed) button.disabled = false; }
  },opts);
  return () => {
    onSuspend?.({parameters:{tape:stackQueueTapeText(operations)}, step:playback.state().step, observation:observation?.value ?? ''});
    disposed = true;
    listener.abort();
    playback.dispose();
  };
}
