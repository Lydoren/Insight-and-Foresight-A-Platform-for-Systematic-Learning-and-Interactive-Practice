import { createHash } from 'node:crypto';
import { courseCatalogueEntries } from '../src/content/course-catalogue-data.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { directionDesign } from '../src/tools/course-catalogue-browse.js';
import { studioMaterials } from '../src/tools/studio-materials.js';

export function catalogueRuntimeData() {
  const packs = new Map(directionDesign.map(({id}) => [id,{}]));
  const actions = {};
  const entries = courseCatalogueEntries.map(({ course, prerequisites, module, chapters, ...entry }) => ({
    ...entry,
    course: { id:course.id, title:course.title, summary:course.summary },
    module: module && { id:module.id, title:module.title },
    prerequisites: prerequisites.map(({id,title,chapters}) => ({id,title,chapters:[{id:chapters[0].id}]})),
    chapters: chapters.map(({chapter,conceptId,baseSearch,topics}) => {
      const key = course.id+'/'+chapter.id;
      actions[key] = chapterActionLinks(course,chapter,{conceptId,scope:'computer'});
      packs.get(entry.direction)[key] = [baseSearch,topics];
      const materials = studioMaterials(chapter);
      return {
        chapter: { id:chapter.id, title:chapter.title, ...(materials.length ? {materials} : {}) },
        conceptId,
      };
    }),
  }));
  const searchManifest = {};
  const searchFiles = [...packs].map(([direction,index]) => {
    const contents = Buffer.from(JSON.stringify(index)+'\n');
    const hash = createHash('sha256').update(contents).digest('hex').slice(0,16);
    const name = 'catalogue-search-'+direction+'-'+hash+'.json';
    searchManifest[direction] = name;
    return {name,contents};
  });
  return {
    searchFiles,
    sources: {
      'src/components/course-art.js': 'export { courseArt, prepareCourseArt } from "./published-course-art.js";',
      'src/tools/chapter-actions.js': 'const links = '+JSON.stringify(actions)+';\n'
        +'export const chapterActionLinks = (course, chapter) => links[course.id+"/"+chapter.id];',
      'src/content/course-catalogue-data.js': 'import { createCatalogueSearchLoader } from "../tools/catalogue-search-loader.js";\n'
        +'export const courseCatalogueEntries = '+JSON.stringify(entries)+';\n'
        +'export const prepareCourseCatalogueSearch = createCatalogueSearchLoader(courseCatalogueEntries,'
        +JSON.stringify(searchManifest)+',import.meta.url);',
    },
  };
}
