import { mathCore } from './core-math.js';
import { chapterConceptPrerequisites, prerequisiteEdge } from './graph-coverage-bridges.js';
import { csCore } from './core-cs.js';
import { physicsCore } from './core-physics.js';
import { pipelineCore } from './core-data-pipeline.js';
import { statisticsCore } from './core-data-statistics.js';
import { trainingCore } from './core-data-training.js';
import { mathBridges } from './bridge-math.js';
import { csBridges } from './bridge-cs.js';
import { physicsBridges } from './bridge-physics.js';
import { dataBridges } from './bridge-data.js';
import { advancedMathCourses } from './advanced-math-courses.js';
import { advancedCsCourses } from './advanced-cs-courses.js';
import { advancedPhysicsCourses } from './advanced-physics-courses.js';
import { advancedDataCourses } from './advanced-data-courses.js';
import { experimentMathCourses } from './experiment-math-courses.js';
import { experimentCsCourses } from './experiment-cs-courses.js';
import { experimentPhysicsCourses } from './experiment-physics-courses.js';
import { experimentDataCourses } from './experiment-data-courses.js';
import { nextMathCourses } from './next-math.js';
import { nextCsCourses } from './next-cs.js';
import { nextPhysicsCourses } from './next-physics.js';
import { nextDataCourses } from './next-data.js';
import { deepenMathCourses } from './deepen-math.js';
import { deepenCsCourses } from './deepen-cs.js';
import { deepenPhysicsCourses } from './deepen-physics.js';
import { deepenDataCourses } from './deepen-data.js';
import { mathCsCourses } from './extension-math-cs.js';
import { physicsDataCourses } from './extension-physics-data.js';
import { sequenceMathCourses } from './sequence-math.js';
import { topicsMathCourses } from './topics-math.js';
import { methodsMathCourses } from './methods-math.js';
import { applicationMathCourses } from './application-math.js';
import { sequenceCsCourses } from './sequence-cs.js';
import { topicsCsCourses } from './topics-cs.js';
import { methodsCsCourses } from './methods-cs.js';
import { applicationCsCourses } from './application-cs.js';
import { sequencePhysicsCourses } from './sequence-physics.js';
import { topicsPhysicsCourses } from './topics-physics.js';
import { methodsPhysicsCourses } from './methods-physics.js';
import { applicationPhysicsCourses } from './application-physics.js';
import { sequenceDataCourses } from './sequence-data.js';
import { topicsDataCourses } from './topics-data.js';
import { methodsDataCourses } from './methods-data.js';
import { applicationDataCourses } from './application-data.js';
import { connectCurriculumBridges } from './bridge-links.js';
import { dynamicMathCourses } from './dynamic-math.js';
import { dynamicCsCourses } from './dynamic-cs.js';
import { dynamicPhysicsCourses } from './dynamic-physics.js';
import { dynamicDataCourses } from './dynamic-data.js';
import { continuityMathCourses } from './continuity-math.js';
import { continuityCsCourses } from './continuity-cs.js';
import { continuityPhysicsCourses } from './continuity-physics.js';
import { continuityDataCourses } from './continuity-data.js';
import { transitionFoundationCourses } from './transition-foundations.js';
import { computerPracticeCourses } from './computer-practice-courses.js';
import { studyCliCourse } from './study-cli-course.js';
import { firstRecordsCourse } from './first-records-course.js';
import { knowledgeReasoningCourse } from './knowledge-reasoning-course.js';
import { localNetworksCourse } from './local-networks-course.js';
import { graphicsEvaluationCourse } from './graphics-evaluation-course.js';
import { textureMappingCourse } from './texture-mapping-course.js';
import { algorithmDesignCourse } from './algorithm-design-course.js';
import { structureVerificationCourse } from './structure-verification-course.js';
import { machineNumbersCourse } from './machine-numbers-course.js';
import { computerExtendedCourses } from './computer-extended-courses.js';
import { systemsStructureCourses } from './systems-structure-courses.js';
import { numericalComputingCourses } from './numerical-computing-courses.js';
import { modelMonitoringCourse } from './model-monitoring-course.js';
import { imageVerificationCourse } from './image-verification-course.js';
import { cohortMetricsCourse } from './cohort-metrics-course.js';
import { trainingReproductionCourse } from './training-reproduction-course.js';
import { durableStorageCourse } from './durable-storage-course.js';
import { packetDeliveryCourse } from './packet-delivery-course.js';
import { dbBatchDeliveryCourse } from './db-batch-delivery-course.js';

