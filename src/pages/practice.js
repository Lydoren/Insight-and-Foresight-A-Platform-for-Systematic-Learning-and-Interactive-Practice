import { courses, questions, icon, esc, link, state, view, courseBy, nodeBy,
  learnHref, button, subjectList, getSubject, persist, notify } from '../core/context.js';
import { learningSystems, coursePosition } from '../content/course-system.js';
import { questionFigure } from '../components/question-figure.js';
import { specialties } from '../content/specialties.js';
import { assessmentLimit, assessmentResults, createAssessment, chooseAssessmentAnswer } from '../tools/practice-session.js';
import { trackRepairWrong } from '../tools/repair.js';

const modes = [['all', '章节练习'], ['test', '阶段检测'], ['wrong', '错题复习']];
const statuses = [['all', '全部题目'], ['unanswered', '未作答'], ['correct', '已答对'], ['review', '待复习']];
const questionsById = new Map(questions.map(question => [question.id, question]));
const searchText = value => String(value || '').normalize('NFKC').toLocaleLowerCase();
const searchIndex = new Map(questions.map(question => [question.id, searchText(
  [question.title, question.prompt, courseBy(question.courseId)?.title].join(' '),
)]));

function stageFor(subject, stageId) {
  return learningSystems[subject]?.stages.find(stage => stage.id === stageId);
}

function scopeQuestions() {
  const { practiceSubject, practiceConcept, practiceCourse, practiceChapter, practiceStage } = view;
  const stage = stageFor(practiceSubject, practiceStage);
  const terms = searchText(view.practiceSearch).trim().split(/\s+/).filter(Boolean);
  const statuses = view.practiceStatus !== 'all' && view.practiceStatus
    ? new Set(view.practiceFilterIds || []) : null;
  const wrong = view.practiceMode === 'wrong' ? new Set(view.reviewIds || []) : null;
  return questions.filter(question =>
    (practiceConcept ? question.concept === practiceConcept : question.subject === practiceSubject)
    && (!practiceCourse || question.courseId === practiceCourse)
    && (!practiceChapter || question.chapterId === practiceChapter)
    && (!stage || stage.courseIds.includes(question.courseId))
    && (!statuses || statuses.has(question.id))
    && (!wrong || wrong.has(question.id))
    && terms.every(term => searchIndex.get(question.id).includes(term)));
}

export function questionList() {
  if (view.practiceMode === 'test' && view.practiceTest) {
    return view.practiceTest.ids.map(id => questionsById.get(id)).filter(Boolean);
  }
  return scopeQuestions();
}

export function currentQuestion(list = questionList()) {
  view.question = Math.min(Math.max(0, view.question ?? 0), Math.max(0, list.length - 1));
  return list[view.question];
}

export function resetQuestion() {
  view.question = 0;
}

function resetScope() {
  view.practiceStatus = 'all';
  view.practiceFilterIds = null;
  view.practiceSearch = '';
  resetQuestion();
}

export function syncPracticeRoute(a, b) {
  const concept = a === 'concept' ? nodeBy(b) : null;
  const question = a === 'question' ? questionsById.get(b) : null;
  const course = a === 'course' ? courseBy(b) : null;
  view.practiceSubject = concept?.subject || question?.subject || course?.subject || getSubject(a)?.id || view.practiceSubject || 'math';
  view.practiceMode = 'all';
  view.practiceConcept = concept?.id || null;
  view.practiceCourse = question?.courseId || course?.id || null;
  view.practiceChapter = null;
  view.practiceStage = null;
  view.reviewIds = null;
  view.practiceAttempts = {};
  view.practiceTest = null;
  resetScope();
  if (question) {
    view.practiceStage = coursePosition(question.courseId)?.stage.id || null;
    view.question = Math.max(0, questionList().findIndex(item => item.id === question.id));
  }
}

export function setPracticeSearch(value) {
  view.practiceSearch = value;
  resetQuestion();
}

