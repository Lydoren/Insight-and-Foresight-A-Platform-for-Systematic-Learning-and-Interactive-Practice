import { shortNodeLabel } from './graph-layout.js';
import { studioMaterials } from './studio-materials.js';

const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase();

export const knowledgeTerms = query => normalize(query).trim().split(/\s+/u).filter(Boolean);

export function matchesKnowledgeText(terms, ...parts) {
  if (!terms.length) return true;
  const text = normalize(parts.join(' '));
  return terms.every(term => text.includes(term));
}

export function matchesCourseName(course, terms) {
  return matchesKnowledgeText(terms, course.title, ...(course.chapters || []).flatMap(chapter => [
    chapter.title, ...(chapter.topics || []).map(topic=>topic.title), ...studioMaterials(chapter).map(item => item.label),
  ]));
}

export function matchKnowledgeNodes(nodes, courses, { subject = 'all', query = '', subjects = [], extraTerms } = {}) {
  const terms = knowledgeTerms(query);
  const byCourse = new Map(courses.map(course => [course.id, course]));
  const bySubject = new Map(subjects.map(subject => [subject.id, subject.title]));
  return nodes.filter(node => {
    if (subject !== 'all' && node.subject !== subject) return false;
    if (!terms.length) return true;
    const course = byCourse.get(node.courseId);
    const chapter = course?.chapters.find(item => item.id === node.chapterId);
    return matchesKnowledgeText(terms, node.label, shortNodeLabel(node), node.description, node.formula, extraTerms?.(node),
      bySubject.get(node.subject), course?.title, course?.summary, chapter?.title, chapter?.formula,
      ...(node.topics || []).map(t=>t.title), ...studioMaterials(chapter).map(item => item.label));
  });
}
