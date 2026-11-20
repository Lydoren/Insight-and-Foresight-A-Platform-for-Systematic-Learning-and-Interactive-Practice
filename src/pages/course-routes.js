import { courseBy, esc, icon, learnHref, link, missing, state, questions } from '../core/context.js';
import { labsForChapter } from '../labs/course-labs.js';
import { labDefinitions } from '../labs/index.js';
import { coursePaths, courseRouteEntry, stageCourseIds } from '../content/course-paths.js';
import { courseDependencies } from '../content/course-system.js';
import { teachingPlans } from '../content/teaching-plans.js';
import { extensionForStage } from '../content/lesson-extensions.js';
import { specialties } from '../content/specialties.js';
import { teachingFrame, teachingNavigation, stepNumber } from '../components/teaching-layout.js';

function stageProgress(stage) {
  const keys = stageCourseIds(stage).flatMap(id =>
    courseBy(id).chapters.map(chapter => id + '/' + chapter.id));
  const completed = new Set(state.completed);
  return { keys, remaining: keys.find(key => !completed.has(key)), done: keys.filter(key => completed.has(key)).length };
}

export function routeApplications(unit) {
  if (!unit.extensions.length) return '';
  const branches = unit.extensions.map(branch =>
    '<li><div><span>进阶应用</span> '
    + link(learnHref(branch.courseId), esc(courseBy(branch.courseId).title))
    + '</div><p>' + esc(branch.focus) + '</p></li>').join('');
  const checks = unit.checkpoints.map(check => '<li>' + esc(check) + '</li>').join('');
  return '<div class="route-applications"><ul>' + branches
    + '</ul><h4>检验理解</h4><ul class="route-checkpoints">' + checks + '</ul></div>';
}

function sequenceRow({ courseId, focus }, index) {
  const course = courseBy(courseId);
  const { unit } = courseRouteEntry(courseId);
  const advanced = unit.courseId !== courseId;
  const completed = new Set(state.completed);
  const next = course.chapters.find(chapter => !completed.has(course.id + '/' + chapter.id)) || course.chapters[0];
  const labs = [...new Set(course.chapters.flatMap(chapter => labsForChapter(chapter.id)))];
  const count = questions.filter(question => question.courseId === courseId).length;
  const tools = '<nav class="route-course-tools" aria-label="' + esc(course.title) + '学习入口">'
    + link(learnHref(courseId, next.id), '学习 ' + icon('arrow'))
    + link('#/practice/course/' + courseId, count + ' 道练习')
    + labs.map(id => link('#/experiments/' + id, esc(labDefinitions[id].label))).join('') + '</nav>';
  return '<li><span class="teaching-index" aria-hidden="true">' + (index + 1)
    + '</span><div><h4>' + link(learnHref(courseId), esc(course.title) + ' ' + icon('arrow'))
    + (advanced ? ' <span class="route-branch">进阶应用</span>' : '') + '</h4><p>' + esc(focus)
    + '</p>' + tools + '</div></li>';
}

function stagePrerequisites(sequence) {
  const rows = sequence.flatMap(({ courseId }) => {
    const prior = courseDependencies[courseId] || [];
    if (!prior.length) return [];
    return '<li><strong>' + esc(courseBy(courseId).title) + '</strong> ' + prior.map(id =>
      link(learnHref(id), esc(courseBy(id).title))).join('、') + '</li>';
  });
  return rows.length ? '<details class="route-prerequisites"><summary>查看课程先修</summary><ul>'
    + rows.join('') + '</ul></details>' : '';
}

export function courseRoutePage(subject = 'math', stageId) {
  if (!Object.hasOwn(coursePaths, subject)) return missing();
  const { stages } = coursePaths[subject];
  const progress = stages.map(stageProgress);
  const selected = stages.find(stage => stage.id === stageId)
    || stages.find((_, index) => progress[index].remaining) || stages[0];
  const position = stages.indexOf(selected);
  const { keys, remaining, done } = progress[position];
  const { question, objectives, sequence, pitfall, bridge } = teachingPlans[subject].stages[selected.id];
  const navigation = teachingNavigation({
    label: '学习阶段', route: 'routes', subject, stages, selected, stageLabel: stage => stage.title,
  });
  const extension = extensionForStage(subject, selected.id);
  const objectiveRows = objectives.map(text => '<li>' + esc(text) + '</li>').join('');
  const content = [
    '<section class="teaching-content" aria-labelledby="route-stage-title">',
    '<div class="route-title-row"><div><p class="teaching-kicker">阶段 ' + stepNumber(position) + '</p>',
    '<h2 id="route-stage-title" tabindex="-1">' + esc(selected.title) + '</h2></div>',
    '<div class="route-stage-actions">',
    link('#/learn/' + (remaining || keys[0]), (remaining ? '继续学习' : '回顾本阶段') + ' ' + icon('arrow'), 'button teaching-primary'),
    link('#/practicum/' + subject + '/' + selected.id, '打开阶段实训', 'button teaching-outline'),
    '<span class="route-progress" aria-label="已完成 ' + done + ' 章，共 ' + keys.length + ' 章">' + done + ' / ' + keys.length + ' 章</span>',
    '</div></div><p class="teaching-scenario">' + esc(question) + '</p>',
    '<div class="teaching-section route-objectives"><section><h3>学完可以做到</h3><ul>' + objectiveRows + '</ul></section>',
    '<section><h3>容易混淆的地方</h3><p>' + esc(pitfall) + '</p></section></div>',
    '<section class="teaching-section"><h3>建议学习顺序</h3><ol class="route-sequence">'
      + sequence.map(sequenceRow).join('') + '</ol>' + stagePrerequisites(sequence) + '</section>',
    extension ? '<section class="teaching-section teaching-handoff"><h3>进阶讲解</h3><p>' + esc(extension.intro)
      + '</p><nav aria-label="阶段拓展">' + link(learnHref(extension.courseId, extension.chapterId), esc(extension.title) + ' ' + icon('arrow'))
      + (extension.walkthrough ? link('#/walkthrough/' + subject + '/' + extension.walkthrough, '打开分步推演') : '')
      + '</nav></section>' : '',
    '<section class="teaching-section teaching-handoff"><h3>阶段检验</h3><p>' + esc(selected.goal) + '</p><p>' + esc(bridge) + '</p>',
    '<nav aria-label="课程路线相关入口">' + link('#/series/' + subject, '进入学科系列')
      + (specialties[subject] ? link('#/specialty/' + subject, esc(specialties[subject].title) + ' ' + icon('arrow')) : '')
      + (stages[position + 1] ? link('#/routes/' + subject + '/' + stages[position + 1].id, '下一阶段 ' + icon('arrow')) : '')
      + '</nav></section></section>',
  ].join('');
  const subtitles = {
    math: '从数量、空间和变化走向模型。',
    cs: '从软件基础到可靠系统。',
    physics: '从运动和守恒走向工程检验。',
    data: '从可信记录到可复查的结论。',
  };
  return teachingFrame({
    subject, route: 'routes', heading: '课程路线', subtitle: subtitles[subject], navigation, content,
  });
}