const matchesStatus = (question, id) => {
  const prior = state.answers[question.id];
  return id === 'unanswered' ? !prior : id === 'correct' ? prior?.correct === true : prior?.correct === false;
};

function setQuestion(index, list) {
  if (!Number.isInteger(index) || index < 0 || index >= list.length) return;
  resetQuestion();
  view.question = index;
}

function focusQuestion() {
  const heading = globalThis.document?.getElementById('pw-question-title');
  heading?.focus();
}

function recordAnswers(items) {
  const at = new Date().toISOString();
  for (const { question, choice } of items) {
    const correct = choice === question.answer;
    state.answers[question.id] = { choice, correct, at };
    if (!correct) {
      state.repairRecords ||= {};
      state.repairRecords[question.id] = trackRepairWrong(state.repairRecords[question.id], question, choice, at);
    }
  }
  persist();
}

const emptyAttempt = { choice: null, checked: false, hints: 0 };
function currentAttempt(question) {
  return view.practiceAttempts?.[question.id] || emptyAttempt;
}

function updateAttempt(question, changes) {
  view.practiceAttempts ||= {};
  view.practiceAttempts[question.id] = { ...currentAttempt(question), ...changes };
}

function repairLink(question, label, className) {
  return link('#/repair/' + question.id, label + ' <span class="sr-only">' + esc(question.title)
    + '</span>' + icon('arrow'), className);
}

export function handlePracticeAction(action, element, render) {
  const { value } = element.dataset;
  if (action === 'practice-mode') {
    if (!modes.some(([id]) => id === value) || view.practiceMode === value) return true;
    if (view.practiceMode === 'test' && view.practiceTest) view.practiceTest.index = view.question;
    view.practiceMode = value;
    view.practiceAttempts = {};
    if (value === 'wrong') view.reviewIds = questions.filter(item => state.answers[item.id]?.correct === false).map(item => item.id);
    resetScope();
    if (value === 'test') {
      const assessment = view.practiceTest;
      if (assessment) {
        Object.assign(view, assessment.scope);
        view.question = assessment.index;
      } else {
        view.practiceChapter = null;
      }
    }
    render();
    return true;
  }

  if (action === 'practice-status') {
    if (!statuses.some(([id]) => id === value)) return true;
    view.practiceStatus = value;
    view.practiceFilterIds = value === 'all' ? null : questions.filter(item => matchesStatus(item, value)).map(item => item.id);
    if (value === 'all') view.practiceSearch = '';
    resetQuestion();
    render();
    return true;
  }
  if (action === 'practice-chapter') {
    view.practiceCourse = element.dataset.course;
    view.practiceChapter = value || null;
    resetScope();
    render();
    focusQuestion();
    return true;
  }
  if (action === 'practice-test-start' || action === 'practice-test-restart') {
    const { practiceStage, practiceCourse, practiceChapter, practiceConcept } = view;
    view.practiceTest = { ...createAssessment(scopeQuestions()), index: 0,
      scope: { practiceStage, practiceCourse, practiceChapter, practiceConcept } };
    resetQuestion();
    render();
    focusQuestion();
    return true;
  }
  if (action === 'practice-test-summary') {
    if (!view.practiceTest?.submitted) return true;
    view.practiceTest.showResult = true;
    render();
    globalThis.document?.getElementById('pw-result-title')?.focus();
    return true;
  }
  const interactions = ['practice-jump', 'previous-question', 'next-question', 'answer-choice', 'check-answer',
    'hint', 'practice-bookmark', 'practice-test-submit', 'practice-redo'];
  if (!interactions.includes(action)) return false;
  const list = questionList();
  const question = currentQuestion(list);
  if (!question) return true;
  const assessment = view.practiceMode === 'test' ? view.practiceTest : null;
  if (action === 'practice-jump' || action === 'previous-question' || action === 'next-question') {
    if (assessment) assessment.showResult = false;
    setQuestion(action === 'practice-jump' ? Number(value) : view.question + (action === 'next-question' ? 1 : -1), list);
    render();
    focusQuestion();
    return true;
  }
  if (action === 'practice-redo' && !assessment) {
    delete view.practiceAttempts?.[question.id];
    render();
    focusQuestion();
    return true;
  }
  if (action === 'practice-bookmark') {
    const key = question.courseId + '/' + question.chapterId;
    state.bookmarks = state.bookmarks.includes(key) ? state.bookmarks.filter(item => item !== key) : [...state.bookmarks, key];
    persist();
  }
  if (action === 'answer-choice') {
    const choice = Number(value);
    if (assessment) {
      chooseAssessmentAnswer(assessment, question, choice);
    } else if (!currentAttempt(question).checked && Number.isInteger(choice) && choice >= 0 && choice < question.choices.length) {
      updateAttempt(question, { choice });
    }
  }
  if (action === 'check-answer' && !assessment && !currentAttempt(question).checked) {
    const { choice } = currentAttempt(question);
    if (!Number.isInteger(choice)) {
      notify('请先选择一个答案');
      return true;
    }
    updateAttempt(question, { checked: true });
    recordAnswers([{ question, choice }]);
  }
  if (action === 'hint' && !assessment && !currentAttempt(question).checked) {
    updateAttempt(question, { hints: Math.min(currentAttempt(question).hints + 1, question.hints.length) });
  }
  if (action === 'practice-test-submit' && assessment && !assessment.submitted) {
    const results = assessmentResults(assessment, questionsById);
    if (results.answered < results.total) {
      setQuestion(results.items.findIndex(item => !item.answered), list);
      render();
      focusQuestion();
      notify('还有 ' + (results.total - results.answered) + ' 道题未作答');
      return true;
    }
    assessment.submitted = true;
    assessment.showResult = true;
    recordAnswers(results.items);
    render();
    globalThis.document?.getElementById('pw-result-title')?.focus();
    return true;
  }
  render();
  if (action === 'check-answer') globalThis.document?.getElementById('pw-feedback-title')?.focus();
  return true;
}

