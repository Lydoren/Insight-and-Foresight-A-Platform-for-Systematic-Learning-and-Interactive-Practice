import { computerGraphCourses } from '../content/computer-roadmap.js';

const scopedCourses = new Map(computerGraphCourses.map(course => [course.id, course]));
const quickKinds = ['lab', 'code', 'project'];
const labRoutes = new Set(['experiments', 'algorithm-workbench', 'spatial-computing', 'experiment-design', 'usability-lab']);
const groupLabels = {
  course: '课程讲解',
  lab: '可视化实验',
  code: '编程练习',
  project: '项目实作',
  reference: '资料与方法',
};

export function goalStepAction(step, module) {
  if (step.action) return step.action;
  if (module.startHref === '#/computer-studio/typing') return ['打开打字训练', module.startHref];

  const start = module.start;
  const href = module.startHref || (start
    ? '#/learn/' + start.courseId + '/' + start.chapterId
    : '#/computer/' + module.id);
  const course = scopedCourses.get(start?.courseId);
  const chapter = course?.chapters.find(item => item.id === start?.chapterId);
  const label = chapter?.title || course?.title;
  return [label ? '学习' + label : '打开' + module.title, href];
}

function resourceKind(href) {
  const [route, section] = href?.startsWith('#/') ? href.slice(2).split('/') : [];
  if (route === 'learn') return 'course';
  if (labRoutes.has(route) || (route === 'computer-visual' && ['traversal','series'].includes(section))) return 'lab';
  if (route === 'code') return 'code';
  if (route === 'project' || (route === 'computer-studio' && section === 'project')) return 'project';
  return 'reference';
}

export function groupGoalStepResources(primaryHref, resources = []) {
  const seen = new Set([primaryHref]);
  const primaryKind = resourceKind(primaryHref);
  const byKind = new Map(Object.keys(groupLabels).map(kind => [kind, []]));

  for (const [label, href] of resources) {
    if (seen.has(href)) continue;
    seen.add(href);
    const kind = resourceKind(href);
    byKind.get(kind).push({ kind, label, href });
  }

  const quick = quickKinds.flatMap(kind => kind === primaryKind ? [] : byKind.get(kind).splice(0, 1));
  const groups = Object.entries(groupLabels).flatMap(([kind, label]) => {
    const entries = byKind.get(kind);
    return entries.length ? [{ kind, label, entries }] : [];
  });
  return { quick, groups };
}
