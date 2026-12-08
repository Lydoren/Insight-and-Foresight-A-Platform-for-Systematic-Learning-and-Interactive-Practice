import { icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import {
  dependencyOrderCodingHref, dependencyOrderFrames, dependencyOrderMaxTasks,
  dependencyOrderPresets, dependencyOrderReplayHref, normalizeDependencyOrder,
} from '../tools/dependency-order.js';
import { bindPlayback, playbackMarkup } from './playback.js';

export const dependencyOrderDefinition = {
  label:'排定项目任务', subject:'cs',
  intro:'改动构建任务的依赖边，逐步找出可执行的任务、完成顺序与循环依赖。',
};

const names = [
  ['准备环境','环境'], ['获取代码','代码'], ['编译构建','构建'], ['运行测试','测试'],
  ['打包发布','打包'], ['部署上线','部署'], ['整理文档','文档'], ['复查产物','复查'],
];
const positions = [[12,29],[12,71],[38,50],[63,29],[63,71],[88,50],[38,85],[88,85]];
const [defaultPreset] = dependencyOrderPresets;
const diagramColors = { wait:'#63e3df', ready:'#ffca67', done:'#91c3bc', cycle:'#ffa691' };
const letter = id => 'ABCDEFGH'[id];
const taskName = id => letter(id) + ' ' + names[id][0];
const lesson = '#/learn/cs-graphs/cs-graphs-4';
const catalogue = '#/computer-visual/catalogue/algorithm';
let nextId = 0;

function codeLink() {
  return '<a class="do-code" data-do-code href="' + dependencyOrderCodingHref(defaultPreset.input,0) + '">'
    + icon('code') + '用代码复算</a>';
}

export function dependencyOrderPage(back, related) {
  return '<article class="page do-page" data-lab="dependencyOrder">'
    + '<nav class="do-breadcrumb" aria-label="实验位置">'
    + link(catalogue,icon('flask')+'算法实验','text-link') + back + '</nav>'
    + '<header class="do-hero"><div class="do-hero-copy"><h1>排定项目任务</h1>'
    + '<p>改一条依赖，看看哪个任务能先做。</p><div class="do-actions">'
    + link(lesson,icon('book')+'学拓扑排序','do-lesson') + codeLink() + '</div></div>'
    + '<picture><source media="(max-width:680px)" srcset="assets/dependency-order-shiji-mobile.webp" width="660" height="356">'
    + '<img src="assets/dependency-order-shiji.webp" width="1350" height="450" alt="" fetchpriority="high"></picture></header>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

export function dependencyOrderThumbnail() {
  return '<img src="assets/series-dependencies.webp" width="545" height="147" alt="" loading="lazy" decoding="async">';
}

function editorMarkup(id) {
  return '<section class="do-editor" aria-labelledby="' + id + '-editor"><h2 id="' + id + '-editor" tabindex="-1">'
    + icon('graph') + '任务与依赖</h2><div class="do-presets" role="group" aria-label="选择依赖示例">'
    + dependencyOrderPresets.map(({ id, label }) =>
      '<button type="button" data-do-preset="' + id + '" aria-pressed="false">' + label + '</button>').join('')
    + '</div><form data-do-form><label>任务数量<select data-do-task-count>'
    + names.map((_,index) => '<option value="' + (index + 1) + '">' + (index + 1) + ' 项</option>').join('')
    + '</select></label><label>前置任务<select data-do-from></select></label>'
    + '<label>后续任务<select data-do-to></select></label><button type="submit" data-do-add>'
    + icon('plus') + '添加依赖</button></form><p class="do-editor-status" data-do-editor-status role="status"></p>'
    + '<h3>依赖关系 <span data-do-edge-count></span></h3><ul class="do-edge-list" data-do-edges></ul></section>';
}

function resultCell(key, title, glyph) {
  return '<div><dt>' + icon(glyph) + title + '</dt><dd data-do-' + key + '>—</dd></div>';
}

function workbenchMarkup(id, inline, canSave) {
  return '<div class="do-workbench' + (inline ? ' do-inline' : '') + '" data-do-workbench>'
    + (inline ? '<div class="do-actions">' + codeLink() + '</div>' : '')
    + '<div class="do-workspace"><div class="do-visual"><section class="do-board" data-do-step="0" aria-labelledby="'
    + id + '-graph"><header><h2 id="' + id + '-graph">' + icon('graph') + '依赖图</h2>'
    + '<button class="do-edit-jump" type="button" data-do-edit>修改依赖 ' + icon('arrow') + '</button></header>'
    + '<p class="do-graph-key">节点角标显示剩余前置数</p><div class="do-graph" data-do-graph></div></section>'
    + playbackMarkup(id)
    + '<section class="do-readout" aria-label="当前步骤"><header><h3 data-do-heading></h3>'
    + '<p data-do-message aria-live="polite"></p></header><dl>'
    + resultCell('ready','现在可做','play') + resultCell('order','完成顺序','layers')
    + resultCell('pending','剩余任务','clock') + '</dl>'
    + '<div class="do-cycle" data-do-cycle-wrap hidden><strong>找到的环</strong><span data-do-cycle></span></div></section>'
    + '</div>' + editorMarkup(id) + '</div>'
    + '<div class="do-workbench-actions"><a data-do-replay class="text-link">' + icon('route') + '本步回放</a>'
    + '<button type="button" data-do-download>' + icon('download') + '下载步骤记录</button></div>'
    + '<p data-do-download-status role="status" class="do-editor-status"></p>'
    + (canSave ? '<details class="do-observation"><summary>记录你的判断</summary>'
      + '<label for="' + id + '-note">写下一个受阻任务，并说明它是否位于环上。</label>'
      + '<textarea id="' + id + '-note" data-do-note rows="2" maxlength="800"></textarea>'
      + '<button type="button" data-do-save>保存实验记录</button><p data-do-save-status role="status"></p></details>' : '')
    + '</div>';
}

function edgePath(from, to, curve) {
  const [x,y] = positions[from];
  if (from === to) return `M ${x-4},${y-6} C ${x-13},${y-25} ${x+13},${y-25} ${x+4},${y-6}`;
  const [nextX,nextY] = positions[to];
  const dx = nextX - x;
  const dy = nextY - y;
  const edgeShare = 1 / Math.max(Math.abs(dx) / 9, Math.abs(dy) / 12);
  const [sx,sy,ex,ey] = [x + dx * edgeShare,y + dy * edgeShare,nextX - dx * edgeShare,nextY - dy * edgeShare];
  if (!curve) return `M ${sx},${sy} L ${ex},${ey}`;
  const length = Math.hypot(dx,dy);
  return `M ${sx},${sy} Q ${(sx+ex)/2-dy*9/length},${(sy+ey)/2+dx*9/length} ${ex},${ey}`;
}

function renderGraph(root, id, { count, edges }) {
  const markers = Object.entries(diagramColors).map(([kind,color]) => `<marker id="${id}-${kind}"
    viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto">
    <path d="M0,0 L6,3 L0,6 Z" fill="${color}"></path></marker>`).join('');
  const links = edges.map(([from,to]) => {
    const curve = edges.some(([otherFrom,otherTo]) => from === otherTo && to === otherFrom);
    return `<path d="${edgePath(from,to,curve)}" data-do-edge="${from}:${to}" vector-effect="non-scaling-stroke"></path>`;
  }).join('');
  root.innerHTML = '<svg class="do-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'
    + '<defs>' + markers + '</defs>' + links + '</svg>'
    + names.slice(0,count).map(([full,short],task) => {
      const [x,y] = positions[task];
      return `<div class="do-node" data-do-node="${task}" style="--node-x:${x}%;--node-y:${y}%">
        <strong>${letter(task)}</strong><span class="do-node-full">${full}</span>
        <span class="do-node-short" aria-hidden="true">${short}</span>
        <span class="do-indegree" data-do-indegree></span></div>`;
    }).join('');
}

function labelFrame(frame) {
  const { current, ready, pending, cycle } = frame;
  const heading = cycle.length ? '这组依赖无法全部排定'
    : !pending.length ? '所有任务已排定'
    : current === null ? ready.map(letter).join('、') + ' 已满足前置条件'
    : '完成 ' + taskName(current);
  const message = cycle.length ? '沿着标出的箭头走一圈，会回到同一个任务。剩下的任务都在等待未完成的前置任务。'
    : !pending.length ? '每条箭头的起点都先于终点完成，当前顺序可用于构建。'
    : current === null ? '从入度为 0 的任务中选择字母最靠前的一项。'
    : '移除 ' + letter(current) + ' 的出边，重新检查哪些任务的入度降到了 0。';
  return { heading, message };
}

function tokens(tasks, connector = '') {
  return tasks.length ? tasks.map(task => '<span>' + letter(task) + '</span>').join(connector) : '—';
}

export function mountDependencyOrder(host, { session, onSuspend, onSave } = {}) {
  const page = host.closest('.do-page');
  const id = 'dependency-' + (++nextId);
  const restored = session?.parameters?.input;
  let input = normalizeDependencyOrder(restored) ? restored : defaultPreset.input;
  let frames = dependencyOrderFrames(input);
  let saving = false;
  let disposed = false;
  host.innerHTML = workbenchMarkup(id,!page,onSave);
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const editor = q('.do-editor');
  const editorStatus = q('[data-do-editor-status]');
  const count = q('[data-do-task-count]');
  const from = q('[data-do-from]');
  const to = q('[data-do-to]');
  const graph = q('[data-do-graph]');
  const code = (page ?? root).querySelector('[data-do-code]');
  const note = q('[data-do-note]');
  if (note) note.value = session?.observation ?? '';

  function renderEditor() {
    const selected = [from.value === '' ? 0 : Number(from.value), to.value === '' ? 1 : Number(to.value)];
    count.value = String(input.count);
    const options = names.slice(0,input.count).map((_,task) => '<option value="' + task + '">' + taskName(task) + '</option>').join('');
    [from,to].forEach((select,index) => {
      select.innerHTML = options;
      select.value = String(Math.min(selected[index],input.count-1));
    });
    const key = dependencyOrderReplayHref(input,0);
    for (const button of editor.querySelectorAll('[data-do-preset]')) {
      const preset = dependencyOrderPresets.find(item => item.id === button.dataset.doPreset);
      button.setAttribute('aria-pressed',String(dependencyOrderReplayHref(preset.input,0) === key));
    }
    q('[data-do-edge-count]').textContent = '共 ' + input.edges.length + ' 条';
    q('[data-do-edges]').innerHTML = input.edges.length ? input.edges.map(([source,target]) =>
      '<li><span>' + letter(source) + ' <span aria-hidden="true">→</span><span class="sr-only"> 必须先于 </span> ' + letter(target)
      + '</span><button type="button" data-do-remove="' + source + ':' + target + '" aria-label="移除 ' + taskName(source)
      + ' 到 ' + taskName(target) + ' 的依赖">' + icon('close') + '</button></li>').join('')
      : '<li>还没有依赖。</li>';
  }

  function renderFrame(step) {
    const frame = frames[step];
    const { current, ready, order, pending, indegrees, cycle } = frame;
    const cycleEdges = new Set(cycle.slice(1).map((task,index) => cycle[index] + ':' + task));
    q('[data-do-step]').dataset.doStep = String(step);
    for (const node of graph.querySelectorAll('[data-do-node]')) {
      const task = Number(node.dataset.doNode);
      const state = cycle.includes(task) ? 'cycle' : task === current ? 'active'
        : order.includes(task) ? 'done' : ready.includes(task) ? 'ready' : 'wait';
      node.dataset.status = state;
      const badge = node.querySelector('[data-do-indegree]');
      badge.textContent = indegrees[task];
      badge.setAttribute('aria-label','剩余前置任务 ' + indegrees[task] + ' 项');
    }
    for (const edge of graph.querySelectorAll('[data-do-edge]')) {
      const key = edge.dataset.doEdge;
      const source = Number(key.split(':')[0]);
      const tone = cycleEdges.has(key) ? 'cycle' : order.includes(source) ? 'done' : ready.includes(source) ? 'ready' : 'wait';
      edge.setAttribute('stroke',diagramColors[tone]);
      edge.setAttribute('marker-end','url(#' + id + '-' + tone + ')');
      edge.dataset.status = tone;
    }
    const { heading, message } = labelFrame(frame);
    q('[data-do-heading]').textContent = heading;
    q('[data-do-message]').textContent = message;
    q('[data-do-ready]').innerHTML = tokens(ready);
    q('[data-do-order]').innerHTML = tokens(order,'<span class="do-separator" aria-hidden="true">→</span>');
    q('[data-do-pending]').innerHTML = tokens(pending.filter(task => !ready.includes(task)));
    q('[data-do-cycle-wrap]').hidden = !cycle.length;
    q('[data-do-cycle]').textContent = cycle.map(letter).join(' → ');
    code.href = dependencyOrderCodingHref(input,step);
    q('[data-do-replay]').href = dependencyOrderReplayHref(input,step);
  }

  renderEditor();
  renderGraph(graph,id,input);
  const playback = bindPlayback(root,{
    getMax:()=>frames.length-1, onFrame:renderFrame, initialStep:session?.step ?? 0, interval:900,
    onState:state => { q('[data-playback="play"]').disabled = state.total === 0; },
  });
  playback.speed(session?.speed);
  q('[data-playback-speed]').value = String(playback.state().speed);
  q('[data-playback="reset"]').textContent = '↺ 从头开始';

  function replaceInput(next, announcement) {
    input = next;
    frames = dependencyOrderFrames(next);
    renderEditor();
    renderGraph(graph,id,next);
    playback.seek(0);
    editorStatus.textContent = announcement;
  }

  q('[data-do-form]').addEventListener('submit',event => {
    event.preventDefault();
    const source = Number(from.value);
    const target = Number(to.value);
    if (input.edges.some(([a,b]) => a === source && b === target)) {
      editorStatus.textContent = letter(source) + ' 到 ' + letter(target) + ' 的依赖已经存在。';
      return;
    }
    replaceInput({ count:input.count,edges:[...input.edges,[source,target]] },
      '已添加 ' + letter(source) + ' → ' + letter(target) + '。依赖图回到开始。');
  });
  count.addEventListener('change',() => {
    const size = Number(count.value);
    if (size < 1 || size > dependencyOrderMaxTasks) return;
    const edges = input.edges.filter(([source,target]) => source < size && target < size);
    const removed = input.edges.length - edges.length;
    replaceInput({ count:size,edges },
      '已改为 ' + size + ' 项任务。' + (removed ? '移除相关的 ' + removed + ' 条依赖。' : ''));
  });
  root.addEventListener('click',async event => {
    const button = event.target.closest('button');
    if (!button) return;
    const preset = dependencyOrderPresets.find(item => item.id === button.dataset.doPreset);
    if (preset) {
      replaceInput(preset.input,'已载入' + preset.label + '示例。');
    } else if (button.hasAttribute('data-do-remove')) {
      const edge = button.dataset.doRemove;
      const index = input.edges.findIndex(([source,target]) => source + ':' + target === edge);
      replaceInput({ count:input.count,edges:input.edges.filter((_,position) => position !== index) },
        '已移除 ' + edge.split(':').map(task => letter(Number(task))).join(' → ') + '。');
      const remaining = editor.querySelectorAll('[data-do-remove]');
      (remaining[Math.min(index,remaining.length-1)] ?? q('[data-do-add]')).focus();
    } else if (button.hasAttribute('data-do-edit')) {
      const heading = editor.querySelector('h2');
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start'});
    } else if (button.hasAttribute('data-do-download')) {
      playback.pause();
      const step = playback.state().step;
      const report = { kind:'shiji-dependency-order',version:1,input,step,frames };
      const saved = downloadText('项目任务排序.json',JSON.stringify(report,null,2)+'\n','application/json');
      q('[data-do-download-status]').textContent = saved ? '已下载依赖和步骤记录。' : '当前浏览器无法下载记录。';
    } else if (onSave && button.hasAttribute('data-do-save') && !saving) {
      playback.pause();
      const step = playback.state().step;
      const status = q('[data-do-save-status]');
      saving = true;
      button.disabled = true;
      try {
        const saved = await onSave({ type:'dependencyOrder',parameters:{ input },
          result:{ ...frames[step],step,observation:note.value.trim() } });
        if (!disposed) status.textContent = saved === false ? '保存失败，请下载步骤记录。' : '已保存这张图、当前步骤和判断。';
      } catch {
        if (!disposed) status.textContent = '保存失败，请稍后再试。';
      } finally {
        saving = false;
        if (!disposed) button.disabled = false;
      }
    }
  });

  return () => {
    disposed = true;
    const { step, speed } = playback.state();
    onSuspend?.({ parameters:{ input },step,speed,observation:note?.value ?? '' });
    playback.dispose();
    root.remove();
  };
}