export function handlePracticeChange(event, render) {
  const { id, value } = event.target;
  if (id === 'practice-jump') return handlePracticeAction('practice-jump', { dataset: { value } }, render);
  if (id !== 'practice-stage' && id !== 'practice-course') return false;
  if (view.practiceMode === 'test' && view.practiceTest) return true;
  view.practiceConcept = null;
  view.practiceChapter = null;
  if (id === 'practice-stage') {
    view.practiceStage = value || null;
    view.practiceCourse = null;
  } else {
    view.practiceCourse = value || null;
  }
  resetScope();
  render();
  return true;
}

function top(subject) {

  const specialty = specialties[subject];
  return '<header class="pw-hero"><div><h1>练习中心</h1></div>'
    + '<img src="assets/practice-' + esc(subject) + '-tactile.' + (subject==='cs'||subject==='data'?'webp':'png') + '" alt="" width="1536" height="1024"></header>'
    + '<div class="pw-toolbar"><nav class="pw-subjects" aria-label="练习学科">'
    + subjectList.map(item => '<a href="#/practice/' + item.id + '"'
      + (item.id === subject ? ' aria-current="page"' : '') + '>' + esc(item.title) + '</a>').join('')
    + '</nav><div class="pw-mode-row"><div class="pw-modes" role="group" aria-label="练习方式">'
    + modes.map(([id, label]) => button('practice-mode', id === 'test' && view.practiceMode !== 'test' && view.practiceTest && !view.practiceTest.submitted ? '继续检测' : label, 'pw-tab', 'data-value="' + id
      + '" aria-pressed="' + (view.practiceMode === id) + '"')).join('')
    + '</div>' + (specialty ? link('#/specialty/' + subject,
      (subject === 'cs' ? '算法练习' : esc(specialty.title) + '练习') + ' ' + icon('arrow'), 'pw-specialty') : '')
    + '</div></div>';
}

