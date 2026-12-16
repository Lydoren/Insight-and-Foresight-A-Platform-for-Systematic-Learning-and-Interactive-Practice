import { lessonEntryCourseIds } from './lesson-entry-index.js';

const available = new Set(lessonEntryCourseIds);
const requests = new Map();

async function fetchCourse(url, id, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Could not load lesson data for '+id);
  const data = await response.json();
  const entries = Object.entries(data?.chapters ?? {});
  if (data?.course?.id !== id || !entries.length || entries.some(([key, model]) =>
    model?.chapter?.id !== key || !Array.isArray(data.outlines?.[model.outline]))) {
    throw new Error('Invalid lesson data for '+id);
  }
  return data;
}

// One request per course, shared across rapid chapter switches. A stalled
// response may still win if the second connection fails or arrives later.
async function requestCourse(id) {
  const url = new URL('../../assets/site-runtime/lessons/'+encodeURIComponent(id)+'.json', import.meta.url);
  const boot = globalThis.document?.getElementById?.('site-boot');
  if (boot?.href) url.search = new URL(boot.href).search;
  const controller = new AbortController();
  const { signal } = controller;
  const first = fetchCourse(url, id, signal);
  let delay;
  const retry = new Promise(resolve => {
    first.catch(resolve);
    if (!globalThis.navigator?.connection?.saveData) delay = setTimeout(resolve, 7000);
  }).then(async () => {
    if (signal.aborted) throw signal.reason;
    if (globalThis.navigator?.onLine === false) {
      await new Promise((resolve, reject) => {
        globalThis.addEventListener('online', resolve, { once: true, signal });
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    }
    const backup = new URL(url);
    backup.searchParams.set('retry','1');
    return fetchCourse(backup, id, signal);
  });
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    return await Promise.any([first, retry]);
  } finally {
    clearTimeout(delay);
    clearTimeout(timeout);
    controller.abort();
  }
}

function loadCourse(id) {
  if (!requests.has(id)) {
    requests.set(id, requestCourse(id).catch(error => {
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
