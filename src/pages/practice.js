import {
  courses, questions, icon, esc, link, state, view, courseBy, nodeBy,
  learnHref, button, subjectList, getSubject,
} from '../core/context.js';
import { courseArt } from '../components/course-art.js';
import { questionFigure } from '../components/question-figure.js';
import { specialties } from '../content/specialties.js';

const modes = [['all', '专项练习'], ['test', '阶段检测'], ['wrong', '错题复习']];
const pad = (number) => String(number).padStart(2, '0');

// Review uses the queue captured when entering wrong-answer mode. Answering a
// question correctly must not remove it and shift the next question's index.
export function questionList() {
  const terms = String(view.practiceSearch || '').normalize('NFKC').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return questions.filter((question) => {
    const matchesTopic = view.practiceConcept
      ? question.concept === view.practiceConcept
      : question.subject === view.practiceSubject && (!view.practiceCourse || question.courseId === view.practiceCourse);
    const statusMatches = !view.practiceStatus || view.practiceStatus === 'all' || (view.practiceFilterIds || []).includes(question.id);
    const text = [question.title, question.prompt, courseBy(question.courseId)?.title || ''].join(' ').normalize('NFKC').toLocaleLowerCase();
    return matchesTopic && statusMatches && terms.every(term => text.includes(term))
      && (view.practiceMode !== 'wrong' || (view.reviewIds || []).includes(question.id));
  });
}

function filterBar(list) {
  return '<div class="pv-filter-bar"><div role="group" aria-label="按作答记录筛选">'
    + [['all','全部题目'],['unanswered','未作答'],['correct','已答对'],['review','待复习']].map(([id,label])=>button('practice-status',label,
      'pv-status-filter'+((view.practiceStatus||'all')===id?' active':''),'data-value="'+id+'" aria-pressed="'+((view.practiceStatus||'all')===id)+'"')).join('')
    + '</div><span class="pv-match-count">'+list.length+' 道题目</span><label class="pv-search">'+icon('search')
    + '<span class="sr-only">搜索练习题目</span><input id="practice-search" type="search" placeholder="搜索题目或课程…" value="'+esc(view.practiceSearch||'')+'"></label></div>';
}

export function currentQuestion() {
  const list = questionList();
  view.question = Math.min(Math.max(0, view.question), Math.max(0, list.length - 1));
  return list[view.question];
}

export function resetQuestion() {
  view.question = 0;
  view.choice = null;
  view.checked = false;
  view.hints = 0;
}

function subjectTabs(subject) {
  return '<nav class="pv-subject-tabs" aria-label="练习学科">' + subjectList.map((item) => {
    const count = questions.filter((question) => question.subject === item.id).length;
    return button('practice-subject', icon(item.visual.icon) + '<span>' + esc(item.title)
      + '</span><small>' + count + '</small>', 'pv-subject-tab' + (subject === item.id ? ' active' : ''),
    'data-value="' + esc(item.id) + '" aria-pressed="' + (subject === item.id) + '"');
  }).join('') + '</nav>';
}

function modeTabs() {
  return '<div class="pv-mode-tabs" role="group" aria-label="练习方式">' + modes.map(([id, label]) =>
    button('practice-mode', label, 'pv-mode-tab' + (view.practiceMode === id ? ' active' : ''),
      'data-value="' + id + '" aria-pressed="' + (view.practiceMode === id) + '"')).join('') + '</div>';
}

function directory(subject, selectedConcept) {
  if (view.practiceConcept) {
    return '<aside class="pv-directory pv-concept-directory" aria-label="当前练习概念">'
      + '<div class="pv-panel-heading">' + icon('target') + '<h2>当前概念</h2></div>'
      + '<h3>' + esc(selectedConcept?.label || '所选概念') + '</h3><p>'
      + esc(selectedConcept?.description || '当前仅展示这个概念对应的题目。') + '</p>'
      + link('#/practice/' + subject, '回到学科练习 ' + icon('arrow'), 'pv-back-link') + '</aside>';
  }
  const eligible = questions.filter((question) => question.subject === subject
    && (view.practiceMode !== 'wrong' || (view.reviewIds || []).includes(question.id)));
  const items = courses.filter((course) => course.subject === subject);
  return '<aside class="pv-directory" aria-label="课程分类"><div class="pv-panel-heading">'
    + icon('book') + '<h2>课程分类</h2><small>' + items.length + ' 门</small></div>'
    + '<div class="pv-course-list">'
    + button('practice-course', '<span class="pv-all-icon">' + icon('graph') + '</span><span>全部知识</span><small>'
      + eligible.length + '</small>', 'pv-course-button' + (!view.practiceCourse ? ' active' : ''),
    'data-value="" aria-pressed="' + !view.practiceCourse + '"')
    + items.map((course) => button('practice-course', '<span class="pv-course-icon" aria-hidden="true">'
      + courseArt(course.id) + '</span><span>' + esc(course.title) + '</span><small>'
      + eligible.filter((question) => question.courseId === course.id).length + '</small>',
    'pv-course-button' + (course.id === view.practiceCourse ? ' active' : ''),
    'data-value="' + esc(course.id) + '" aria-pressed="' + (course.id === view.practiceCourse) + '"')).join('')
    + '</div></aside>';
}