function select(id, label, options, value, disabled) {
  return '<label class="pw-select" for="' + id + '"><span>' + label + '</span><select id="' + id
    + '"' + (disabled ? ' disabled' : '') + '>' + options.map(([key, text]) => '<option value="' + esc(key)
      + '"' + (key === value ? ' selected' : '') + '>' + esc(text) + '</option>').join('') + '</select></label>';
}

function chapterControls(question, course) {
  if (!course) return '';
  const selected = view.practiceChapter || question?.chapterId;
  return '<details class="pw-chapter-picker" open><summary>课程章节</summary><div class="pw-chapters" role="group" aria-label="课程章节">'
    + button('practice-chapter', '全课程练习', 'pw-chapter',
      'data-course="' + course.id + '" data-value="" aria-pressed="' + !view.practiceChapter + '"')
    + course.chapters.map((chapter, index) => button('practice-chapter',
      '<span aria-hidden="true">' + String(index + 1).padStart(2, '0') + '</span>' + esc(chapter.title),
      'pw-chapter' + (selected === chapter.id ? ' is-current' : ''),
      'data-course="' + course.id + '" data-value="' + chapter.id + '" aria-pressed="' + (view.practiceChapter === chapter.id) + '"'
      + (selected === chapter.id ? ' aria-current="location"' : ''))).join('')
    + '</div></details>';
}

function directory(subject, question) {
  const assessment = view.practiceMode === 'test' ? view.practiceTest : null;
  const stage = stageFor(subject, view.practiceStage);
  const subjectCourses = courses.filter(course => course.subject === subject && (!stage || stage.courseIds.includes(course.id)));
  const chapterCourse = courseBy(view.practiceCourse || question?.courseId);
  const concept = nodeBy(view.practiceConcept);
  const scope = '<div class="pw-selectors">'
    + select('practice-stage', '学习阶段', [['', '全部阶段'], ...(learningSystems[subject]?.stages || []).map(item => [item.id, item.title])],
      view.practiceStage || '', assessment)
    + select('practice-course', '课程', [['', '全部课程'], ...subjectCourses.map(item => [item.id, item.title])],
      view.practiceCourse || '', assessment) + '</div>';
  return '<aside class="pv-directory pw-directory" aria-label="练习范围">'
    + (concept ? '<section class="pw-concept"><h2>' + esc(concept.label) + '</h2>'
      + link('#/practice/' + subject, '查看本学科练习 ' + icon('arrow')) + '</section>' : scope)
    + (view.practiceMode === 'test' || concept ? '' : chapterControls(question, chapterCourse))
    + (assessment ? assessmentNavigator(assessment) : '') + '</aside>';
}

function assessmentNavigator(assessment) {
  return '<div class="pw-chapters pw-test-nav"><h2>答题卡</h2><div role="group" aria-label="切换检测题目">'
    + assessment.ids.map((id, index) => {
      const answered = Number.isInteger(assessment.choices[id]);
      const current = index === view.question && !assessment.showResult;
      return button('practice-jump', index + 1, 'pw-number' + (answered ? ' answered' : ''),
        'data-value="' + index + '" aria-label="第 ' + (index + 1) + ' 题，' + (answered ? '已选答案' : '未作答') + '"'
        + (current ? ' aria-current="step"' : ''));
    }).join('') + '</div></div>';
}

function scopeFilters(list) {
  return '<div class="pw-filters"><label class="pw-search" for="practice-search">' + icon('search')
    + '<span class="sr-only">搜索题目</span><input id="practice-search" type="search" placeholder="搜索题目" value="'
    + esc(view.practiceSearch || '') + '"></label><div role="group" aria-label="作答记录">'
    + statuses.map(([id, label]) => button('practice-status', label, 'pw-status',
      'data-value="' + id + '" aria-pressed="' + ((view.practiceStatus || 'all') === id) + '"')).join('')
    + '</div>' + (list.length ? '<label class="pw-jump" for="practice-jump"><span class="sr-only">跳到题目</span>'
      + '<select id="practice-jump"><option value="" selected disabled hidden>跳到题目</option>'
      + list.map((question, index) => '<option value="' + index + '">' + (index + 1) + ' ' + esc(question.title) + '</option>').join('')
      + '</select></label>' : '') + '</div>';
}

