import { courseCataloguePage, mountCourseCatalogue, refreshCourseCatalogueArt } from './course-catalogue.js';
import { courseCatalogueHref, readCourseCatalogue } from '../tools/course-catalogue-browse.js';
import { prepareCourseArt } from '../components/course-art.js';
import { prepareCourseCatalogueSearch } from '../content/course-catalogue-data.js';
import { readStoredLearningRecord } from '../core/learning-storage-record.js';
import { isLessonKey, stringList } from '../core/learning-progress.js';
import { recalledPage, rememberPage, restorePage } from '../core/navigation.js';
import { view } from '../core/view-state.js';

let activeCatalogue;
let catalogueRequest = 0;

export async function prepareCatalogueEntry(segments) {
  const request = ++catalogueRequest;
  const requestedHash = location.hash;
  const browse = readCourseCatalogue(segments.slice(2));
  let pendingCovers = prepareCourseArt()?.then(
    () => { pendingCovers = null; return true; },
    () => { pendingCovers = null; return false; },
  );
  await prepareCourseCatalogueSearch(browse);
  if (request !== catalogueRequest || location.hash !== requestedHash) return null;
  activeCatalogue?.remember();
  activeCatalogue = undefined;
  const previous = recalledPage(requestedHash,view);
  const record = readStoredLearningRecord();
  const progress = {
    completed:stringList(record?.completed,isLessonKey),
    lastLesson:record?.lastLesson,
  };
  return {
    section:'computer',
    html:courseCataloguePage(progress,browse),
    afterNavigation() { restorePage(previous); },
    mount(main,{ onHashReplace, openFullApplication }) {
      const root = main.querySelector('[data-course-catalogue]');
      let currentHash = requestedHash;
      const page = { remember: () => rememberPage(currentHash,view) };
      activeCatalogue = page;
      function replaceHash(updated) {
        if (location.hash !== currentHash) return false;
        const hash = courseCatalogueHref(updated);
        if (currentHash !== hash) {
          history.replaceState(history.state,'',hash);
          currentHash = hash;
          onHashReplace(hash);
        }
        return true;
      }
      const unmount = mountCourseCatalogue(root,progress,browse,replaceHash,unavailable => {
        if (replaceHash(unavailable)) openFullApplication();
      });
      void pendingCovers?.then(ready => {
        if (ready && page===activeCatalogue) refreshCourseCatalogueArt(root);
      });
      return () => {
        if (page===activeCatalogue) {
          page.remember();
          activeCatalogue = undefined;
        }
        unmount();
      };
    },
  };
}
