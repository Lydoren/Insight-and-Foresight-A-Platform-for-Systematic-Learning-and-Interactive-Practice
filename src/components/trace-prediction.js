import { checkTraceDecision, traceDecision } from '../tools/trace-decisions.js';
import { esc } from './ui.js';

export function predictionBox() {
  return `<section class="trace-exercise trace-predict" aria-label="预测下一步">
    <img alt="" width="82" height="66" src="assets/discovery-ponder.webp" decoding="async">
    <div><strong data-predict-strategy></strong><p data-trace-question></p></div>
    <div class="trace-answer-options" data-trace-answers role="group" aria-label="选择预测"></div>
    <p class="trace-feedback" role="status" data-trace-feedback></p>
    <button type="button" data-predict-go hidden>验证下一步</button>
  </section>`;
}

export function mountPrediction(root, names, options, getPlayer) {
  const box = root.querySelector('.trace-predict');
  const answers = box.querySelector('[data-trace-answers]');
  const feedback = box.querySelector('[data-trace-feedback]');
  const advance = box.querySelector('[data-predict-go]');
  let question;
  answers.addEventListener('click', event => {
    const pick = event.target.closest('[data-prediction]');
    if (!pick) return;
    getPlayer().pause();
    const result = checkTraceDecision(question, pick.dataset.prediction);
    if (!result) return;
    for (const button of answers.children) {
      button.setAttribute('aria-pressed', String(button === pick));
      button.classList.toggle('is-answer', button.dataset.prediction === result.answer);
    }
    feedback.textContent = result.feedback;
    advance.hidden = false;
  }, options);
  advance.addEventListener('click', () => {
    getPlayer().next();
    (answers.firstElementChild ?? root.querySelector('[data-playback="reset"]')).focus({ preventScroll: true });
  }, options);

  return (pair, step) => {
    const side = Number(root.dataset.traceSide);
    question = traceDecision(pair[side], step);
    const finished = pair.every(frames => step >= frames.length - 1);
    box.querySelector('[data-predict-strategy]').textContent = question
      ? names[side] + ' · 预测下一步' : finished ? '两种方法都已完成' : names[side] + '已完成';
    box.querySelector('[data-trace-question]').textContent = question?.prompt
      ?? (finished ? '比较两边的结果和操作次数，再换一组输入试试。' : '切换到' + names[1 - side] + '，继续预测。');
    answers.innerHTML = question?.options.map(({ id, label }) =>
      `<button type="button" data-prediction="${esc(id)}" aria-pressed="false">${esc(label)}</button>`
    ).join('') ?? '';
    feedback.textContent = '';
    advance.hidden = true;
  };
}
