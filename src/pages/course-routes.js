import { courseBy, esc, getSubject, icon, learnHref, link, missing, state } from '../core/context.js';
import { coursePaths, stageCourseIds } from '../content/course-paths.js';
import { courseDependencies } from '../content/course-system.js';
import { disciplineArt } from '../components/discipline-art.js';

function stageProgress(stage) {
  const keys = stageCourseIds(stage).flatMap(id =>
    courseBy(id).chapters.map(chapter => id + '/' + chapter.id));
  const remaining = keys.find(key => !state.completed.includes(key));
  return { keys, remaining, done: keys.filter(key => state.completed.includes(key)).length };
}

export function routeApplications(unit) {
  if (!unit.extensions.length) return '';
  const branches = unit.extensions.map(branch =>
    '<li><div><span>进阶应用</span> '
    + link(learnHref(branch.courseId), esc(courseBy(branch.courseId).title))
    + '</div><p>' + esc(branch.focus) + '</p></li>').join('');
  const checks = unit.checkpoints.map(check => '<li>' + esc(check) + '</li>').join('');
  return '<div class="route-applications"><ul>' + branches
    + '</ul><h4>检验理解</h4><ul class="route-checkpoints">' + checks + '</ul></div>';
}

function routeUnit(unit) {
  const course = courseBy(unit.courseId);
  const prereqs = (courseDependencies[course.id] || []).map(courseBy).filter(Boolean);
  return '<article class="route-unit"><h3>' + esc(unit.title || course.title) + '</h3><p>'
    + esc(unit.summary || course.summary) + '</p><div class="route-unit-links">'
    + link(learnHref(course.id), (unit.extensions.length ? '共用基础 · ' : '') + esc(course.title) + ' ' + icon('arrow'))
    + (prereqs.length ? '<span>建议先学 ' + prereqs.map(item =>
      link(learnHref(item.id), esc(item.title))).join('、') + '</span>' : '')
    + '</div>' + routeApplications(unit) + '</article>';
}

export function courseRoutePage(subject = 'math', stageId) {
  const path = Object.hasOwn(coursePaths, subject) ? coursePaths[subject] : null;
  if (!path) return missing();
  const discipline = getSubject(subject);
  const progress = path.stages.map(stageProgress);
  const selected = path.stages.find(stage => stage.id === stageId)
    || path.stages.find((_, index) => progress[index].remaining) || path.stages[0];
  const href = '#/routes/' + subject;
  const subjectTabs = Object.keys(coursePaths).map(id =>
    '<a href="#/routes/' + id + '"' + (id === subject ? ' aria-current="page"' : '')
    + '>' + esc(getSubject(id).title) + '</a>').join('');
  const stageNav = path.stages.map((stage, index) =>
    '<a href="' + href + '/' + stage.id + '"' + (stage === selected ? ' aria-current="step"' : '')
    + '><span>' + String(index + 1).padStart(2, '0') + '</span>' + esc(stage.title) + '</a>').join('');
  const stages = path.stages.map((stage, index) => {
    const { keys, remaining, done } = progress[index];
    const titles = stage.units.map(unit => unit.title || courseBy(unit.courseId).title);
    const resume = '#/learn/' + (remaining || keys[0]);
    return '<details class="route-stage" id="route-stage-' + esc(stage.id) + '"'
      + (stage === selected ? ' open' : '') + '><summary><span class="route-stage-number">'
      + String(index + 1).padStart(2, '0') + '</span><span class="route-stage-summary"><strong>'
      + esc(stage.title) + '</strong><small>' + esc(titles.join(' · ')) + '</small></span>'
      + '<span class="route-stage-progress"><span>' + done + ' / ' + keys.length
      + ' 章</span><progress value="' + done + '" max="' + keys.length
      + '" aria-label="' + esc(stage.title) + '进度"></progress></span></summary>'
      + '<div class="route-stage-content"><div class="route-stage-goal"><p><strong>阶段检验</strong> '
      + esc(stage.goal) + '</p>' + link(resume, (remaining ? '继续学习 ' : '回顾本阶段 ') + icon('arrow'), 'button primary')
      + '</div>' + stage.units.map(routeUnit).join('') + '</div></details>';
  }).join('');
  const units = path.stages.flatMap(stage => stage.units);
  const branches = units.reduce((sum, unit) => sum + unit.extensions.length, 0);
  return `<div class="page course-route-page" style="--route-accent:${discipline.visual.accent};--route-soft:${discipline.visual.soft}">
    <header class="course-route-hero">
      <div><h1>课程路线</h1><p>看清先修关系，选择下一步。</p></div>
      <div class="curriculum-apparatus">${disciplineArt(subject, 'experiment')}</div>
    </header>
    <nav class="course-route-subjects" aria-label="课程路线学科">${subjectTabs}</nav>
    <div class="course-route-layout">
      <nav class="course-route-sidebar" aria-label="学习阶段"><h2>${esc(discipline.title)}阶段</h2>
        ${stageNav}${link('#/series/' + subject, '进入学科系列 ' + icon('arrow'))}
      </nav>
      <div class="course-route-stages">
        <p class="course-route-overview">${path.stages.length} 个阶段 · ${units.length} 个主入口 · ${branches} 条应用分支</p>
        ${stages}
      </div>
    </div>
  </div>`;
}
