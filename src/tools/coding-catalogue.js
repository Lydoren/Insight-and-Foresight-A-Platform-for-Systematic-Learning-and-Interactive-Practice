import { codingExercises } from '../content/coding-exercises.js';
import { computerExperimentAliases, spatialExperiment } from '../content/computer-visual-data.js';
import { computerGraphCourses } from '../content/computer-roadmap.js';
import { projects } from '../content/index.js';
import { labDefinitions } from '../labs/index.js';
import { traceModes } from './algorithm-workbench.js';
import { codingLanguages } from './coding-workspace.js';
import { computerDirectionResources } from './computer-direction-resources.js';
import { moduleForLesson } from './computer-path.js';
import { courseCatalogueEntries } from './course-catalogue.js';

export const codingCatalogueTopics = Object.freeze([
  { id:'all', label:'全部练习', icon:'practice' },
  { id:'foundation', label:'计算机入门', icon:'home', aliases:'零基础 语言基础 beginner' },
  { id:'algorithms', label:'算法与数据结构', icon:'graph', aliases:'算法设计 数据结构 algorithms data structures' },
  { id:'graphics', label:'空间计算与图形', icon:'lab', aliases:'二维 三维 2D 3D 计算机图形学 computer graphics' },
  { id:'systems', label:'系统与硬件', icon:'systems', aliases:'计算机系统 硬件系统 computer systems hardware' },
  { id:'data', label:'数据与科研', icon:'research', aliases:'数据方法 科研实验 data research' },
  { id:'development', label:'软件开发', icon:'code', aliases:'开发技能 软件工程 实际项目 software development' },
]);

export const codingCatalogueStages = Object.freeze([
  { id:'all', label:'全部阶段' },
  { id:'foundation', label:'基础入门' },
  { id:'algorithms', label:'核心算法实作' },
  { id:'systems', label:'系统与工程实作' },
  { id:'research', label:'研究与验证' },
]);

export const codingCatalogueQueryLimit = 120;

const rootHref = '#/code/catalogue';
const topicById = new Map(codingCatalogueTopics.map(item=>[item.id,item]));
const stageOrder = new Map(codingCatalogueStages.map(({id},index)=>[id,index]));
const stageById = new Map(codingCatalogueStages.map(item=>[item.id,item]));
const coursesById = new Map(computerGraphCourses.map(course=>[course.id,course]));
const courseOrder = new Map(courseCatalogueEntries.map(({course},index)=>[course.id,index]));
const projectsById = new Map(projects.map(project=>[project.id,project]));
const knownExerciseIds = new Set(codingExercises.map(exercise=>exercise.id));

const topicByModule = {
  foundations:'foundation', programming:'foundation',
  algorithms:'algorithms',
  graphics:'graphics',
  hardware:'systems', embedded:'systems', systems:'systems', networks:'systems', 'systems-advanced':'systems', theory:'systems',
  data:'data', 'data-engineering':'data', ai:'data', research:'data', 'scientific-computing':'data',
  development:'development', deployment:'development', engineering:'development', security:'development',
};

const moduleTerms = {
  algorithms:'复杂度 数据结构 collections',
  graphics:'空间几何 图形学 渲染 graphics',
  hardware:'计算机组成 数字电路 定点 补码',
  embedded:'嵌入式 硬件 ADC 传感器 采样 标定',
  networks:'计算机网络 网络协议 networking',
  systems:'操作系统 OS',
  'systems-advanced':'分布式 并行 分布式系统 distributed systems',
  data:'数据库 数据管理 SQL database',
  ai:'人工智能 机器学习 AI machine learning',
  engineering:'软件工程 版本控制 测试',
};

function normalizeQuery(value) {
  if (typeof value !== 'string') return '';
  const line = value.replace(/[\u0000-\u001F\u007F]/gu,' ').replace(/[\uD800-\uDFFF]/gu,'\uFFFD');
  return [...line].slice(0,codingCatalogueQueryLimit).join('').trim();
}

function normalizeWords(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[‐‑‒–—−]/gu,'-')
    .replace(/(\p{Script=Han})([a-z0-9])/gu,'$1 $2')
    .replace(/([a-z0-9])(\p{Script=Han})/gu,'$1 $2');
}

function words(value) {
  return normalizeWords(value).match(/[\p{L}\p{N}]+/gu) ?? [];
}

function searchText(parts) {
  const normalized = normalizeWords(parts.filter(Boolean).join(' '));
  const compounds = normalized.match(/[a-z\d]+(?:[-_./][a-z\d]+)+/gu) ?? [];
  const compact = compounds.map(term=>term.replace(/[-_./]/gu,''));
  return [...(normalized.match(/[\p{L}\p{N}]+/gu) ?? []),...compact].join(' ');
}

function workbench(href) {
  if (!href?.startsWith('#/')) return null;
  const [,route,id] = href.split('/');
  if (route==='experiments' && Object.hasOwn(labDefinitions,id)) {
    return { id, title:labDefinitions[id].label, href };
  }
  if (route==='algorithm-workbench' && Object.hasOwn(traceModes,id)) {
    return { id, title:traceModes[id].title, href };
  }
  if (href==='#/computer-visual/traversal/shorter') return { id:'traversal', title:'图搜索对照台', href };
  if (href===spatialExperiment.observation) return { id:spatialExperiment.id, title:spatialExperiment.label, href };
  if (href==='#/reproduce') return { id:'reproduce', title:'实验复现', href };
  return null;
}

