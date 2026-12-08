import { firstStableTie, knapsackCell, traceModes } from '../tools/algorithm-workbench.js';
import { esc, icon } from './ui.js';

export const comparisonLessons = {
  sort: { art: 'trace-stable-sort', subtitle: '给相同数值保留原来的先后次序。' },
  knapsack: { art: 'trace-knapsack', subtitle: '在容量限制下比较每一次保留和取用。' },
};

const strategies = { keep: '不取', take: '取用', tie: '等值' };

export function comparisonHero(mode) {
  const { art, subtitle } = comparisonLessons[mode];
  return `<header class="trace-hero"><div><h1>${traceModes[mode].title}</h1><p>${subtitle}</p></div>
    <picture><source media="(max-width:760px)" srcset="assets/${art}-mobile.webp"><img src="assets/${art}.webp" alt="" width="680" height="220" fetchpriority="high"></picture></header>`;
}

export function teachingPrompt(mode) {
  const capacity = mode === 'knapsack'
    ? '<label for="trace-observed-capacity">观察容量</label><select id="trace-observed-capacity" data-trace-observed></select>'
    : '';
  return `<section class="trace-exercise" aria-label="预测检查">${capacity}<p data-trace-question></p>
    <div class="trace-answer-options" data-trace-answers role="group" aria-label="选择预测"></div>
    <p data-trace-feedback class="trace-feedback" role="status"></p></section>`;
}

function sortTiles(items, label, highlights = [], tie = null, original = false) {
  return `<ol class="trace-tiles" aria-label="${label}">${items.map(({ value, index }, position) => {
    const tracked = index === tie?.first || index === tie?.second;
    const state = [tracked ? 'is-tracked' : '', highlights.includes(position) ? 'is-active' : ''].join(' ');
    return `<li class="${state}"${original ? ` data-trace-original="${index}"` : ''}><strong>${value}</strong><span>原位 ${index + 1}</span></li>`;
  }).join('')}</ol>`;
}

function sortScene(frame, tie) {
  return '<div class="trace-teaching-board">' + sortTiles(frame.values, '当前数组', frame.focus, tie, true)
    + (frame.buffer?.length ? '<div class="trace-buffer"><strong>临时区</strong>'
      + sortTiles(frame.buffer, '临时区', [frame.buffer.length - 1], tie) + '</div>' : '') + '</div>';
}

function knapsackScene(frame, capacity) {
  if (frame.kind === 'subsets') {
    const status = frame.weight > frame.capacity ? '超重' : '可用';
    return '<div class="trace-teaching-board"><ul class="trace-inventory" aria-label="当前物品选择">'
      + frame.items.map(({ index, weight, value }) => `<li${frame.indices.includes(index) ? ' class="is-picked"' : ''}>
        ${icon('cube')}<span><strong>${weight} / ${value}</strong><span>重量 / 价值</span></span></li>`).join('')
      + `</ul><p>总重 ${frame.weight} / ${frame.capacity} · 价值 ${frame.value} · ${status}</p></div>`;
  }
  const rows = [['上一行', frame.previous], ['当前行', frame.row]].filter(([, values]) => values);
  const item = frame.items[frame.index];
  const cell = frame.previous && item ? knapsackCell(frame.previous, item, capacity) : null;
  const inspector = cell
    ? `<p class="trace-cell-rule"><strong>物品 ${item.index + 1}</strong> 重 ${item.weight} · 价值 ${item.value}</p>
      <dl class="trace-cell"><div><dt>不取</dt><dd>${cell.keep}</dd></div><div><dt>取用</dt><dd>${cell.take ?? '放不下'}</dd></div>
      <div><dt>当前格</dt><dd>${frame.row[capacity]}</dd></div></dl>
      <p class="trace-cell-rule">${cell.take === null ? '物品超过这一列的容量，保留上一行的结果。' : `取用时，从上一行容量 ${cell.remaining} 读取 ${frame.previous[cell.remaining]}，再加 ${item.value}。`}</p>`
    : '<p class="trace-cell-rule">还没有处理物品，每个容量格的价值都是 0。</p>';
  return '<div class="trace-teaching-board"><div class="trace-table" tabindex="0" role="region" aria-label="容量与最优价值，可横向滚动"><table>'
    + `<thead><tr><th scope="col">容量</th>${frame.row.map((_, index) => `<th scope="col"${index === capacity ? ' class="is-observed"' : ''}>${index}</th>`).join('')}</tr></thead>`
    + '<tbody>' + rows.map(([label, values]) => `<tr><th scope="row">${label}</th>`
      + values.map((value, index) => `<td${index === capacity ? ' class="is-observed"' : ''}>${value}</td>`).join('') + '</tr>').join('')
    + '</tbody></table></div>' + inspector + '</div>';
}

function metrics(frame) {
  return '<dl class="trace-counts">' + frame.counts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('') + '</dl>';
}

function summary(mode, frames) {
  return frames.map((frame, index) => `<div><strong>${traceModes[mode].names[index]}</strong>${metrics(frame)}
    ${mode === 'knapsack' ? `<p>${frame.result ? '最终价值' : '当前最佳'} <strong>${frame.best}</strong></p>`
      : frame.result ? `<p>结果 ${frame.values.map(item => item.value).join('、')}</p>` : ''}</div>`).join('');
}

function positionTiles(board) {
  return new Map([...board.querySelectorAll('[data-trace-original]')].map(tile => [tile.dataset.traceOriginal, tile.getBoundingClientRect()]));
}

