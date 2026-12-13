import { astarCases, astarHeuristicAudit, astarNodes } from '../labs/astar-reopening.js';
import { bindPlayback } from '../labs/playback.js';
import { algorithmTraces, readTraceInput, traceLink, traceModes } from '../tools/algorithm-workbench.js';
import { esc, icon } from './ui.js';
import { astarCodingHref } from '../tools/astar-coding-bridge.js';
import { traceHeader, traceLinks } from './trace-navigation.js';

const coordinates = { S: [55, 100], A: [258, 37], B: [258, 165], G: [461, 100] };
const descriptions = ['保留已关闭的结点', '发现更短路径时重新展开'];
const decisions = { keep: '保留原值', locked: '丢弃改进', reopen: '重开并入队', update: '更新费用' };
const lockIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3m-4 4v3"/></svg>';
const lastStep = pair => Math.max(...pair.map(frames => frames.length)) - 1;
const frameAt = (frames, step) => frames[Math.min(frames.length - 1, step)];

function board(input, frame, side) {
  const { edges } = astarCases[input.network];
  const path = frame.result?.path ?? [];
  const lines = edges.map(({ from, to, cost }) => {
    const [x, y] = coordinates[from];
    const [endX, endY] = coordinates[to];
    const length = Math.hypot(endX - x, endY - y);
    const dx = (endX - x) / length;
    const dy = (endY - y) / length;
    const route = path.some((node, index) => node === to && path[index - 1] === from);
    const active = frame.edgeCheck?.from === from && frame.edgeCheck.to === to;
    const className = route ? 'is-route' : active ? 'is-current' : '';
    const labelX = (x + endX) / 2 + (dx === 0 ? 22 : 0);
    const labelY = (y + endY) / 2 + (dx === 0 ? 9 : from === 'S' && to === 'B' ? 25 : -12);
    return `<line class="${className}" x1="${x + dx * 29}" y1="${y + dy * 29}"
      x2="${endX - dx * 30}" y2="${endY - dy * 30}" marker-end="url(#astar-tip-${side})"/>
      <text class="astar-edge-cost" x="${labelX}" y="${labelY}">${cost}</text>`;
  }).join('');
  const points = astarNodes.map(node => {
    const [x, y] = coordinates[node];
    const state = node === frame.active ? 'is-current' : frame.frontier.some(item => item.node === node) ? 'is-open' : '';
    return `<g class="astar-point ${state}${path.includes(node) ? ' is-route' : ''}" transform="translate(${x} ${y})">
      <circle class="astar-halo" r="32"/><circle r="27"/><text y="10">${node}</text></g>`;
  }).join('');
  const graphLabel = '有向地图。' + edges.map(({ from, to, cost }) => `${from} 到 ${to} 的代价为 ${cost}`).join('，');
  return `<svg class="astar-board" viewBox="0 0 516 202" role="img" aria-label="${esc(graphLabel)}">
    <defs><marker id="astar-tip-${side}" markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto">
    <path d="M0 0L5 2.5L0 5z" fill="context-stroke"/></marker></defs>${lines}${points}</svg>`;
}

function routeOutput(frame) {
  const { result, edgeCheck: check } = frame;
  const scoreNode = check?.to ?? frame.active ?? frame.frontier[0]?.node ?? 'G';
  const g = frame.distances[scoreNode];
  const h = frame.h[scoreNode];
  const scores = g === null ? `${scoreNode} · 未发现` : `${scoreNode}：${g} + ${h} = ${g + h}`;
  const queue = frame.frontier.map(({ node, g, h, f }, index) =>
    `<span ${index === 0 ? 'class="astar-next"' : ''}>${node}(${g}+${h}=${f})</span>`).join('');
  const outcome = result?.cost === null ? '终点不可达' : result ? `${result.path.join(' → ')} · 费用 ${result.cost}` : '';
  return `<dl class="astar-readouts">
    <div><dt>候选队列</dt><dd class="astar-queue">${queue || '空'}</dd></div>
    <div><dt>估值公式</dt><dd><span>f(n) = g(n) + h(n)</span><strong>${scores}</strong></dd></div>
    </dl><p class="astar-explanation">${esc(frame.message)}</p>`
    + (check ? `<p class="astar-edge-check"><strong>${check.from} → ${check.to}</strong> · ${check.base} + ${check.cost} = ${check.candidate} · 原值 ${check.old ?? '未知'} · ${decisions[check.decision]}</p>` : '')
    + (outcome ? `<p class="astar-outcome" data-astar-outcome>${outcome}</p>` : '');
}

