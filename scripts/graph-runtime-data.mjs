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

function roadmapSource() {
  const outlines = computerGraphCourses.map(courseOutline);
  const chapterFormulas = new Map(outlines.flatMap(course => course.chapters.map(chapter =>
    [course.id+'/'+chapter.id,chapter.formula])));
  const nodes = computerGraphNodes.map(({ id, label, courseId, chapterId, subject, description, formula, topics }) => ({
    id, label, courseId, chapterId, subject, description,
    // A numeric zero refers to the identical string already present in the chapter.
    formula:typeof formula === 'string' && formula === chapterFormulas.get(courseId+'/'+chapterId) ? 0 : formula,
    topics,
  }));
  return constantExports({
    computerGraphCourses:outlines,
    computerGraphEdges, computerGraphSubjects,
    computerGraphNodes:nodes,
    computerModules:computerModules.map(({ id, title, prerequisites, courseIds, support }) => ({
      id,title,prerequisites,courseIds,support:support.map(({ courseId,chapterId }) => ({ courseId,chapterId })),
    })),
  }) + '\nconst chapterFormulas = new Map(computerGraphCourses.flatMap(course => course.chapters.map(chapter =>'
    + ' [course.id+"/"+chapter.id,chapter.formula])));'
    + '\nfor (const node of computerGraphNodes) {'
    + ' if (node.formula === 0) node.formula = chapterFormulas.get(node.courseId+"/"+node.chapterId); }'
    + '\nexport const computerKnowledgeIds = new Set(computerGraphNodes.map(node => node.id));'
    + '\nexport const computerModuleById = new Map(computerModules.map(module => [module.id,module]));';
}

function knowledgeActionSource() {
  const sparseActions = {};
  for (const node of computerGraphNodes) {
    const { labs, code, studio, chapterLabs, chapterCode } = knowledgeActions(node);
    const actions = Object.fromEntries(Object.entries({labs,code,studio,chapterLabs,chapterCode})
      .filter(([,entries]) => entries.length));
    if (Object.keys(actions).length) sparseActions[node.id] = actions;
  }

  return [
    'import { computerGraphCourses, computerGraphNodes } from "../content/computer-roadmap.js";',
    'import { questions } from "../content/index.js";',
    'const nodes = new Map(computerGraphNodes.map(node => [node.id,node]));',
    'const courses = new Map(computerGraphCourses.map(course => [course.id,course]));',
    'const conceptsWithQuestions = new Set(questions.map(question => question.concept));',
    'const actions = '+JSON.stringify(sparseActions)+';',
    'export function knowledgeActions({ id }) {',
    '  const node = nodes.get(id);',
    '  if (!node) return undefined;',
    '  const course = courses.get(node.courseId);',
    '  const chapter = course.chapters.find(chapter => chapter.id === node.chapterId);',
    '  const { labs = [], code = [], studio = [], chapterLabs = [], chapterCode = [] } = actions[id] ?? {};',
    '  return {',
    '    course:{ href:"#/learn/"+course.id+"/"+chapter.id, label:chapter.title },',
    '    labs, code, studio,',
    '    practice:conceptsWithQuestions.has(id) ? {href:"#/practice/concept/"+id,label:"练习这个知识点"} : null,',
    '    chapterLabs, chapterCode,',
    '  };',
    '}',
  ].join('\n');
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
  const sources = {
    'src/content/computer-roadmap.js': roadmapSource(),
    'src/content/index.js': constantExports({
      subjects,
      questions: questions.filter(question => computerKnowledgeIds.has(question.concept))
        .map(({id,concept}) => ({id,concept})),
    }),
    'src/tools/knowledge-actions.js': knowledgeActionSource(),
    'src/components/course-art.js': 'export { courseArt, prepareCourseArt } from "./published-course-art.js";',
  };
  return { sources, routeArt: courseThumbnails() };
}
