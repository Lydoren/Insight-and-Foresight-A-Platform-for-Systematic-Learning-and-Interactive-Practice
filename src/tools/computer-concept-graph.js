import { computerGraphEdges, computerGraphNodes } from '../content/computer-roadmap.js';
import { introductoryCourses, introTopic, nextIntroLesson } from '../content/introductory-path.js';

const defaultFocus = 'n-cs-sequences-1';
const nodeById = new Map(computerGraphNodes.map(node => [node.id, node]));
const adjacent = new Map();

// The course order is shared with the home page. Keep real graph relations
// separate from the order in which a learner practises the first 18 lessons.
const byLesson = new Map(computerGraphNodes.map(node => [node.courseId+'/'+node.chapterId,node]));
export const introductoryConcepts = introductoryCourses.flatMap(([name,course,chapters]) =>
  chapters.map((id,i) => ({
    node:byLesson.get(course+'/'+id), topic:introTopic(id), group:name, number:i+1,
    coding:course==='cs-programming',
  }))
);
const introById = new Map(introductoryConcepts.map(item=>[item.node.id,item]));
export const introductoryConcept = id => introById.get(id);
export const projectConcept = byLesson.get('cs-web/web-structure');

export function suggestedConcept(completed) {
  const {href} = nextIntroLesson(completed);
  return href.startsWith('#/learn/') ? byLesson.get(href.slice('#/learn/'.length)) : projectConcept;
}

function include(id, other, edge, direction) {
  const neighbors = adjacent.get(id) || [];
  neighbors.push({ node: nodeById.get(other), edge, direction });
  adjacent.set(id, neighbors);
}

for (const edge of computerGraphEdges) {
  include(edge.from, edge.to, edge, 'outgoing');
  include(edge.to, edge.from, edge, 'incoming');
}

export function computerConceptFocus(id) {
  const node = nodeById.get(id) || nodeById.get(defaultFocus);
  const links = adjacent.get(node.id) || [];
  const prerequisite = item => item.edge.type === '前置';
  return {
    node,
    prerequisites: links.filter(item => prerequisite(item) && item.direction === 'incoming'),
    successors: links.filter(item => prerequisite(item) && item.direction === 'outgoing'),
    related: links.filter(item => !prerequisite(item)),
  };
}
