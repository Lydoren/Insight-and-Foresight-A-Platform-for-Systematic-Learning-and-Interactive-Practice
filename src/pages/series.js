import { expansionDefinitions } from '../labs/expansion.js';
import { courseBy, esc, icon, learnHref, link, missing, questions, state, view } from '../core/context.js';
import { getSubject, subjectList } from '../core/subjects.js';
import { learningSystems, courseDependencies } from '../content/course-system.js';
import { coursePaths, stageCourseIds } from '../content/course-paths.js';
import { specialties } from '../content/specialties.js';
import { routeApplications } from './course-routes.js';

const chapterKey = (course, chapter) => course.id + '/' + chapter.id;
const coursePrerequisites = id => (courseDependencies[id] || []).map(courseBy).filter(Boolean);
const formatNumber = value => String(value).padStart(2, '0');

function nextChapter(course, completed) {
  return course.chapters.find(chapter => !completed.has(chapterKey(course, chapter)));
}

function stageNavigation(subject, stages, selected, completed) {
  return '<div class="series-stage-tabs" role="group" aria-label="选择学习阶段">'
    + stages.map((stage, index) => {
      const keys = stageCourseIds(stage).map(courseBy).flatMap(course =>
        course.chapters.map(chapter => chapterKey(course, chapter)));
      const done = keys.filter(key => completed.has(key)).length;
      return '<button type="button" data-action="series-stage" data-subject="' + esc(subject)
        + '" data-value="' + esc(stage.id) + '" aria-controls="series-stage-panel" aria-pressed="' + (stage === selected)
        + '"><span class="series-stage-number" aria-hidden="true">' + formatNumber(index + 1)
        + '</span><span><strong>' + esc(stage.title) + '</strong><small>已学 ' + done + ' / ' + keys.length
        + ' 章</small></span></button>';
    }).join('') + '</div>';
}

function courseRow(unit, index, completed) {
  const course = courseBy(unit.courseId);
  const chapter = nextChapter(course, completed);
  const started = course.chapters.some(item => completed.has(chapterKey(course, item)));
  const label = started ? (chapter ? '继续课程' : '回顾课程') : '进入课程';
  return '<li class="series-course-row' + (unit.focus ? ' series-branch-row' : '') + '"><span class="series-course-number" aria-hidden="true">'
    + formatNumber(index + 1) + '</span><h3>' + esc(unit.title || course.title)
    + (unit.focus ? ' <span class="series-branch-label">应用</span>' : '') + '</h3><p>'
    + esc(unit.focus || unit.summary || course.summary) + '</p>'
    + '<a class="series-course-link" href="' + learnHref(course.id, chapter?.id)
    + '" aria-label="' + label + '：' + esc(course.title) + '">' + label + icon('arrow') + '</a></li>';
}

function courseDetails(stage) {
  return '<details class="series-course-details"><summary>查看课程目标、先修与应用分支</summary>'
    + stage.units.map(unit => {
      const course = courseBy(unit.courseId);
      const prerequisites = coursePrerequisites(course.id);
      return '<section><h3>' + esc(course.title) + '</h3><p>' + esc(course.outcome) + '</p>'
        + (prerequisites.length ? '<p>建议先学 ' + prerequisites.map(prior =>
          link(learnHref(prior.id), esc(prior.title))).join('、') + '</p>' : '')
        + routeApplications(unit) + '</section>';
    }).join('') + '</details>';
}

function stageGuide(subject, stage, system, targetCourse) {
  const stageIds = stageCourseIds(stage);
  const sameStage = new Set(stageIds);
  const labs = Object.entries(expansionDefinitions).filter(([, definition]) => sameStage.has(definition.courseId));
  const prior = [...new Set(stageIds.flatMap(id => courseDependencies[id] || []))]
    .filter(id => !sameStage.has(id)).map(courseBy).filter(Boolean);
  const practice = questions.find(question => question.courseId === targetCourse.id);
  return '<aside class="series-stage-guide" aria-labelledby="series-guide-heading">'
    + '<h2 id="series-guide-heading">本阶段怎么学</h2>'
    + '<section><h3>开始前</h3>'
    + (prior.length ? '<ul>' + prior.map(course => '<li>' + link(learnHref(course.id), esc(course.title))
      + '</li>').join('') + '</ul>' : '<ul>' + system.entry.map(item => '<li>' + esc(item) + '</li>').join('') + '</ul>')
    + '</section><section><h3>学完可以做到</h3><p>' + esc(stage.goal) + '</p>'
    + link('#/routes/' + subject + '/' + stage.id, '查看学习路线 ' + icon('arrow'))
    + '</section><section><h3>继续实践</h3>'
    + (practice ? link('#/practice/question/' + practice.id, '练习《' + esc(targetCourse.title) + '》 ' + icon('arrow')) : '')
    + labs.map(([id, definition]) => link('#/experiments/' + id, esc(definition.label) + ' ' + icon('arrow'))).join('')
    + link('#/practicum/' + subject + '/' + stage.id, '进入阶段实训 ' + icon('arrow'))
    + '</section></aside>';
}

