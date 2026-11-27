import {
  courses, subjects, questions, projects, icon, esc, link, state, view,
  labNames, courseBy, lessonKey, learnHref, button, lastHref, notify, persist, downloadText,
} from '../core/context.js';
import { disciplineArt } from '../components/discipline-art.js';
import { getSubject } from '../core/subjects.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { extensionDefinitions } from '../labs/extension-config.js';
import { localDate, isDateOnly, weekDates, selectPlans, planStatistics, setPlanDone, removePlan, validatePlanDraft } from '../tools/planning.js';

export const myLinks = [
  ['overview', '学习概览', 'home'], ['plan', '学习计划', 'calendar'],
  ['notes', '笔记与收藏', 'notes'], ['wrong', '错题复习', 'file'],
  ['works', '我的作品', 'cube'], ['experiments', '实验记录', 'flask'],
  ['data', '数据管理', 'download'], ['settings', '阅读设置', 'settings'],
];
const actionButton = (action, text, value = '', className = '') => '<button type="button" class="' + className
  + '" data-action="' + action + '" data-value="' + esc(value) + '">' + text + '</button>';
const empty = (title, description = '') => '<div class="av-empty"><h3>' + esc(title) + '</h3>'
  + (description ? '<p>' + esc(description) + '</p>' : '') + '</div>';
const timestamp = (value) => Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString('zh-CN') : '';
const plans = () => Array.isArray(state.plan) ? state.plan : [];
const analysisRecords = () => (state.analysisRecords || []).filter((record) => record && typeof record.title === 'string');
const planOptions = () => ({ status: view.accountPlanStatus || 'all', when: view.accountPlanWhen || 'all',
  sort: view.accountPlanSort || 'date', courseTitles: Object.fromEntries(courses.map((course) => [course.id, course.title])) });
const courseOptions = (selected = '', label = '暂不关联课程') => '<option value="">' + label + '</option>'
  + subjects.map((subject) => '<optgroup label="' + esc(subject.title) + '">'
    + courses.filter((course) => course.subject === subject.id).map((course) => '<option value="' + esc(course.id)
      + '" ' + (course.id === selected ? 'selected' : '') + '>' + esc(course.title) + '</option>').join('') + '</optgroup>').join('');

