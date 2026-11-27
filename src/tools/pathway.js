// Only explicit prerequisite links participate. Related subjects are not dependencies.
export function buildPathway(index, targetId, completed = new Set(), review = new Set()) {
  const ordered = [];
  const visiting = new Set();
  const visited = new Set();
  const requiredBy = new Map();

  function visit(id) {
    if (visited.has(id)) return;
    if (visiting.has(id)) throw new Error('课程先修存在循环');
    const node = index.get(id);
    if (!node) throw new Error('课程先修引用缺失');
    visiting.add(id);
    for (const parent of node.prerequisites || []) {
      if (!requiredBy.has(parent)) requiredBy.set(parent, new Set());
      requiredBy.get(parent).add(id);
      visit(parent);
    }
    visiting.delete(id);
    visited.add(id);
    ordered.push(node);
  }

  visit(targetId);
  const steps = ordered.map(node => {
    const key = node.courseId + '/' + node.chapterId;
    const status = review.has(node.id) ? 'review' : completed.has(key) ? 'done' : 'new';
    return { node, status, requiredBy: [...(requiredBy.get(node.id) || [])] };
  });
  return { steps, next: steps.find(step => step.status !== 'done') || null,
    finished: steps.filter(step => step.status === 'done').length };
}