function panels(input, pair, step) {
  return traceModes.astar.names.map((name, index) => {
    const frame = frameAt(pair[index], step);
    return `<section class="astar-panel" aria-labelledby="astar-strategy-${index}">
      <header><h2 id="astar-strategy-${index}">${index === 0 ? lockIcon : icon('refresh')}${name}</h2>
      <span>${descriptions[index]}</span></header>
      <div data-astar-panel="${index}">${board(input, frame, index)}${routeOutput(frame)}</div></section>`;
  }).join('');
}

function option(value, label, selected = false) {
  return `<option value="${value}"${selected ? ' selected' : ''}>${label}</option>`;
}

export function astarWorkbenchPage(input, step, token) {
  const pair = algorithmTraces('astar', input);
  const spec = traceModes.astar;
  return `<article class="page astar-page" data-trace-mode="astar" data-astar-side="0"${token ? ` data-trace-token="${esc(token)}"` : ''}>
    ${traceHeader('astar')}
    <div class="astar-setup">
      <form class="astar-parameters" data-astar-parameters>
        <label for="astar-estimate"><span class="astar-adjust">${icon('filter')}调整 </span>h(B)</label>
        <input id="astar-estimate" name="estimate" type="number" min="0" max="6" step="1" value="${input.estimate}" required>
        <label class="sr-only" for="astar-network">选择校园地图</label>
        <select name="network" id="astar-network">${Object.entries(astarCases).map(([id, item]) => option(id, item.label, id === input.network)).join('')}</select>
      </form>
      <a class="button trace-code" data-astar-code href="${astarCodingHref(input, step)}">${icon('code')}写代码</a>
    </div>
    <div class="astar-stage">
    <div class="lab-timeline astar-timeline" role="group" aria-label="A* 同步播放">
      <button type="button" data-playback="previous">上一步</button>
      <label class="lab-timeline-track" for="astar-timeline"><span>当前步骤 <output data-playback-position>${step} / ${lastStep(pair)}</output></span>
      <input id="astar-timeline" type="range" data-playback-range min="0" max="${lastStep(pair)}" value="${step}" step="1"></label>
      <button type="button" data-playback="play" class="primary" aria-pressed="false">▶ 播放</button>
      <button type="button" data-playback="next">下一步</button>
    </div>
    <div class="astar-panel-switch" role="group" aria-label="切换观察的 A* 策略">
      ${spec.names.map((name, index) => `<button type="button" data-astar-pick="${index}" aria-pressed="${index === 0}">${name}</button>`).join('')}
    </div><div class="astar-comparison">${panels(input, pair, step)}</div></div>
    <div class="astar-forecast">
      <form class="astar-prediction" data-astar-prediction>
        <label for="astar-guess">${icon('target')}预测最短费用</label>
        <select id="astar-guess" data-astar-guess required>${option('', '任选一项')}${option('4', '4')}${option('5', '5')}${option('6', '6')}${option('unreachable', '不可达')}</select>
        <button type="submit" data-astar-verify>验证预测</button>
      </form>
    </div>
    <p class="astar-feedback" role="status" data-astar-feedback></p>
    <details class="astar-audit"><summary>核对实际最短费用与启发式条件</summary>
      <div data-astar-audit>${auditText(input)}</div></details>
    <div class="astar-actions"><button type="button" data-playback="reset">重播</button>
      <label>播放速度<select data-playback-speed>${option('0.5', '0.5×')}${option('1', '1×', true)}${option('2', '2×')}</select></label>
      ${traceLinks('astar')}
      <button type="button" data-astar-share>复制当前帧链接</button>
      <input data-astar-share-url class="astar-share-url" aria-label="当前帧链接" hidden readonly>
      <p class="astar-feedback" role="status" data-astar-share-status></p>
    </div></article>`;
}

