import { button, esc, icon, learnHref, link, missing, view } from '../core/context.js';
import { teachingFrame, teachingNavigation, stepNumber } from '../components/teaching-layout.js';
import { walkthroughs } from '../content/walkthroughs.js';

export function walkthroughPage(subject = 'math', caseId) {
  if (!Object.hasOwn(walkthroughs, subject)) return missing();
  const cases = walkthroughs[subject];
  const selected = caseId ? cases.find(item => item.id === caseId) : cases[0];
  if (!selected) return missing();

  const current = view.walkthrough?.[selected.id] || { option: selected.options[0].id, step: 0 };
  const steps = selected.build(current.option);
  const step = steps[current.step];
  const options = selected.options.map(({ id, label }) =>
    '<label for="walkthrough-' + id + '"><input type="radio" name="walkthrough-condition" id="walkthrough-'
    + id + '" value="' + id + '"' + (id === current.option ? ' checked' : '')
    + '><span>' + esc(label) + '</span></label>').join('');
  const timeline = steps.map((item, index) =>
    '<li>' + button('walkthrough-step',
      '<span>' + stepNumber(index) + '</span><strong>' + esc(item.title) + '</strong>',
      'walkthrough-step', 'id="walkthrough-step-' + index + '" data-value="' + index + '"'
      + (index === current.step ? ' aria-current="step"' : '')) + '</li>').join('');
  const navigation = teachingNavigation({
    label: '推演案例', route: 'walkthrough', subject, stages: cases, selected,
    stageLabel: item => item.title,
  });
  const content = `<section class="teaching-content walkthrough-content" data-walkthrough="${selected.id}" data-subject="${subject}" aria-labelledby="walkthrough-title">
    <h2 id="walkthrough-title" tabindex="-1">${esc(selected.title)}</h2>
    <p class="teaching-scenario">${esc(selected.intro)}</p>
    <fieldset class="walkthrough-conditions"><legend>输入条件</legend><div>${options}</div></fieldset>
    <nav aria-label="推演步骤"><ol class="walkthrough-timeline">${timeline}</ol></nav>
    <div class="walkthrough-result" aria-live="polite">
      <section><h3>当前推演</h3><p>${esc(step.explanation)}</p><p class="walkthrough-expression">${esc(step.expression)}</p></section>
      <section><h3>这一步的结果</h3><output>${esc(step.result)}</output></section>
    </div>
    <div class="walkthrough-controls">
      ${button('walkthrough-step', '上一步', 'button teaching-outline', 'id="walkthrough-previous" data-value="' + (current.step - 1) + '"' + (current.step === 0 ? ' disabled' : ''))}
      ${button('walkthrough-step', '下一步 ' + icon('arrow'), 'button teaching-primary', 'id="walkthrough-next" data-value="' + (current.step + 1) + '"' + (current.step === steps.length - 1 ? ' disabled' : ''))}
    </div>
    <section class="teaching-section teaching-handoff"><h3>使用条件</h3><p>${esc(selected.boundary)}</p>
      <nav aria-label="推演相关入口">${link(learnHref(selected.courseId, selected.chapterId), '学习相关章节 ' + icon('arrow'))}
      ${link('#/routes/' + subject, '查看课程路线 ' + icon('arrow'))}</nav>
    </section>
  </section>`;
  return teachingFrame({
    subject, route: 'walkthrough', heading: '分步推演', subtitle: '改变条件，看清每一步怎么算。',
    illustration: 'walkthrough-' + subject + '.jpg', navigation, content,
  });
}

function activeCase() {
  const data = document.querySelector('[data-walkthrough]')?.dataset;
  return data && walkthroughs[data.subject]?.find(item => item.id === data.walkthrough);
}

function setCaseState(id, value) {
  view.walkthrough ||= {};
  view.walkthrough[id] = value;
}

export function handleWalkthroughChange(event, render) {
  if (event.target.name !== 'walkthrough-condition') return false;
  const item = activeCase();
  if (item?.options.some(option => option.id === event.target.value)) {
    setCaseState(item.id, { option: event.target.value, step: 0 });
    render();
  }
  return true;
}

export function handleWalkthroughAction(action, element, render) {
  if (action !== 'walkthrough-step') return false;
  const item = activeCase();
  if (!item) return true;
  const option = view.walkthrough?.[item.id]?.option || item.options[0].id;
  const step = Number(element.dataset.value);
  if (Number.isInteger(step) && step >= 0 && step < item.build(option).length) {
    setCaseState(item.id, { option, step });
    render();
    const control = document.getElementById(element.id);
    const target = control && !control.disabled ? control : document.getElementById('walkthrough-step-' + step);
    target?.focus({ preventScroll: true });
  }
  return true;
}
