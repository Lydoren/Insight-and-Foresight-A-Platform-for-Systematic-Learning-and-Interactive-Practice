import { esc, icon } from './ui.js';
import { handleProjectionLessonInteraction, pauseProjectionPlayback } from './projection-lesson.js';

// Reading-session state only. This never marks a lesson or an exercise complete.
const progress = new Map();
let playback;
const prompts = {
  math: '先写出预计的结果，以及成立所需的条件。',
  cs: '先推测执行结果或状态变化，并说明依据。',
  physics: '先预测读数或变化方向，写清单位与假设。',
  data: '先写出可能的结论，以及需要核查的数据条件。',
};
function remember(key, value) {
  progress.delete(key);
  progress.set(key, value);
  if (progress.size > 100) progress.delete(progress.keys().next().value);
}

export function workedSteps(key, steps, { subject, predict = false, figure = '' } = {}) {
  if (!steps.length) return '';
  const saved = progress.get(key) || { step: 0, started: !predict, prediction: '', reflection: '', reviewed: false, reachedEnd: false };
  const selected = Math.min(saved.step, steps.length - 1);
  const started = !predict || saved.started;
  const reachedEnd = saved.reachedEnd || (started && steps.length === 1);
  const id = 'worked-' + encodeURIComponent(key);
  const hidden = condition => condition ? ' hidden' : '';
  const stepButtons = steps.length > 1 ? '<div class="worked-timeline" role="group" aria-label="推导步骤">'
    + steps.map((_, index) => '<button type="button" data-worked-seek="' + index + '" aria-label="查看第 '
      + (index + 1) + ' 步" aria-controls="' + id + '-steps"' + (index === selected ? ' aria-current="step"' : '') + '>'
      + (index + 1) + '</button>').join('') + '</div>' : '';
  return '<div class="worked-sequence' + (predict ? ' worked-predict' : '') + '" data-worked-key="' + esc(key) + '" data-step="' + selected + '" data-worked-predict="' + predict + '">'
    + (predict ? '<section class="worked-prediction" data-worked-intro' + hidden(started) + '><label for="' + id + '-prediction"><strong>先作判断</strong><span>'
      + esc(prompts[subject] || '先写出你的判断和依据，再核对推导。') + '</span></label><textarea id="' + id + '-prediction" data-worked-prediction rows="2" maxlength="1200" placeholder="我的判断是……因为……">'
      + esc(saved.prediction) + '</textarea><div class="worked-start-actions"><button type="button" data-worked-action="start" class="primary">记录预测，开始推演 ' + icon('arrow')
      + '</button><button type="button" data-worked-action="skip" class="text-link">直接看推导</button></div></section>' : '')
    + '<div data-worked-stage' + hidden(!started) + '>'
    + (predict ? '<div class="worked-prediction-recall"><details data-worked-recall' + hidden(!saved.prediction) + '><summary>回看我的预测</summary><p data-worked-original>' + esc(saved.prediction) + '</p></details>'
      + '<button type="button" data-worked-action="restart" class="text-link">重新预测</button></div>' : '')
    + stepButtons + '<ol class="worked-step-list" id="' + id + '-steps" aria-live="polite" aria-atomic="true">' + steps.map((step, index) => '<li' + (index === selected ? ' class="is-current" aria-current="step"' : '') + '>'
      + '<span class="worked-step-index" aria-hidden="true">' + (index + 1) + '</span><p>' + esc(step) + '</p></li>').join('')
    + '</ol><div class="worked-step-controls">'
    + '<button type="button" data-worked-move="-1"' + (selected === 0 ? ' disabled' : '') + '>上一步</button>'
    + '<output aria-live="off">' + (selected + 1) + ' / ' + steps.length + '</output>'
    + '<button type="button" data-worked-move="1"' + (selected === steps.length - 1 ? ' disabled' : '') + '>下一步 ' + icon('arrow') + '</button>'
    + (steps.length > 1 ? '<button type="button" data-worked-play><span>' + (selected === steps.length - 1 ? '重播推导' : '播放推导') + '</span></button>' : '')
    + '<details data-worked-full' + hidden(predict && !reachedEnd) + '><summary>查看完整推导</summary><ol>' + steps.map(step => '<li>' + esc(step) + '</li>').join('') + '</ol></details>'
    + '</div>'
    + (steps.length > 1 ? '<div class="worked-play-progress" aria-hidden="true"><i></i></div>' : '')
    + (predict ? '<section class="worked-reflection" data-worked-reflection-panel' + hidden(!reachedEnd) + '>' + figure
      + '<label for="' + id + '-reflection"><strong>对照自己的判断</strong><span>哪一步验证或改变了你的预测？记录随本次浏览保留。</span></label><textarea id="' + id + '-reflection" data-worked-reflection rows="2" maxlength="1600" placeholder="对照后，我发现……">'
      + esc(saved.reflection) + '</textarea><button type="button" data-worked-action="reflect" class="secondary">保存本次对照</button></section>' : '')
    + '</div>' + (predict ? '<p class="worked-feedback" role="status">' + (saved.reviewed ? '本次对照已记录。' : '') + '</p>' : '')
    + '</div>';
}