function planRow(plan) {
  const course = courseBy(plan.courseId), subject = getSubject(course?.subject);
  const overdue = !plan.done && isDateOnly(plan.dueDate) && plan.dueDate < localDate();
  const inputId = 'task-' + encodeURIComponent(plan.id);
  return '<article class="av-task' + (plan.done ? ' is-done' : '') + '" style="--task-color:'
    + (subject?.visual.accent || '#59705a') + ';--task-soft:' + (subject?.visual.soft || '#edf0e8') + ';">'
    + '<input id="' + esc(inputId) + '" type="checkbox" data-plan-id="' + esc(plan.id) + '" '
    + (plan.done ? 'checked' : '') + ' aria-label="' + esc((plan.done ? '取消完成：' : '完成：') + plan.text) + '">'
    + '<div class="av-task-copy"><h3><label for="' + esc(inputId) + '">' + esc(plan.text) + '</label></h3>'
    + '<div class="av-task-course">' + (course ? link(learnHref(course.id), icon(subject?.visual.icon || 'book')
      + esc(course.title), 'av-course-link') : '<span>独立学习安排</span>')
    + (subject ? '<span class="av-subject-tag">' + esc(subject.title) + '</span>' : '') + '</div></div>'
    + '<div class="av-task-time"><span>' + icon('calendar') + (isDateOnly(plan.dueDate) ? esc(plan.dueDate) : '未定日期')
    + '</span>' + (plan.minutes ? '<span>' + icon('clock') + '预计 ' + plan.minutes + ' 分钟</span>' : '')
    + (overdue ? '<small class="av-overdue">已逾期</small>' : '') + '</div>'
    + '<button type="button" class="av-icon-button" data-action="account-plan-remove" data-id="' + esc(plan.id)
    + '" aria-label="' + esc('删除计划：' + plan.text) + '" title="删除计划">' + icon('close') + '</button></article>';
}
export function planHTML(limit = Infinity, options = planOptions()) {
  return selectPlans(plans(), options).slice(0, limit).map(planRow).join('')
    || empty('这里还没有学习安排', '添加一个具体目标，或调整筛选条件。');
}
export function plansForm() {
  const draft = view.accountPlanDraft || {};
  return '<form id="plan-form" class="av-plan-form"><label class="av-plan-text">计划内容<input id="plan-text" name="text" value="'
    + esc(draft.text || '') + '" maxlength="120" placeholder="写下这次要完成的具体目标" required></label>'
    + '<label>关联课程<select name="course">' + courseOptions(draft.course || '') + '</select></label>'
    + '<label>计划日期<input type="date" name="date" value="' + esc(draft.date || '') + '"></label>'
    + '<label>预计分钟<input type="number" name="minutes" min="5" max="600" step="1" value="' + esc(draft.minutes || '')
    + '" placeholder="可留空"></label><button type="submit" class="primary">添加计划</button></form>';
}
function planToolbar() {
  const options = planOptions(), today = localDate(), days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const pills = (items, action, selected, className) => items.map(([value, label]) => '<button type="button" class="' + className
    + (selected === value ? ' active' : '') + '" data-action="' + action + '" data-value="' + value
    + '" aria-pressed="' + (selected === value) + '">' + label + '</button>').join('');
  return '<div class="av-plan-toolbar"><div class="av-filter-row"><div class="av-pills" role="group" aria-label="完成状态">'
    + pills([['all', '全部'], ['open', '待完成'], ['done', '已完成']], 'account-plan-status', options.status, 'av-pill')
    + '</div><label class="av-sort-label">排序<select data-account-plan-sort>'
    + [['date', '按计划日期'], ['course', '按关联课程'], ['added', '按添加顺序']].map(([value, label]) =>
      '<option value="' + value + '" ' + (options.sort === value ? 'selected' : '') + '>' + label + '</option>').join('')
    + '</select></label></div><div class="av-week" aria-label="本周日期">'
    + weekDates(today).map((date, index) => '<button type="button" data-action="account-plan-when" data-value="' + date
      + '" class="' + (date === today ? 'is-today ' : '') + (options.when === date ? 'active' : '')
      + '" aria-pressed="' + (options.when === date) + '" aria-label="查看 ' + date + ' 的计划"><span>'
      + (date === today ? '今天' : days[index]) + '</span><strong>' + date.slice(5) + '</strong></button>').join('')
    + '</div><div class="av-date-filters" role="group" aria-label="日期范围">'
    + pills([['all', '全部日期'], ['week', '本周'], ['undated', '未定日期'], ['overdue', '已逾期']],
      'account-plan-when', options.when, '')
    + '<span>' + selectPlans(plans(), options).length + ' 项安排</span></div></div>';
}
function planCourse() {
  const last = state.lastLesson, lastId = typeof last === 'string' ? last.split('/')[0] : last?.courseId;
  const recent = courseBy(lastId);
  const course = recent || courses.find((item) => item.chapters.some((chapter) => state.completed.includes(lessonKey(item, chapter)))) || courses[0];
  return { course, recent };
}