function choiceMarkup(question, choice, checked) {
  return '<div class="pw-choices" role="group" aria-label="选择一个答案">' + question.choices.map((answer, index) => {
    const selected = choice === index;
    const correct = checked && index === question.answer;
    const invalid = checked && selected && !correct;
    const name = 'pw-choice' + (selected ? ' selected' : '') + (correct ? ' right' : '') + (invalid ? ' incorrect' : '');
    return button('answer-choice', '<span class="pw-letter">' + String.fromCharCode(65 + index) + '</span>'
      + '<span>' + esc(answer) + '</span>'
      + (correct || invalid ? '<strong>' + (correct ? '正确答案' : '你的答案') + '</strong>' : ''),
    name, 'data-value="' + index + '" aria-pressed="' + selected + '"' + (checked ? ' disabled' : ''));
  }).join('') + '</div>';
}

function feedback(question, choice, usedHints) {
  const course = courseBy(question.courseId);
  const chapter = course?.chapters.find(item => item.id === question.chapterId);
  const steps = question.reasoning?.filter(step => step.trim()) || [];
  const review = question.hints.slice(0, usedHints);
  const correct = choice === question.answer;
  return '<section class="pw-feedback' + (correct ? '' : ' needs-review') + '">'
    + '<h3 id="pw-feedback-title" tabindex="-1">解析 · ' + (correct ? '回答正确' : '待复习') + '</h3>'
    + (steps.length > 1 ? '<ol>' + steps.map(step => '<li>' + esc(step) + '</li>').join('') + '</ol>'
      : '<p>' + esc(steps[0] || question.explanation) + '</p>')
    + (review.length ? '<details><summary>查看已用提示</summary><ol>'
      + review.map(hint => '<li>' + esc(hint) + '</li>').join('') + '</ol></details>' : '')
    + '<div class="pw-feedback-links">'
    + (correct ? '' : repairLink(question, '修复这道错题', 'pw-repair-link'))
    + link(learnHref(question.courseId, question.chapterId), '相关课程：' + esc(chapter?.title || course?.title || '') + ' ' + icon('arrow'))
    + link('#/map/node/' + question.concept, '查看知识图谱 ' + icon('arrow')) + '</div></section>';
}

function headerPosition(text) {
  return '<div class="pw-position"><span>' + text + '</span></div>';
}

function questionPaper(question, list, assessment) {
  const attempt = currentAttempt(question);
  const checked = assessment ? assessment.submitted : attempt.checked;
  const choice = assessment ? assessment.choices[question.id] : attempt.choice;
  const figure = questionFigure(question);
  const bookmarked = state.bookmarks.includes(question.courseId + '/' + question.chapterId);
  const hints = assessment || checked ? [] : question.hints.slice(0, attempt.hints);
  const bookmark = assessment && !assessment.submitted ? '' : button('practice-bookmark',
    icon('bookmark') + (bookmarked ? '已收藏本节' : '收藏本节'), 'pw-plain', 'aria-pressed="' + bookmarked + '"');
  const check = assessment
    ? button(assessment.submitted ? 'practice-test-summary' : 'practice-test-submit',
      assessment.submitted ? '查看成绩' : '交卷', 'pw-button primary')
    : checked ? button('practice-redo', '重做本题', 'pw-button') : button('check-answer', '提交答案', 'pw-button primary');
  return '<article class="pw-paper" data-question="' + esc(question.id) + '" aria-labelledby="pw-question-title">'
    + headerPosition('第 ' + (view.question + 1) + ' / ' + list.length + ' 题')
    + '<h2 id="pw-question-title" tabindex="-1">' + esc(question.title) + '</h2>'
    + '<p class="pw-prompt">' + esc(question.prompt) + '</p>' + figure
    + choiceMarkup(question, choice, checked)
    + (hints.length ? '<section class="pw-hints" aria-label="提示"><ol>'
      + hints.map(hint => '<li>' + esc(hint) + '</li>').join('') + '</ol></section>' : '')
    + '<div class="pw-actions"><div>'
    + (!checked && !assessment && hints.length < question.hints.length ? button('hint', icon('help') + '提示', 'pw-plain') : '')
    + bookmark + '</div><div>'
    + button('previous-question', '上一题', 'pw-button', view.question === 0 ? 'disabled' : '')
    + check + button('next-question', '下一题', 'pw-button', view.question === list.length - 1 ? 'disabled' : '')
    + '</div></div>' + (checked ? feedback(question, choice, assessment ? 0 : attempt.hints) : '') + '</article>';
}