function auditText(input) {
  const { remaining, overestimates, violations, optimum } = astarHeuristicAudit(input);
  const actual = optimum === null ? '从 S 到 G 不可达。' : `从 S 到 G 的实际最短费用为 ${optimum}。`;
  const bound = Number.isFinite(remaining.B) ? remaining.B : '不可达';
  const admissible = overestimates.length ? '高估了余程。' : '未高估余程。';
  const consistency = violations.length
    ? `B → A 上，h(B) = ${input.estimate} 大于 1 + h(A) = 1，条件不一致。`
    : '每条边都满足 h(起点) ≤ 边费用 + h(终点)，条件一致。';
  return `<p>${actual} B 的实际余程为 ${bound}。h(B) = ${input.estimate}，${admissible}</p>
    <p>${consistency} 两侧都先取最小 f，同分时优先取已知费用 g 较小的结点。</p>`;
}

export function mountAstarWorkbench(root, startingInput, startingStep, remember) {
  const q = selector => root.querySelector(selector);
  const browser = root.ownerDocument.defaultView;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const params = q('[data-astar-parameters]');
  const guess = q('[data-astar-guess]');
  const feedback = q('[data-astar-feedback]');
  const panels = [...root.querySelectorAll('[data-astar-panel]')];
  let input = startingInput;
  let pair = algorithmTraces('astar', input);
  let reported = false;

  const playback = bindPlayback(root, {
    getMax: () => lastStep(pair), initialStep: startingStep, interval: 620,
    onFrame(step) {
      remember(step, input);
      q('[data-astar-code]').href = astarCodingHref(input, step);
      pair.forEach((frames, index) => {
        const frame = frameAt(frames, step);
        panels[index].innerHTML = board(input, frame, index) + routeOutput(frame);
      });
      guess.disabled = step > 0;
      q('[data-astar-verify]').disabled = step > 0;
      if (step !== lastStep(pair) || !guess.value) {
        reported = false;
        feedback.textContent = '';
        return;
      }
      const { optimum } = astarHeuristicAudit(input);
      const correct = guess.value === (optimum === null ? 'unreachable' : String(optimum));
      const expected = optimum === null ? '终点不可达' : `最短费用为 ${optimum}`;
      feedback.textContent = `${correct ? '预测正确' : '预测有偏差'}。${expected}。展开下方核对条件，看看估计改变了什么。`;
      if (!reported) root.dispatchEvent(new browser.CustomEvent('shiji-result', { bubbles: true, detail: { correct, activity: 'visual' } }));
      reported = true;
    },
  });

  q('[data-astar-prediction]').addEventListener('submit', event => {
    event.preventDefault();
    if (guess.value) playback.play();
  }, options);

  const panelButtons = [...root.querySelectorAll('[data-astar-pick]')];
  for (const button of panelButtons) {
    button.addEventListener('click', () => {
      root.dataset.astarSide = button.dataset.astarPick;
      for (const item of panelButtons) item.setAttribute('aria-pressed', String(item === button));
    }, options);
  }

  function updateParameters() {
    if (!params.reportValidity()) return;
    const { network, estimate } = params.elements;
    input = readTraceInput('astar', network.value, String(estimate.valueAsNumber));
    estimate.value = input.extra;
    if (input.network === params.dataset.network && input.extra === params.dataset.estimate) return;
    params.dataset.network = input.network;
    params.dataset.estimate = input.extra;
    pair = algorithmTraces('astar', input);
    guess.value = '';
    q('[data-astar-audit]').innerHTML = auditText(input);
    q('.astar-audit').open = false;
    playback.reset();
  }

  params.dataset.network = input.network;
  params.dataset.estimate = input.extra;
  params.addEventListener('change', updateParameters, options);
  params.addEventListener('submit', event => {
    event.preventDefault();
    updateParameters();
  }, options);

  q('[data-astar-share]').addEventListener('click', async () => {
    playback.pause();
    const url = new URL(traceLink('astar', input, playback.state().step), browser.location.href).href;
    const field = q('[data-astar-share-url]');
    const status = q('[data-astar-share-status]');
    try {
      await browser.navigator.clipboard.writeText(url);
      field.hidden = true;
      status.textContent = '已复制链接。打开后可还原地图、余程估计和进度。';
    } catch {
      field.hidden = false;
      field.value = url;
      field.focus();
      field.select();
      status.textContent = '已选中链接，可以手动复制。';
    }
  }, options);

  return () => {
    controller.abort();
    playback.dispose();
  };
}