function nextCourseHTML(course, recent) {
  if (!course) return '';
  const chapter = course.chapters.find((item) => !state.completed.includes(lessonKey(course, item))) || course.chapters[0];
  if (!chapter) return '';
  const subject = getSubject(course.subject);
  return '<section class="av-card av-next-course"><h2>' + (recent ? '继续这门课程' : '从这里开始')
    + '</h2><p>沿着课程顺序，完成下一步的理解与练习。</p><div class="av-next-art validation-art" aria-hidden="true">'
    + disciplineArt(course.subject, 'validation') + '</div>'
    + '<span class="av-subject-tag">' + esc(subject?.title || '') + '</span><h3>' + esc(chapter.title)
    + '</h3><p>' + esc(course.title) + '</p>' + link(learnHref(course.id, chapter.id), '进入课程 '
      + icon('arrow'), 'button primary') + '</section>';
}
function planSummary() {
  const stats = planStatistics(plans()), percent = stats.weekTotal ? stats.weekDone / stats.weekTotal * 100 : 0;
  return '<section class="av-card av-week-summary"><div class="av-card-heading"><h2>本周安排</h2>'
    + actionButton('account-plan-when', '全部计划 ' + icon('arrow'), 'all', 'av-text-button') + '</div>'
    + '<div class="av-ring" style="--progress:' + percent + '%" role="img" aria-label="本周 '
    + stats.weekTotal + ' 项计划，已完成 ' + stats.weekDone + ' 项"><div><strong>' + stats.weekDone
    + '<span> / ' + stats.weekTotal + '</span></strong><p>本周计划完成</p></div></div>'
    + '<dl class="av-stat-list"><div><dt><i></i>待完成</dt><dd>' + stats.weekOpen
    + '</dd></div><div><dt><i class="is-done"></i>已完成</dt><dd>' + stats.weekDone
    + '</dd></div><div><dt><i class="is-total"></i>总安排</dt><dd>' + stats.weekTotal + '</dd></div></dl>'
    + (stats.weekMinutes ? '<p class="av-small">本周待办已填写的预计时长：' + stats.weekMinutes + ' 分钟</p>' : '') + '</section>';
}
function planPage() {
  const { course, recent } = planCourse();
  return '<header class="av-plan-hero"><div><h1>学习计划</h1><p>把学习目标，安排到下一步。</p></div>'
    + '<div class="av-plan-art validation-art">' + disciplineArt(course?.subject || 'math', 'validation') + '</div></header>'
    + '<div class="av-plan-layout"><div class="av-plan-main">'
    + '<section class="av-card av-form-card" aria-label="新增学习计划">' + plansForm() + '</section>'
    + '<section class="av-card av-plan-list" aria-label="学习安排">' + planToolbar()
    + '<div class="av-tasks">' + planHTML() + '</div></section></div><aside class="av-plan-side">'
    + planSummary() + nextCourseHTML(course, recent) + '</aside></div>';
}