export const coreCourses = [
  ...mathCore, ...csCore, ...physicsCore, ...pipelineCore, ...statisticsCore, ...trainingCore,
  ...mathBridges, ...csBridges, ...physicsBridges, ...dataBridges,
  ...advancedMathCourses, ...advancedCsCourses, ...advancedPhysicsCourses, ...advancedDataCourses,
  ...experimentMathCourses, ...experimentCsCourses, ...experimentPhysicsCourses, ...experimentDataCourses,
  ...nextMathCourses, ...nextCsCourses, ...nextPhysicsCourses, ...nextDataCourses,
  ...deepenMathCourses, ...deepenCsCourses, ...deepenPhysicsCourses, ...deepenDataCourses,
  ...mathCsCourses, ...physicsDataCourses,
  ...sequenceMathCourses, ...sequenceCsCourses, ...sequencePhysicsCourses, ...sequenceDataCourses,
  ...topicsMathCourses, ...topicsCsCourses, ...topicsPhysicsCourses, ...topicsDataCourses,
  ...methodsMathCourses, ...methodsCsCourses, ...methodsPhysicsCourses, ...methodsDataCourses,
  ...applicationMathCourses, ...applicationCsCourses, ...applicationPhysicsCourses, ...applicationDataCourses,
  ...dynamicMathCourses, ...dynamicCsCourses, ...dynamicPhysicsCourses, ...dynamicDataCourses,
  ...continuityMathCourses, ...continuityCsCourses, ...continuityPhysicsCourses, ...continuityDataCourses,
  ...transitionFoundationCourses, ...computerPracticeCourses, firstRecordsCourse, studyCliCourse, knowledgeReasoningCourse, localNetworksCourse,
  textureMappingCourse, graphicsEvaluationCourse, algorithmDesignCourse, structureVerificationCourse, machineNumbersCourse, ...computerExtendedCourses, ...systemsStructureCourses,
  ...numericalComputingCourses, modelMonitoringCourse, imageVerificationCourse, cohortMetricsCourse, trainingReproductionCourse, durableStorageCourse, packetDeliveryCourse, dbBatchDeliveryCourse,
];
export const coreCourseById = new Map(coreCourses.map(course => [course.id, course]));

const chapterId = (courseId, chapter) => courseId + '-' + chapter.slug;
const conceptId = (courseId, chapter) => 'n-' + chapterId(courseId, chapter);

export const coreCourseCases = Object.fromEntries(coreCourses.map(course => {
  const { title, scenario, steps, mistake, transfer } = course.chapters.at(-1);
  return [course.id, { title, scenario, steps, mistake, transfer }];
}));

export function appendCoreCurriculum(state, dependencies) {
  const added = coreCourses.map(({ id, title, subject, summary, outcome, materials, chapters, level = '进阶' }) => ({
    id, title, subject, summary, outcome,
    level,
    ...(materials ? { materials } : {}),
    prerequisiteCourseIds: dependencies[id],
    concepts: chapters.map(chapter => conceptId(id, chapter)),
    chapters: chapters.map((chapter, index) => ({
      id: chapterId(id, chapter),
      title: chapter.title,
      body: chapter.body,
      formula: chapter.formula,
      example: chapter.scenario,
      ...(chapter.code ? { code: chapter.code } : {}),
      ...(chapter.materials ? { materials: chapter.materials } : {}),
      ...(chapter.simulation ? { simulation: chapter.simulation } : {}),
      concepts: [conceptId(id, chapter)],
      prerequisiteChapters: index ? [chapterId(id, chapters[index - 1])] : [],
      keyPoints: [chapter.formula, chapter.mistake],
      depth: { scenario: chapter.scenario, steps: chapter.steps, mistake: chapter.mistake, transfer: chapter.transfer },
    })),
  }));
  const courses = [...state.courses, ...added];
  const byId = new Map(courses.map(course => [course.id, course]));
  const nodes = added.flatMap(course => course.chapters.map((chapter, index) => ({
    id: chapter.concepts[0],
    label: chapter.title,
    subject: course.subject,
    courseId: course.id,
    chapterId: chapter.id,
    description: chapter.body.join(''),
    formula: chapter.formula,
    example: chapter.example,
    ...(chapter.simulation ? { experiment: chapter.simulation } : {}),
    prerequisites: coreCourseById.get(course.id).chapters[index].prerequisites
      ?? chapterConceptPrerequisites(chapter.concepts[0], course.chapters[index - 1], course.prerequisiteCourseIds, byId),
  })));
  const edges = nodes.flatMap(node => node.prerequisites.map(from =>
    prerequisiteEdge(from, node.id, '先掌握前置章节的定义与适用条件，再进入「' + node.label + '」。')));
  return connectCurriculumBridges({ courses, knowledge: [...state.knowledge, ...nodes], edges: [...state.edges, ...edges] });
}

export const coreQuestions = coreCourses.flatMap(course => course.chapters.flatMap(chapter =>
  chapter.questions.map((question, index) => ({
    id: 'q-core-' + chapterId(course.id, chapter) + '-' + (index + 1),
    subject: course.subject,
    courseId: course.id,
    chapterId: chapterId(course.id, chapter),
    concept: conceptId(course.id, chapter),
    title: chapter.title + (index === 0 ? ' · 核对理解' : ' · 换个条件'),
    prompt: question.prompt,
    choices: question.choices,
    answer: question.answer,
    explanation: question.explanation,
    reasoning: [question.explanation],
    hints: [question.hint],
    source: '平台原创教学练习',
  }))));
