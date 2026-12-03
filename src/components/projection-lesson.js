import { projectionLessonModel } from '../labs/projection-lesson.js';
import { esc, icon } from './ui.js';

const { a, b, moved, near, far, focal, overlap, checkChoices } = projectionLessonModel();
const stages = ['模型坐标', '相机坐标', '像平面坐标'];
const progress = { frame: 0, highest: 0, prediction: null, check: null };
let playback;

const tuple = values => '(' + values.join(', ') + ')';
const reading = [
  '观察同一模型坐标中的两个点。示例中模型原点与世界原点重合。',
  '相机位于 (0, 0, −2)，轴向不变。A 和 B 的深度分别为 4 和 8，均在裁剪范围内。',
  '两点的投影都在 (1, 0.5)。它们沿同一条观察射线，但深度仍需保留，用于判断遮挡。',
];

function axesDiagram(key, points, revealed) {
  const plane = key === 'plane';
  const center = [42, 103];
  const scale = values => plane
    ? [center[0] + values[0] * 63, center[1] - values[1] * 83]
    : [center[0] + values[0] * 23 + values[2] * 4, center[1] - values[1] * 21 - values[2] * 3];
  const [p, q] = points.map(scale);
  const x = plane ? 'u' : 'x', y = plane ? 'v' : 'y';
  const rays = key === 'camera' ? '<path class="projection-ray" d="M42 103L' + q.join(' ') + '"/>' : '';
  const grid = plane ? '<path class="projection-grid" d="M15 28H166V128H15ZM15 61H166M15 103H166M42 28V128M105 28V128"/>' : '';
  const zAxis = plane ? '' : '<path class="projection-axis" d="M42 103L99 61l-8 1m8-1 -3 7"/><text x="101" y="59">z</text>';
  const dots = plane
    ? '<circle class="projection-dot-a" cx="' + p[0] + '" cy="' + p[1] + '" r="5"/><text x="' + (p[0] + 8) + '" y="' + (p[1] - 7) + '">A / B</text>'
    : [[p, 'A'], [q, 'B']].map(([[xPos, yPos], label]) => '<circle class="projection-dot-' + label.toLowerCase()
      + '" cx="' + xPos + '" cy="' + yPos + '" r="5"/><text x="' + (xPos + 8) + '" y="' + (yPos - 7) + '">' + label + '</text>').join('');
  return '<svg viewBox="0 0 190 140" aria-hidden="true">' + grid
    + '<path class="projection-axis" d="M42 132V24m-4 6 4-6 4 6M15 103H166m-6-4 6 4-6 4"/>'
    + '<text x="171" y="108">' + x + '</text><text x="48" y="28">' + y + '</text>' + zAxis
    + '<g data-projection-reveal' + (revealed ? '' : ' hidden') + '>' + rays + dots + '</g></svg>';
}

function frameLabel(index) {
  if (index > progress.highest) return '推演后显示坐标';
  const key = ['model', 'camera', 'plane'][index];
  return 'A (' + a[key].join(',') + ') · B (' + b[key].join(',') + ')';
}

export function projectionLesson() {
  const frames = ['model', 'camera', 'plane'].map((key, index) =>
    '<figure class="projection-frame' + (index === progress.frame ? ' is-active' : '') + '" data-projection-frame="' + index + '">'
    + '<figcaption><strong>' + stages[index] + '</strong></figcaption>' + axesDiagram(key, [a[key], b[key]], index <= progress.highest)
    + '<p data-projection-reading>' + esc(frameLabel(index)) + '</p></figure>').join('');
  return '<section class="projection-lesson" aria-labelledby="lesson-projection">'
    + '<h2 id="lesson-projection" tabindex="-1">先预测，再推演</h2>'
    + '<p>固定焦距 f = ' + focal + '、裁剪深度 [' + near + ', ' + far + ']。A 和 B 距离相机不同，它们的投影会重合吗？</p>'
    + '<div class="projection-prediction" role="group" aria-label="预测投影是否重合">'
    + [true, false].map((value, index) => '<button type="button" data-projection-predict="' + index + '" aria-pressed="'
      + (progress.prediction === value) + '">' + (value ? '会重合' : '不会重合') + '</button>').join('') + '</div>'
    + '<div class="projection-frames">' + frames + '</div>'
    + '<div class="projection-playback" role="group" aria-label="透视投影推演控制">'
    + '<button type="button" data-projection-move="-1"' + (progress.frame === 0 ? ' disabled' : '') + '>‹ 上一帧</button>'
    + '<button type="button" class="projection-play" data-projection-play aria-pressed="false">' + icon('play') + '播放</button>'
    + '<button type="button" data-projection-move="1"' + (progress.frame === stages.length - 1 ? ' disabled' : '') + '>下一帧 ›</button>'
    + '</div><p class="projection-observation" data-projection-status role="status">' + esc(statusText()) + '</p></section>';
}

export function projectionCheck() {
  return '<details class="projection-check" id="lesson-projection-check"><summary>换个深度，独立核对</summary>'
    + '<fieldset><legend>把 A 沿相机的 z 轴移到 ' + tuple(moved.camera) + '，像平面坐标是多少？</legend>'
    + '<div class="projection-check-choices">' + checkChoices.map((choice, index) => '<label><input type="radio" name="projection-check" value="' + index
      + '"' + (progress.check === index ? ' checked' : '') + '>' + esc(tuple(choice)) + '</label>').join('') + '</div>'
    + '<button type="button" data-projection-check>核对投影坐标</button></fieldset>'
    + '<p data-projection-check-result role="status">' + esc(progress.check === null ? '' : checkText(progress.check)) + '</p></details>';
}

