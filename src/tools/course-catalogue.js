import { computerGraphCourses, computerKnowledgeIds } from '../content/computer-roadmap.js';
import { courseDependencies } from '../content/course-system.js';
import { codingExercises } from '../content/coding-exercises.js';
import { knowledge } from '../content/index.js';
import { computerGroups } from './computer-path.js';

const all = { id:'all', label:'全部课程', icon:'course' };

const directionDesign = [
  { id:'foundation', label:'基础起步', icon:'home' },
  { id:'math', label:'数学支撑', icon:'data' },
  { id:'core', label:'计算机主干', icon:'systems' },
  { id:'build', label:'应用开发', icon:'code' },
  { id:'research', label:'进阶与科研', icon:'research' },
];

export const catalogueDirections = [all,...directionDesign];
export const courseCatalogueQueryLimit = 100;
const catalogueHref = '#/computer/catalogue';
const subjects = { cs:'', math:'数学支撑', physics:'硬件支撑', data:'数据与模型支撑' };
const subjectDirection = { math:'math', physics:'core', data:'research' };
const coursesById = new Map(computerGraphCourses.map(course => [course.id,course]));
const conceptsById = new Map(knowledge.filter(node => computerKnowledgeIds.has(node.id)).map(node => [node.id,node]));
const directionById = new Map(catalogueDirections.map(direction => [direction.id,direction]));
const codeTermsByLesson = new Map();
for (const exercise of codingExercises) {
  const { lesson } = exercise.links;
  const terms = codeTermsByLesson.get(lesson) ?? [];
  terms.push(exercise.title,exercise.summary,...Object.keys(exercise.starters));
  codeTermsByLesson.set(lesson,terms);
}

function normalize(value) {
  return String(value).normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/[‐‑–—−]/gu,'-');
}

function searchText(parts) {
  return normalize(parts.filter(Boolean).join(' '));
}

function moduleOwners(usingSupport) {
  const owners = new Map();
  for (const [index,[,modules]] of computerGroups.entries()) for (const module of modules) {
    const ids = usingSupport ? module.support.map(item => item.courseId) : module.courseIds;
    for (const id of ids) if (!owners.has(id)) {
      owners.set(id,{ direction:directionDesign[index].id, module });
    }
  }
  return owners;
}

const owners = moduleOwners(false);
const supportOwners = moduleOwners(true);

function courseDirection(course) {
  return owners.get(course.id) ?? supportOwners.get(course.id) ?? { direction:subjectDirection[course.subject] };
}

function orderedCourses() {
  const result = [];
  const seen = new Set();
  function visit(id) {
    const course = coursesById.get(id);
    if (!course || seen.has(id)) return;
    seen.add(id);
    for (const prior of courseDependencies[id] ?? []) visit(prior);
    result.push(course);
  }
  for (const id of owners.keys()) visit(id);
  for (const id of coursesById.keys()) visit(id);
  return result;
}

export const courseCatalogueEntries = orderedCourses().map(course => {
  const {direction,module} = courseDirection(course);
  const prerequisites = (courseDependencies[course.id] ?? []).map(id => coursesById.get(id)).filter(Boolean);
  const searchScope = searchText([course.id,course.title,course.level,module?.title,directionById.get(direction)?.label]);
  return {
    course,direction,module,prerequisites,subjectLabel:subjects[course.subject],
    searchScope,search:searchText([searchScope,course.summary]),
    chapters:course.chapters.map(chapter => {
      const concepts = (chapter.concepts ?? []).map(id => conceptsById.get(id)).filter(Boolean);
      const codeTerms = codeTermsByLesson.get('#/learn/'+course.id+'/'+chapter.id) ?? [];
      const topics = (chapter.topics ?? []).map(({id,title,body})=>({id,title,search:searchText([title,...body])}));
      const baseSearch = searchText([chapter.id,chapter.title,chapter.simulation,...(chapter.body ?? []),...(chapter.keyPoints ?? []),
        ...concepts.flatMap(node => [node.label,node.description]),...codeTerms]);
      return {
        chapter,
        conceptId:concepts[0]?.id,
        baseSearch,topics,search:searchText([baseSearch,...topics.map(topic=>topic.search)]),
      };
    }),
  };
});

