import {
  computerGraphCourses, computerGraphEdges, computerGraphNodes, computerGraphSubjects,
  computerKnowledgeIds, computerModules,
} from '../src/content/computer-roadmap.js';
import { questions, subjects } from '../src/content/index.js';
import { computerConceptFocus, introductoryConcepts, projectConcept } from '../src/tools/computer-concept-graph.js';
import { knowledgeActions } from '../src/tools/knowledge-actions.js';
import { courseArt } from '../src/components/course-art.js';
import { studioMaterials } from '../src/tools/studio-materials.js';

function constantExports(values) {
  return Object.entries(values).map(([name, value]) =>
    'export const '+name+' = '+JSON.stringify(value)+';').join('\n');
}

function courseOutline(course) {
  return {
    id: course.id,
    title: course.title,
    subject: course.subject,
    summary: course.summary,
    level: course.level,
    chapters: course.chapters.map(chapter => {
      const { id, title, concepts, formula, example, topics } = chapter;
      const materials = studioMaterials(chapter);
      return {
        id, title, concepts, formula, example, topics:topics?.map(({ id, title }) => ({ id, title })),
        ...(materials.length ? {materials} : {}),
      };
    }),
  };
}

// Keep one-off strings verbatim. A number refers to reusable parts; joining with
// the original substring restores even repeated occurrences without escaping.
function packStrings(entries) {
  const patterns = [];
  const counts = new Map();
  const parts = entries.map(([text, token]) => {
    const key = JSON.stringify(token ? text.split(token) : [text]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return key;
  });
  const positions = new Map();
  const values = parts.map((key, index) => {
    if (counts.get(key) === 1) return entries[index][0];
    if (!positions.has(key)) {
      positions.set(key, patterns.length);
      patterns.push(JSON.parse(key));
    }
    return positions.get(key);
  });
  return { patterns, values };
}

function questionSource() {
  // Preserve question order and IDs: saved attempts are keyed by question ID.
  const visible = questions.filter(question => computerKnowledgeIds.has(question.concept));
  const concepts = [...new Set(visible.map(question => question.concept))];
  const positions = new Map(concepts.map((concept, index) => [concept, index]));
  const { patterns, values } = packStrings(visible.map(({ id, concept }) => [id, concept.slice(2)]));
  const rows = visible.map(({ concept }, i) => [positions.get(concept), values[i]]);
  return constantExports({ subjects }) + `
    const concepts = ${JSON.stringify(concepts)};
    const patterns = ${JSON.stringify(patterns)};
    export const questions = ${JSON.stringify(rows)}.map(([position, value]) => {
      const concept = concepts[position];
      const id = typeof value === 'string' ? value : patterns[value].join(concept.slice(2));
      return { id, concept };
    });`;
}

function roadmapSource(details) {
  const outlines = computerGraphCourses.map(courseOutline);
  const chapters = outlines.flatMap(course => course.chapters.map(chapter => ({ course, chapter })));
  const chapterIndices = new Map(chapters.map(({course, chapter}, i) => [course.id+'/'+chapter.id, i]));
  // A route starts with a single selected concept. Keep the complete default
  // for every subject, without downloading every other definition and example.
  const initial = new Set(computerGraphSubjects.map(subject => {
    const group = computerGraphNodes.filter(node => node.subject === subject.id);
    return (group.find(node => node.id === 'k-programming-variables') ?? group[0])?.id;
  }));
  initial.add(computerConceptFocus().node.id);
  for (const {node} of introductoryConcepts) initial.add(node.id);
  initial.add(projectConcept.id);
  const nodes = computerGraphNodes.map(({ id, label, courseId, chapterId, subject, description, formula, topics }) => {
    // Some chapters also reference other concepts. Resolve the owning chapter
    // explicitly, and fall back to an independent record for any differences.
    const index = chapterIndices.get(courseId+'/'+chapterId);
    const owner = chapters[index];
    if (!owner || id !== owner.chapter.concepts[0] || label !== owner.chapter.title
      || subject !== owner.course.subject || JSON.stringify(topics) !== JSON.stringify(owner.chapter.topics)
      || (formula !== undefined && formula !== owner.chapter.formula)) {
      return { id, label, courseId, chapterId, subject, description, formula, topics };
    }
    if (details && !initial.has(id)) {
      const record = [id, description];
      if (owner.chapter.example !== undefined) record.push(owner.chapter.example);
      details.push(record);
      description = null;
      delete owner.chapter.example;
    }
    return formula === undefined && owner.chapter.formula !== undefined
      ? [index, description, false] : [index, description];
  });
  const positions = new Map(computerGraphNodes.map((node, i) => [node.id, i]));
  const types = [...new Set(computerGraphEdges.map(edge => edge.type))];
  const { patterns, values } = packStrings(computerGraphEdges.map(({ explanation, to }) =>
    [explanation, computerGraphNodes[positions.get(to)].label]));
  const edges = computerGraphEdges.map(({from, to, type}, i) =>
    [positions.get(from), positions.get(to), types.indexOf(type), values[i]]);
  return constantExports({
    computerGraphCourses:outlines,
    computerGraphSubjects,
    computerModules:computerModules.map(({ id, title, prerequisites, courseIds, support }) => ({
      id,title,prerequisites,courseIds,support:support.map(({ courseId,chapterId }) => ({ courseId,chapterId })),
    })),
  }) + `
    const chapters = computerGraphCourses.flatMap(course => course.chapters.map(chapter => ({course,chapter})));
    export const computerGraphNodes = ${JSON.stringify(nodes)}.map(row => {
      if (!Array.isArray(row)) return row;
      const [index, description, useFormula = true] = row;
      const {course, chapter} = chapters[index];
      const node = {
        id:chapter.concepts[0], label:chapter.title, courseId:course.id, chapterId:chapter.id,
        subject:course.subject, description,
      };
      if (useFormula && chapter.formula !== undefined) node.formula = chapter.formula;
      if (chapter.topics) node.topics = chapter.topics.map(topic => ({...topic}));
      return node;
    });
    const types = ${JSON.stringify(types)};
    const patterns = ${JSON.stringify(patterns)};
    export const computerGraphEdges = ${JSON.stringify(edges)}.map(([from, to, type, value]) => {
      const target = computerGraphNodes[to];
      const explanation = typeof value === 'string' ? value : patterns[value].join(target.label);
      return { from:computerGraphNodes[from].id, to:target.id, type:types[type], explanation };
    });
    export const computerKnowledgeIds = new Set(computerGraphNodes.map(node => node.id));
    export const computerModuleById = new Map(computerModules.map(module => [module.id,module]));`;
}

function knowledgeActionSource() {
  const sparseActions = {};
  for (const node of computerGraphNodes) {
    const { labs, code, labCode, studio, chapterLabs, chapterCode } = knowledgeActions(node);
    const actions = Object.fromEntries(Object.entries({labs,code,labCode,studio,chapterLabs,chapterCode})
      .filter(([,entries]) => entries.length));
    if (Object.keys(actions).length) sparseActions[node.id] = actions;
  }

  return [
    'import { computerGraphCourses, computerGraphNodes } from "../content/computer-roadmap.js";',
    'import { questions } from "../content/index.js";',
    'const nodes = new Map(computerGraphNodes.map(node => [node.id,node]));',
    'const courses = new Map(computerGraphCourses.map(course => [course.id,course]));',
    'const conceptsWithQuestions = new Set(questions.map(question => question.concept));',
    'const actions = '+JSON.stringify(sparseActions)+';',
    'export function knowledgeActions({ id }) {',
    '  const node = nodes.get(id);',
    '  if (!node) return undefined;',
    '  const course = courses.get(node.courseId);',
    '  const chapter = course.chapters.find(chapter => chapter.id === node.chapterId);',
    '  const { labs = [], code = [], labCode = [], studio = [], chapterLabs = [], chapterCode = [] } = actions[id] ?? {};',
    '  return {',
    '    course:{ href:"#/learn/"+course.id+"/"+chapter.id, label:chapter.title },',
    '    labs, code, labCode, studio,',
    '    practice:conceptsWithQuestions.has(id) ? {href:"#/practice/concept/"+id,label:"练习这个知识点"} : null,',
    '    chapterLabs, chapterCode,',
    '  };',
    '}',
  ].join('\n');
}

function courseThumbnails() {
  const templates = [];
  const templateIds = new Map();
  const courses = {};
  for (const { id } of computerGraphCourses) {
    const art = courseArt(id).replace(/course-(?:art-clip|board)-[a-z0-9-]+-\d+/gu, '%%clip%%');
    if (!templateIds.has(art)) {
      templateIds.set(art, templates.length);
      templates.push(art);
    }
    courses[id] = templateIds.get(art);
  }
  return { templates, courses };
}

export function graphRuntimeSources({ splitDetails = false } = {}) {
  const details = splitDetails ? [] : null;
  const sources = {
    'src/content/computer-roadmap.js': roadmapSource(details),
    'src/content/index.js': questionSource(),
    'src/tools/knowledge-actions.js': knowledgeActionSource(),
    'src/components/course-art.js': 'export { courseArt, prepareCourseArt } from "./published-course-art.js";',
  };
  return { sources, details, routeArt: courseThumbnails() };
}
