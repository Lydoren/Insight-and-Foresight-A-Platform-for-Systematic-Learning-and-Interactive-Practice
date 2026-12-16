import { courses, knowledge, questions } from './index.js';
import { chapterConsolidations, coursePaths, courseRouteEntry, stageCourseIds } from './course-paths.js';
import { courseArt, courseObservatoryArt } from '../components/course-art.js';
import { introductoryCourses } from './introductory-path.js';
import { studiesForCourse } from './studies.js';
import { extensionForLesson } from './lesson-extensions.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { assignmentsForLesson } from './course-assignments.js';
import { openAssignments } from './open-assignments.js';
import { modelCases } from './model-cases.js';
import { experimentDesigns } from '../tools/experiment-design.js';
import { traceModes } from '../tools/algorithm-workbench.js';
import { labCodingPractice } from './lab-coding-practice.js';
import { chapterActionLinks } from '../tools/chapter-actions.js';
import { computerChapterIds, computerKnowledgeIds, computerLabIds } from './computer-roadmap.js';
import { computerLessonNavigation } from '../tools/computer-path.js';
import { nearClipLessonPreview } from '../labs/near-clipping-views.js';
import { boundedBufferLessonPreview } from '../labs/bounded-buffer-ui.js';
import { getSubject } from '../core/subjects.js';

const courseBy = id => courses.find(course => course.id === id);
// Only the two transitions shown in the home progress chart span modules.
const introductoryNext = new Map(introductoryCourses.slice(1).map(([,nextId],i) =>
  [introductoryCourses[i][1], nextId]));
const nodeBy = id => knowledge.find(node => node.id === id);
const chapterLink = ({ id, title }) => ({ id, title });
const conceptLink = ({ id, label, courseId, chapterId, subject }) => ({
  id, label, courseId, chapterId, icon: getSubject(subject)?.visual.icon || 'book',
});

function lessonCaseArt(courseId, chapterId) {
  const art = courseArt(courseId);
  const names = new Map([...art.matchAll(/\bid="([^"]+)"/gu)]
    .map(([,id],index) => [id, 'lesson-art-'+courseId+'-'+chapterId+'-'+(index+1)]));
  return art.replace(/(\bid="|url\(#|\bhref="#)([^")]+)/gu,
    (markup, prefix, id) => names.has(id) ? prefix+names.get(id) : markup);
}

export function resolveLessonModel(courseId, chapterId) {
  const course = courseBy(courseId);
  const chapter = course?.chapters.find(item => item.id === chapterId) || course?.chapters[0];
  if (!chapter || (chapterId && chapter.id !== chapterId)) return null;

  const key = course.id + '/' + chapter.id;
  const navigation = computerLessonNavigation(course.id, chapter.id);
  const outline = navigation?.chapters ?? course.chapters;
  const index = navigation?.chapterIndex ?? outline.indexOf(chapter);
  const inScope = node => node && (!navigation || computerKnowledgeIds.has(node.id));
  const concepts = (chapter.concepts || course.concepts).map(nodeBy).filter(inScope);
  const prerequisites = concepts.flatMap(node => node.prerequisites || [])
    .filter((id,i,all) => all.indexOf(id) === i).map(nodeBy).filter(inScope).slice(0,5);
  const chapterQuestion = questions.find(question => question.courseId === course.id && question.chapterId === chapter.id);
  const stage = courseRouteEntry(course.id)?.stage;
  const sequence = coursePaths[course.subject]?.stages.flatMap(stageCourseIds) || [];
  const introNextId = index === outline.length - 1 && introductoryNext.get(course.id);
  const nextCourse = introNextId ? courseBy(introNextId)
    : navigation ? navigation.nextCourse : courseBy(sequence[sequence.indexOf(course.id) + 1]);
  const shared = chapterConsolidations[key];
  const canonical = shared && courseBy(shared.canonical.courseId)?.chapters.find(item => item.id === shared.canonical.chapterId);
  const moduleTitle = navigation?.module?.title;
  const moduleHref = navigation?.module ? '#/computer/' + navigation.module.id : '#/computer/catalogue';
  const openAssignment = openAssignments.find(item => item.courseId === course.id && item.chapterId === chapter.id);
  const studies = studiesForCourse(course.id).filter(item => !navigation || (
    item.steps.every(({chapterId,lab}) => computerChapterIds.has(chapterId) && computerLabIds.has(lab))
    && item.courseIds.every(id => computerChapterIds.has(courseBy(id)?.chapters[0]?.id))
  ));
  const visual = getSubject(course.subject)?.visual;
  const actions = chapterActionLinks(course, chapter);
  const checkpoint = actions.labCode?.length ? labCodingPractice.get(concepts[0]?.id)?.checkpoint : null;
  const { id, title, subject, materials } = course;
  const { body, code, concepts: chapterConcepts, formula, keyPoints, depth, topics, caseStudy, simulation } = chapter;

  return {
    key,
    course: { id, title, subject, materials },
    chapter: { id: chapter.id, title: chapter.title, materials: chapter.materials, body, code,
      concepts: chapterConcepts, formula, keyPoints, depth, topics, caseStudy, simulation },
    chapters: outline.map(chapterLink),
    index,
    hasNavigation: Boolean(navigation),
    moduleHref,
    moduleTitle,
    routeHref: navigation ? moduleHref : '#/routes/' + course.subject + (stage ? '/' + stage.id : ''),
    nextCourse: nextCourse && { id: nextCourse.id, title: nextCourse.title, chapterId: nextCourse.chapters[0]?.id },
    concepts: concepts.map(conceptLink),
    prerequisites: prerequisites.map(conceptLink),
    shared: canonical ? { courseId: shared.canonical.courseId, chapterId: canonical.id, title: canonical.title, focus: shared.focus } : null,
    actions,
    ...(checkpoint ? { labCodingCheckpoint: checkpoint } : {}),
    practiceHref: chapterQuestion ? '#/practice/concept/' + chapterQuestion.concept : '#/practice/' + course.subject,
    hasChapterQuestion: Boolean(chapterQuestion),
    hasInstrument: Boolean(advancedDefinitions[chapter.simulation]?.instrument),
    hasAssignment: assignmentsForLesson(key).length > 0,
    openAssignment: openAssignment && { id: openAssignment.id, title: openAssignment.title },
    studies: studies.map(({ id, title }) => ({ id, title })),
    extension: extensionForLesson(key),
    hasModelCase: modelCases[course.subject]?.chapterId === chapter.id,
    hasDesignCase: experimentDesigns[course.subject]?.chapterId === chapter.id,
    traceMode: Object.keys(traceModes).find(id =>
      traceModes[id].chapter === chapter.id || traceModes[id].companionChapters?.includes(chapter.id)),
    subjectVisual: visual && { accent: visual.accent, soft: visual.soft },
    observatoryArt: Object.hasOwn(courseObservatoryArt,course.id) ? courseObservatoryArt[course.id] : null,
    caseArt: caseStudy ? lessonCaseArt(course.id, chapter.id) : '',
    sameCaseSteps: chapter.caseStudy?.steps === chapter.depth?.steps,
    previewHtml: chapter.id === 'cs-graphics-near-clipping' ? nearClipLessonPreview()
      : chapter.id === 'cs-concurrent-bounded-buffer' ? boundedBufferLessonPreview() : '',
  };
}
