import {
  courses, subjects, questions, projects, icon, esc, link, state, view,
  labNames, courseBy, learnHref, button, notify, persist, downloadText, saveState, applySettings,
} from '../core/context.js';
import { disciplineArt } from '../components/discipline-art.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { learningDashboard, learningResume } from '../tools/learning-dashboard.js';
import { backupSizeLimit, readLearningBackup } from '../tools/learning-backup.js';
import { codingExercises } from '../content/coding-exercises.js';
import { computerGraphCourses } from '../content/computer-roadmap.js';
import { latestCodingDraft, readCodingDashboardCounts } from '../tools/coding-workspace.js';
import { getSubject } from '../core/subjects.js';
import { siteName } from '../core/brand.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { extensionDefinitions } from '../labs/extension-config.js';
import { schedulingRecordKey } from '../labs/cpu-scheduling-ui.js';
import { encodePriorityQueue, priorityQueueTrace } from '../tools/priority-queue.js';
import { encodeHashIndex, hashIndexTrace } from '../tools/hash-index.js';
import { encodeSearchEvidence } from '../tools/search-benchmark.js';
import { encodeThresholdReplay } from '../tools/threshold-evaluation.js';
import { groupAuditReplayHref } from '../tools/grouped-validation-audit.js';
import { pcaReplayHref } from '../tools/pca-reconstruction.js';
import { reportSaveReplayHref } from '../tools/report-save-replay.js';
import { dependencyOrderReplayHref } from '../tools/dependency-order.js';
import { pipelinePracticeReplayHref } from '../tools/pipeline-practice.js';
import { eliminationReplayHref } from '../tools/elimination-workbench.js';
import { nearClipReplayHref } from '../tools/near-clipping.js';
import { boundedBufferReplayHref } from '../tools/bounded-buffer.js';
import { localDate, isDateOnly, weekDates, selectPlans, planStatistics, setPlanDone, removePlan, validatePlanDraft } from '../tools/planning.js';

export const myLinks = [
  ['overview', '学习概览', 'course'], ['plan', '学习计划', 'calendar'],
  ['notes', '笔记与收藏', 'journal'], ['wrong', '错题复盘', 'practice'],
  ['experiments', '实验记录', 'lab'], ['works', '项目与作品', 'code'],
  ['data', '数据备份', 'data'], ['settings', '阅读设置', 'settings'],
];
const tabSubtitles = {
  overview: '继续上次的课程，整理学过的内容。',
  plan: '安排下一次学习，核对还要完成的任务。',
  notes: '检索笔记和收藏，回到记录它的章节。',
  wrong: '重做错题，回到需要巩固的章节。',
  experiments: '对照实验条件、记录和结果。',
  works: '打开保存的项目，导出分析摘要。',
  data: '导出学习记录，或从之前的备份恢复。',
  settings: '调整文字大小和界面动效。',
};
const actionButton = (action, text, value = '', className = '') => '<button type="button" class="' + className
  + '" data-action="' + action + '" data-value="' + esc(value) + '">' + text + '</button>';
const empty = (title, description = '') => '<div class="av-empty"><h3>' + esc(title) + '</h3>'
  + (description ? '<p>' + esc(description) + '</p>' : '') + '</div>';
const timestamp = (value) => value != null && value !== '' && Number.isFinite(new Date(value).getTime())
  ? new Date(value).toLocaleString('zh-CN') : '';
const recordQuery = (text) => String(text || '').trim().normalize('NFKC').toLocaleLowerCase();
const plans = () => Array.isArray(state.plan) ? state.plan : [];
const analysisRecords = () => (state.analysisRecords || []).filter((record) => record && typeof record.title === 'string');
const planOptions = () => ({ status: view.accountPlanStatus || 'all', when: view.accountPlanWhen || 'all',
  sort: view.accountPlanSort || 'date', courseTitles: Object.fromEntries(courses.map((course) => [course.id, course.title])) });
