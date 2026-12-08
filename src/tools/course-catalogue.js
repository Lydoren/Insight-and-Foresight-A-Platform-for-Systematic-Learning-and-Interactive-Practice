import { courseCatalogueEntries } from '../content/course-catalogue-data.js';
import { catalogueDirection, normalizeCatalogueSearch } from './course-catalogue-browse.js';
import { chooseCourseContinuation } from './course-continuation.js';

export { courseCatalogueEntries } from '../content/course-catalogue-data.js';
export { catalogueDirections, catalogueDirection, courseCatalogueQueryLimit, normalizeCourseCatalogueBrowse,
  courseCatalogueHref, readCourseCatalogue } from './course-catalogue-browse.js';

export function findCatalogueCourses(directionId='all', query='') {
  const words = normalizeCatalogueSearch(query).trim().split(/\s+/u).filter(Boolean);
  const active = catalogueDirection(directionId).id;
  const results = [];
  for (const entry of courseCatalogueEntries) {
    if (active !== 'all' && entry.direction !== active) continue;
    const chapterWords = words.filter(word => !entry.searchScope.includes(word));
    const matchingChapters = chapterWords.length
      ? entry.chapters.filter(chapter => chapterWords.every(word => chapter.search.includes(word))).map(chapter=>({
        ...chapter,matchingTopics:chapter.topics.filter(topic =>
          chapterWords.some(word=>topic.search.includes(word)) &&
          chapterWords.every(word=>chapter.baseSearch.includes(word)||topic.search.includes(word))),
      }))
      : [];
    if (words.every(word => entry.search.includes(word)) || matchingChapters.length) results.push({ entry, matchingChapters });
  }
  return results;
}

export function chooseCatalogueChapter(entry, completedKeys, lastLesson) {
  const chosen = chooseCourseContinuation(entry.course.id, entry.chapters.map(item=>item.chapter), completedKeys, lastLesson);
  return {...chosen, next:entry.chapters.find(item=>item.chapter===chosen.next)};
}

