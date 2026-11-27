import {
  courses, questions, icon, esc, link, state, view, courseBy, nodeBy, lessonKey,
  learnHref, button, title, pills, crumb, persist, missing, subjectList, getSubject, labNames,
} from '../core/context.js';
import { chapterConsolidations, coursePaths, courseRouteEntry, stageCourseIds } from '../content/course-paths.js';
import { courseArt } from '../components/course-art.js';
import { studiesForCourse } from '../content/studies.js';
import { extensionForLesson } from '../content/lesson-extensions.js';
import { labsForChapter } from '../labs/course-labs.js';
import { workedSteps } from '../components/worked-steps.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { coreTopicSection } from '../components/core-topic.js';
import { courseAssignmentSection } from '../components/course-assignment.js';
import { openAssignments } from '../content/open-assignments.js';
import { modelCases } from '../content/model-cases.js';

function lessonExtension(unit) {
  if (!unit) return '';
  return '<section class="lesson-extension" aria-labelledby="lesson-extension-title">'
    + '<p class="lesson-extension-label">进阶讲解</p><h2 id="lesson-extension-title">' + esc(unit.title) + '</h2>'
    + '<p>' + esc(unit.intro) + '</p><ol>' + unit.steps.map(step => '<li>' + esc(step) + '</li>').join('')
    + '</ol><p><strong>适用条件</strong> ' + esc(unit.boundary) + '</p>'
    + '<p><strong>动手自查</strong> ' + esc(unit.check.prompt) + '</p><details><summary>核对参考答案</summary><p>'
    + esc(unit.check.answer) + '</p></details>'
    + (unit.walkthrough ? link('#/walkthrough/' + unit.subject + '/' + unit.walkthrough, '打开分步推演 ' + icon('arrow'), 'button') : '')
    + '</section>';
}

function subjectTheme(id) {
  const visual = getSubject(id)?.visual;
  return 'style="--learning-accent:' + esc(visual?.accent || '#59705a')
    + ';--learning-soft:' + esc(visual?.soft || '#e7ede1') + '"';
}
function subjectIcon(id) { return getSubject(id)?.visual.icon || 'book'; }
function subjectLabel(id) { return getSubject(id)?.title || '综合学习'; }

function workedFigure(chapter) {
  if (chapter.id !== 'numerical-integral') return '';
  return '<figure class="lesson-worked-figure"><svg viewBox="0 0 500 225" role="img" aria-label="在0到2上，用两个宽为1的梯形近似x平方曲线下的面积。梯形总面积为3，大于精确面积三分之八。">'
    + '<path d="M50 190V150H450M50 30H450" class="worked-grid"/>'
    + '<path d="M50 190L250 150V190ZM250 190V150L450 30V190Z" class="worked-area"/>'
    + '<path d="M50 190H470M50 200V15" class="worked-axis"/>'
    + '<path d="M50 190Q250 190 450 30" class="worked-curve"/>'
    + '<path d="M50 190L250 150L450 30M250 150V190M450 30V190" class="worked-trapezoid"/>'
    + '<g class="worked-points"><circle cx="50" cy="190" r="4"/><circle cx="250" cy="150" r="4"/><circle cx="450" cy="30" r="4"/></g>'
    + '<g class="worked-labels"><text x="45" y="214">0</text><text x="245" y="214">1</text><text x="445" y="214">2</text><text x="28" y="155">1</text><text x="28" y="35">4</text><text x="476" y="195">x</text><text x="60" y="25">y</text><text x="300" y="110">y = x²</text></g></svg>'
    + '<figcaption><span><i></i>曲线 y = x²</span><span><i class="trapezoid-key"></i>梯形上边</span><strong>2 等分：T = 3</strong></figcaption></figure>';
}

