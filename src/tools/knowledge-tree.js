// Course hierarchy is distinct from prerequisite relationships: one chapter
// belongs to one course, while its concepts may have many prerequisites.
export function buildKnowledgeTree(subjects, courses, knowledge, { subject = 'all', query = '' } = {}) {
  const term = String(query).trim().toLocaleLowerCase();
  const hasTerm = (...parts) => !term || parts.join(' ').toLocaleLowerCase().includes(term);
  const byChapter = new Map();
  for (const node of knowledge) {
    const key = node.courseId + '/' + node.chapterId;
    if (!byChapter.has(key)) byChapter.set(key, []);
    byChapter.get(key).push(node);
  }
  return subjects.filter(item => subject === 'all' || item.id === subject).map(item => {
    const branches = courses.filter(course => course.subject === item.id).map(course => {
      const leaves = course.chapters.flatMap(chapter => (byChapter.get(course.id + '/' + chapter.id) || [])
        .filter(node => hasTerm(item.title, course.title, chapter.title, node.label, node.description))
        .map(node => ({ node, chapter })));
      return { course, leaves, total: course.chapters.length };
    }).filter(branch => branch.leaves.length);
    return { subject: item, courses: branches, count: branches.reduce((sum, branch) => sum + branch.leaves.length, 0) };
  }).filter(branch => branch.courses.length);
}

export function treeNodes(tree) {
  return tree.flatMap(branch => branch.courses.flatMap(course => course.leaves.map(leaf => leaf.node)));
}

export function treePath(node) {
  return node ? ['subject:' + node.subject, 'course:' + node.courseId] : [];
}