function projectEntry(href,mod) {
  if (!href?.startsWith('#/')) return null;
  const [,route,id] = href.split('/');
  if (route==='project' && projectsById.has(id)) return { id, title:projectsById.get(id).title, href };
  if (route==='computer-studio' && id==='project' && mod) {
    const entry = computerDirectionResources(mod).projects.find(item=>item.href===href);
    if (entry) return { id:entry.id, title:entry.label, href };
  }
  return null;
}

function topicFor(exercise,mod,project) {
  if (mod?.id==='programming' && exercise.level!=='foundation' && project) return 'development';
  return topicByModule[mod?.id] ?? 'foundation';
}

function searchVariants(lab) {
  if (!lab) return [];
  const [,route] = lab.href.split('/');
  if (route==='algorithm-workbench') {
    const variants = traceModes[lab.id];
    const alias = lab.id==='path' ? 'routingDijkstra' : lab.id==='search' ? 'binary' : lab.id;
    return [computerExperimentAliases(alias),lab.id==='path' ? '图论 graph algorithms routing' : '',...variants.names];
  }
  return [computerExperimentAliases(lab.id)];
}

export const codingCatalogueEntries = codingExercises.map(exercise=>{
  const [, , courseId, chapterId] = exercise.links.lesson.split('/');
  const course = coursesById.get(courseId);
  const chapter = course.chapters.find(item=>item.id===chapterId);
  const module = moduleForLesson(courseId,chapterId);
  const lab = workbench(exercise.links.lab);
  const project = projectEntry(exercise.links.project ?? exercise.links.lab,module);
  const topic = topicFor(exercise,module,project);
  const languages = Object.entries(codingLanguages).flatMap(([id,label])=>Object.hasOwn(exercise.starters,id) ? [{id,label}] : []);
  const search = searchText([
    exercise.id,exercise.title,exercise.summary,exercise.task,
    course.id,course.title,chapter.id,chapter.title,module?.title,moduleTerms[module?.id],
    topicById.get(topic).label,topicById.get(topic).aliases,stageById.get(exercise.level).label,
    lab?.title,project?.title,...searchVariants(lab),...languages.map(({label})=>label),
    languages.some(({id})=>id==='java'||id==='c'||id==='cpp')?'本机编译 离线练习':'',
  ]);
  return {
    id:exercise.id,
    title:exercise.title,
    description:exercise.summary,
    href:'#/code/'+exercise.id,
    topic,
    stage:exercise.level,
    course:{ id:course.id,title:course.title },
    chapter:{ id:chapter.id,title:chapter.title,href:exercise.links.lesson },
    module:module ? { id:module.id,title:module.title,href:'#/computer/'+module.id } : null,
    lab,
    project,
    languages,
    search,
  };
}).sort((a,b)=>stageOrder.get(a.stage)-stageOrder.get(b.stage)
  || courseOrder.get(a.course.id)-courseOrder.get(b.course.id)
  || coursesById.get(a.course.id).chapters.findIndex(chapter=>chapter.id===a.chapter.id)
    - coursesById.get(b.course.id).chapters.findIndex(chapter=>chapter.id===b.chapter.id));

function filters(raw) {
  const value = raw ?? {};
  return {
    topic:topicById.has(value.topic) ? value.topic : 'all',
    stage:stageById.has(value.stage) ? value.stage : 'all',
    query:normalizeQuery(value.query),
    from:knownExerciseIds.has(value.from) ? value.from : null,
  };
}

export function findCodingCatalogueEntries(raw = {}) {
  const { topic,stage,query } = filters(raw);
  const terms = words(query);
  const languageQuery = query.toLowerCase();
  const exactLanguage = ['java','c','c++'].includes(languageQuery);
  return codingCatalogueEntries.filter(entry => (topic==='all' || entry.topic===topic) &&
    (stage==='all' || entry.stage===stage) && (exactLanguage
      ? entry.languages.some(({label})=>label.toLowerCase()===languageQuery)
      : terms.every(term=>entry.search.includes(term))));
}

export function codingCatalogueHref(raw = {}) {
  const { topic,stage,query,from } = filters(raw);
  if (topic==='all' && stage==='all' && !query && !from) return rootHref;
  return rootHref + '/' + topic + (stage==='all' ? '' : '/stage/' + stage)
    + (query ? '/q/' + encodeURIComponent(query) : '') + (from ? '/from/' + from : '');
}

export function readCodingCatalogue(segments = []) {
  if (!Array.isArray(segments)) return filters();
  const [leading,...tail] = segments;
  const firstIsOption = ['stage','q','from'].includes(leading);
  const topic = firstIsOption ? 'all' : leading;
  const rest = firstIsOption ? segments : tail;
  const raw = { topic };
  const seen = new Set();
  for (let index = 0; index < rest.length && rest[index] !== undefined; index+=2) {
    const key = rest[index];
    const value = rest[index+1];
    if (seen.has(key) || typeof value !== 'string' || value.includes('/')) return filters();
    seen.add(key);
    if (key==='stage') raw.stage=value;
    else if (key==='from') raw.from=value;
    else if (key==='q') {
      if (value.length>codingCatalogueQueryLimit*12) continue;
      try { raw.query=decodeURIComponent(value); } catch { raw.query=''; }
    } else return filters();
  }
  return filters(raw);
}
