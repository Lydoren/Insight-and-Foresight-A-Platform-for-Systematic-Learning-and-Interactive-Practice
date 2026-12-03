import { button, courseBy, downloadText, esc, icon, learnHref, link, missing, notify, saveState, state, view } from '../core/context.js';
import { stepNumber, teachingFrame } from '../components/teaching-layout.js';
import { specialties } from '../content/specialties.js';

const languages = {
  python: { label: 'Python', extension: 'py' },
  javascript: { label: 'JavaScript', extension: 'js' },
  cpp: { label: 'C++', extension: 'cpp' },
};

const href = (subject, id) => '#/specialty/' + subject + '/' + id;
const keyFor = (subject, id) => subject + '/' + id;
const recordFor = key => state.specialty?.[key] || { completed: false, answers: {} };

function sessionFor(key) {
  view.specialty ||= {};
  return view.specialty[key] ||= { question: 0, drafts: {} };
}

function outline(subject, stages, selected) {
  const groups = stages.map((stage, index) => {
    const active = stage.lessons.includes(selected);
    const entries = stage.lessons.map(item => {
      const done = recordFor(keyFor(subject, item.id)).completed;
      return '<li><a href="' + href(subject, item.id) + '"' + (item === selected ? ' aria-current="page"' : '')
        + '><span>' + esc(item.title) + '</span>' + (done ? '<span class="specialty-done">' + icon('check')
          + '<span class="sr-only">已完成</span></span>' : '') + '</a></li>';
    }).join('');
    return '<li class="specialty-stage' + (active ? ' is-current' : '') + '"><a class="specialty-stage-title" href="'
      + href(subject, active ? selected.id : stage.lessons[0].id) + '"><span aria-hidden="true">'
      + stepNumber(index) + '</span><strong>' + esc(stage.title) + '</strong></a><ol>' + entries + '</ol></li>';
  }).join('');
  return '<nav class="specialty-outline" aria-label="学习顺序"><h2>学习顺序</h2><ol>' + groups + '</ol></nav>';
}

function codeSection(lesson) {
  if (!lesson.code) return '';
  const language = view.specialtyLanguage || 'python';
  const tabs = Object.entries(languages).map(([id, item]) => button('specialty-language', esc(item.label),
    'specialty-language', 'id="specialty-language-' + id + '" data-value="' + id + '" aria-pressed="' + (id === language) + '"')).join('');
  return '<section class="specialty-code" aria-labelledby="specialty-code-title"><div class="specialty-inline">'
    + '<h3 id="specialty-code-title">代码示例</h3>'
    + button('specialty-download', '下载 ' + esc(languages[language].label) + ' ' + icon('download'), 'teaching-text-button')
    + '</div><div class="specialty-languages" role="group" aria-label="代码语言">' + tabs + '</div>'
    + '<pre tabindex="0" aria-label="' + esc(languages[language].label) + ' 代码"><code>'
    + esc(lesson.code[language]) + '</code></pre><p class="specialty-expected"><strong>预期输出</strong> <code>'
    + esc(lesson.code.expected) + '</code></p></section>';
}

function foundation(stage, outcome) {
  const links = stage.foundation.map(courseBy).filter(Boolean).map(course => link(learnHref(course.id), esc(course.title)));
  return '<section class="teaching-section teaching-handoff"><h3>先修与衔接</h3><p>' + esc(stage.bridge)
    + '</p><nav aria-label="建议先修">' + links.join('') + '</nav>'
    + (outcome ? '<h3 class="specialty-outcome">系列学习成果</h3><p>' + esc(outcome) + '</p>' : '') + '</section>';
}

