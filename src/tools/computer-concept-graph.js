import { computerGraphEdges, computerGraphNodes } from '../content/computer-roadmap.js';

const defaultFocus = 'n-cs-sequences-1';
const nodeById = new Map(computerGraphNodes.map(node => [node.id, node]));
const adjacent = new Map();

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
