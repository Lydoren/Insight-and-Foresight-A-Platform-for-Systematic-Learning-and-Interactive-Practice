import { codingExercises } from '../content/coding-exercises.js';
import { computerKnowledgeIds, computerLabIds, computerModules } from '../content/computer-roadmap.js';
import { courses, knowledge, questions } from '../content/index.js';
import { labLessons } from '../labs/course-labs.js';
import { labDefinitions } from '../labs/index.js';
import { traversalScenarios, weightedTraversalId } from '../labs/traversal-comparison.js';
import { traceModes } from './algorithm-workbench.js';
import { chapterActionLinks } from './chapter-actions.js';
import { studioMaterials } from './studio-materials.js';

const nodesById = new Map(knowledge.map(node => [node.id,node]));
const coursesById = new Map(courses.map(course => [course.id,course]));
const conceptsWithQuestions = new Set(questions.map(question => question.concept));
const exercisesByGraphHref = new Map();
for (const exercise of codingExercises) {
  const { graph } = exercise.links;
  if (!graph) continue;
  if (!exercisesByGraphHref.has(graph)) exercisesByGraphHref.set(graph,[]);
  exercisesByGraphHref.get(graph).push(exercise);
}
const supportLabsByLesson = new Map();
for (const {support} of computerModules) {
  for (const {courseId,chapterId,labId} of support) {
    if (!labId) continue;
    const lesson = courseId + '/' + chapterId;
    if (!supportLabsByLesson.has(lesson)) supportLabsByLesson.set(lesson,new Set());
    supportLabsByLesson.get(lesson).add(labId);
  }
}

const specialExperiments = new Map([
  ['#/spatial-computing', {id:'spatial-computing',label:'空间计算实验室'}],
  ['#/reproduce', {id:'reproduce',label:'实验复现'}],
  ...Object.entries(traceModes).map(([mode,{title}]) => [
    '#/algorithm-workbench/' + mode, {id:'algorithm-workbench/' + mode,label:title},
  ]),
  ...traversalScenarios.map(({id,label}) => [
    '#/computer-visual/traversal/' + id, {id:'traversal/' + id,label:'图搜索对比 · ' + label},
  ]),
  ['#/computer-visual/traversal/' + weightedTraversalId, {id:'traversal/' + weightedTraversalId,label:'图搜索对比 · 加权最短路'}],
]);

function authoredExperiment(href, chapterLabs, scope) {
  const special = specialExperiments.get(href);
  if (special) return {...special,href};
  const match = typeof href === 'string' && /^#\/experiments\/([\w-]+)(?:\/from\/([\w-]+))?$/u.exec(href);
  if (!match || match[0] !== href) return null;
  const [, id, origin] = match;
  if (!Object.hasOwn(labDefinitions,id) || (scope === 'computer' && !computerLabIds.has(id))) return null;
  const backToChapter = chapterLabs.find(item => item.id === id);
  if (backToChapter) return backToChapter;
  if (origin) {
    const node = nodesById.get(origin);
    if (!node || (scope === 'computer' && !computerKnowledgeIds.has(origin))
        || !labLessons(id).some(({course,chapter}) => course.id === node.courseId && chapter.id === node.chapterId)) return null;
  }
  return {id,href,label:labDefinitions[id].label};
}

export function knowledgeActions(node) {
  const selected = nodesById.get(node?.id);
  const course = coursesById.get(selected?.courseId);
  const chapter = course?.chapters.find(item => item.id === selected.chapterId);
  if (!chapter) return {course:null,labs:[],code:[],labCode:[],studio:[],practice:null,chapterLabs:[],chapterCode:[]};

  const scope = computerKnowledgeIds.has(selected.id) ? 'computer' : 'all';
  const lesson = course.id + '/' + chapter.id;
  const chapterActions = chapterActionLinks(course,chapter,{conceptId:selected.id,scope});
  const directExercises = exercisesByGraphHref.get('#/map/node/' + selected.id) ?? [];
  const labs = new Map();
  const primaryLab = chapterActions.labs.find(item => item.id === chapter.simulation);
  if (primaryLab) labs.set(primaryLab.id,primaryLab);
  for (const exercise of directExercises) {
    const lab = authoredExperiment(exercise.links.lab,chapterActions.labs,scope);
    if (lab && !labs.has(lab.id)) labs.set(lab.id,lab);
  }
  const supportLabIds = supportLabsByLesson.get(lesson);
  for (const lab of chapterActions.labs) {
    if ((supportLabIds?.has(lab.id) || lab.id === 'usability-lab') && !labs.has(lab.id)) labs.set(lab.id,lab);
  }

  const code = directExercises.map(({id,title}) => ({id,label:title,href:'#/code/' + id}));
  const directCodeIds = new Set(code.map(({id}) => id));
  return {
    course: {href:'#/learn/' + lesson,label:chapter.title},
    labs: [...labs.values()],
    code,
    labCode: code.length ? [] : chapterActions.labCode ?? [],
    studio: studioMaterials(chapter),
    practice: conceptsWithQuestions.has(selected.id)
      ? {href:'#/practice/concept/' + selected.id,label:'练习这个知识点'} : null,
    chapterLabs: chapterActions.labs.filter(({id}) => !labs.has(id)),
    chapterCode: chapterActions.code.filter(({id}) => !directCodeIds.has(id)),
  };
}