function statusText() {
  const context = '第 ' + (progress.frame + 1) + ' 帧 / 共 ' + stages.length + ' 帧。';
  const prediction = progress.prediction;
  const result = progress.highest === stages.length - 1 && prediction !== null
    ? prediction === overlap ? '预测正确。' : '实际投影重合。' : '';
  return context + result + reading[progress.frame];
}

function checkText(index) {
  if (index === 1) return '核对正确。新深度为 8，u = 2 × 2 / 8 = 0.5，v = 2 × 1 / 8 = 0.25。';
  if (index === 0) return '这是原来深度为 4 时的投影。把分母改为 8，再算一次。';
  return '这是 A 的相机横向坐标。像平面位置还要把两项都乘以 f / Z。';
}

function feedbackText() {
  if (progress.check === 1) return '已独立算出 A 移动后的投影位置。接下来可在完整实验里改变焦距。';
  if (progress.highest === stages.length - 1) return '已观察到重合的投影。试着改变 A 的深度，独立核对一次。';
  return '推进到像平面一帧，再用新的深度核对计算。';
}

export function projectionFeedback() {
  return '<section class="lesson-projection-feedback"><h3>' + icon('check') + ' 学习反馈</h3><p data-projection-summary>'
    + esc(feedbackText()) + '</p></section>';
}

function updateFeedback(root) {
  const target = root.closest('.lesson-page')?.querySelector('[data-projection-summary]');
  if (target) target.textContent = feedbackText();
}

function refresh(root) {
  for (const [index, card] of [...root.querySelectorAll('[data-projection-frame]')].entries()) {
    card.classList.toggle('is-active', progress.frame === index);
    card.querySelector('[data-projection-reveal]').toggleAttribute('hidden', index > progress.highest);
    card.querySelector('[data-projection-reading]').textContent = frameLabel(index);
  }
  const previous = root.querySelector('[data-projection-move="-1"]');
  const next = root.querySelector('[data-projection-move="1"]');
  previous.disabled = progress.frame === 0;
  next.disabled = progress.frame === stages.length - 1;
  root.querySelector('[data-projection-status]').textContent = statusText();
  updateFeedback(root);
}

function travel(root, frame) {
  progress.frame = frame;
  progress.highest = Math.max(progress.highest, frame);
  refresh(root);
}

export function pauseProjectionPlayback() {
  if (!playback) return;
  const { timer, root, button, document } = playback;
  clearInterval(timer);
  document.removeEventListener('visibilitychange', pauseIfHidden);
  button.setAttribute('aria-pressed', 'false');
  button.innerHTML = icon('play') + '播放';
  root.classList.remove('is-playing');
  playback = undefined;
}

function pauseIfHidden() {
  if (playback?.document.hidden) pauseProjectionPlayback();
}

export function handleProjectionLessonInteraction(event) {
  const control = event.target.closest('[data-projection-predict],[data-projection-move],[data-projection-play],[data-projection-check]');
  if (!control) return false;
  const root = control.closest('[data-projection-lesson]');
  const { projectionPredict, projectionMove } = control.dataset;
  if (projectionPredict !== undefined) {
    progress.prediction = projectionPredict === '0';
    for (const button of root.querySelectorAll('[data-projection-predict]')) {
      button.setAttribute('aria-pressed', button === control ? 'true' : 'false');
    }
    refresh(root);
  } else if (projectionMove !== undefined) {
    pauseProjectionPlayback();
    const next = progress.frame + Number(projectionMove);
    if (next >= 0 && next < stages.length) travel(root, next);
    if (control.disabled) root.querySelector('[data-projection-play]').focus({ preventScroll: true });
  } else if (Object.hasOwn(control.dataset, 'projectionPlay')) {
    if (playback) {
      pauseProjectionPlayback();
      return true;
    }
    const document = root.ownerDocument;
    const reduce = document.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reduce-motion');
    const next = progress.frame === stages.length - 1 ? 0 : progress.frame + 1;
    if (reduce) {
      travel(root, next);
      return true;
    }
    if (document.hidden) return true;
    if (next === 0) travel(root, 0);
    control.setAttribute('aria-pressed', 'true');
    control.textContent = '暂停';
    root.classList.add('is-playing');
    document.addEventListener('visibilitychange', pauseIfHidden);
    playback = { root, button: control, document, timer: setInterval(() => {
      if (!root.isConnected || document.hidden || document.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reduce-motion')) {
        pauseProjectionPlayback();
        return;
      }
      travel(root, progress.frame + 1);
      if (progress.frame === stages.length - 1) pauseProjectionPlayback();
    }, 2300) };
  } else {
    const checked = root.querySelector('input[name="projection-check"]:checked');
    const result = root.querySelector('[data-projection-check-result]');
    if (!checked) {
      result.textContent = '先选择一个像平面坐标，再核对。';
      root.querySelector('input[name="projection-check"]').focus();
      return true;
    }
    progress.check = Number(checked.value);
    result.textContent = checkText(progress.check);
    updateFeedback(root);
    root.dispatchEvent(new CustomEvent('shiji-result', { detail: { correct: progress.check === 1 }, bubbles: true }));
  }
  return true;
}
