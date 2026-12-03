import { esc, icon, link } from '../components/ui.js';
import { exerciseSticker } from '../components/exercise-sticker.js';
import { priorityQueueCodingHref } from '../tools/coding-lab-bridge.js';
import {
  encodePriorityQueue, formatPriorityQueueCommands, priorityQueueSamples,
  priorityQueueTrace, readPriorityQueueCommands,
} from '../tools/priority-queue.js';
import { bindPlayback } from './playback.js';

export const priorityQueueDefinition = {
  label: '优先队列推演台',
  subject: 'cs',
  intro: '用同一批任务对照堆形状、数组位置和出队顺序。',
};

const sampleLabels = { queue: '急件插队', ties: '同优先级', empty: '空队列' };
const positions = [[248,42],[130,122],[366,122],[61,202],[199,202],[297,202],[435,202]];
const phaseNames = { initial: '等待开始', push: '加入队尾', compare: '比较顺序', swap: '交换位置', pop: '取出堆顶', complete: '操作完成' };

export function priorityQueuePage(back, related) {
  return '<div class="page pq-page" data-lab="priorityQueue">'
    + '<header class="pq-hero"><div><nav aria-label="实验位置">'
    + link('#/computer-visual/catalogue/algorithm', icon('flask') + '可视化实验', 'text-link')
    + '<span aria-hidden="true">/</span><span>数据结构</span>' + back + '</nav>'
    + '<h1>优先队列推演台</h1><p>小根堆怎样决定下一件任务。</p></div>'
    + exerciseSticker('dispatch-queue', 'pq-mascot') + '</header>'
    + '<section aria-label="优先队列实验"><div id="simulation-host"></div></section>'
    + related + '</div>';
}

function tree(frame, label = '当前小根堆') {
  if (!frame.heap.length) return '<p class="pq-empty">堆为空</p>';
  const marked = new Set(frame.active);
  const lines = frame.heap.slice(1).map((_, index) => {
    const child = index + 1;
    const parent = Math.floor(index / 2);
    const [x1,y1] = positions[parent];
    const [x2,y2] = positions[child];
    return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"'
      +(marked.has(parent)&&marked.has(child)?' class="pq-edge-active"':'')+'/>';
  }).join('');
  const nodes = frame.heap.map(({id,priority,arrival}, index) => {
    const [x,y] = positions[index];
    const value = String(priority);
    const numbers = id.length+value.length<=2 ? '<text y="8">'+id+' · '+value+'</text>'
      : '<text y="-2">'+id+'</text><text class="pq-node-value" y="18">'+value+'</text>';
    return '<g transform="translate('+x+' '+y+')"><g data-pq-entry="'+arrival+'"'
      +' class="'+(index===0?'pq-node-root ':'')+(marked.has(index)?'pq-node-active':'')+'">'
      +'<circle r="36"/>'+numbers+'</g></g>';
  }).join('');
  const summary = frame.heap.map(({id,priority,arrival},index) => '索引 '+index+'，'+id+' 优先级 '+priority+'，第 '+arrival+' 个入队').join('；');
  return '<svg class="pq-tree" viewBox="0 0 496 244" role="img" aria-label="'+esc(label+'。'+summary)+'">'+lines+nodes+'</svg>';
}

export function priorityQueueThumbnail() {
  const frames = priorityQueueTrace(readPriorityQueueCommands(priorityQueueSamples.queue));
  const preview = frames.find(frame => frame.operation === 4 && frame.phase === 'complete');
  return tree(preview, '优先队列的二叉堆');
}

function editor() {
  return '<details class="pq-editor" open><summary><span>操作清单</span></summary><form data-pq-form>'
    + '<div class="pq-presets" role="group" aria-label="预设操作">'
    + Object.entries(sampleLabels).map(([id,label]) => '<button type="button" data-pq-sample="'+id+'" aria-pressed="false">'+label+'</button>').join('')
    + '</div><label for="pq-commands">操作序列（每行一条）</label>'
    + '<textarea id="pq-commands" rows="10" maxlength="512" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="pq-command-help"></textarea>'
    + '<p class="pq-help" id="pq-command-help">例如「入队 A 8」或「取出」。堆内最多 7 个待处理任务。</p>'
    + '<button class="pq-primary" type="submit">'+icon('play')+'应用操作</button>'
    + '<p data-pq-error role="alert" hidden></p></form></details>';
}

