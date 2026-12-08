import { computerGraphCourses, computerKnowledgeIds } from './computer-roadmap.js';
import { courseDependencies } from './course-system.js';
import { codingExercises } from './coding-exercises.js';
import { knowledge } from './index.js';
import { computerGroups } from '../tools/computer-path.js';

import { catalogueDirections, directionDesign, normalizeCatalogueSearch } from '../tools/course-catalogue-browse.js';
import { studioMaterials } from '../tools/studio-materials.js';

const subjects = { cs:'', math:'数学支撑', physics:'硬件支撑', data:'数据与模型支撑' };
const subjectDirection = { math:'math', physics:'core', data:'research' };
const coursesById = new Map(computerGraphCourses.map(course => [course.id,course]));
const conceptsById = new Map(knowledge.filter(node => computerKnowledgeIds.has(node.id)).map(node => [node.id,node]));
const codeTermsByLesson = new Map();
for (const exercise of codingExercises) {
  const { lesson } = exercise.links;
  const terms = codeTermsByLesson.get(lesson) ?? [];
  terms.push(exercise.title,exercise.summary,...Object.keys(exercise.starters));
  codeTermsByLesson.set(lesson,terms);
}

function searchText(parts) {
  return normalizeCatalogueSearch(parts.filter(Boolean).join(' '));
}

function moduleOwners(usingSupport) {
  const owners = new Map();
  for (const [index,[,modules]] of computerGroups.entries()) for (const module of modules) {
    const ids = usingSupport ? module.support.map(item => item.courseId) : module.courseIds;
    for (const id of ids) if (!owners.has(id)) {
      owners.set(id,{ direction:directionDesign[index].id, module });
    }
  }
  return owners;
}

const owners = moduleOwners(false);
const supportOwners = moduleOwners(true);

function courseDirection(course) {
  return owners.get(course.id) ?? supportOwners.get(course.id) ?? { direction:subjectDirection[course.subject] };
}

function orderedCourses() {
  const result = [];
  const seen = new Set();
  function visit(id) {
    const course = coursesById.get(id);
    if (!course || seen.has(id)) return;
    seen.add(id);
    for (const prior of courseDependencies[id] ?? []) visit(prior);
    result.push(course);
  }
  for (const id of owners.keys()) visit(id);
  for (const id of coursesById.keys()) visit(id);
  return result;
}

export const courseCatalogueEntries = orderedCourses().map(course => {
  const {direction,module} = courseDirection(course);
  const prerequisites = (courseDependencies[course.id] ?? []).map(id => coursesById.get(id)).filter(Boolean);
  const directionLabel = catalogueDirections.find(item => item.id === direction)?.label;
  const searchScope = searchText([course.id,course.title,course.level,module?.title,directionLabel]);
  return {
    course,direction,module,prerequisites,subjectLabel:subjects[course.subject],
    searchScope,search:searchText([searchScope,course.summary]),
    chapters:course.chapters.map(chapter => {
      const concepts = (chapter.concepts ?? []).map(id => conceptsById.get(id)).filter(Boolean);
      const codeTerms = codeTermsByLesson.get('#/learn/'+course.id+'/'+chapter.id) ?? [];
      const topics = (chapter.topics ?? []).map(({id,title,body})=>({id,title,search:searchText([title,...body])}));
      const baseSearch = searchText([chapter.id,chapter.title,chapter.simulation,...(chapter.body ?? []),...(chapter.keyPoints ?? []),
        ...concepts.flatMap(node => [node.label,node.description]),...codeTerms,
        ...studioMaterials(chapter).map(item => item.label)]);
      return {
        chapter,
        conceptId:concepts[0]?.id,
        baseSearch,topics,search:searchText([baseSearch,...topics.map(topic=>topic.search)]),
      };
    }),
  };
});


export function prepareCourseCatalogueSearch() {
  return null;
}
