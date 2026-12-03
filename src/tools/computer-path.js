import { computerGraphCourses, computerModules, computerModuleById } from '../content/computer-roadmap.js';

const scopedCourses = new Map(computerGraphCourses.map(course => [course.id, course]));

export function modulePrerequisitePath(id) {
  if(!computerModuleById.has(id))return [];
  const visited=new Set(), inProgress=new Set(), path=[];
  function add(id){
    if(inProgress.has(id))throw new Error('计算机模块先修成环：'+id);
    if(visited.has(id))return;
    const item=computerModuleById.get(id);
    if(!item)throw new Error('缺少课程模块：'+id);
    inProgress.add(id);
    item.prerequisites.forEach(add);
    inProgress.delete(id);
    visited.add(id);
    path.push(item);
  }
  add(id);
  return path;
}

const categoryGroups = {
  '从零入门': ['foundations', 'programming'],
  '数学支撑': ['discrete', 'linear-algebra', 'calculus', 'probability'],
  '计算机主干': ['algorithms', 'hardware', 'systems', 'networks', 'data'],
  '工程开发': ['development', 'deployment', 'engineering', 'security', 'embedded'],
  '进阶方向': ['systems-advanced', 'theory', 'graphics', 'scientific-computing', 'data-engineering', 'ai', 'research'],
};

export const computerGroups = Object.entries(categoryGroups)
  .map(([title, ids]) => [title, ids.map(id => computerModuleById.get(id))]);

export function moduleForLesson(courseId, chapterId) {
  return computerModules.find(item=>item.courseIds.includes(courseId))
    || computerModules.find(item=>item.support.some(s=>s.courseId===courseId&&(!chapterId||s.chapterId===chapterId)));
}

export function computerLessonNavigation(courseId, chapterId) {
  const course = scopedCourses.get(courseId);
  const chapterIndex = course?.chapters.findIndex(chapter => chapter.id === chapterId) ?? -1;
  if (chapterIndex < 0) return null;
  const module = moduleForLesson(courseId, chapterId) ?? moduleForLesson(courseId);
  const moduleCourseIndex = module?.courseIds.indexOf(courseId) ?? -1;
  const nextCourse = moduleCourseIndex < 0 ? null : scopedCourses.get(module.courseIds[moduleCourseIndex + 1]);
  return { chapters: course.chapters, chapterIndex, module, nextCourse };
}

export function bridgeFeedback(module,id,choice) {
  const bridge=module?.bridges.find(item=>item.id===id);
  return bridge&&Number.isInteger(choice)&&choice>=0&&choice<bridge.choices.length
    ? { correct:choice===bridge.answer, explanation:bridge.reveal }
    : null;
}