function choices(question) {
  return '<div class="pv-choices" role="group" aria-label="选择一个答案">' + question.choices.map((choice, index) => {
    const selected = view.choice === index;
    const correct = view.checked && index === question.answer;
    const incorrect = view.checked && selected && !correct;
    return '<button type="button" class="pv-choice choice' + (selected ? ' selected' : '')
      + (correct ? ' correct' : '') + (incorrect ? ' incorrect' : '')
      + '" data-action="answer-choice" data-value="' + index + '" aria-pressed="' + selected + '"'
      + (view.checked ? ' disabled' : '') + '><span class="pv-choice-letter">' + String.fromCharCode(65 + index)
      + '</span><span class="pv-choice-text">' + esc(choice) + '</span>'
      + (correct ? '<span class="pv-choice-state">' + icon('check') + '<span>正确答案</span></span>'
        : incorrect ? '<span class="pv-choice-state">' + icon('close') + '<span>你的选择</span></span>'
          : '<span class="pv-choice-indicator" aria-hidden="true"></span>') + '</button>';
  }).join('') + '</div>';
}

function paper(question, list) {
  if (!question) {
    return '<article class="pv-paper pv-empty"><span class="pv-empty-icon">' + icon('check') + '</span><h2>'
      + (view.practiceMode === 'wrong' ? '当前没有待复习错题' : '这一分类还没有练习')
      + '</h2><p>可以清空搜索、选择“全部题目”，或切换课程继续练习。</p>'
      + button('practice-status','查看全部题目','pv-check-button','data-value="all"') + '</article>';
  }
  const saved = state.answers[question.id];
  const course = courseBy(question.courseId);
  const hintCount = question.hints.length;
  const shownHints = Math.min(view.hints, hintCount);
  const figure=questionFigure(question);
  return '<article class="pv-paper practice-question" aria-labelledby="pv-question-title" data-question="' + esc(question.id) + '">'
    + '<div class="pv-paper-meta"><span class="pv-paper-position"><strong>' + pad(view.question + 1)
    + '</strong><span> / ' + pad(list.length) + '</span></span><span class="pv-question-type">单选'
    + (course?.level ? ' · ' + esc(course.level) : '') + '</span></div>'
    + '<p class="pv-course-name">' + esc(course?.title || '') + '</p>'
    + '<h2 id="pv-question-title">' + esc(question.title) + '</h2>'
    + '<p class="pv-prompt">' + esc(question.prompt) + '</p>' + '<div class="pv-response-body'+(figure?' illustrated':'')+'">'+figure
    + choices(question)+'</div>'
    + '<div class="pv-paper-actions">'
    + button('check-answer', (view.checked ? icon('check') + '已检查' : '检查答案 ' + icon('arrow')),
      'pv-check-button', view.checked ? 'disabled' : '')
    + (view.practiceMode !== 'test' && hintCount ? button('hint', icon('help')
      + (shownHints >= hintCount ? '提示已展开' : '分步提示'), 'pv-hint-button', shownHints >= hintCount ? 'disabled' : '') : '')
    + button('previous-question', '上一题', 'pv-previous-button', view.question === 0 ? 'disabled' : '')
    + button('next-question', (view.question === list.length - 1 ? '回到本组第一题' : '下一题') + icon('arrow'), 'pv-next-button')
    + '</div>'
    + (shownHints && view.practiceMode !== 'test' ? '<section class="pv-hints" aria-label="分步提示"><h3>'
      + icon('help') + '分步提示 <small>' + shownHints + ' / ' + hintCount + '</small></h3><ol>'
      + question.hints.slice(0, shownHints).map((hint) => '<li>' + esc(hint) + '</li>').join('') + '</ol></section>' : '')
    + (view.checked ? '<section class="pv-feedback feedback' + (view.choice !== question.answer ? ' incorrect' : '')
      + '" role="status"><h3>' + icon(view.choice === question.answer ? 'check' : 'help')
      + (view.choice === question.answer ? '回答正确' : '再检查一下你的思路')
      + '</h3><ol class="pv-reasoning">' + (question.reasoning || question.explanation.split('。').filter(Boolean))
        .map(step => '<li>' + esc(step) + '</li>').join('') + '</ol>'
      + link(learnHref(question.courseId, question.chapterId), '回到本节检查推理 ' + icon('arrow'), 'pv-feedback-link') + '</section>' : '')
    + '<p class="pv-record-note">' + (saved && !view.checked ? '上次记录：' + (saved.correct ? '回答正确' : '需要复习')
      : view.checked ? '本次答案已记录。理解解析后，可以继续下一题。' : '先独立作答，再查看解析。') + '</p></article>';
}