function lessonSection({ subject, lesson, stage, number, previous, next, outcome, record }) {
  const steps = lesson.steps.map(item => '<li>' + esc(item) + '</li>').join('');
  const { input, process, result } = lesson.example;
  return '<article class="teaching-content specialty-reading" aria-labelledby="specialty-lesson-title">'
    + '<p class="specialty-lesson-index">第 ' + number + ' 节 · ' + esc(stage.title) + '</p>'
    + '<h2 id="specialty-lesson-title" tabindex="-1">' + esc(lesson.title) + '</h2>'
    + '<p class="specialty-intro">' + esc(lesson.intro) + '</p>'
    + (subject==='cs'&&lesson.id==='knapsack' ? link('#/algorithm-workbench/knapsack','逐步对照背包算法 '+icon('arrow'),'button secondary') : '')
    + button('specialty-go-practice', '做本节练习 ' + icon('arrow'), 'button teaching-outline specialty-practice-jump')
    + '<section class="teaching-section specialty-steps"><h3>解题步骤</h3><ol>' + steps + '</ol></section>'
    + '<section class="specialty-example"><h3>带入例题</h3><p>' + esc(input) + '</p><p>'
    + esc(process) + '</p><p class="specialty-example-result"><strong>结果</strong> ' + esc(result) + '</p></section>'
    + codeSection(lesson)
    + '<section class="teaching-section"><h3>适用条件</h3><p>' + esc(lesson.boundary) + '</p></section>'
    + foundation(stage, next ? null : outcome)
    + '<div class="specialty-lesson-actions">'
    + button('specialty-complete', record.completed ? '已完成学习 ' + icon('check') : '标记为已完成',
      'button teaching-primary', 'aria-pressed="' + record.completed + '"')
    + '<nav aria-label="切换课程">'
    + (previous ? link(href(subject, previous.id), '上一节') : '')
    + (next ? link(href(subject, next.id), '下一节 ' + icon('arrow')) : '')
    + '</nav></div></article>';
}

function feedback(question, choice) {
  if (!Number.isInteger(choice)) return '';
  const correct = choice === question.answer;
  return '<p class="specialty-verdict" data-correct="' + correct + '">'
    + (correct ? '回答正确' : '本题需要复习') + '</p><p><strong>参考答案 ' + String.fromCharCode(65 + question.answer)
    + '.</strong> ' + esc(question.options[question.answer]) + '</p><p>' + esc(question.explanation) + '</p>';
}

function codingChallenge(challenge) {
  if (!challenge) return '';
  const samples = challenge.checks.map(({ input, output }) => '<li><p><strong>输入</strong> <code>' + esc(input)
    + '</code></p><p><strong>预期输出</strong> <code>' + esc(output) + '</code></p></li>').join('');
  return '<details class="specialty-challenge"><summary>编程练习</summary><p>' + esc(challenge.prompt)
    + '</p><p>在本地运行代码，用以下样例自查。</p><ol>' + samples + '</ol></details>';
}

function practiceSection(lesson, session, record) {
  const question = lesson.questions[session.question];
  const checked = record.answers[question.id];
  const draft = session.drafts[question.id];
  const choices = question.options.map((option, index) =>
    '<label class="specialty-option"><input type="radio" name="specialty-answer" value="' + index + '"'
    + ((draft ?? checked) === index ? ' checked' : '') + '><span>' + String.fromCharCode(65 + index) + '. '
    + esc(option) + '</span></label>').join('');
  return '<section class="specialty-practice" id="specialty-practice" aria-labelledby="specialty-practice-title">'
    + '<div class="specialty-inline"><h2 id="specialty-practice-title" tabindex="-1">专项练习</h2>'
    + '<span>第 ' + (session.question + 1) + ' / ' + lesson.questions.length + ' 题</span></div>'
    + '<form id="specialty-form"><fieldset><legend id="specialty-question" tabindex="-1">'
    + esc(question.prompt) + '</legend>' + choices + '</fieldset>'
    + '<button type="submit" class="button teaching-primary">核对答案</button></form>'
    + '<div id="specialty-feedback" tabindex="-1" role="status">'
    + (draft === undefined ? feedback(question, checked) : '') + '</div><nav class="specialty-practice-nav" aria-label="切换练习">'
    + button('specialty-question', '上一题', 'teaching-text-button', 'data-value="-1"' + (session.question === 0 ? ' disabled' : ''))
    + button('specialty-question', '下一题 ' + icon('arrow'), 'teaching-text-button', 'data-value="1"'
      + (session.question === lesson.questions.length - 1 ? ' disabled' : '')) + '</nav>' + codingChallenge(lesson.challenge) + '</section>';
}

