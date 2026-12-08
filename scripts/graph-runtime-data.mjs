import {
  computerGraphCourses, computerGraphEdges, computerGraphNodes, computerGraphSubjects,
  computerKnowledgeIds, computerModules,
} from '../src/content/computer-roadmap.js';
import { questions, subjects } from '../src/content/index.js';
import { knowledgeActions } from '../src/tools/knowledge-actions.js';
import { courseArt } from '../src/components/course-art.js';
import { studioMaterials } from '../src/tools/studio-materials.js';

function constantExports(values) {
  return Object.entries(values).map(([name, value]) =>
    'export const '+name+' = '+JSON.stringify(value)+';').join('\n');
}

function courseOutline(course) {
  return {
    id: course.id,
    title: course.title,
    subject: course.subject,
    summary: course.summary,
    level: course.level,
    chapters: course.chapters.map(chapter => {
      const { id, title, concepts, formula, example, topics } = chapter;
      const materials = studioMaterials(chapter);
      return {
        id, title, concepts, formula, example, topics:topics?.map(({ id, title }) => ({ id, title })),
        ...(materials.length ? {materials} : {}),
      };
    }),
  };
}

function courseThumbnails() {
  const templates = [];
  const templateIds = new Map();
  const courses = {};
  for (const { id } of computerGraphCourses) {
    const art = courseArt(id).replace(/course-(?:art-clip|board)-[a-z0-9-]+-\d+/gu, '%%clip%%');
    if (!templateIds.has(art)) {
      templateIds.set(art, templates.length);
      templates.push(art);
    }
    courses[id] = templateIds.get(art);
  }
  return { templates, courses };
}

export function graphRuntimeSources() {
  const actions = Object.fromEntries(computerGraphNodes.map(node => [node.id, knowledgeActions(node)]));
  const sources = {
    'src/content/computer-roadmap.js': constantExports({
      computerGraphCourses: computerGraphCourses.map(courseOutline),
      computerGraphEdges, computerGraphSubjects,
      computerGraphNodes: computerGraphNodes.map(({ id, label, courseId, chapterId, subject, description, formula, topics }) => ({
        id, label, courseId, chapterId, subject, description, formula, topics,
      })),
      computerModules: computerModules.map(({ id, title, prerequisites, courseIds, support }) => ({
        id,title,prerequisites,courseIds,support:support.map(({ courseId,chapterId }) => ({ courseId,chapterId })),
      })),
    })+'\nexport const computerKnowledgeIds = new Set(computerGraphNodes.map(node => node.id));'
      +'\nexport const computerModuleById = new Map(computerModules.map(module => [module.id,module]));',
    'src/content/index.js': constantExports({
      subjects,
      questions: questions.filter(question => computerKnowledgeIds.has(question.concept))
        .map(({id,concept}) => ({id,concept})),
    }),
    'src/tools/knowledge-actions.js': 'const actions = '+JSON.stringify(actions)+';'
      +'\nexport const knowledgeActions = node => actions[node.id];',
    'src/components/course-art.js': 'export { courseArt, prepareCourseArt } from "./published-course-art.js";',
  };
  return { sources, routeArt: courseThumbnails() };
}
