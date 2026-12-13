import { codingExercises } from './coding-exercises.js';
import { computerExperimentAliases, spatialExperiment } from './computer-visual-data.js';
import { computerGraphCourses } from './computer-roadmap.js';
import { projects } from './index.js';
import { labDefinitions } from '../labs/index.js';
import { traceModes } from '../tools/algorithm-workbench.js';
import { codingLanguages } from '../tools/coding-draft-resume.js';
import { computerDirectionResources } from '../tools/computer-direction-resources.js';
import { moduleForLesson } from '../tools/computer-path.js';
import { courseCatalogueEntries } from '../tools/course-catalogue.js';
import { codingCatalogueStages, codingCatalogueTopics, normalizeCatalogueWords } from '../tools/coding-catalogue-browse.js';

const topicById = new Map(codingCatalogueTopics.map(item=>[item.id,item]));
const stageOrder = new Map(codingCatalogueStages.map(({id},index)=>[id,index]));
const stageById = new Map(codingCatalogueStages.map(item=>[item.id,item]));
const coursesById = new Map(computerGraphCourses.map(course=>[course.id,course]));
const courseOrder = new Map(courseCatalogueEntries.map(({course},index)=>[course.id,index]));
const projectsById = new Map(projects.map(project=>[project.id,project]));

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

function searchText(parts) {
  const normalized = normalizeCatalogueWords(parts.filter(Boolean).join(' '));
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
  if (exercise.links.lab === '#/algorithm-workbench/astar') return 'algorithms';
  if (mod?.id==='programming' && exercise.level!=='foundation' && project) return 'development';
  return topicByModule[mod?.id] ?? 'foundation';
}

function searchVariants(lab) {
  if (!lab) return [];
  const [,route] = lab.href.split('/');
  if (route==='algorithm-workbench') {
    const variants = traceModes[lab.id];
    if (lab.id==='astar') return ['A星 A star astar 启发式 重新打开 重开节点 图论 图搜索 graph heuristic',...variants.names];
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