function syncSequence(sequence, saved) {
  const items = [...sequence.querySelectorAll('.worked-step-list > li')];
  sequence.dataset.step = saved.step;
  for (const [i, item] of items.entries()) {
    item.classList.toggle('is-current', i === saved.step);
    if (i === saved.step) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  }
  for (const button of sequence.querySelectorAll('[data-worked-seek]')) {
    if (Number(button.dataset.workedSeek) === saved.step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
  sequence.querySelector('output').textContent = (saved.step + 1) + ' / ' + items.length;
  sequence.querySelector('[data-worked-move="-1"]').disabled = saved.step === 0;
  sequence.querySelector('[data-worked-move="1"]').disabled = saved.step === items.length - 1;
  showPlaybackState(sequence);
  sequence.querySelector('[data-worked-stage]').hidden = !saved.started;
  const intro = sequence.querySelector('[data-worked-intro]');
  if (!intro) return;
  intro.hidden = saved.started;
  sequence.querySelector('[data-worked-recall]').hidden = !saved.prediction;
  sequence.querySelector('[data-worked-original]').textContent = saved.prediction;
  sequence.querySelector('[data-worked-full]').hidden = !saved.reachedEnd;
  sequence.querySelector('[data-worked-reflection-panel]').hidden = !saved.reachedEnd;
}

function showPlaybackState(sequence) {
  const playLabel = sequence.querySelector('[data-worked-play] > span');
  if (!playLabel) return;
  const playing = playback?.sequence === sequence;
  const last = sequence.querySelector('[data-worked-move="1"]').disabled;
  playLabel.textContent = playing ? '暂停推导' : last ? '重播推导' : '播放推导';
}

export function pauseWorkedPlayback() {
  pauseProjectionPlayback();
  pauseExamplePlayback();
}

function pauseExamplePlayback() {
  if (!playback) return;
  const { sequence, timer, doc } = playback;
  playback = undefined;
  clearTimeout(timer);
  doc.removeEventListener('visibilitychange', pauseWhenHidden);
  sequence.classList.remove('is-playing');
  sequence.style.removeProperty('--worked-read-time');
  showPlaybackState(sequence);
}

function pauseWhenHidden() {
  if (playback?.doc.hidden) pauseWorkedPlayback();
}

function goToStep(sequence, index, last) {
  const key = sequence.dataset.workedKey;
  const saved = { started: true, prediction: '', reflection: '', reviewed: false, ...progress.get(key), step: index };
  saved.reachedEnd = saved.reachedEnd || index === last;
  remember(key, saved);
  syncSequence(sequence, saved);
}

function scheduleWorkedAdvance() {
  const run = playback;
  const { sequence, items } = run;
  const index = Number(sequence.dataset.step);
  const content = items[index].querySelector('p').textContent;
  // Allow more reading time for longer authored steps while keeping the controls responsive.
  const duration = Math.max(2600, 1800 + Array.from(content).length * 80);
  sequence.style.setProperty('--worked-read-time', duration + 'ms');
  const bar = sequence.querySelector('.worked-play-progress');
  const fill = bar.firstElementChild;
  fill.replaceWith(fill.cloneNode());
  run.timer = setTimeout(() => {
    if (playback !== run) return;
    if (!sequence.isConnected || run.doc.hidden || !sequence.getClientRects().length) {
      pauseWorkedPlayback();
      return;
    }
    goToStep(sequence, index + 1, items.length - 1);
    if (index + 1 === items.length - 1) pauseWorkedPlayback();
    else scheduleWorkedAdvance();
  }, duration);
}

export function handleLessonInteraction(event) {
  if (handleProjectionLessonInteraction(event)) {
    pauseExamplePlayback();
    return true;
  }
  const zoom = event.target.closest('[data-lesson-plot]');
  if (zoom) {
    const section = zoom.closest('.lesson-demonstration');
    const expanded = section.classList.toggle('is-plot-expanded');
    zoom.setAttribute('aria-pressed', String(expanded));
    zoom.textContent = expanded ? '恢复全图' : '放大实验图';
    if (!expanded) section.querySelector('.advanced-visual').scrollLeft = 0;
    return true;
  }
  const jump = event.target.closest('[data-lesson-jump]');
  if (jump) {
    const target = document.getElementById(jump.dataset.lessonJump);
    target?.scrollIntoView({ block: 'start', behavior: 'instant' });
    target?.focus({ preventScroll: true });
    for (const control of jump.closest('.lesson-jumps')?.querySelectorAll('[data-lesson-jump]') || []) {
      if (control === jump) control.setAttribute('aria-current', 'location');
      else control.removeAttribute('aria-current');
    }
    return true;
  }
  const action = event.target.closest('[data-worked-action]');
  if (action) {
    pauseWorkedPlayback();
    const sequence = action.closest('[data-worked-key]');
    const key = sequence.dataset.workedKey;
    const saved = { step: 0, started: false, prediction: '', reflection: '', reviewed: false, reachedEnd: false, ...progress.get(key) };
    const feedback = sequence.querySelector('.worked-feedback');
    const prediction = sequence.querySelector('[data-worked-prediction]');
    const reflection = sequence.querySelector('[data-worked-reflection]');
    const type = action.dataset.workedAction;
    if (type === 'start' && !prediction.value.trim()) {
      feedback.textContent = '先写下一个判断，或选择“直接看推导”。';
      prediction.focus();
      return true;
    }
    if (type === 'start' || type === 'skip') {
      saved.prediction = type === 'start' ? prediction.value.trim() : '';
      saved.started = true;
      saved.step = 0;
      saved.reachedEnd = sequence.querySelectorAll('.worked-step-list > li').length === 1;
      feedback.textContent = type === 'start' ? '预测已记录。逐步核对你的依据。' : '';
    } else if (type === 'restart') {
      Object.assign(saved, { started: false, step: 0, reachedEnd: false, reviewed: false });
      saved.reflection = reflection.value;
      prediction.value = saved.prediction;
      feedback.textContent = '';
    } else if (type === 'reflect') {
      if (!reflection.value.trim()) {
        feedback.textContent = '写下验证或改变判断的那一步，再保存对照。';
        reflection.focus();
        return true;
      }
      saved.reflection = reflection.value.trim();
      saved.reviewed = true;
      feedback.textContent = '本次对照已记录。可把重要发现补充到课程笔记。';
    } else return false;
    remember(key, saved);
    syncSequence(sequence, saved);
    if (type === 'restart') prediction.focus({ preventScroll: true });
    if (type === 'start' || type === 'skip') {
      const next = sequence.querySelector('[data-worked-move="1"]');
      (next.disabled ? reflection : next).focus({ preventScroll: true });
    }
    return true;
  }
  const control = event.target.closest('[data-worked-move],[data-worked-seek],[data-worked-play]');
  if (!control) return false;
  const sequence = control.closest('[data-worked-key]');
  const items = [...sequence.querySelectorAll('.worked-step-list > li')];
  if (Object.hasOwn(control.dataset, 'workedPlay')) {
    const wasPlaying = playback?.sequence === sequence;
    pauseWorkedPlayback();
    if (wasPlaying || items.length < 2 || sequence.ownerDocument.hidden) return true;
    playback = { sequence, items, doc: sequence.ownerDocument };
    if (Number(sequence.dataset.step) === items.length - 1) goToStep(sequence, 0, items.length - 1);
    sequence.classList.add('is-playing');
    showPlaybackState(sequence);
    playback.doc.addEventListener('visibilitychange', pauseWhenHidden);
    scheduleWorkedAdvance();
    return true;
  }
  pauseWorkedPlayback();
  const index = Object.hasOwn(control.dataset, 'workedSeek')
    ? Number(control.dataset.workedSeek) : Number(sequence.dataset.step) + Number(control.dataset.workedMove);
  if (index < 0 || index >= items.length) return true;
  goToStep(sequence, index, items.length - 1);
  const previous = sequence.querySelector('[data-worked-move="-1"]');
  const next = sequence.querySelector('[data-worked-move="1"]');
  if (control.disabled) (control === next ? previous : next).focus({ preventScroll: true });
  return true;
}
