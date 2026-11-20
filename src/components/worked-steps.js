import { esc, icon } from './ui.js';

// Keyed by chapter and exercise so a content refresh keeps the current step.
const progress = new Map();

export function workedSteps(key, steps) {
  if (!steps.length) return '';
  const selected = Math.min(progress.get(key) ?? 0, steps.length - 1);
  return '<div class="worked-sequence" data-worked-key="' + esc(key) + '" data-step="' + selected + '">'
    + '<ol class="worked-step-list">' + steps.map((step, index) => '<li' + (index === selected ? ' class="is-current"' : '') + '>'
      + '<span class="worked-step-index" aria-hidden="true">' + (index + 1) + '</span><p>' + esc(step) + '</p></li>').join('')
    + '</ol><div class="worked-step-controls">'
    + '<button type="button" data-worked-move="-1"' + (selected === 0 ? ' disabled' : '') + '>上一步</button>'
    + '<output aria-live="polite">' + (selected + 1) + ' / ' + steps.length + '</output>'
    + '<button type="button" data-worked-move="1"' + (selected === steps.length - 1 ? ' disabled' : '') + '>下一步 ' + icon('arrow') + '</button>'
    + '<details><summary>查看完整推导</summary><ol>' + steps.map(step => '<li>' + esc(step) + '</li>').join('') + '</ol></details>'
    + '</div></div>';
}

export function handleLessonInteraction(event) {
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
    return true;
  }
  const control = event.target.closest('[data-worked-move]');
  if (!control) return false;
  const sequence = control.closest('[data-worked-key]');
  const items = [...sequence.querySelectorAll('.worked-step-list > li')];
  const index = Number(sequence.dataset.step) + Number(control.dataset.workedMove);
  if (index < 0 || index >= items.length) return true;
  sequence.dataset.step = index;
  progress.set(sequence.dataset.workedKey, index);
  for (const [i, item] of items.entries()) item.classList.toggle('is-current', i === index);
  sequence.querySelector('output').textContent = (index + 1) + ' / ' + items.length;
  const previous = sequence.querySelector('[data-worked-move="-1"]');
  const next = sequence.querySelector('[data-worked-move="1"]');
  previous.disabled = index === 0;
  next.disabled = index === items.length - 1;
  if (control.disabled) (control === next ? previous : next).focus({ preventScroll: true });
  return true;
}
