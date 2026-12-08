import { codingExercises } from '../content/coding-exercises.js';
import { computerLabIds } from '../content/computer-roadmap.js';
import { knowledge } from '../content/index.js';
import { labDefinitions } from '../labs/index.js';
import { labsForChapter } from '../labs/course-labs.js';
import { usabilityLabHref, usabilityLabTitle } from './usability-study.js';

const nodesById = new Map(knowledge.map(node => [node.id, node]));

export function chapterActionLinks(course, chapter, { conceptId, scope = 'all' } = {}) {
  if (!course || !chapter) return { labs: [], code: [] };

  const concepts = chapter.concepts || [];
  const chapterConcepts = concepts.filter(id => {
    const node = nodesById.get(id);
    return node?.courseId === course.id && node.chapterId === chapter.id;
  });
  const origin = chapterConcepts.includes(conceptId) ? conceptId : chapterConcepts[0];
  const lessonHref = '#/learn/' + course.id + '/' + chapter.id;
  const labIds = [...new Set([chapter.simulation, ...labsForChapter(chapter.id)])]
    .filter(id => Object.hasOwn(labDefinitions, id) && (scope !== 'computer' || computerLabIds.has(id)));

  const labs = labIds.map(id => ({
    id,
    label: labDefinitions[id].label,
    href: '#/experiments/' + id + (origin ? '/from/' + origin : ''),
  }));
  if (chapter.materials?.some(material => material.href === usabilityLabHref)) {
    labs.push({ id:'usability-lab', href:usabilityLabHref, label:usabilityLabTitle });
  }

  return {
    labs,
    code: codingExercises.filter(exercise => exercise.links.lesson === lessonHref)
      .map(exercise => ({ id: exercise.id, label: exercise.title, href: '#/code/' + exercise.id })),
  };
}