function controls() {
  return '<div class="pq-timeline" role="group" aria-label="优先队列播放控制">'
    + '<button type="button" data-playback="previous">上一步</button>'
    + '<button class="pq-primary" type="button" data-playback="play" aria-pressed="false">播放</button>'
    + '<button type="button" data-playback="next">下一步</button>'
    + '<div class="pq-progress"><label for="pq-step" class="sr-only">逐步进度</label>'
    + '<input id="pq-step" data-playback-range type="range" min="0" max="0" value="0">'
    + '<output for="pq-step" data-playback-position>0 / 0</output></div></div>';
}

function board(canSave) {
  return '<section class="pq-board" aria-labelledby="pq-stage-heading"><h2 id="pq-stage-heading">堆与数组</h2>'
    + '<div class="pq-board-body"><dl class="pq-metrics"><div><dt>堆内</dt><dd data-pq-size></dd></div>'
    + '<div><dt>比较</dt><dd data-pq-comparisons></dd></div><div><dt>交换</dt><dd data-pq-swaps></dd></div></dl>'
    + controls() + '<div class="pq-scene" data-pq-tree></div>'
    + '<div class="pq-array"><h3>数组</h3><ol data-pq-array aria-label="堆的数组存储"></ol></div>'
    + '<div class="pq-message"><strong data-pq-phase></strong><p data-pq-message></p><p data-pq-tie hidden></p></div>'
    + '<section class="pq-result" aria-labelledby="pq-output-title"><h3 id="pq-output-title">出队结果</h3>'
    + '<ol data-pq-output></ol><div class="pq-actions">'
    + '<a class="button secondary" data-pq-code href="#/code/stable-dispatch-queue">'+icon('code')+'用这组操作写代码</a>'
    + '<button type="button" data-pq-share>'+icon('route')+'复制回放链接</button>'
    + '</div><input data-pq-share-field aria-label="回放链接" readonly hidden><p role="status" data-pq-share-status hidden></p>'
    + (canSave?'<button type="button" data-pq-save>保存实验记录</button><p role="status" data-pq-save-status hidden></p>':'')+'</section>'
    + '</div></section>';
}

function animateTree(canvas, previous, frame) {
  const oldIndices = new Map(previous.heap.map(({arrival}, index) => [arrival,index]));
  frame.heap.forEach(({arrival},index) => {
    const oldIndex = oldIndices.get(arrival);
    if (oldIndex === index) return;
    const node = canvas.querySelector('[data-pq-entry="'+arrival+'"]');
    if (oldIndex === undefined) {
      node?.animate?.([{opacity:.15},{opacity:1}],{duration:250,easing:'ease-out'});
      return;
    }
    const [oldX,oldY] = positions[oldIndex];
    const [x,y] = positions[index];
    node?.animate?.([{transform:'translate('+(oldX-x)+'px,'+(oldY-y)+'px)'},{transform:'translate(0,0)'}],
      {duration:360,easing:'cubic-bezier(.18,.75,.28,1)'});
  });
}