export function specialtyPage(subject = 'cs', lessonId) {
  if (!Object.hasOwn(specialties, subject)) return missing();
  const track = specialties[subject];
  const lessons = track.stages.flatMap(stage => stage.lessons);
  const lesson = lessonId ? lessons.find(item => item.id === lessonId) : lessons[0];
  if (!lesson) return missing();
  const stage = track.stages.find(item => item.lessons.includes(lesson));
  const index = lessons.indexOf(lesson);
  const key = keyFor(subject, lesson.id);
  const record = recordFor(key);
  const done = lessons.filter(item => recordFor(keyFor(subject, item.id)).completed).length;
  const content = '<div class="specialty-body" data-specialty="' + key + '">'
    + lessonSection({ subject, lesson, stage, number: index + 1, previous: lessons[index - 1], next: lessons[index + 1], outcome: track.outcome, record })
    + practiceSection(lesson, sessionFor(key), record) + '</div>';
  return teachingFrame({
    subject, route: 'specialty', heading: track.title, subtitle: track.subtitle,
    detail: '<p class="specialty-progress">已完成 ' + done + ' / ' + lessons.length + ' 节</p>',
    illustration: 'specialty-' + subject + '.jpg',
    navigation: outline(subject, track.stages, lesson),
    content,
  });
}

function activeLesson() {
  const key = document.querySelector('[data-specialty]')?.dataset.specialty;
  if (!key) return null;
  const [subject, id] = key.split('/');
  const lesson = specialties[subject]?.stages.flatMap(stage => stage.lessons).find(item => item.id === id);
  return lesson ? { key, lesson, session: sessionFor(key) } : null;
}

function saveRecord(key, record) {
  state.specialty ||= {};
  state.specialty[key] = record;
  if (!saveState(state)) notify('本次记录无法保存，刷新后可能丢失。');
}

export function handleSpecialtyChange(event) {
  if (event.target.name !== 'specialty-answer') return false;
  const active = activeLesson();
  if (!active) return true;
  const question = active.lesson.questions[active.session.question];
  active.session.drafts[question.id] = Number(event.target.value);
  const status = document.getElementById('specialty-feedback');
  if (status?.textContent.trim()) status.textContent = '答案已修改，请重新核对。';
  return true;
}

export function handleSpecialtySubmit(event, render) {
  if (event.target.id !== 'specialty-form') return false;
  event.preventDefault();
  const active = activeLesson();
  if (!active) return true;
  const { key, lesson, session } = active;
  const question = lesson.questions[session.question];
  const choice = Number(event.target.querySelector('input:checked')?.value);
  if (!Number.isInteger(choice) || choice < 0 || choice >= question.options.length) {
    document.getElementById('specialty-feedback').textContent = '请先选择一个答案。';
    event.target.querySelector('input')?.focus();
    return true;
  }
  const record = recordFor(key);
  saveRecord(key, { ...record, answers: { ...record.answers, [question.id]: choice } });
  delete session.drafts[question.id];
  render();
  document.getElementById('specialty-feedback')?.focus();
  return true;
}

export function handleSpecialtyAction(action, element, render) {
  if (!action.startsWith('specialty-')) return false;
  const active = activeLesson();
  if (!active) return true;
  const { key, lesson, session } = active;
  if (action === 'specialty-language' && lesson.code && Object.hasOwn(languages, element.dataset.value)) {
    view.specialtyLanguage = element.dataset.value;
    render();
  } else if (action === 'specialty-download' && lesson.code) {
    const id = view.specialtyLanguage || 'python';
    if (!downloadText(lesson.id + '.' + languages[id].extension, lesson.code[id])) notify('下载未完成，请重试。');
  } else if (action === 'specialty-complete') {
    const record = recordFor(key);
    saveRecord(key, { ...record, completed: !record.completed });
    render();
  } else if (action === 'specialty-question') {
    const next = session.question + Number(element.dataset.value);
    if (Number.isInteger(next) && next >= 0 && next < lesson.questions.length) {
      session.question = next;
      render();
      document.getElementById('specialty-question')?.focus();
    }
  } else if (action === 'specialty-go-practice') {
    document.getElementById('specialty-practice-title')?.focus();
  }
  return true;
}