function reasoningSection(chapter, subject) {
  const depth = chapter.depth;
  if (!depth) return '';
  return '<section class="lesson-worked" aria-label="推演例题"><div class="lesson-worked-heading"><h2>'
    + icon('target') + '推演例题</h2></div><p class="lesson-case">' + esc(depth.scenario) + '</p>'
    + workedSteps(chapter.id + ':example', depth.steps, { subject, predict: true, figure: workedFigure(chapter) }) + '</section>'
    + '<div class="lesson-depth-pair"><section class="lesson-misconception"><h3>常见误区</h3><p>'
    + esc(depth.mistake) + '</p></section><section class="lesson-transfer"><h3>换个场景试试</h3><p>'
    + esc(depth.transfer) + '</p></section></div>';
}

function keyPointsSection(chapter) {
  const repeated = new Set([chapter.formula, ...(chapter.depth?.steps || []), chapter.depth?.mistake, chapter.depth?.transfer]);
  const points = chapter.keyPoints.filter(point => !repeated.has(point));
  return points.length ? '<h3>这一节的要点</h3><ul class="key-points">'
    + points.map(point => '<li>' + esc(point) + '</li>').join('') + '</ul>' : '';
}

function caseStudySection(chapter, course) {
  const study = chapter.caseStudy;
  if (!study) return '';
  const sameTitle = study.title === chapter.title;
  return '<section class="lesson-case-study" aria-label="综合应用"><header>'
    + (sameTitle ? '<h2>案例情境</h2>' : '<span>综合应用</span><h2>' + esc(study.title) + '</h2>') + '</header>'
    + '<div class="lesson-case-intro"><p>' + esc(study.scenario) + '</p><div class="lesson-case-art" aria-hidden="true">' + courseArt(course.id) + '</div></div>'
    + '<h3>建立方法，核对结果</h3>' + workedSteps(chapter.id + ':case', study.steps, { subject: course.subject, predict: true })
    + '<section class="lesson-model-boundary"><h3>方法的边界</h3><p>' + esc(study.mistake) + '</p></section>'
    + '<details class="lesson-understanding"><summary>检查理解</summary><p>' + esc(study.transfer) + '</p>' + link('#/practice/concept/'+chapter.concepts[0],'进入练习 '+icon('arrow'),'text-link') + '</details></section>';
}

