import { knowledgeTerms, matchesKnowledgeText } from './knowledge-search.js';

// Aggregate only explicitly recorded concept edges; never infer course prerequisites.
export function buildKnowledgeMatrix(courses, nodes, edges, { subject = 'all', query = '' } = {}) {
  const terms = knowledgeTerms(query);
  const visible = courses.filter(course => (subject === 'all' || course.subject === subject)
    && matchesKnowledgeText(terms, course.title));
  const allowed = new Set(visible.map(course => course.id));
  const byNode = new Map(nodes.map(node => [node.id, node]));
  const cells = new Map();
  const seen = new Set();
  for (const edge of edges) {
    const from = byNode.get(edge.from), to = byNode.get(edge.to);
    if (!from || !to || !allowed.has(from.courseId) || !allowed.has(to.courseId)) continue;
    const signature = JSON.stringify([edge.from, edge.to, edge.type]);
    if (seen.has(signature)) continue;
    seen.add(signature);
    const key = matrixKey(from.courseId, to.courseId);
    if (!cells.has(key)) cells.set(key, { fromId: from.courseId, toId: to.courseId, relations: [], types: [], count: 0 });
    const cell = cells.get(key);
    cell.relations.push({ edge, from, to });
    if (!cell.types.includes(edge.type)) cell.types.push(edge.type);
    cell.count++;
  }
  return { courses: visible, cells, relationCount: seen.size,
    crossCourseCount: [...cells.values()].filter(cell => cell.fromId !== cell.toId).reduce((sum, cell) => sum + cell.count, 0) };
}

export const matrixKey = (fromId, toId) => JSON.stringify([fromId, toId]);

export function matrixSelection(matrix, fromId, toId) {
  const valid = matrix.courses.some(c => c.id === fromId) && matrix.courses.some(c => c.id === toId);
  if (valid) return { fromId, toId, cell: matrix.cells.get(matrixKey(fromId, toId)) || null };
  const first = [...matrix.cells.values()].find(cell => cell.fromId !== cell.toId) || [...matrix.cells.values()][0];
  if (first) return { fromId: first.fromId, toId: first.toId, cell: first };
  const course = matrix.courses[0];
  return course ? { fromId: course.id, toId: course.id, cell: null } : null;
}