function resourceLinks(subject, courses, outcome) {
  const specialty = specialties[subject];
  const experiment = courses.flatMap(course => course.chapters).find(chapter => chapter.simulation)?.simulation;
  return '<details class="series-resources"><summary>更多学习入口</summary><p>' + esc(outcome) + '</p>'
    + '<nav aria-label="更多学习入口">'
    + link('#/pathways/'+subject,'学习路径规划') + link('#/map/route/' + subject, '知识先修图') + link('#/map/' + subject, '知识图谱')
    + (experiment ? link('#/experiments/' + experiment, '交互实验') : '')
    + link('#/practice/' + subject, '练习中心') + link('#/projects/' + subject, '项目实践')
    + link('#/studies/subject/' + subject, '学科专题研习') + link('#/compare/' + subject, '方法对照')
    + link('#/diagnose/' + subject, '问题诊断') + link('#/validate/' + subject, '验证工作台')
    + link('#/practicum/' + subject, '综合实训')
    + link('#/model-check/' + subject, '模型检验')
    + (specialty ? link('#/specialty/' + subject, esc(specialty.title)) : '')
    + link('#/walkthrough/' + subject, '分步推演') + link('#/review', '复习工作台')
    + '</nav></details>';
}

export function series(id, stageId) {
  if (id === 'computing') id = 'cs';
  const subject = getSubject(id);
  const system = learningSystems[id];
  if (!subject || !system) return missing();

  const completed = new Set(state.completed);
  const stages = coursePaths[id].stages;
  const allCourses = stages.flatMap(stageCourseIds).map(courseBy);
  const saved = state.lastLesson;
  const [savedCourseId, savedChapterId] = typeof saved === 'string'
    ? saved.split('/') : [saved?.courseId, saved?.chapterId];
  const savedCourse = allCourses.find(course => course.id === savedCourseId);
  const savedChapter = savedCourse?.chapters.find(chapter => chapter.id === savedChapterId);
  const suggested = savedCourse || allCourses.find(course => nextChapter(course, completed)) || allCourses[0];
  const stage = stages.find(item => item.id === stageId)
    || stages.find(item => item.id === view.seriesStages?.[id])
    || stages.find(item => stageCourseIds(item).includes(suggested.id));
  const stageCourses = stageCourseIds(stage).map(courseBy);
  const resume = stageCourses.includes(savedCourse) && nextChapter(savedCourse, completed);
  const course = resume ? savedCourse : stageCourses.find(item => nextChapter(item, completed)) || stageCourses[0];
  const savedUnfinished = resume && savedChapter && !completed.has(chapterKey(course, savedChapter));
  const chapter = savedUnfinished ? savedChapter : nextChapter(course, completed) || course.chapters[0];
  const stageStarted = stageCourses.some(item => item.chapters.some(ch => completed.has(chapterKey(item, ch))));
  const resumeLabel = savedCourse === course || stageStarted ? '继续学习' : '开始学习';
  const description = system.stages.find(item => item.id === stage.id).description;

  const subjects = subjectList.map(item => '<a href="#/series/' + esc(item.id) + '"'
    + (item.id === id ? ' aria-current="page"' : '') + '>' + esc(item.title) + '</a>').join('');

  return '<div class="page series-core" data-subject="' + esc(id) + '">'
    + '<header class="series-core-hero"><div>'
    + link('#/courses', '课程体系', 'series-core-kicker')
    + '<h1>' + esc(subject.title) + '</h1><p>' + esc(system.title) + '</p>'
    + '<a href="' + learnHref(course.id, chapter.id) + '" class="button primary series-resume" aria-label="'
    + resumeLabel + '：' + esc(course.title) + ' · ' + esc(chapter.title) + '">' + resumeLabel + icon('arrow') + '</a>'
    + '</div><img src="assets/series-core-' + esc(id) + '.jpg" alt="" class="series-core-art" fetchpriority="high"></header>'
    + '<nav class="series-subject-tabs" aria-label="切换学科">' + subjects + '</nav>'
    + stageNavigation(id, stages, stage, completed)
    + '<div class="series-stage-layout"><section id="series-stage-panel" aria-labelledby="series-stage-heading">'
    + '<header><h2 id="series-stage-heading">' + esc(stage.title) + '</h2><p>' + esc(description) + '</p></header>'
    + '<ol class="series-course-list">' + stage.units.flatMap(unit => [unit, ...unit.extensions]).map((unit, index) => courseRow(unit, index, completed)).join('') + '</ol>'
    + courseDetails(stage) + '</section>' + stageGuide(id, stage, system, course) + '</div>'
    + resourceLinks(id, allCourses, system.outcome) + '</div>';
}
