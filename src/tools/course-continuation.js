export function chooseCourseContinuation(courseId, chapters, completedKeys, lastLesson) {
  const [recentCourse, recentChapter] = typeof lastLesson === 'string'
    ? lastLesson.split('/')
    : [lastLesson?.courseId, lastLesson?.chapterId];
  const pending = chapters.filter(chapter => !completedKeys.has(courseId + '/' + chapter.id));
  const recent = recentCourse === courseId && pending.find(chapter => chapter.id === recentChapter);
  const next = recent || pending[0] || chapters[0];
  const done = chapters.length - pending.length;
  const label = !pending.length ? '复习课程' : !done && !recent ? '开始课程' : '继续学习';
  return { next, label, done };
}