export function mountPriorityQueue(host, { session, onSuspend, onSave } = {}) {
  const root = document.createElement('div');
  root.className = 'pq-workbench';
  root.innerHTML = editor() + board(typeof onSave === 'function');
  host.replaceChildren(root);
  const q = selector => root.querySelector(selector);
  const input = q('#pq-commands');
  const canvas = q('[data-pq-tree]');
  const array = q('[data-pq-array]');
  const output = q('[data-pq-output]');
  const error = q('[data-pq-error]');
  const shareField = q('[data-pq-share-field]');
  const shareStatus = q('[data-pq-share-status]');
  const sampleButtons = [...root.querySelectorAll('[data-pq-sample]')];
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let operations = readPriorityQueueCommands(priorityQueueSamples.queue);
  let frames = priorityQueueTrace(operations);
  let previous = null;
  let previousStep = -1;
  let saving = false;
  if (session?.parameters?.operations) {
    try {
      const saved = readPriorityQueueCommands(formatPriorityQueueCommands(session.parameters.operations));
      frames = priorityQueueTrace(saved);
      operations = saved;
    } catch {}
  }
  q('.pq-editor').open = !globalThis.matchMedia('(max-width: 760px)').matches;

  function updateEditor() {
    input.value = formatPriorityQueueCommands(operations);
    sampleButtons.forEach(button => {
      const sample = priorityQueueSamples[button.dataset.pqSample];
      button.setAttribute('aria-pressed',String(sample === input.value));
    });
    q('[data-pq-code]').href = priorityQueueCodingHref(operations);
    shareField.hidden = true;
    shareStatus.hidden = true;
  }
  updateEditor();

  function showFrame(step, motionOff) {
    const frame = frames[step];
    const active = new Set(frame.active);
    root.dataset.pqPhase = frame.phase;
    canvas.innerHTML = tree(frame);
    if (previous && Math.abs(previousStep-step)===1 && !motionOff) animateTree(canvas,previous,frame);
    array.innerHTML = frame.heap.length ? frame.heap.map(({id,priority,arrival},index) =>
      '<li'+(active.has(index)?' class="pq-array-active"':'')+'><span>'+index+'</span><strong>'
      +id+' · '+priority+'</strong><span class="sr-only">第 '+arrival+' 个入队</span></li>').join('')
      : '<li class="pq-list-empty">暂无任务</li>';
    output.innerHTML = frame.output.length ? frame.output.map(id =>
      '<li'+(id===null?' class="pq-null"':'')+'>'+ (id ?? '空队列')+'</li>').join('')
      : '<li class="pq-list-empty">尚未取出任务</li>';
    q('[data-pq-size]').textContent = frame.heap.length;
    q('[data-pq-comparisons]').textContent = frame.comparisons;
    q('[data-pq-swaps]').textContent = frame.swaps;
    q('[data-pq-phase]').textContent = frame.operation ? '操作 '+frame.operation+' · '+phaseNames[frame.phase] : phaseNames[frame.phase];
    q('[data-pq-message]').textContent = frame.message;
    const tie = q('[data-pq-tie]');
    const [first,second] = frame.active.map(index => frame.heap[index]);
    tie.hidden = frame.phase !== 'compare' || !first || !second || first.priority !== second.priority;
    if (!tie.hidden) {
      const [earlier,later] = first.arrival < second.arrival ? [first,second] : [second,first];
      tie.textContent = earlier.id+'（第 '+earlier.arrival+' 个入队）先于 '+later.id+'（第 '+later.arrival+' 个入队）。';
    }
    previous = frame;
    previousStep = step;
  }

  const motion = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
  const playback = bindPlayback(root,{
    getMax: () => frames.length-1, initialStep: session?.step, interval: 530,
    onFrame: step => showFrame(step,motion.matches||document.body.classList.contains('reduce-motion')),
  });

  function apply(source) {
    try {
      const next = readPriorityQueueCommands(source);
      const trace = priorityQueueTrace(next);
      operations = next;
      frames = trace;
      previous = null;
      error.hidden = true;
      updateEditor();
      playback.reset();
      return true;
    } catch (problem) {
      playback.pause();
      error.textContent = problem.message;
      error.hidden = false;
      return false;
    }
  }

  q('[data-pq-form]').addEventListener('submit',event => {
    event.preventDefault();
    if (!apply(input.value)) input.focus();
  },options);
  for (const button of sampleButtons) {
    button.addEventListener('click',() => apply(priorityQueueSamples[button.dataset.pqSample]),options);
  }
  input.addEventListener('input',() => {
    error.hidden = true;
    sampleButtons.forEach(button => button.setAttribute('aria-pressed','false'));
  },options);
  q('[data-pq-code]').addEventListener('click',event => {
    if (input.value === formatPriorityQueueCommands(operations)) return;
    event.preventDefault();
    error.textContent = '操作清单已有改动。请先应用操作，再用这一组操作写代码。';
    error.hidden = false;
    q('.pq-editor').open = true;
    input.focus();
  },options);
  q('[data-pq-share]').addEventListener('click',async () => {
    const hash = '#/experiments/priorityQueue/replay/'+encodePriorityQueue(operations)+'/'+playback.state().step;
    const href = new URL(hash,document.baseURI).href;
    shareStatus.hidden = false;
    try {
      await navigator.clipboard.writeText(href);
      shareField.hidden = true;
      shareStatus.textContent = '已复制当前帧的回放链接。';
    } catch {
      shareField.hidden = false;
      shareField.value = href;
      shareField.select();
      shareStatus.textContent = '可以复制已选中的回放链接。';
    }
  },options);
  q('[data-pq-save]')?.addEventListener('click',async event => {
    if (saving) return;
    const button = event.currentTarget;
    const status = q('[data-pq-save-status]');
    const step = playback.state().step;
    const frame = frames[step];
    const record = {
      type:'priorityQueue', parameters:{operations},
      result:{step, output:frame.output, heap:frame.heap, comparisons:frame.comparisons, swaps:frame.swaps},
    };
    saving = true;
    button.disabled = true;
    status.hidden = false;
    try {
      if (await onSave(record) === false) throw new Error('保存失败');
      status.textContent = '已保存操作和当前帧。';
    } catch {
      status.textContent = '当前浏览器未能保存实验记录。可复制回放链接。';
    } finally {
      saving = false;
      button.disabled = false;
    }
  },options);
  return () => {
    onSuspend?.({ parameters:{operations}, step:playback.state().step, speed:1, observation:'' });
    controller.abort();
    playback.dispose();
    root.remove();
  };
}