function noteEntries(filtered = true) {
  const query = filtered ? String(view.accountNotesQuery || '').trim().normalize('NFKC').toLocaleLowerCase() : '';
  const selected = filtered ? view.accountNotesCourse || '' : '';
  return Object.entries(state.notes).filter(([, value]) => typeof value === 'string' && value.trim()).map(([key, text]) => {
    const [courseId, chapterId] = key.split('/'), course = courseBy(courseId);
    const chapter = course?.chapters.find((item) => item.id === chapterId);
    return { key, text, courseId, chapterId, course, chapter, title: chapter?.title || key };
  }).filter((entry) => (!selected || entry.courseId === selected)
    && (!query || [entry.title, entry.course?.title || '', entry.text].join(' ').normalize('NFKC').toLocaleLowerCase().includes(query)));
}
function noteMarkdown(list) {
  return '# 知微见远 · 学习笔记\n\n' + list.map((entry) => '## ' + entry.title + '\n\n课程：'
    + (entry.course?.title || entry.courseId) + '\n\n章节：' + entry.key + '\n\n' + entry.text + '\n').join('\n---\n\n');
}
export function notesHTML() {
  return noteEntries().map((entry) => '<article class="av-card av-note"><header><div><span class="av-small">'
    + esc(entry.course?.title || entry.courseId) + '</span><h3>' + (entry.chapter
      ? link('#/learn/' + entry.key, esc(entry.title)) : esc(entry.title)) + '</h3></div>'
    + '<button type="button" class="av-icon-button" data-action="account-note-export" data-key="' + esc(entry.key)
    + '" aria-label="' + esc('导出笔记：' + entry.title) + '" title="导出这条笔记">' + icon('download') + '</button></header>'
    + '<p>' + esc(entry.text) + '</p>' + (entry.chapter ? link('#/learn/' + entry.key, '返回章节 '
      + icon('arrow'), 'text-link') : '') + '</article>').join('')
    || empty(noteEntries(false).length ? '没有找到匹配的笔记' : '还没有学习笔记', '在课程页记录自己的理解，之后可以在这里检索和整理。');
}
function notesPage() {
  return '<section class="av-card av-notes-tools"><form id="account-notes-search"><label class="av-notes-query">'
    + '<span class="sr-only">搜索笔记内容、章节或课程</span><input type="search" name="query" value="'
    + esc(view.accountNotesQuery || '') + '" placeholder="搜索笔记内容、章节或课程"></label>'
    + '<label><span class="sr-only">按课程筛选笔记</span><select name="course" data-account-notes-course>'
    + courseOptions(view.accountNotesCourse || '', '全部课程') + '</select></label>'
    + '<button type="submit" class="primary">' + icon('search') + '搜索</button></form>'
    + '<div class="av-notes-actions"><span>' + noteEntries().length + ' 条笔记</span>'
    + actionButton('account-notes-reset', '清除筛选', '', 'av-text-button')
    + actionButton('account-notes-export', icon('download') + '导出当前结果', 'filtered', 'secondary')
    + actionButton('account-notes-export', '导出全部笔记', 'all', 'secondary') + '</div></section>'
    + '<div class="av-note-list">' + notesHTML() + '</div><section class="av-bookmarks"><h2>课程收藏</h2>'
    + (state.bookmarks.map((key) => {
      const [id, chapterId] = key.split('/'), course = courseBy(id), chapter = course?.chapters.find((item) => item.id === chapterId);
      return chapter ? '<div class="av-bookmark">' + icon('bookmark') + link('#/learn/' + key,
        '<strong>' + esc(chapter.title) + '</strong><span>' + esc(course.title) + '</span>') + icon('arrow') + '</div>' : '';
    }).join('') || empty('还没有收藏章节', '在课程页面收藏想再次阅读的内容。')) + '</section>';
}
export function wrongHTML() {
  const entries = Object.entries(state.answers).filter(([, answer]) => answer.correct === false)
    .map(([id]) => questions.find(question => question.id === id)).filter(Boolean);
  return '<div class="av-wrong-hub">' + link('#/repair', '打开错题修复' + icon('arrow'), 'button primary') + '</div>'
    + (entries.map(question => '<article class="av-card av-note av-wrong-item"><h3>' + esc(question.title) + '</h3><p>'
      + esc(question.prompt) + '</p><div class="av-wrong-actions">'
      + link('#/repair/' + question.id, '修复错题 <span class="sr-only">' + esc(question.title) + '</span>' + icon('arrow'), 'button primary')
      + link('#/practice/question/' + question.id, '重新练习 <span class="sr-only">' + esc(question.title) + '</span>' + icon('arrow'), 'text-link')
      + '</div></article>').join('') || empty('目前没有待复习的错题', '完成练习后，可以回来巩固尚未理解的内容。'));
}
export function worksHTML() {
  const workbooks = Object.entries(state.projects).map(([id, record]) => {
    const project = projects.find((item) => item.id === id);
    if (!project || !record) return '';
    return '<a class="av-card av-work" href="#/project/' + esc(id) + '"><span class="av-work-type">项目记录</span><h3>'
      + esc(project.title) + '</h3><p>' + (record.complete ? '已完成工作簿' : '进行中') + ' · 已保存 '
      + Object.values(record.notes || {}).filter((note) => typeof note === 'string' && note.trim()).length
      + ' 个阶段</p><small>' + esc(timestamp(record.updated)) + '</small><span class="text-link">查看项目 '
      + icon('arrow') + '</span></a>';
  }).join('');
  const analyses = analysisRecords().slice().reverse().map((record) => '<article class="av-card av-work av-analysis-work">'
    + '<span class="av-work-type">数据分析</span><h3>' + esc(record.title) + '</h3><p class="av-work-source">'
    + esc(record.sourceName || '分析数据') + ' · ' + record.rowCount + ' 行数据</p><p class="av-analysis-summary">'
    + esc(record.summary.replace(/^#.*\n/, '').trim()) + '</p><small>' + esc(timestamp(record.at)) + '</small>'
    + '<button type="button" class="av-text-button" data-action="account-analysis-export" data-id="' + esc(record.id)
    + '">' + icon('download') + '导出分析摘要</button></article>').join('');
  return '<div class="av-works-grid">' + (workbooks + analyses || empty('还没有保存的作品', '项目记录与保存的数据分析会汇总在这里。')) + '</div>';
}
export function experimentsHTML() {
  return state.experiments.slice().reverse().map((record) => '<article class="av-card av-note"><header><h3>'
    + esc(labNames[record.type] || record.type || '实验记录') + '</h3><small>' + esc(timestamp(record.at)) + '</small></header>'
    + experimentResult(record)
    + '<details><summary>查看参数与完整结果</summary><pre>' + esc(JSON.stringify({ parameters: record.parameters || {}, result: record.result || {} }, null, 2)) + '</pre></details>'
    + link('#/experiments/' + record.type, '再次实验 ' + icon('arrow'), 'text-link') + '</article>').join('')
    || empty('还没有实验记录', '在实验中保存参数与结果，便于之后比较和复查。');
}

function experimentResult(record) {
  const definition = advancedDefinitions[record.type] || extensionDefinitions[record.type];
  const savedResult = record.result || {};
  const result = record.type === 'vector' ? { x:savedResult.sum?.[0], y:savedResult.sum?.[1], length:savedResult.magnitude, ...savedResult } : savedResult;
  const valueText = (value, unit) => value === null || value === undefined ? '未定义'
    : typeof value === 'number' ? (unit === '%' ? value * 100 : value).toLocaleString('zh-CN', { maximumFractionDigits: 3 }) + (unit ? ' ' + unit : '')
      : String(value);

  const metrics = definition?.metrics?.map(([key, label, unit]) => {
    const baselineValue = result.baseline?.metrics?.[key];
    const baseline = Number.isFinite(baselineValue) ? '<small>对照 ' + esc(valueText(baselineValue, unit)) + '</small>' : '';
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(valueText(result[key], unit)) + baseline + '</dd></div>';
  }).join('');
  return (metrics ? '<dl class="av-experiment-results">' + metrics + '</dl>' : '')
    + (typeof result.observation === 'string' && result.observation.trim() ? '<div class="av-experiment-observation"><strong>我的观察</strong><p>' + esc(result.observation) + '</p></div>' : '');
}
export function progressHTML() {
  return subjects.map((subject) => {
    const list = courses.filter((course) => course.subject === subject.id), total = list.reduce((n, course) => n + course.chapters.length, 0);
    const done = list.reduce((n, course) => n + course.chapters.filter((chapter) => state.completed.includes(lessonKey(course, chapter))).length, 0);
    return '<div class="av-progress-row"><span class="av-progress-subject" style="--progress-accent:' + getSubject(subject.id).visual.accent
      + ';--progress-soft:' + getSubject(subject.id).visual.soft + '">' + icon(getSubject(subject.id).visual.icon) + '<strong>' + esc(subject.title) + '</strong></span><div class="av-progress-track"><span style="width:'
      + (total ? done / total * 100 : 0) + '%;background:' + getSubject(subject.id).visual.accent + '"></span></div><span>'
      + done + ' / ' + total + ' 章节</span></div>';
  }).join('');
}
function overviewHTML() {
  const notes = noteEntries(false), stats = planStatistics(plans());
  return '<div class="av-overview-grid"><section class="av-card av-overview-continue"><div class="av-continue-copy"><h2>' + icon('book') + '继续学习</h2><h3>'
    + (state.lastLesson ? '回到上次学习的位置' : '从一个概念开始') + '</h3><p>阅读、动手，再用练习检查自己的理解。</p>'
    + link(state.lastLesson ? lastHref() : '#/courses', (state.lastLesson ? '继续学习 ' : '选择课程 ') + icon('arrow'), 'button primary') + '</div>'
    + '<svg class="av-continue-art" viewBox="0 0 210 230" aria-hidden="true" focusable="false">'
    + '<circle cx="113" cy="105" r="82" fill="#f3f4e9"/><circle cx="156" cy="48" r="12" fill="#d9c398"/>'
    + '<path d="M35 78 106 103 179 67V160L106 195 35 169Z" fill="#d0ded0"/>'
    + '<path d="M43 65 106 91 172 56V151L106 184 43 160Z" fill="#eef2e6" stroke="#9bb29c"/>'
    + '<path d="M106 91V184L172 151V56Z" fill="#b7cebd"/>'
    + '<path d="M106 92V184M56 93 88 105M56 108 88 120M56 123 88 135M123 103 156 86M123 119 156 102M123 135 149 122" fill="none" stroke="#6d927c" stroke-width="1.5" stroke-linecap="round"/>'
    + '<path d="m137 74 13-7v40l-7-3-6 9Z" fill="#638774"/>'
    + '<path d="M26 194H184" stroke="#b5c8b7"/><circle cx="27" cy="47" r="4" fill="#91b09b"/></svg></section>'
    + '<section class="av-card av-overview-today"><div class="av-card-heading"><h2>' + icon('calendar') + '今日安排</h2>' + link('#/me/plan', '查看计划 ' + icon('arrow'), 'text-link')
    + '</div>' + planHTML(3, { when: localDate(), status: 'open', sort: 'date' }) + '</section>'
    + '<section class="av-card av-overview-progress"><h2>' + icon('chart') + '学习进度</h2>' + progressHTML() + '<p class="av-small">按已完成的章节计算。</p></section>'
    + '<section class="av-card av-overview-records"><h2>' + icon('notes') + '学习记录</h2><div class="av-number-grid"><div><strong>' + stats.done + '<span> / ' + stats.total
    + '</span></strong><p>计划完成</p></div><div><strong>' + notes.length + '</strong><p>学习笔记</p></div><div><strong>'
    + analysisRecords().length + '</strong><p>分析记录</p></div><div><strong>' + state.experiments.length + '</strong><p>实验记录</p></div></div></section>'
    + '<section class="av-card av-overview-notes"><h2>' + icon('file') + '笔记摘录</h2>' + (notes.length ? '<p class="av-note-preview">'
      + esc(notes.at(-1).text.slice(0, 240)) + '</p>' : '<p>用自己的语言记下理解、疑问和新的例子。</p>')
    + link('#/me/notes', '整理笔记 ' + icon('arrow'), 'text-link') + '</section>'
    + '<section class="av-card av-overview-review"><h2>' + icon('clock') + '需要巩固的内容</h2><p>' + Object.values(state.answers).filter((answer) => !answer.correct).length
    + ' 道练习待复习</p>' + link('#/me/wrong', '查看错题 ' + icon('arrow'), 'text-link')
    + link('#/repair', '错题修复 ' + icon('arrow'), 'text-link') + '</section></div>';
}
export function myLearning(tab = 'overview') {
  if (!myLinks.some(([id]) => id === tab)) tab = 'overview';
  const title = myLinks.find(([id]) => id === tab)[1];
  let body = '';
  if (tab === 'overview') body = overviewHTML();
  if (tab === 'plan') body = planPage();
  if (tab === 'notes') body = notesPage();
  if (tab === 'wrong') body = wrongHTML();
  if (tab === 'works') body = worksHTML();
  if (tab === 'experiments') body = experimentsHTML();
  if (tab === 'data') body = '<section class="av-card"><h2>学习记录</h2><p>导出课程进度、计划、笔记、练习与作品，保留自己的学习过程。</p>'
    + '<div class="av-number-grid"><div><strong>' + noteEntries(false).length + '</strong><p>学习笔记</p></div><div><strong>'
    + plans().length + '</strong><p>学习计划</p></div><div><strong>' + Object.keys(state.projects).length + '</strong><p>项目记录</p></div><div><strong>'
    + analysisRecords().length + '</strong><p>分析记录</p></div></div>' + button('export-data', icon('download') + '导出全部学习记录', 'primary') + '</section>';
  if (tab === 'settings') body = '<section class="av-card"><h2>按自己的习惯阅读</h2><div class="settings-list"><label><input type="checkbox" data-setting="largeText" '
    + (state.settings.largeText ? 'checked' : '') + '>放大正文文字</label><label><input type="checkbox" data-setting="reducedMotion" '
    + (state.settings.reducedMotion ? 'checked' : '') + '>减少界面动效</label></div></section>';
  return '<div class="page account-v2 account-tab-' + tab + '"><div class="av-layout"><nav class="av-nav" aria-label="我的学习">'
    + myLinks.map(([id, label, glyph]) => link('#/me/' + id, icon(glyph) + '<span>' + label + '</span>', tab === id ? 'active' : '')).join('')
    + link('#/review',icon('clock')+'<span>复习工作台</span>') + link('#/studies',icon('book')+'<span>专题研习</span>')
    + '</nav><div class="av-main">' + (tab !== 'plan' ? '<header class="av-page-heading"><h1>' + (tab === 'overview' ? '我的学习' : title)
      + '</h1><p>' + (tab === 'overview' ? '把每一次理解，积累成看得见的进步。' : '整理自己的学习过程，接着向前一步。') + '</p></header>' : '')
    + body + '</div></div></div>';
}
export function about() {
  return '<div class="page"><h1>知微见远</h1><p>系统学习与交互实践平台</p>' + link('#/courses', '探索课程 ' + icon('arrow'), 'button primary') + '</div>';
}

function field(form, name) { return String(form?.elements?.namedItem(name)?.value || ''); }
function capturePlanDraft() {
  const form = document.querySelector('#plan-form');
  if (form) view.accountPlanDraft = { text: field(form, 'text'), date: field(form, 'date'), course: field(form, 'course'), minutes: field(form, 'minutes') };
}
function captureNoteSearch(form = document.querySelector('#account-notes-search')) {
  if (!form) return;
  view.accountNotesQuery = field(form, 'query').trim(); view.accountNotesCourse = field(form, 'course');
}
function exportNotes(list) {
  if (!list.length) { notify('没有可导出的笔记。'); return; }
  notify(downloadText('知微见远-学习笔记.md', noteMarkdown(list), 'text/markdown')
    ? '已导出 ' + list.length + ' 条笔记。' : '导出未完成，请重试。');
}
let planSequence = 0;
function nextPlanId() {
  let id;
  do { id = 'plan-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + (++planSequence)); }
  while (plans().some((plan) => plan.id === id));
  return id;
}
// Return early in the root delegate whenever one of these handlers returns true.
export function handleAccountAction(action, element, render = () => {}) {
  const { value = '', id = '', key = '' } = element?.dataset || {};
  if (action === 'account-plan-status') {
    capturePlanDraft(); if (['all', 'open', 'done'].includes(value)) view.accountPlanStatus = value; render(); return true;
  }
  if (action === 'account-plan-when') {
    capturePlanDraft(); if (['all', 'week', 'undated', 'overdue'].includes(value) || isDateOnly(value)) view.accountPlanWhen = value;
    render(); return true;
  }
  if (action === 'account-plan-remove') {
    capturePlanDraft(); if (plans().some((plan) => plan.id === id)) { state.plan = removePlan(plans(), id); persist('计划已移除'); }
    render(); return true;
  }
  if (action === 'account-notes-reset') { view.accountNotesQuery = ''; view.accountNotesCourse = ''; render(); return true; }
  if (action === 'account-notes-export') { exportNotes(noteEntries(value !== 'all')); return true; }
  if (action === 'account-note-export') { exportNotes(noteEntries(false).filter((entry) => entry.key === key)); return true; }
  if (action === 'account-analysis-export') {
    const record = analysisRecords().find((item) => item.id === id);
    if (!record) { notify('这份分析记录已不存在。'); return true; }
    const text = '# ' + record.title + '\n\n来源：' + record.sourceName + '\n\n数据行数：' + record.rowCount
      + '\n\n记录时间：' + timestamp(record.at) + '\n\n## 分析摘要\n\n' + record.summary + '\n';
    notify(downloadText('知微见远-分析摘要.md', text, 'text/markdown') ? '分析摘要已导出' : '导出未完成，请重试。'); return true;
  }
  return false;
}
export function handleAccountChange(event, render = () => {}) {
  const element = event.target;
  if (element?.dataset?.planId !== undefined) {
    capturePlanDraft();
    if (plans().some((plan) => plan.id === element.dataset.planId)) {
      state.plan = setPlanDone(plans(), element.dataset.planId, Boolean(element.checked));
      persist(element.checked ? '计划已完成' : '计划已恢复为待完成');
    }
    render(); return true;
  }
  if (element?.dataset?.accountPlanSort !== undefined) {
    capturePlanDraft(); if (['date', 'course', 'added'].includes(element.value)) view.accountPlanSort = element.value;
    render(); return true;
  }
  if (element?.dataset?.accountNotesCourse !== undefined) { captureNoteSearch(); render(); return true; }
  if (element?.closest?.('#plan-form')) { capturePlanDraft(); return true; }
  return false;
}
export function handleAccountSubmit(event, render = () => {}) {
  const form = event.target;
  if (form?.id === 'plan-form') {
    event.preventDefault();
    const result = validatePlanDraft({ text: field(form, 'text'), date: field(form, 'date'), course: field(form, 'course'), minutes: field(form, 'minutes') }, courses.map((course) => course.id));
    if (!result.ok) { notify(result.error); return true; }
    state.plan.push({ id: nextPlanId(), ...result.value });
    view.accountPlanDraft = {}; view.accountPlanStatus = 'all'; view.accountPlanWhen = 'all';
    persist('学习计划已添加'); render(); return true;
  }
  if (form?.id === 'account-notes-search') {
    event.preventDefault(); captureNoteSearch(form); render(); return true;
  }
  return false;
}
