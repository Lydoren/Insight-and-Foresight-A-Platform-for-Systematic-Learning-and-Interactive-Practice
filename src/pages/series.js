import { courses, state, view, esc, icon, link, courseBy, learnHref, missing } from '../core/context.js';
import { getSubject } from '../core/subjects.js';
import { learningSystems, courseDependencies } from '../content/course-system.js';
import { coursePaths, stageCourseIds } from '../content/course-paths.js';
import { routeApplications } from './course-routes.js';
import { courseArt } from '../components/course-art.js';
import { specialties } from '../content/specialties.js';

const completedCount = course => course.chapters.filter(ch => state.completed.includes(course.id + '/' + ch.id)).length;
const countChapters = list => list.reduce((sum, course) => sum + course.chapters.length, 0);
function progress(done, total) {
  return '<div class="system-progress"><progress value="' + done + '" max="' + total + '" aria-label="已完成章节"></progress><span>' + done + ' / ' + total + ' 章</span></div>';
}
function courseTile(unit) {
  const course = courseBy(unit.courseId);
  const done = completedCount(course), prereqs = (courseDependencies[course.id] || []).map(courseBy).filter(Boolean);
  return '<article class="system-course"><a class="system-course-main" href="' + learnHref(course.id) + '"><div class="system-course-art" aria-hidden="true">' + courseArt(course.id) + '</div><div class="system-course-copy"><h3>' + esc(unit.title || course.title) + '</h3><p>' + esc(unit.summary || course.summary) + '</p>' + progress(done, course.chapters.length) + '<span class="system-course-enter">' + (done ? '继续课程' : '开始课程') + icon('arrow') + '</span></div></a><details class="system-course-goal"><summary>' + (unit.extensions.length ? '学习目标、先修与应用分支' : '学习目标与先修') + '</summary><p>' + esc(course.outcome) + '</p><p><strong>建议先学：</strong>' + (prereqs.length ? prereqs.map(p => link(learnHref(p.id), esc(p.title))).join('、') : '从本课开始') + '</p>' + routeApplications(unit) + '</details></article>';
}
export function series(id) {
  if (id === 'computing') id = 'cs';
  const subject = getSubject(id), system = learningSystems[id];
  if (!subject || !system) return missing();
  const stages = coursePaths[id].stages;
  const list = stages.flatMap(stageCourseIds).map(courseBy);
  const savedKey = typeof state.lastLesson === 'string' ? state.lastLesson.split('/') : [state.lastLesson?.courseId,state.lastLesson?.chapterId];
  const saved = list.find(c => c.id === savedKey[0]);
  const next = saved || list.find(c => completedCount(c) < c.chapters.length) || list[0];
  const nextChapter = (saved && next.chapters.find(ch => ch.id === savedKey[1])) || next.chapters.find(ch => !state.completed.includes(next.id + '/' + ch.id)) || next.chapters[0];
  const selected = view.seriesStages?.[id];
  const stage = stages.find(s => s.id === selected) || stages.find(s => stageCourseIds(s).includes(next.id)) || stages[0];
  const done = list.reduce((sum, c) => sum + completedCount(c), 0), total = countChapters(list);
  const hero = '<img class="system-hero-art" src="assets/series-' + id + '-tactile.png" alt="" width="1536" height="1024">';
  const experiment = list.flatMap(c => c.chapters).find(ch => ch.simulation)?.simulation;
  return '<div class="page catalog-v2 system-series" data-subject="' + esc(id) + '" style="--subject-accent:' + subject.visual.accent + ';--subject-soft:' + subject.visual.soft + '">'
    + '<header class="system-hero"><div class="system-hero-copy">' + link('#/courses','课程中心','system-back') + '<h1>' + esc(subject.title) + '</h1><p>' + esc(system.title) + '</p>' + link(learnHref(next.id,nextChapter.id), (saved || done ? '继续学习' : '开始学习') + icon('arrow'),'button primary') + '</div>' + hero + '</header>'
    + '<section class="system-continue" aria-label="继续学习"><div class="system-continue-art" aria-hidden="true">' + courseArt(next.id) + '</div><div><span>' + (saved ? '上次学到' : '从这里开始') + '</span><h2>' + esc(next.title) + '</h2><p>' + esc(nextChapter.title) + '</p></div>' + progress(done,total) + link(learnHref(next.id,nextChapter.id),'进入章节 ' + icon('arrow'),'button secondary') + '</section>'
    + '<nav class="system-links" aria-label="系列学习入口">' + link('#/routes/'+id,'课程路线') + link('#/map/route/'+id,'知识先修图') + link('#/map/'+id,'知识图谱') + (experiment ? link('#/experiments/'+experiment,'交互实验') : '') + link('#/practice/'+id,'练习中心') + link('#/projects/'+id,'项目实践') + '</nav>'
    + '<nav class="study-crosslinks" aria-label="深入学习">'+link('#/studies/subject/'+id,'本学科专题研习 '+icon('arrow'))+link('#/compare/'+id,'方法对照 '+icon('arrow'))+link('#/diagnose/'+id,'问题诊断 '+icon('arrow'))+link('#/validate/'+id,'验证工作台 '+icon('arrow'))+link('#/practicum/'+id,'综合实训 '+icon('arrow'))+(specialties[id] ? link('#/specialty/'+id,esc(specialties[id].title)+' '+icon('arrow')) : '')+link('#/walkthrough/'+id,'分步推演 '+icon('arrow'))+link('#/review','复习工作台 '+icon('arrow'))+'</nav>'
    + '<div class="system-layout"><aside class="system-navigation"><h2>学习阶段</h2><div class="system-stage-nav" role="group" aria-label="选择学习阶段">' + stages.map((s,i) => {
      const coursesInStage = stageCourseIds(s).map(courseBy), finished = coursesInStage.reduce((sum,c)=>sum+completedCount(c),0);
      return '<button data-action="series-stage" data-subject="' + id + '" data-value="' + esc(s.id) + '" aria-pressed="' + (s.id === stage.id) + '" class="' + (s.id === stage.id ? 'active' : '') + '"><span class="system-stage-symbol">' + icon(subject.visual.stageIcons[i] || 'book') + '</span><span><strong>' + esc(s.title) + '</strong><small>' + finished + ' / ' + countChapters(coursesInStage) + ' 章</small></span>' + icon('arrow') + '</button>';
    }).join('') + '</div><details class="system-entry"><summary>开始前准备</summary><ul>' + system.entry.map(text=>'<li>'+esc(text)+'</li>').join('') + '</ul></details><details class="system-entry"><summary>完成这套体系</summary><p>' + esc(system.outcome) + '</p></details></aside>'
    + '<section class="system-stage-content" aria-labelledby="system-stage-heading"><header><h2 id="system-stage-heading">' + esc(stage.title) + '</h2><p>' + esc(stage.goal) + '</p></header><div class="system-course-grid">' + stage.units.map(courseTile).join('') + '</div></section></div></div>';
}