function courseOptions(selected = '', label = '暂不关联课程', choices = computerGraphCourses) {
  return '<option value="">' + esc(label) + '</option>' + subjects.flatMap(subject => {
    const options = choices.filter(course => course.subject === subject.id);
    if (!options.length) return [];
    return ['<optgroup label="' + esc(subject.title) + '">' + options.map(course => '<option value="' + esc(course.id)
      + '"' + (course.id === selected ? ' selected' : '') + '>' + esc(course.title) + '</option>').join('') + '</optgroup>'];
  }).join('');
}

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
    || (plans().length
      ? empty('当前筛选没有安排', '可切换日期或完成状态，查看其他计划。')
      : empty('还没有学习安排', '在上方添加一项本次能完成的目标。'));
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
function nextCourseHTML(resume) {
  const course = courseBy(resume.key.split('/')[0]);
  const subject = getSubject(course.subject);
  return '<section class="av-card av-next-course"><h2>' + (resume.isReview ? '复习这门课程' : resume.isFallback ? '从这里开始' : '继续这门课程')
    + '</h2><div class="av-next-art validation-art" aria-hidden="true">'
    + disciplineArt(course.subject, 'validation') + '</div>'
    + '<span class="av-subject-tag">' + esc(subject?.title || '') + '</span><h3>' + esc(resume.title)
    + '</h3><p>' + esc(course.title) + '</p>' + link(resume.href, '进入课程 '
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
  return '<div class="av-plan-layout"><div class="av-plan-main">'
    + '<section class="av-card av-form-card" aria-labelledby="av-plan-form-title"><h2 id="av-plan-form-title">'
    + illustratedIcon('calendar') + '新增学习计划</h2>' + plansForm() + '</section>'
    + '<section class="av-card av-plan-list" aria-labelledby="av-plan-list-title"><h2 id="av-plan-list-title">学习安排</h2>' + planToolbar()
    + '<div class="av-tasks">' + planHTML() + '</div></section></div><aside class="av-plan-side">'
    + planSummary() + nextCourseHTML(learningResume(state)) + '</aside></div>';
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
  return '# ' + siteName + ' · 学习笔记\n\n' + list.map((entry) => '## ' + entry.title + '\n\n课程：'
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
  const noteCourseIds = new Set(noteEntries(false).map(entry => entry.courseId));
  return '<section class="av-card av-notes-tools"><form id="account-notes-search"><label class="av-notes-query">'
    + '<span class="sr-only">搜索笔记内容、章节或课程</span><input type="search" name="query" value="'
    + esc(view.accountNotesQuery || '') + '" placeholder="搜索笔记内容、章节或课程"></label>'
    + '<label><span class="sr-only">按课程筛选笔记</span><select name="course" data-account-notes-course>'
    + courseOptions(view.accountNotesCourse || '', '全部课程', courses.filter(course => noteCourseIds.has(course.id))) + '</select></label>'
    + '<button type="submit" class="primary">' + icon('search') + '搜索</button></form>'
    + '<div class="av-notes-actions"><span>' + noteEntries().length + ' 条笔记</span>'
    + actionButton('account-notes-reset', '清除筛选', '', 'av-text-button')
    + actionButton('account-notes-export', icon('download') + '导出当前结果', 'filtered', 'secondary')
    + actionButton('account-notes-export', '导出全部笔记', 'all', 'secondary') + '</div></section>'
    + '<div class="av-notes-layout"><section class="av-notes-section"><h2>' + illustratedIcon('journal') + '我的笔记</h2><div class="av-note-list">'
    + notesHTML() + '</div></section><section class="av-bookmarks"><h2>' + icon('bookmark') + '我的收藏</h2>'
    + (state.bookmarks.map((key) => {
      const [id, chapterId] = key.split('/'), course = courseBy(id), chapter = course?.chapters.find((item) => item.id === chapterId);
      return chapter ? '<div class="av-bookmark">' + icon('bookmark') + link('#/learn/' + key,
        '<strong>' + esc(chapter.title) + '</strong><span>' + esc(course.title) + '</span>') + icon('arrow') + '</div>' : '';
    }).join('') || empty('还没有收藏章节', '在课程页面收藏想再次阅读的内容。')) + '</section></div>';
}
export function wrongHTML() {
  const query = recordQuery(view.accountWrongQuery);
  const entries = Object.entries(state.answers).filter(([, answer]) => answer.correct === false)
    .map(([id, answer]) => {
      const question = questions.find(item => item.id === id);
      if (!question) return null;
      const course = courseBy(question.courseId);
      return { question, at: answer.at, chapter: course?.chapters.find(item => item.id === question.chapterId), course };
    }).filter(Boolean);
  const matching = entries.filter(({ question, chapter, course }) =>
    recordQuery([question.title, question.prompt, chapter?.title, course?.title].join(' ')).includes(query));
  return '<div class="av-wrong-hub">' + link('#/repair', icon('settings') + '<span><strong>修复错题</strong>'
    + '<span>寻找第一处出错步骤，再做同类题</span></span>' + icon('arrow'), 'av-wrong-destination av-wrong-primary')
    + link('#/review', icon('book') + '<span><strong>章节复习</strong><span>回顾章节并安排下次复习</span></span>'
    + icon('arrow'), 'av-wrong-destination') + '</div><h2 class="av-subsection-title">我的错题 <span>' + entries.length + ' 道</span></h2>'
    + (entries.length ? '<form id="account-wrong-search" class="av-card av-experiment-search"><label>'
      + '搜索错题<input name="query" type="search" value="' + esc(view.accountWrongQuery || '') + '" placeholder="题目、课程或章节"></label>'
      + '<button type="submit" class="primary">搜索</button>'
      + (query ? actionButton('account-wrong-reset', '清除筛选', '', 'av-text-button') : '')
      + '<p role="status">显示 ' + matching.length + ' / ' + entries.length + ' 道</p></form>' : '')
    + (matching.map(({ question, at, chapter, course }) => '<article class="av-card av-note av-wrong-item"><h3>' + esc(question.title) + '</h3><p>'
      + esc(question.prompt) + '</p><div class="av-wrong-actions">'
      + (chapter ? link(learnHref(course.id, chapter.id), esc(chapter.title), 'av-wrong-chapter') : '')
      + (timestamp(at) ? '<span>' + esc(timestamp(at)) + '</span>' : '')
      + link('#/repair/' + question.id, '修复错题 <span class="sr-only">' + esc(question.title) + '</span>' + icon('arrow'), 'button primary')
      + link('#/practice/question/' + question.id, '重新练习 <span class="sr-only">' + esc(question.title) + '</span>' + icon('arrow'), 'text-link')
      + '</div></article>').join('') || (query ? empty('没有找到匹配的错题', '按关键词重新搜索或清除筛选。')
      : empty('目前没有待复习的错题', '做完练习后，可在这里打开需要复盘的题目。')));
}
export function worksHTML() {
  const workbooks = Object.entries(state.projects).map(([id, record]) => {
    const project = projects.find((item) => item.id === id);
    if (!project || !record) return '';
    return '<a class="av-card av-work av-project-record" href="#/project/' + esc(id) + '">'
      + illustratedIcon('code') + '<div><h3>'
      + esc(project.title) + '</h3><p>' + (record.complete ? '已完成工作簿' : '进行中') + ' · 已保存 '
      + Object.values(record.notes || {}).filter((note) => typeof note === 'string' && note.trim()).length
      + ' 个阶段</p><small>' + esc(timestamp(record.updated)) + '</small></div>' + icon('arrow') + '</a>';
  }).join('');
  const analyses = analysisRecords().slice().reverse().map((record) => '<article class="av-card av-work av-analysis-work">'
    + '<span class="av-work-type">数据分析</span><h3>' + esc(record.title) + '</h3><p class="av-work-source">'
    + esc(record.sourceName || '分析数据') + ' · ' + record.rowCount + ' 行数据</p><p class="av-analysis-summary">'
    + esc(record.summary.replace(/^#.*\n/, '').trim()) + '</p><small>' + esc(timestamp(record.at)) + '</small>'
    + '<button type="button" class="av-text-button" data-action="account-analysis-export" data-id="' + esc(record.id)
    + '">' + icon('download') + '导出分析摘要</button></article>').join('');
  return sectionDestination('作品记录', '#/computer-studio/project', '打开项目工作室')
    + '<section class="av-work-group"><h3>项目工作簿</h3><div class="av-works-grid">'
    + (workbooks || empty('还没有项目记录', '打开工作室选择项目，提交工作簿后就能从这里继续。')) + '</div></section>'
    + '<section class="av-work-group"><h3>数据分析记录</h3><div class="av-works-grid">'
    + (analyses || empty('还没有保存的分析', '打开数据分析，保存摘要后可从这里导出。')
      + link('#/analysis', '打开数据分析 ' + icon('arrow'), 'button av-record-destination')) + '</div></section>';
}
function sectionDestination(title, href, action) {
  return '<header class="av-record-header"><h2 class="av-subsection-title">' + title + '</h2>'
    + link(href, action + ' ' + icon('arrow'), 'button av-record-destination') + '</header>';
}

const recordedReplayFormats = {
  priorityQueue: { trace:priorityQueueTrace, encode:encodePriorityQueue, input:parameters=>parameters?.operations },
  hashIndex: { trace:hashIndexTrace, encode:encodeHashIndex, input:parameters=>parameters },
};
const measurementReplayEncoders = { searchBenchmark:encodeSearchEvidence, thresholdEvaluation:encodeThresholdReplay };

function recordedReplayHref(record) {
  if (record.type === 'reportSave') return reportSaveReplayHref(record.parameters?.input);
  if (record.type === 'dependencyOrder') return dependencyOrderReplayHref(record.parameters?.input,record.result?.step);
  if (record.type === 'pipelineCycle') return pipelinePracticeReplayHref(record.parameters?.input,record.result?.step);
  if (record.type === 'gaussianElimination') return eliminationReplayHref(record.parameters?.input,record.result?.step);
  if (record.type === 'nearClipping') return nearClipReplayHref(record.parameters?.input,record.result?.step);
  if (record.type === 'boundedBuffer') return boundedBufferReplayHref(record.parameters?.input,record.result?.step);
  if (record.type === 'pca' && record.parameters?.input) {
    return pcaReplayHref(record.parameters.input,record.result?.step);
  }
  if (record.type === 'groupedValidation') {
    const { scenario='classroom', split } = record.parameters ?? {};
    return groupAuditReplayHref({ scenario, split },record.result?.step ?? record.parameters?.step);
  }
  if (Object.hasOwn(measurementReplayEncoders,record.type)) {
    try { return '#/experiments/'+record.type+'/replay/' + measurementReplayEncoders[record.type](record.parameters); }
    catch { return ''; }
  }
  const step = record.result?.step;
  if (!Object.hasOwn(recordedReplayFormats,record.type) || !Number.isSafeInteger(step) || step < 0) return '';
  const { trace,encode,input } = recordedReplayFormats[record.type];
  const fixture = input(record.parameters);
  try {
    if (step >= trace(fixture).length) return '';
    return '#/experiments/' + record.type + '/replay/' + encode(fixture) + '/' + step;
  } catch {
    return '';
  }
}

export function experimentsHTML() {
  const query = recordQuery(view.accountExperimentQuery);
  const scheduleTimes = new Map();
  for (const record of state.experiments) {
    const key = schedulingRecordKey(record);
    if (key) scheduleTimes.set(key,(scheduleTimes.get(key) || 0) + 1);
  }
  const matching = state.experiments.filter(record => !query || recordQuery([
    labNames[record.type] || '', timestamp(record.at), record.result?.observation || '',
  ].join(' ')).includes(query));
  const records = matching.slice().reverse().map((record) => {
    const type = typeof record.type === 'string' && Object.hasOwn(labNames, record.type) ? record.type : '';
    const scheduleKey = schedulingRecordKey(record);
    const replayHref = scheduleTimes.get(scheduleKey) === 1
      ? '#/experiments/scheduler/saved/' + scheduleKey : recordedReplayHref(record);
    const replayLink = replayHref
      ? link(replayHref,'重放此记录 ' + icon('arrow'),'button primary')
      : type ? link('#/experiments/' + type,'再次实验 ' + icon('arrow'),'button primary') : '';
    return '<article class="av-card av-note av-saved-experiment">' + illustratedIcon('lab') + '<div><header><div><h3>'
      + esc(type ? labNames[type] : '实验记录') + '</h3><small>' + esc(timestamp(record.at)) + '</small></div>' + replayLink + '</header>'
      + experimentResult(record, type)
      + '<details><summary>查看参数与完整结果</summary><pre>' + esc(JSON.stringify({ parameters: record.parameters || {}, result: record.result || {} }, null, 2)) + '</pre></details>'
      + '</div></article>';
  }).join('');
  return sectionDestination('保存的实验', '#/computer-visual', '打开可视化实验')
    + (state.experiments.length ? '<form id="account-experiment-search" class="av-card av-experiment-search"><label>'
      + '搜索实验记录<input name="query" type="search" value="' + esc(view.accountExperimentQuery || '') + '" placeholder="实验名、保存时间或观察笔记"></label>'
      + '<button type="submit" class="primary">搜索</button>'
      + (query ? actionButton('account-experiment-reset', '清除筛选', '', 'av-text-button') : '')
      + '<p role="status">显示 ' + matching.length + ' / ' + state.experiments.length + ' 条</p></form>' : '')
    + (records || (query ? empty('没有找到匹配的实验', '可更换关键词，或清除筛选查看全部记录。')
      : empty('还没有实验记录', '在实验中保存参数与结果，便于之后比较和复查。')));
}

function experimentResult(record, type) {
  const definition = advancedDefinitions[type] || extensionDefinitions[type];
  const savedResult = record.result || {};
  const result = record.type === 'vector' ? { x:savedResult.sum?.[0], y:savedResult.sum?.[1], length:savedResult.magnitude, ...savedResult } : savedResult;
  const valueText = (value, unit) => value === null || value === undefined ? '未定义'
    : typeof value === 'number' ? (unit === '%' ? value * 100 : value).toLocaleString('zh-CN', { maximumFractionDigits: 3 }) + (unit ? ' ' + unit : '')
      : typeof value === 'object' ? JSON.stringify(value) : String(value);

  const metrics = definition?.metrics?.map(([key, label, unit]) => {
    const baselineValue = result.baseline?.metrics?.[key];
    const baseline = Number.isFinite(baselineValue) ? '<small>对照 ' + esc(valueText(baselineValue, unit)) + '</small>' : '';
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(valueText(result[key], unit)) + baseline + '</dd></div>';
  }).join('');
  return (metrics ? '<dl class="av-experiment-results">' + metrics + '</dl>' : '')
    + (typeof result.observation === 'string' && result.observation.trim() ? '<div class="av-experiment-observation"><strong>我的观察</strong><p>' + esc(result.observation) + '</p></div>' : '');
}
export function progressHTML(progress = learningDashboard(state).progress) {
  return progress.map(({ id, label, done, total, href }) => '<div class="av-progress-row">'
    + link(href, esc(label), 'av-progress-subject')
    + '<progress value="' + done + '" max="' + (total || 1) + '" aria-label="' + esc(label) + '" id="av-progress-' + esc(id) + '"></progress>'
    + '<span>' + done + ' / ' + total + ' 章</span></div>').join('');
}
function recentHTML(recent) {
  return '<section class="av-card av-overview-recent"><h2>' + icon('book') + '最近学习</h2>'
    + (recent.length ? '<ul>' + recent.map(({ at, title, courseTitle, href, activity }) => {
      const date = at ? new Date(at) : null;
      const dateLabel = date && Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(date) : '';
      const entryDate = dateLabel ? '<time datetime="' + esc(date.toISOString()) + '">' + esc(dateLabel) + '</time>'
        : '<span>' + esc(activity || '上次阅读') + '</span>';
      return '<li>' + link(href, icon('book') + '<span class="av-recent-title"><strong>' + esc(title) + '</strong><span>'
        + esc(courseTitle) + '</span></span>' + entryDate + icon('arrow')) + '</li>';
    }).join('') + '</ul>' : '<p>打开课程或完成一次练习后，记录会显示在这里。</p>') + '</section>';
}
function overviewHTML() {
  const { resume, goal, recent, progress, review, plan, coding } = learningDashboard(state, {
    coding: readCodingDashboardCounts(codingExercises),
  });
  const codingPassed = coding.languages.reduce((total, language) => total + language.completed, 0);
  const draft = latestCodingDraft();
  const todo = [
    ['project', goal ? (goal.next ? '继续目标路线' : '回看目标路线') : '选择学习目标', goal?.href || '#/computer/path',
      goal ? goal.title + ' · ' + goal.completed + ' / ' + goal.total + ' 步' : ''],
    ['practice', review.wrong ? '复盘错题' : '复习待办', review.wrong ? '#/me/wrong' : review.href,
      review.wrong ? review.wrong + ' 道' : review.due ? review.due + ' 章可复习' : ''],
    ['calendar', '查看学习计划', '#/me/plan', plan.items.length ? '今天 ' + plan.items.length + ' 项' : ''],
    ['code', draft ? '续写 ' + draft.title : '继续写代码', draft?.href || coding.href,
      draft?.languageLabel || (codingPassed ? codingPassed + ' 次通过' : '')],
  ];
  return '<div class="av-overview-grid"><section class="av-card av-overview-continue">'
    + '<img class="av-continue-art" src="assets/learning-archive-continue.webp" alt="" width="309" height="176">'
    + '<div class="av-continue-copy"><h2>' + icon('play') + (resume.isReview ? '回顾课程' : resume.isFallback ? '开始学习' : '继续学习') + '</h2><h3>'
    + esc(resume.title) + '</h3><p>' + esc(resume.courseTitle) + '</p>'
    + '<div class="av-current-progress"><progress value="' + resume.done + '" max="' + resume.total + '" aria-label="当前课程已完成章节"></progress>'
    + '<span>已完成 ' + resume.done + ' / ' + resume.total + ' 章</span></div>'
    + link(resume.href, (resume.isFallback ? '进入课程 ' : resume.isNext ? '阅读下一章 ' : resume.isReview ? '回顾章节 ' : '继续阅读 ') + icon('arrow'), 'button primary') + '</div></section>'
    + '<section class="av-card av-overview-today"><h2>' + illustratedIcon('calendar') + '今天要做</h2><ul>'
    + todo.map(([glyph, label, href, count]) => '<li>' + link(href, illustratedIcon(glyph) + '<strong>' + esc(label) + '</strong>'
      + (count ? '<span>' + esc(count) + '</span>' : '') + icon('arrow')) + '</li>').join('') + '</ul></section>'
    + recentHTML(recent) + '<section class="av-card av-overview-progress"><h2>' + icon('chart') + '课程完成度</h2><div>'
    + progressHTML(progress) + '</div></section></div>';
}
function backupPage() {
  return '<div class="av-backup"><section class="av-card"><h2>' + icon('download') + '导出学习记录</h2>'
    + '<p>保存课程进度、计划、笔记、错题、实验和作品记录。代码工作台的草稿仍保存在原浏览器中。</p>'
    + button('export-data', icon('download') + '下载备份文件', 'primary') + '</section>'
    + '<section class="av-card"><h2>' + icon('upload') + '从备份恢复</h2><form id="account-backup-form">'
    + '<label for="account-backup-file">' + esc(siteName) + '备份文件</label>'
    + '<input id="account-backup-file" type="file" accept=".json,application/json" required aria-describedby="account-backup-status">'
    + '<p id="account-backup-status" role="status">选取文件后，这里会显示备份内的记录数量。</p>'
    + '<fieldset hidden><legend>核对后应用备份</legend><label><input name="confirm" type="checkbox" required>'
    + '用备份替换当前学习记录</label><button type="submit" class="primary">应用备份</button></fieldset>'
    + '</form></section></div>';
}
function readingSettings() {
  return '<section class="av-card av-reading-panel">'
    + '<h2>' + illustratedIcon('settings') + '阅读偏好</h2><div class="av-reading-grid"><div class="settings-list"><label><input type="checkbox" data-setting="largeText" '
    + (state.settings.largeText ? 'checked' : '') + '><span><strong>放大正文文字</strong><span>增大课程、实验说明和笔记的字号。</span></span></label>'
    + '<label><input type="checkbox" data-setting="reducedMotion" ' + (state.settings.reducedMotion ? 'checked' : '')
    + '><span><strong>减少界面动效</strong><span>降低背景动效，实验仍可手动播放和单步。</span></span></label></div>'
    + '<aside class="av-reading-preview"><h3>正文预览</h3><p>设备完成后，线程先进入就绪队列。等调度器分配 CPU，线程才继续运行。</p></aside></div></section>';
}
function learningIndex(tab) {
  return '<aside class="av-index"><nav class="av-nav" aria-label="学习工作台">'
    + myLinks.map(([id, label, glyph]) => '<a href="#/me/' + id + '"'
      + (tab === id ? ' aria-current="page"' : '')
      + '>' + illustratedIcon(glyph) + '<span>' + esc(label) + '</span></a>').join('') + '</nav></aside>';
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
  if (tab === 'data') body = backupPage();
  if (tab === 'settings') body = readingSettings();
  const hero = '<header class="av-hero" data-shiji="reflect">'
    + '<picture><source media="(max-width: 660px)" srcset="assets/learning-archive-pocket.webp" width="467" height="294">'
    + '<img src="assets/learning-archive-desk.webp" width="812" height="219" alt="" fetchpriority="high"></picture>'
    + '<div class="av-hero-copy"><h1>' + (tab === 'overview' ? '我的学习' : esc(title)) + '</h1><p>'
    + esc(tabSubtitles[tab]) + '</p></div></header>';
  return '<div class="page account-v2 account-tab-' + tab + '">'
    + (tab === 'overview' ? hero : '') + '<div class="av-layout">' + learningIndex(tab)
    + '<div class="av-main">' + (tab === 'overview' ? '' : hero) + body + '</div></div></div>';
}
export function about() {
  return '<div class="page"><h1>' + esc(siteName) + '</h1><p>系统学习与交互实践平台</p>' + link('#/courses', '探索课程 ' + icon('arrow'), 'button primary') + '</div>';
}

const backupPreviews = new WeakMap();

async function previewBackup(input) {
  const form = input.form;
  const status = form.querySelector('#account-backup-status');
  const confirmation = form.querySelector('fieldset');
  const file = input.files[0];
  backupPreviews.delete(form);
  confirmation.hidden = true;
  form.elements.namedItem('confirm').checked = false;
  if (!file) {
    status.textContent = '选取文件后，这里会显示备份内的记录数量。';
    return;
  }
  if (file.size > backupSizeLimit) {
    status.textContent = '请选择 6 MB 以内的' + siteName + '备份文件。';
    return;
  }
  status.textContent = '正在读取备份…';
  let result;
  try {
    result = readLearningBackup(await file.text());
  } catch {
    result = { error: '无法读取所选文件，请重新选择。' };
  }
  if (!form.isConnected || input.files[0] !== file) return;
  if (result.error) {
    status.textContent = result.error;
    return;
  }
  const { lessons, notes, plans, experiments } = result.counts;
  status.textContent = '这份备份含有 ' + lessons + ' 个已完成章节、' + notes + ' 条笔记、'
    + plans + ' 项计划和 ' + experiments + ' 份实验记录。';
  backupPreviews.set(form, { file, state: result.state });
  confirmation.hidden = false;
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
  notify(downloadText(siteName + '-学习笔记.md', noteMarkdown(list), 'text/markdown')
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
  if (action === 'account-experiment-reset') { view.accountExperimentQuery = ''; render(); return true; }
  if (action === 'account-wrong-reset') { view.accountWrongQuery = ''; render(); return true; }
  if (action === 'account-notes-export') { exportNotes(noteEntries(value !== 'all')); return true; }
  if (action === 'account-note-export') { exportNotes(noteEntries(false).filter((entry) => entry.key === key)); return true; }
  if (action === 'account-analysis-export') {
    const record = analysisRecords().find((item) => item.id === id);
    if (!record) { notify('这份分析记录已不存在。'); return true; }
    const text = '# ' + record.title + '\n\n来源：' + record.sourceName + '\n\n数据行数：' + record.rowCount
      + '\n\n记录时间：' + timestamp(record.at) + '\n\n## 分析摘要\n\n' + record.summary + '\n';
    notify(downloadText(siteName + '-分析摘要.md', text, 'text/markdown') ? '分析摘要已导出' : '导出未完成，请重试。'); return true;
  }
  return false;
}
export function handleAccountChange(event, render = () => {}) {
  const element = event.target;
  if (element?.id === 'account-backup-file') {
    void previewBackup(element);
    return true;
  }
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
  if (form?.id === 'account-backup-form') {
    event.preventDefault();
    const backup = backupPreviews.get(form);
    const file = form.querySelector('#account-backup-file').files[0];
    if (!backup || backup.file !== file || !form.elements.namedItem('confirm').checked) return true;
    if (!saveState(backup.state)) {
      notify('无法写入备份，请检查浏览器的存储空间。');
      return true;
    }
    Object.assign(state, backup.state);
    applySettings();
    render();
    notify('已从备份恢复学习记录。');
    return true;
  }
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
  if (form?.id === 'account-experiment-search') {
    event.preventDefault(); view.accountExperimentQuery = field(form, 'query').trim(); render(); return true;
  }
  if (form?.id === 'account-wrong-search') {
    event.preventDefault(); view.accountWrongQuery = field(form, 'query').trim(); render(); return true;
  }
  return false;
}
