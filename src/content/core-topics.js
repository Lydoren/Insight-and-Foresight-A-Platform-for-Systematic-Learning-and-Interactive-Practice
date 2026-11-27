import {units as math} from './core-gap-math.js';
import {units as cs} from './core-gap-cs.js';
import {units as physics} from './core-gap-physics.js';
import {units as data} from './core-gap-data.js';
import {units as authentication} from './message-authentication.js';

const byChapter = new Map();
for (const unit of [...math,...cs,...authentication,...physics,...data]) {
  if (!byChapter.has(unit.chapterId)) byChapter.set(unit.chapterId,[]);
  byChapter.get(unit.chapterId).push(unit);
}
// These lead into the optional derivation. Reading the opening chapter never
// requires completing the advanced material that happens to live inside it.
const beforeTopic = {
  'topic-calculus-integral-2': ['calculus-integral'],
  'topic-math-calculus-transfer-1': ['calculus-integral'],
  'topic-ode-separation-1': ['ode-rate', 'calculus-integral'],
  'topic-ode-case-2': ['topic-ode-case-1', 'topic-ode-separation-1'],
  'topic-ode-case-3': ['topic-ode-case-1', 'topic-calculus-integral-2'],
  'topic-cs-trees-2-1': ['cs-trees-1'],
  'topic-cs-trees-2-2': ['topic-cs-trees-2-1'],
  'topic-cs-trees-6-1': ['cs-trees-2'],
  'topic-physics-thermodynamics-entropy-2': ['topic-physics-thermodynamics-entropy-1'],
  'topic-regression-fit-1': ['regression-fit'],
  'topic-residual-pattern-1': ['regression-fit', 'residual-pattern'],
  'topic-collection-protocol-1': ['collection-population', 'collection-nonresponse'],
  'topic-analysis-review-1': ['confusion-matrix', 'topic-collection-protocol-1'],
  'topic-physics-electromagnetism-gauss-law-symmetry-2': ['topic-physics-electromagnetism-gauss-law-symmetry-1'],
  'topic-regression-fit-2': ['topic-regression-fit-1'],
  'topic-cs-architecture-5-2': ['topic-cs-architecture-5-1'],
  'topic-cs-db-internals-join-plans-1': ['topic-database-query-1'],
  'topic-data-causality-transfer-1': ['topic-causal-case-1'],
  'topic-cs-concurrent-locks-deadlock-2': ['topic-cs-concurrent-locks-deadlock-1'],
};

export function withCoreTopics(courses) {
  const readings = new Map();
  for (const course of courses) {
    for (const chapter of course.chapters) {
      const href = '#/learn/' + course.id + '/' + chapter.id;
      readings.set(chapter.id, { title:chapter.title, href });
      for (const [i, unit] of (byChapter.get(chapter.id) || []).entries()) {
        const id = 'topic-' + chapter.id + '-' + (i + 1);
        readings.set(id, { title:unit.title, href:href + '/' + id });
      }
    }
  }
  return courses.map(course => ({ ...course, chapters:course.chapters.map(chapter => {
    const units = byChapter.get(chapter.id);
    if (!units) return chapter;
    return { ...chapter, topics:units.map((unit, i) => {
      const id = 'topic-' + chapter.id + '-' + (i + 1);
      const prerequisites = new Set([...(unit.prerequisiteChapters || []), ...(beforeTopic[id] || [])]);
      return { ...unit, id, readingBefore:[...prerequisites].map(key => {
        const reading = readings.get(key);
        if (!reading) throw new Error('深入单元缺少先修入口 ' + key);
        return reading;
      }) };
    }) };
  }) }));
}
export function coreTopicQuestions(courses) {
  return courses.flatMap(c=>c.chapters.flatMap(ch=>(ch.topics||[]).flatMap(unit=>unit.questions.map((q,i)=>({
    ...q,id:'q-'+unit.id+'-'+(i+1),title:unit.title+' · '+(i+1),subject:c.subject,courseId:c.id,chapterId:ch.id,concept:ch.concepts[0],
    hints:['回想本单元的适用条件，再检查每一步的输入与结论。'],reasoning:[q.explanation],source:'平台原创教学练习'
  })))));
}