function support(question, list, selectedConcept) {
  const position = question ? view.question + 1 : 0;
  const answered = list.filter(item => state.answers[item.id]);
  const correctCount = answered.filter(item => state.answers[item.id].correct).length;
  const concept = question ? nodeBy(question.concept) : selectedConcept;
  const course = question ? courseBy(question.courseId) : null;
  const chapter = course?.chapters.find((item) => item.id === question.chapterId);
  return '<aside class="pv-support" aria-label="练习辅助信息"><section class="pv-support-card pv-position-card">'
    + '<div class="pv-panel-heading">' + icon('file') + '<h2>题目位置</h2><small>' + pad(position) + ' / ' + pad(list.length) + '</small></div>'
    + '<div class="pv-position-track" role="progressbar" aria-label="题目位置" aria-valuemin="0" aria-valuemax="'
    + Math.max(1, list.length) + '" aria-valuenow="' + position + '"><span style="width:'
    + (list.length ? position / list.length * 100 : 0) + '%"></span></div>'
    + '<div class="pv-score-summary"><span><strong>' + answered.length + '</strong>已答</span><span><strong>'
    + correctCount + '</strong>答对</span><span><strong>' + (answered.length - correctCount) + '</strong>待复习</span></div>'
    + (list.length ? '<div class="pv-answer-grid" role="group" aria-label="题目答题卡">' + list.map((item, index) =>
      button('practice-jump', index + 1, 'pv-answer-number' + (index === view.question ? ' current' : '')
      + (state.answers[item.id] ? state.answers[item.id].correct ? ' done' : ' review' : ''),
      'data-value="' + index + '" aria-label="第 ' + (index + 1) + ' 题：' + esc(item.title)
      + (state.answers[item.id] ? state.answers[item.id].correct ? '，已答对' : '，待复习' : '，未作答') + '"'
      + (index === view.question ? ' aria-current="true"' : ''))).join('') + '</div><p class="pv-grid-legend">点击题号切换 · ● 已答对 · ○ 待复习</p>' : '')
    + '</section><section class="pv-support-card pv-knowledge-card"><div class="pv-panel-heading">'
    + icon('book') + '<h2>知识提示</h2></div>'
    + (concept ? '<h3>' + esc(concept.label) + '</h3><p>' + esc(view.practiceMode === 'test' && !view.checked ? '先独立完成这道题。检查答案后可查看知识解释。' : concept.description) + '</p>'
      : '<p>答题后可以查看完整解析，并回到课程复习。</p>')
    + '</section>'
    + (question ? '<section class="pv-support-card pv-related-card"><div class="pv-panel-heading">'
      + icon('route') + '<h2>相关学习</h2></div>'
      + link(learnHref(question.courseId, question.chapterId), '<span><small>返回课程</small><strong>'
        + esc(chapter?.title || course?.title || '查看相关课程') + '</strong></span>' + icon('arrow'), 'pv-related-link')
      + link('#/map/node/' + question.concept, '<span><small>知识图谱</small><strong>'
        + esc(concept?.label || '查看相关知识') + '</strong></span>' + icon('arrow'), 'pv-related-link') + '</section>' : '')
    + '</aside>';
}

export function practice() {
  const list = questionList();
  const question = currentQuestion();
  const selectedConcept = view.practiceConcept ? nodeBy(view.practiceConcept) : null;
  const subject = selectedConcept?.subject || view.practiceSubject;
  const specialty = specialties[subject];
  const visual = getSubject(subject)?.visual || getSubject('math').visual;
  const mode = modes.find(([id]) => id === view.practiceMode)?.[1] || '专项练习';
  return '<div class="page practice-v4 subject-' + esc(subject) + '" style="--learning-accent:' + visual.accent
    + ';--learning-soft:' + visual.soft + ';--practice-accent:' + visual.accent + ';--practice-soft:' + visual.soft + '">'
    + '<header class="practice-tactile-hero"><div><h1>练习中心</h1><p>' + esc(getSubject(subject)?.title || '专项练习') + ' · ' + esc(mode) + '</p>' + (specialty ? link('#/specialty/' + subject, (subject === 'cs' ? '算法练习' : esc(specialty.title) + '练习') + ' ' + icon('arrow'), 'text-link') : '') + '</div><img src="assets/practice-' + esc(subject) + '-tactile.png" alt="" width="1536" height="1024"></header>'
    + '<div class="pv-toolbar">' + subjectTabs(subject) + modeTabs() + '</div>'
    + filterBar(list)
    + '<div class="pv-layout">' + directory(subject, selectedConcept) + paper(question, list)
    + support(question, list, selectedConcept) + '</div></div>';
}
