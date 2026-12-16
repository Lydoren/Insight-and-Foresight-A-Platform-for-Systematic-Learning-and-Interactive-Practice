import { computerLearningPaths } from '../content/computer-learning-paths.js';
import { computerGraphCourses, computerLabIds, computerProjectIds } from '../content/computer-roadmap.js';
import { spatialExperiment } from '../content/computer-visual-data.js';
import { projects } from '../content/index.js';
import { labLessons } from '../labs/course-labs.js';
import { labDefinitions } from '../labs/index.js';
import { chapterActionLinks } from './chapter-actions.js';

const courses = new Map(computerGraphCourses.map(course => [course.id,course]));
const projectsById = new Map(projects.filter(project => computerProjectIds.has(project.id))
  .map(project => [project.id,project]));
const firstProject = computerLearningPaths.find(path => path.id === 'first-project');
const firstProjectStep = id => firstProject.steps.find(step => step.id === id);
const studioProjects = {
  engineering:{id:'studio-browser',label:'浏览器任务看板',href:firstProjectStep('development').action[1]},
  embedded:{id:'studio-sensor',label:'传感器记录实作',href:'#/computer-studio/project/sensor'},
  theory:{id:'studio-compiler',label:'表达式编译器实作',href:'#/computer-studio/project/compiler'},
  calculus:{id:'studio-prediction',label:'任务耗时预测实作',href:'#/computer-studio/project/prediction'},
  ai:{id:'studio-prediction',label:'任务耗时预测实作',href:'#/computer-studio/project/prediction'},
  data:{id:'studio-batch',label:'器材领用批次验收',href:'#/computer-studio/project/batch'},
  networks:{id:'studio-topology',label:'教学拓扑验收实作',href:'#/computer-studio/project/topology'},
  systems:{id:'studio-journal',label:'可恢复记录簿实作',href:'#/computer-studio/project/journal'},
  'systems-advanced':{id:'studio-journal',label:'可恢复记录簿实作',href:'#/computer-studio/project/journal'},
};
// These paths end with a shared acceptance step. Their project lives in the earlier module.
const goalModules = {
  'web-release':'deployment',
  'browser-simulation':'development',
  'database-queries':'data',
  'batch-acceptance':'data',
};

function addEntry(groups, seen, course, chapter, action) {
  if (!action || seen.has(action.id)) return;
  seen.add(action.id);
  let group = groups.get(course.id);
  if (!group) {
    group = {course:{id:course.id,title:course.title},entries:[]};
    groups.set(course.id,group);
  }
  group.entries.push({
    ...action,
    chapter:{id:chapter.id,title:chapter.title},
    lessonHref:'#/learn/' + course.id + '/' + chapter.id,
  });
}

function orderedGroups(groups, courseIds) {
  const ordered = [...new Set([...courseIds, ...groups.keys()])];
  return ordered.map(id => groups.get(id)).filter(Boolean);
}

function explicitLab(course, chapter, id) {
  if (!computerLabIds.has(id) || !Object.hasOwn(labDefinitions,id)) return null;
  return chapterActionLinks(course,chapter,{scope:'computer'}).labs.find(action => action.id === id) || null;
}

function directionProjects(module, step) {
  const entries = [];
  if (step?.action[1].startsWith('#/computer-studio/project/')) {
    const [label,href] = step.action;
    entries.push({id:'studio-'+href.slice('#/computer-studio/project/'.length).replaceAll('/','-'),
      label, href, detail:step.deliverable});
  }
  const project = projectsById.get(module.projectId);
  if (project) entries.push({
    id:project.id,label:project.title,href:'#/project/' + project.id,detail:project.summary,
  });
  if (Object.hasOwn(studioProjects,module.id)) entries.push({...studioProjects[module.id]});

  for (const path of computerLearningPaths) {
    const last = path.steps.at(-1);
    if (path.id === 'first-project' || last?.id === 'research') continue;
    const owner = Object.hasOwn(goalModules,path.id) ? goalModules[path.id] : last?.id;
    if (owner === module.id && path.steps.some(step => step.id === owner)) {
      entries.push({
        id:'goal-' + path.id,label:path.title,href:'#/computer/path/' + path.id,detail:path.outcome,
      });
    }
  }
  return entries;
}

export function computerDirectionResources(module) {
  if (!module) return {labs:[],code:[],projects:[]};
  const labs = new Map();
  const code = new Map();
  const seenLabs = new Set();
  const seenCode = new Set();
  for (const id of module.courseIds) {
    const course = courses.get(id);
    if (!course) continue;
    for (const chapter of course.chapters) {
      const actions = chapterActionLinks(course,chapter,{scope:'computer'});
      if ('#/learn/' + course.id + '/' + chapter.id === spatialExperiment.chapter) {
        addEntry(labs,seenLabs,course,chapter,{
          id:spatialExperiment.id,label:spatialExperiment.label,href:spatialExperiment.observation,
        });
      }
      for (const action of actions.labs) addEntry(labs,seenLabs,course,chapter,action);
      for (const action of actions.code) addEntry(code,seenCode,course,chapter,action);
    }
  }

  for (const support of module.support) {
    const course = courses.get(support.courseId);
    const chapter = course?.chapters.find(item => item.id === support.chapterId);
    if (!chapter) continue;
    const actions = chapterActionLinks(course,chapter,{scope:'computer'});
    if (support.labId) addEntry(labs,seenLabs,course,chapter,actions.labs.find(action=>action.id===support.labId));
    for (const action of actions.code) addEntry(code,seenCode,course,chapter,action);
  }

  if (module.labId && !seenLabs.has(module.labId)) {
    // A module can feature a registered experiment linked to a supporting course.
    for (const lesson of labLessons(module.labId)) {
      const course = courses.get(lesson.course.id);
      const chapter = course?.chapters.find(item => item.id === lesson.chapter.id);
      if (!chapter) continue;
      addEntry(labs,seenLabs,course,chapter,explicitLab(course,chapter,module.labId));
      break;
    }
  }
  const step = firstProjectStep(module.id);
  return {labs:orderedGroups(labs,module.courseIds),code:orderedGroups(code,module.courseIds),
    projects:directionProjects(module,step), step};
}