function keepCapacityVisible(board) {
  const scroller = board.querySelector('.trace-table');
  const cell = scroller?.querySelector('.is-observed');
  if (!cell || !scroller.clientWidth) return;
  const outer = scroller.getBoundingClientRect();
  const inner = cell.getBoundingClientRect();
  const labelWidth = scroller.querySelector('th:first-child').getBoundingClientRect().width;
  const leftEdge = outer.left + labelWidth;
  if (inner.right > outer.right) scroller.scrollLeft += inner.right - outer.right;
  if (inner.left < leftEdge) scroller.scrollLeft -= leftEdge - inner.left;
}

export function mountComparisonTeaching(root, mode, initialCapacity, options, rerender) {
  const browser = root.ownerDocument.defaultView;
  const boards = [...root.querySelectorAll('[data-trace-panel]')];
  const question = root.querySelector('[data-trace-question]');
  const answers = root.querySelector('[data-trace-answers]');
  const feedback = root.querySelector('[data-trace-feedback]');
  const capacitySelect = root.querySelector('[data-trace-observed]');
  const comparison = root.querySelector('[data-trace-summary]');
  const motion = browser.matchMedia('(prefers-reduced-motion: reduce)');
  let priorInput;
  let capacity = initialCapacity;
  let tie;
  let guess;
  let exerciseKey = '';

  function showExercise(key, prompt, choices) {
    if (exerciseKey === key) return;
    exerciseKey = key;
    guess = undefined;
    question.textContent = prompt;
    answers.innerHTML = choices.map(([value, label]) => `<button type="button" data-trace-guess="${value}" aria-pressed="false">${label}</button>`).join('');
    feedback.textContent = '';
  }

  function showStableResult(frames) {
    if (guess === undefined || !tie) return;
    if (frames.some(frame => !frame.result)) {
      feedback.textContent = '拖到末帧或播放完成，核对这两个元素的顺序。';
      return;
    }
    const first = frames[0].values.find(item => item.value === tie.value).index;
    feedback.textContent = `${Number(guess) === first ? '预测正确' : '预测有偏差'}。两种算法都让原位 ${tie.first + 1} 先于原位 ${tie.second + 1}。`;
  }

  function showKnapsackExercise(frame) {
    const item = frame.items[frame.index + 1];
    if (!item) {
      showExercise('finished', '动态规划已完成。切换观察容量可核对最后一件物品，再到上一帧预测。', []);
      return;
    }
    showExercise(`${frame.index}/${capacity}`, `下一件是物品 ${item.index + 1}（重量 ${item.weight}、价值 ${item.value}）。容量 ${capacity} 应怎么选？`, Object.entries(strategies));
    if (guess === undefined) return;
    const { choice, keep, take } = knapsackCell(frame.row, item, capacity);
    feedback.textContent = `${guess === choice ? '预测正确' : '预测有偏差'}。不取 ${keep}，取用 ${take ?? '会超重'}。`
      + (choice === 'tie' ? '两种价值相同，轨迹保留上一行的选法。' : `选择${strategies[choice]}。点击下一步核对新的一行。`);
  }

  answers.addEventListener('click', event => {
    const button = event.target.closest('[data-trace-guess]');
    if (!button) return;
    guess = button.dataset.traceGuess;
    for (const choice of answers.children) choice.setAttribute('aria-pressed', String(choice === button));
    rerender();
  }, options);
  capacitySelect?.addEventListener('change', () => {
    capacity = Number(capacitySelect.value);
    rerender();
  }, options);

  return {
    inspectedCapacity: () => capacity,
    render(input, frames) {
      if (input !== priorInput) {
        const initial = priorInput === undefined;
        priorInput = input;
        exerciseKey = '';
        if (mode === 'sort') tie = firstStableTie(input.values);
        else {
          if (!initial || capacity === undefined) capacity = input.capacity;
          capacitySelect.innerHTML = Array.from({ length: input.capacity + 1 }, (_, index) => `<option value="${index}">${index}</option>`).join('');
          capacitySelect.value = capacity;
        }
      }
      if (mode === 'sort') {
        if (tie) showExercise('stable', `两个 ${tie.value} 排序后，哪个应该在前面？`,
          [tie.first, tie.second].map(index => [index, `原位置 ${index + 1}`]));
        else showExercise('distinct', '这组数没有重复值。输入两个相同的数，就能检查稳定性。', []);
        showStableResult(frames);
      } else showKnapsackExercise(frames[1]);
      comparison.innerHTML = summary(mode, frames);
      frames.forEach((frame, index) => {
        const board = boards[index];
        const animate = mode === 'sort' && !motion.matches && !root.ownerDocument.body.classList.contains('reduce-motion');
        const before = animate ? positionTiles(board) : null;
        const scrolled = board.querySelector('.trace-table')?.scrollLeft ?? 0;
        const picture = mode === 'sort' ? sortScene(frame, tie) : knapsackScene(frame, capacity);
        board.innerHTML = picture + '<p class="trace-explanation">' + esc(frame.message) + '</p>' + metrics(frame)
          + (frame.result ? '<p class="trace-result">' + esc(frame.result) + '</p>' : '');
        if (animate) for (const tile of board.querySelectorAll('[data-trace-original]')) {
          const previous = before.get(tile.dataset.traceOriginal);
          if (!previous || !tile.offsetWidth) continue;
          const now = tile.getBoundingClientRect();
          const x = previous.left - now.left, y = previous.top - now.top;
          if (Math.abs(x) > 3 || Math.abs(y) > 3) tile.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 310, easing: 'ease-out' });
        }
        const table = board.querySelector('.trace-table');
        if (table) table.scrollLeft = scrolled;
        keepCapacityVisible(board);
      });
    },
    revealCapacity() { keepCapacityVisible(boards[1]); },
  };
}
