import { knowledge } from './index.js';
import { computerGraphNodes, computerKnowledgeIds, computerModuleById } from './computer-roadmap.js';

export const pathwayNodes = new Map(knowledge.map(node => [node.id, node]));
const computerNodesByChapter = new Map(computerGraphNodes.map(node => [node.chapterId, node]));
export const defaultPathwayGoalId = computerNodesByChapter.get(computerModuleById.get('foundations').start.chapterId).id;

// Once an archived chapter is omitted, continue to its closest retained prerequisites.
function retainedPrerequisites(id) {
  if (computerKnowledgeIds.has(id)) return [id];
  return pathwayNodes.get(id).prerequisites.flatMap(retainedPrerequisites);
}

const computerPathwayNodes = new Map(computerGraphNodes.map(node => [
  node.id,
  { ...node, prerequisites: [...new Set(node.prerequisites.flatMap(retainedPrerequisites))] },
]));

export function pathwayIndex(goalId) {
  return computerPathwayNodes.has(goalId) ? computerPathwayNodes : pathwayNodes;
}
