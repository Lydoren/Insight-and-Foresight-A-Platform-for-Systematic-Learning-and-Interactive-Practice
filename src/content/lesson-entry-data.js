import { lessonEntryCourseIds } from './lesson-entry-index.js';

const available = new Set(lessonEntryCourseIds);
const requests = new Map();

function loadCourse(id) {
  if (!requests.has(id)) {
    const url = new URL('../../assets/site-runtime/lessons/'+encodeURIComponent(id)+'.json', import.meta.url);
    requests.set(id, fetch(url).then(response => {
      if (!response.ok) throw new Error('Could not load lesson data for '+id);
      return response.json();
    }).catch(error => {
      requests.delete(id);
      throw error;
    }));
  }
  return requests.get(id);
}

export async function loadLessonModel(courseId, chapterId) {
  if (!available.has(courseId)) return null;
  const { defaultChapter, course, outlines, chapters } = await loadCourse(courseId);
  const id = chapterId || defaultChapter;
  if (!Object.hasOwn(chapters, id)) return null;
  const { outline, ...model } = chapters[id];
  return { ...model, course, chapters: outlines[outline] };
}