export function catalogueDirection(value) {
  return directionById.get(value) ?? all;
}

export function normalizeCourseCatalogueBrowse(raw = {}) {
  const {direction,query,page} = raw ?? {};
  const cleaned = typeof query === 'string' ? query.replace(/[\u0000-\u001f\u007f\uD800-\uDFFF]/gu,' ').trim() : '';
  return {
    direction:catalogueDirection(direction).id,
    query:cleaned.slice(0,courseCatalogueQueryLimit).replace(/[\uD800-\uDBFF]$/u,'').trimEnd(),
    page:Number.isSafeInteger(page) && page >= 0 && page < Number.MAX_SAFE_INTEGER ? page : 0,
  };
}

export function courseCatalogueHref(raw = {}) {
  const {direction,query,page} = normalizeCourseCatalogueBrowse(raw);
  if (direction === 'all' && !query && page === 0) return catalogueHref;
  return catalogueHref + '/' + direction + (query ? '/q/' + encodeURIComponent(query) : '')
    + (page ? '/page/' + (page+1) : '');
}

export function readCourseCatalogue(segments = []) {
  if (!Array.isArray(segments)) return normalizeCourseCatalogueBrowse();
  const firstIsOption = segments[0] === 'q' || segments[0] === 'page';
  const raw = { direction:firstIsOption ? 'all' : segments[0] };
  const options = firstIsOption ? segments : segments.slice(1);
  const seen = new Set();
  for (let index=0;index<options.length;index+=2) {
    const key = options[index];
    const value = options[index+1];
    if (seen.has(key) || typeof value !== 'string' || value.includes('/')) return normalizeCourseCatalogueBrowse();
    seen.add(key);
    if (key === 'q') {
      if (value.length > courseCatalogueQueryLimit*12) continue;
      try { raw.query = decodeURIComponent(value); } catch { raw.query = ''; }
    } else if (key === 'page') {
      if (/^[1-9]\d*$/u.test(value)) {
        const number = Number(value);
        if (Number.isSafeInteger(number)) raw.page = number-1;
      }
    } else return normalizeCourseCatalogueBrowse();
  }
  return normalizeCourseCatalogueBrowse(raw);
}

export function findCatalogueCourses(directionId='all', query='') {
  const words = normalize(query).trim().split(/\s+/u).filter(Boolean);
  const active = catalogueDirection(directionId).id;
  const results = [];
  for (const entry of courseCatalogueEntries) {
    if (active !== 'all' && entry.direction !== active) continue;
    const chapterWords = words.filter(word => !entry.searchScope.includes(word));
    const matchingChapters = chapterWords.length
      ? entry.chapters.filter(chapter => chapterWords.every(word => chapter.search.includes(word))).map(chapter=>({
        ...chapter,matchingTopics:chapter.topics.filter(topic =>
          chapterWords.some(word=>topic.search.includes(word)) &&
          chapterWords.every(word=>chapter.baseSearch.includes(word)||topic.search.includes(word))),
      }))
      : [];
    if (words.every(word => entry.search.includes(word)) || matchingChapters.length) results.push({ entry, matchingChapters });
  }
  return results;
}

export function chooseCatalogueChapter(entry, completedKeys, lastLesson) {
  const [courseId,chapterId] = typeof lastLesson === 'string' ? lastLesson.split('/') : [lastLesson?.courseId,lastLesson?.chapterId];
  const recent = courseId === entry.course.id && entry.chapters.find(item => item.chapter.id === chapterId);
  const remaining = entry.chapters.filter(item => !completedKeys.has(entry.course.id + '/' + item.chapter.id));
  const next = (recent && remaining.includes(recent) && recent) || remaining[0] || entry.chapters[0];
  const label = !remaining.length ? '复习课程' : remaining.length === entry.chapters.length && next !== recent ? '开始课程' : '继续学习';
  return { next,label,done:entry.chapters.length - remaining.length };
}