function resultPaper(assessment) {
  const result = assessmentResults(assessment, questionsById);
  const wrong = result.items.map((item, index) => ({ ...item, index })).filter(item => !item.correct);
  return '<article class="pw-paper pw-result" aria-labelledby="pw-result-title">'
    + headerPosition('阶段检测') + '<h2 id="pw-result-title" tabindex="-1">本次检测结果</h2>'
    + '<div class="pw-score"><span><strong>' + result.correct + '</strong> / ' + result.total + ' 题答对</span>'
    + '<progress aria-label="正确题数" value="' + result.correct + '" max="' + result.total + '"></progress></div>'
    + (wrong.length ? '<h3>待复习题目</h3><ol class="pw-result-list">' + wrong.map(({ question, index }) =>
      '<li>' + button('practice-jump', '<span>第 ' + (index + 1) + ' 题</span>' + esc(question.title) + icon('arrow'),
        'pw-result-link', 'data-value="' + index + '"') + repairLink(question, '修复错题', 'pw-repair-link') + '</li>').join('') + '</ol>' : '<p>本次全部答对。</p>')
    + button('practice-test-restart', '重新检测', 'pw-button primary') + '</article>';
}

export function practice() {
  const list = questionList();
  const question = currentQuestion(list);
  const subject = getSubject(view.practiceSubject) || getSubject('math');
  const assessment = view.practiceMode === 'test' ? view.practiceTest : null;
  const testIntro = view.practiceMode === 'test' && !assessment;
  let content;
  if (testIntro) {
    const stage = stageFor(subject.id, view.practiceStage);
    content = '<article class="pw-paper pw-empty">' + headerPosition('阶段检测')
      + '<h2>' + esc(stage?.title || courseBy(view.practiceCourse)?.title || subject.title) + '</h2>'
      + '<p>' + Math.min(list.length, assessmentLimit) + ' 道单选题 · 交卷后查看成绩和解析</p>'
      + button('practice-test-start', '开始检测', 'pw-button primary', !list.length ? 'disabled' : '') + '</article>';
  } else if (assessment?.showResult) {
    content = resultPaper(assessment);
  } else if (question) {
    content = questionPaper(question, list, assessment);
  } else {
    content = '<article class="pw-paper pw-empty"><h2>' + (view.practiceMode === 'wrong' ? '当前范围暂无待复习题' : '没有匹配的题目')
      + '</h2>' + (view.practiceMode === 'wrong'
        ? button('practice-mode', '返回章节练习', 'pw-button primary', 'data-value="all"')
        : button('practice-status', '清除筛选', 'pw-button primary', 'data-value="all"')) + '</article>';
  }
  const { accent, soft } = subject.visual;
  return '<div class="page practice-v4 practice-workbench subject-' + subject.id + '" style="--practice-accent:' + accent
    + ';--practice-soft:' + soft + '">' + top(subject.id)
    + '<div class="pw-layout">' + directory(subject.id, question) + '<div class="pw-content">'
    + (!assessment && view.practiceMode !== 'test' ? scopeFilters(list) : '') + content + '</div></div></div>';
}