export function lesson(courseId, chapterId) {
  const course = courseBy(courseId);
  const chapter = course?.chapters.find((item) => item.id === chapterId) || course?.chapters[0];
  if (!course || !chapter) return missing();
  if (chapterId && chapter.id!==chapterId) return missing(learnHref(course.id),'查看课程目录');
  const key = lessonKey(course, chapter);
  state.lastLesson = key; persist();
  const additionalLabs = labsForChapter(chapter.id).filter(id => id !== chapter.simulation);
  const concepts = (chapter.concepts || course.concepts).map(nodeBy).filter(Boolean);
  const index = course.chapters.indexOf(chapter); const next = course.chapters[index + 1];
  const stage = courseRouteEntry(course.id)?.stage;
  const sequence = coursePaths[course.subject]?.stages.flatMap(stageCourseIds) || [];
  const shared = chapterConsolidations[key];
  const canonical = shared && courseBy(shared.canonical.courseId)?.chapters.find(item => item.id === shared.canonical.chapterId);
  const body = chapter.body.map(paragraph => '<p>' + esc(paragraph) + '</p>').join('');
  const reading = canonical
    ? '<section class="lesson-shared-foundation"><h2>共用讲解</h2>'
      + link(learnHref(shared.canonical.courseId, canonical.id), esc(canonical.title) + ' ' + icon('arrow'))
      + '<p><strong>本节应用</strong> ' + esc(shared.focus) + '</p></section>'
      + '<details class="lesson-shared-reference"><summary>查看本节原有说明</summary>' + body + '</details>'
    : body;
  const nextCourse = courseBy(sequence[sequence.indexOf(course.id) + 1]);
  const prerequisites = concepts.flatMap((node) => node.prerequisites || [])
    .filter((id, i, all) => all.indexOf(id) === i).map(nodeBy).filter(Boolean).slice(0, 5);
  const chapterQuestion = questions.find((question) => question.courseId === course.id && question.chapterId === chapter.id);
  const practiceHref = chapterQuestion ? '#/practice/concept/' + chapterQuestion.concept : '#/practice/' + course.subject;
  const hasInstrument = Boolean(advancedDefinitions[chapter.simulation]?.instrument);
  const studies = studiesForCourse(course.id);
  const labHref = id => '#/experiments/' + id + '/from/' + chapter.concepts[0];
  const assignment = courseAssignmentSection(course.id, chapter.id, state.worksheets);
  const openAssignment = openAssignments.find(item=>item.courseId===course.id && item.chapterId===chapter.id);
  const modelCase = modelCases[course.subject];
  const lessonJump = '<nav class="lesson-jumps" aria-label="本节导航">'
    + '<button type="button" data-lesson-jump="lesson-reading">课程内容</button>'
    + (chapter.simulation ? '<button type="button" data-lesson-jump="lesson-demonstration">课内推演</button>' : '')
    + (chapter.topics?.length ? '<button type="button" data-lesson-jump="lesson-topics">深入推导</button>' : '')
    + (assignment ? '<button type="button" data-lesson-jump="lesson-assignment">跨课作业</button>' : '')
    + (modelCase?.chapterId === chapter.id ? link('#/model-check/'+course.subject, '检验本章模型 ' + icon('arrow')) : '')
    + link(practiceHref, '本节练习 ' + icon('arrow')) + '</nav>';
  const demonstration = chapter.simulation ? '<section class="lesson-demonstration" aria-labelledby="lesson-demonstration">'
    + '<header><h2 id="lesson-demonstration" tabindex="-1">课内推演</h2>'
    + '<div class="lesson-demo-actions">'
    + (hasInstrument ? '<button type="button" data-lesson-plot aria-controls="simulation-host" aria-pressed="false">放大实验图</button>' : '')
    + link(labHref(chapter.simulation), '打开实验中心 ' + icon('arrow'), 'text-link') + '</div></header>'
    + '<div id="simulation-host"></div></section>' : '';
  const formula = chapter.formula ? '<div class="formula">' + esc(chapter.formula) + '</div>' : '';
  const readingBlock = '<div class="lesson-reading" id="lesson-reading" tabindex="-1" aria-label="课程内容">'
    + (hasInstrument ? formula : '') + reading + '</div>';
  const outline = '<aside class="outline"><div class="lesson-series">'
    + link('#/series/' + course.subject, icon(subjectIcon(course.subject)) + esc(subjectLabel(course.subject)))
    + '<h2>' + esc(course.title) + '</h2><p>' + esc(stage?.title || '') + ' · 第 ' + (index + 1) + ' 节 / 共 ' + course.chapters.length + ' 节</p></div>'
    + '<nav class="lesson-chapter-links" aria-label="课程目录">'
    + course.chapters.map((item, i) => '<a href="' + esc(learnHref(course.id, item.id)) + '"' + (item.id === chapter.id ? ' class="active" aria-current="page"' : '') + '>' +
      '<span class="step-dot">' + (state.completed.includes(lessonKey(course, item)) ? icon('check') : i + 1)
      + '</span><span>' + esc(item.title) + '</span></a>').join('')
    + '</nav></aside>';
  const related = '<h3>' + icon('graph') + ' 相关知识</h3><div class="concept-chain">'
    + concepts.map((node) => link('#/map/node/' + node.id,
      icon(subjectIcon(node.subject)) + '<strong>' + esc(node.label) + '</strong>', 'concept-link')).join('') + '</div>'
    + (prerequisites.length ? '<h3>' + icon('book') + ' 前置知识</h3>' + prerequisites.map((node) =>
      link(learnHref(node.courseId, node.chapterId), icon(subjectIcon(node.subject)) + esc(node.label), 'concept-link')).join('') : '')
    + '<div class="lesson-aside-links">' + link('#/map', '查看完整知识图谱 ' + icon('arrow'), 'text-link') + '</div>'
    + '<section class="lesson-route-context"><h3>这门课在体系中</h3>'
    + link('#/routes/'+course.subject+(stage ? '/' + stage.id : ''),'查看课程路线 '+icon('arrow'),'text-link')+'</section>';
  const notes = '<label for="lesson-note">记录自己的理解</label><textarea class="note-field" id="lesson-note" '
    + 'placeholder="写下理解、疑问或一个新的例子…">' + esc(state.notes[key] || '') + '</textarea>'
    + button('save-note', icon('save') + '保存笔记', 'primary', 'data-key="' + esc(key) + '"');
  return '<div class="page wide learning-v2 lesson-page' + (hasInstrument ? ' lesson-instrument' : '') + ' subject-' + esc(course.subject) + '" ' + subjectTheme(course.subject) + '>'
    + crumb([[subjectLabel(course.subject), '#/series/' + course.subject], [course.title, learnHref(course.id)], [chapter.title]])
    + '<div class="learning-layout">' + outline + '<article class="lesson-main">'
    + '<h1>' + esc(chapter.title) + '</h1>' + lessonJump
    + (hasInstrument ? '' : readingBlock)
    + (hasInstrument ? '' : formula)
    + (chapter.simulation === 'sliding' ? '<p class="lesson-simulation-context">切换窗口时，检查当前和是否始终等于窗口内数值的总和。</p>' : '')
    + (chapter.simulation === 'split' ? '<p class="lesson-simulation-context">此实验比较随机留出与按时间留出。完整交叉验证需要轮换并重新训练。</p>' : chapter.simulation === 'spring' ? '<p class="lesson-simulation-context">在无阻尼、无驱动的水平弹簧模型中观察周期和能量变化。</p>' : chapter.simulation === 'dfs' ? '<p class="lesson-simulation-context">此实验展示深度优先的访问与回退。比较它与本节的广度优先搜索。</p>' : '')
    + demonstration + (hasInstrument ? readingBlock : '')
    + additionalLabs.map(id => '<p class="lesson-simulation-entry">' + link(labHref(id), esc(labNames[id]) + ' ' + icon('arrow'), 'text-link') + '</p>').join('')
    + (chapter.caseStudy ? (chapter.caseStudy.steps === chapter.depth?.steps ? '' : '<details class="lesson-foundation"><summary>回顾基础推演</summary>' + reasoningSection(chapter, course.subject) + '</details>') + caseStudySection(chapter,course) : reasoningSection(chapter, course.subject))
    + keyPointsSection(chapter) + lessonExtension(extensionForLesson(key))
    + coreTopicSection(chapter) + assignment
    + (openAssignment ? '<section class="lesson-study-links"><h3>独立作业</h3>'
      + link('#/open-assignments/'+openAssignment.id,esc(openAssignment.title)+' '+icon('arrow')) + '</section>' : '')
    + (studies.length ? '<section class="lesson-study-links"><h3>专题研习</h3>' + studies.map(item=>link('#/study/'+item.id,esc(item.title)+' '+icon('arrow'))).join('') + '</section>' : '')
    + '<div class="lesson-actions">' + button('complete', state.completed.includes(key) ? icon('check') + ' 已完成本节' : '完成本节', 'primary', 'data-key="' + esc(key) + '"')
    + button('bookmark', icon('bookmark') + (state.bookmarks.includes(key) ? ' 已收藏' : ' 收藏本节'), 'secondary', 'data-key="' + esc(key) + '"')
    + link(practiceHref, '巩固练习 ' + icon('arrow'), 'button')
    + button('review-add','加入复习','secondary','data-key="'+esc(key)+'"') + link('#/review','复习工作台','text-link')
    + (next ? link(learnHref(course.id, next.id), '下一节 ' + icon('arrow'), 'text-link') : (nextCourse ? link(learnHref(nextCourse.id),'建议下一课：'+esc(nextCourse.title)+' '+icon('arrow'),'text-link') : link('#/series/' + course.subject, '返回课程体系', 'text-link')))
    + '</div></article><aside class="lesson-aside"><div class="tabs">'
    + button('note-tab', '相关知识', !view.noteTab ? 'active' : '', 'data-value="false" aria-pressed="' + !view.noteTab + '"')
    + button('note-tab', icon('notes') + '我的笔记', view.noteTab ? 'active' : '', 'data-value="true" aria-pressed="' + !!view.noteTab + '"')
    + '</div>' + (view.noteTab ? notes : related) + '</aside></div></div>';
}
