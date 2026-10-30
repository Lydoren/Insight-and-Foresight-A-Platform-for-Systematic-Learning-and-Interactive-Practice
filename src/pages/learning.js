import {
  courses, questions, icon, esc, link, state, view, courseBy, nodeBy, lessonKey,
  learnHref, button, title, pills, crumb, persist, missing, subjectList, getSubject,
} from '../core/context.js';

function subjectTheme(id) {
  const visual = getSubject(id)?.visual;
  return 'style="--learning-accent:' + esc(visual?.accent || '#59705a')
    + ';--learning-soft:' + esc(visual?.soft || '#e7ede1') + '"';
}
function subjectIcon(id) { return getSubject(id)?.visual.icon || 'book'; }
function subjectLabel(id) { return getSubject(id)?.title || '综合学习'; }

export function lesson(courseId, chapterId) {
  const course = courseBy(courseId);
  const chapter = course?.chapters.find((item) => item.id === chapterId) || course?.chapters[0];
  if (!course || !chapter) return missing();
  const key = lessonKey(course, chapter);
  state.lastLesson = key; persist();
  const concepts = (chapter.concepts || course.concepts).map(nodeBy).filter(Boolean);
  const index = course.chapters.indexOf(chapter); const next = course.chapters[index + 1];
  const prerequisites = concepts.flatMap((node) => node.prerequisites || [])
    .filter((id, i, all) => all.indexOf(id) === i).map(nodeBy).filter(Boolean).slice(0, 5);
  const chapterQuestion = questions.find((question) => question.courseId === course.id && question.chapterId === chapter.id);
  const practiceHref = chapterQuestion ? '#/practice/concept/' + chapterQuestion.concept : '#/practice/' + course.subject;
  const outline = '<aside class="outline"><div class="lesson-series">'
    + link('#/series/' + course.subject, icon(subjectIcon(course.subject)) + esc(subjectLabel(course.subject)))
    + '<h2>' + esc(course.title) + '</h2><p>第 ' + (index + 1) + ' 节 / 共 ' + course.chapters.length + ' 节</p></div>'
    + '<h3>课程目录</h3><div class="lesson-chapter-links">'
    + course.chapters.map((item, i) => link(learnHref(course.id, item.id),
      '<span class="step-dot">' + (state.completed.includes(lessonKey(course, item)) ? icon('check') : i + 1)
      + '</span><span>' + esc(item.title) + '</span>', item.id === chapter.id ? 'active' : '')).join('')
    + '</div></aside>';
  const related = '<h3>' + icon('graph') + ' 相关知识</h3><div class="concept-chain">'
    + concepts.map((node) => link('#/map/node/' + node.id,
      icon(subjectIcon(node.subject)) + '<span><strong>' + esc(node.label) + '</strong><small>'
      + esc(node.description.split('。')[0] + '。') + '</small></span>', 'concept-link')).join('') + '</div>'
    + (prerequisites.length ? '<h3>' + icon('book') + ' 前置知识</h3>' + prerequisites.map((node) =>
      link(learnHref(node.courseId, node.chapterId), icon(subjectIcon(node.subject)) + esc(node.label), 'concept-link')).join('') : '')
    + '<div class="lesson-aside-links">' + link('#/map', '查看完整知识图谱 ' + icon('arrow'), 'text-link') + '</div>';
  const notes = '<label for="lesson-note">记录自己的理解</label><textarea class="note-field" id="lesson-note" '
    + 'placeholder="写下理解、疑问或一个新的例子…">' + esc(state.notes[key] || '') + '</textarea>'
    + button('save-note', icon('save') + '保存笔记', 'primary', 'data-key="' + esc(key) + '"');
  return '<div class="page wide learning-v2 lesson-page subject-' + esc(course.subject) + '" ' + subjectTheme(course.subject) + '>'
    + crumb([[subjectLabel(course.subject), '#/series/' + course.subject], [course.title, learnHref(course.id)], [chapter.title]])
    + '<div class="learning-layout">' + outline + '<article class="lesson-main">'
    + '<div class="eyebrow">' + icon(subjectIcon(course.subject)) + esc(subjectLabel(course.subject)) + ' · ' + esc(course.title) + '</div>'
    + '<h1>' + esc(chapter.title) + '</h1>' + chapter.body.map((paragraph) => '<p>' + esc(paragraph) + '</p>').join('')
    + (chapter.formula ? '<div class="formula">' + esc(chapter.formula) + '</div>' : '')
    + (chapter.simulation ? '<div id="simulation-host"></div>' : '')
    + '<div class="example"><strong>' + icon('target') + '理解与应用</strong><p>'
    + esc(chapter.example || '尝试用自己的语言解释这一节的核心概念，并举出一个新的例子。') + '</p></div>'
    + '<h3>这一节的要点</h3><ul class="key-points">' + chapter.keyPoints.map((point) => '<li>' + esc(point) + '</li>').join('') + '</ul>'
    + '<div class="lesson-actions">' + button('complete', state.completed.includes(key) ? icon('check') + ' 已完成本节' : '完成本节', 'primary', 'data-key="' + esc(key) + '"')
    + button('bookmark', icon('bookmark') + (state.bookmarks.includes(key) ? ' 已收藏' : ' 收藏本节'), 'secondary', 'data-key="' + esc(key) + '"')
    + link(practiceHref, '巩固练习 ' + icon('arrow'), 'button')
    + (next ? link(learnHref(course.id, next.id), '下一节 ' + icon('arrow'), 'text-link') : link('#/series/' + course.subject, '返回课程体系', 'text-link'))
    + '</div></article><aside class="lesson-aside"><div class="tabs">'
    + button('note-tab', '相关知识', !view.noteTab ? 'active' : '', 'data-value="false" aria-pressed="' + !view.noteTab + '"')
    + button('note-tab', icon('notes') + '我的笔记', view.noteTab ? 'active' : '', 'data-value="true" aria-pressed="' + !!view.noteTab + '"')
    + '</div>' + (view.noteTab ? notes : related) + '</aside></div></div>';
}

