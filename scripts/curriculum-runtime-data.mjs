import { courses } from '../src/content/index.js';
import {
  computerChapterIds, computerCurriculumSources, computerGraphCourses, computerModules, computerPrimaryPath,
} from '../src/content/computer-roadmap.js';
import { courseDependencies } from '../src/content/course-system.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { computerDirectionResources } from '../src/tools/computer-direction-resources.js';
import { studioMaterials } from '../src/tools/studio-materials.js';

function constantExports(values) {
  return Object.entries(values).map(([name, value]) =>
    'export const '+name+' = '+JSON.stringify(value)+';').join('\n');
}

function courseOutline({ id, title, summary, outcome, chapters }) {
  return { id, title, summary, outcome, chapters: chapters.map(chapter => {
    const { id, title } = chapter;
    const materials = studioMaterials(chapter);
    return { id, title, ...(materials.length ? { materials } : {}) };
  }) };
}

export function curriculumRuntimeSources() {
  const graphCourseIds = computerGraphCourses.map(({ id }) => id);
  const courseIds = new Set(graphCourseIds);
  for (const module of computerModules) {
    module.courseIds.forEach(id => courseIds.add(id));
    module.support.forEach(({ courseId }) => courseIds.add(courseId));
  }
  for (const id of [...courseIds]) for (const prior of courseDependencies[id] ?? []) courseIds.add(prior);

  const outlines = courses.filter(course => courseIds.has(course.id)).map(courseOutline);
  const actions = Object.fromEntries(courses.flatMap(course => course.chapters
    .filter(chapter => computerChapterIds.has(chapter.id))
    .map(chapter => [course.id+'/'+chapter.id, chapterActionLinks(course, chapter, { scope:'computer' })])));
  const directions = Object.fromEntries(computerModules.map(module => [module.id, computerDirectionResources(module)]));
  return {
    'src/content/index.js': constantExports({ courses: outlines }),
    'src/content/computer-roadmap.js': "import { courses } from './index.js';\n"+constantExports({
      computerCurriculumSources, computerModules, computerPrimaryPath,
    })+'\nconst graphCourseIds = new Set('+JSON.stringify(graphCourseIds)+');'
      +'\nexport const computerChapterIds = new Set('+JSON.stringify([...computerChapterIds])+');'
      +`\nexport const computerGraphCourses = courses.filter(course => graphCourseIds.has(course.id)).map(course => ({
         ...course, chapters: course.chapters.filter(chapter => computerChapterIds.has(chapter.id)),
       }));`
      +'\nexport const computerModuleById = new Map(computerModules.map(module => [module.id,module]));',
    'src/content/course-system.js': constantExports({ courseDependencies }),
    'src/tools/chapter-actions.js': 'const actions = '+JSON.stringify(actions)+';'
      +'\nexport const chapterActionLinks = (course, chapter) => actions[course?.id+"/"+chapter?.id] ?? {labs:[],code:[]};',
    'src/tools/computer-direction-resources.js': 'const directions = '+JSON.stringify(directions)+';'
      +'\nexport const computerDirectionResources = module => directions[module.id];',
  };
}
