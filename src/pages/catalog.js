import { courseRouteEntry } from '../content/course-paths.js';
import { specialties } from '../content/specialties.js';
import {
  courses, subjects, knowledge, icon, esc, link, state, view,
  courseBy, learnHref, search, crumb, missing,
} from '../core/context.js';
import { getSubject } from '../core/subjects.js';
import { courseArt } from '../components/course-art.js';
export { series } from './series.js';

const subjectCourses = (id) => courses.filter((course) => course.subject === id);
const chapterCount = (list) => list.reduce((total, course) => total + course.chapters.length, 0);
const subjectStyle = (subject) => '--subject-accent:' + subject.visual.accent
  + ';--subject-soft:' + subject.visual.soft + ';';
const art = (source, viewBox, className) => {
  const [x,y,w,h]=viewBox.split(' ').map(Number);
  const clip='art-clip-'+viewBox.replaceAll(' ','-');
  return '<svg class="'+className+'" viewBox="'+esc(viewBox)+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><defs><clipPath id="'+clip+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath></defs><g clip-path="url(#'+clip+')"><image href="'+esc(source)+'" width="1536" height="1024"/></g></svg>';
};

function illustration(subject, className = '') {
  if (subject.visual.cardViewBox) {
    return art('assets/subject-board.webp', subject.visual.cardViewBox, 'cv-subject-art ' + className);
  }
  return '<div class="cv-subject-symbol ' + className + '" aria-hidden="true">'
    + icon(subject.visual.icon) + '</div>';
}

function filterButtons(items, selected, action) {
  return items.map(([value, label]) => '<button type="button" class="cv-filter'
    + (selected === value ? ' active' : '') + '" data-action="' + action
    + '" data-value="' + esc(value) + '" aria-pressed="' + (selected === value)
    + '">' + esc(label) + '</button>').join('');
}

function interleave(list) {
  const groups = subjects.map((subject) => list.filter((course) => course.subject === subject.id));
  const result = [];
  const length = Math.max(0, ...groups.map((group) => group.length));
  for (let index = 0; index < length; index++) {
    groups.forEach((group) => { if (group[index]) result.push(group[index]); });
  }
  return result.concat(list.filter((course) => !subjects.some((subject) => subject.id === course.subject)));
}

export function subjectCard(id, variant = 'home') {
  const subject = getSubject(id);
  if (!subject) return '';
  const list = subjectCourses(id);
  return '<a class="cv-subject-card cv-subject-card--' + variant + '" href="#/series/' + esc(id)
    + '" style="' + subjectStyle(subject) + '">'
    + illustration(subject)
    + '<div class="cv-subject-copy"><h2>' + esc(subject.title) + '</h2>'
    + '<p>' + esc(subject.subtitle || '') + '</p></div>'
    + '<div class="cv-subject-bottom"><span>' + list.length + ' 门课程 · ' + chapterCount(list)
    + ' 章节</span><span class="cv-subject-enter">进入系列 ' + icon('arrow') + '</span></div></a>';
}

export function courseCard(course, { layout = 'catalog', index, routeEntry } = {}) {
  const subject = getSubject(course.subject);
  const visual = subject?.visual || { accent: '#59705a', soft: '#e7ede1' };
  const completed = course.chapters.filter((chapter) => state.completed.includes(course.id + '/' + chapter.id)).length;
  const group = routeEntry?.unit;
  const target = group ? '#/routes/' + routeEntry.subject + '/' + routeEntry.stage.id : learnHref(course.id);
  return '<a class="cv-course-card cv-course-card--' + layout + '" data-course="' + esc(course.id)
    + '" href="' + target
    + '" style="--subject-accent:' + visual.accent + ';--subject-soft:' + visual.soft + ';">'
    + '<div class="cv-course-art" aria-hidden="true">' + courseArt(course.id) + '</div>'
    + '<div class="cv-course-copy">'
    + (Number.isInteger(index) ? '<span class="cv-course-order">' + String(index + 1).padStart(2, '0') + '</span>' : '')
    + '<span class="cv-course-subject">' + esc(subject?.title || '') + '</span>'
    + '<h3>' + esc(group?.title || course.title) + '</h3><p>' + esc(group?.summary || course.summary) + '</p>'
    + '<div class="cv-course-meta"><span>' + course.chapters.length + ' 章节'
    + (group ? ' · ' + group.extensions.length + ' 条应用分支' : course.level ? ' · ' + esc(course.level) : '') + '</span>' + icon('arrow') + '</div></div>'
    + (completed ? '<span class="cv-course-progress" aria-label="已完成 ' + completed + ' / '
      + course.chapters.length + ' 章节"><span style="width:' + completed / course.chapters.length * 100
      + '%"></span></span>' : '')
    + '</a>';
}

function resumeTarget() {
  const saved = state.lastLesson;
  const [cid, hid] = typeof saved === 'string' ? saved.split('/') : [saved?.courseId, saved?.chapterId];
  const course = courseBy(cid);
  const last = course?.chapters.find(ch => ch.id === hid);
  if (!last) return null;
  const done = new Set(state.completed);
  const following = course.chapters.slice(course.chapters.indexOf(last) + 1);
  const next = [ ...following, ...course.chapters ].find(ch => !done.has(cid + '/' + ch.id));
  const chapter = done.has(cid + '/' + hid) && next ? next : last;
  return { url: learnHref(cid, chapter.id), title: chapter.title, course: course.title,
    label: done.has(cid + '/' + chapter.id) ? '重温最近章节' : '继续学习' };
}

const homeTools = [
  ['课程与讲解', [['专题研习','studies'],['分步推演','walkthrough'],['算法与学科专项','specialty']]],
  ['比较与验证', [['模型检验','model-check'],['错题修复','repair'],['方法对照','compare'],['问题诊断','diagnose'],['验证工作台','validate']]],
  ['动手实践', [['实验中心','experiments'],['实验复现','reproduce'],['开放作业','open-assignments'],['迁移训练','transfer'],['综合实训','practicum'],['项目实践','projects']]],
];

export function home() {
  const resume = resumeTarget();
  const wrong = Object.values(state.answers).filter(answer => answer.correct === false).length;
  const subjectsHTML = subjects.map((s,i) =>
    '<a href="#/series/'+s.id+'" style="--slot:'+i+';--accent:'+getSubject(s.id).visual.accent+'">' +
    '<h3>'+esc(s.title)+'</h3><span class="home-subject-print" aria-hidden="true"></span>'+
    '<span class="home-subject-count">'+subjectCourses(s.id).length+' 门课程 '+icon('arrow')+'</span></a>').join('');
  return '<div class="page home-atlas"><section class="home-opening"><div class="home-lead">'+
    '<h1>看见知识的联系<br>走向更远的理解</h1><p>'+
    (resume ? esc(resume.course)+' · '+esc(resume.title) : '选择学科，或从目标章节开始。')+'</p>'+
    '<div class="home-actions">'+link(resume?.url || '#/courses',resume?.label || '开始学习','button primary')+
    link('#/pathways','规划学习路径','button secondary')+'</div></div>'+
    '<img src="assets/home-ribbon.jpg" width="925" height="425" alt="" fetchpriority="high"></section>'+
    '<nav class="home-band" aria-label="学习工具">'+link('#/map',icon('graph')+'知识图谱')+
    link('#/path-check',icon('notes')+'路径自测')+
    link('#/review',icon('layers')+'复习工作台'+(wrong?' <span>'+wrong+' 道错题</span>':''))+'</nav>'+
    '<section class="home-disciplines"><h2>学科课程</h2><div class="home-shelf">'+subjectsHTML+'</div></section>'+
    '<nav class="home-directory" aria-label="学习与实践目录">'+homeTools.map(([heading,items])=>
      '<section><h2>'+heading+'</h2>'+items.map(([label,url])=>link('#/'+url,label+icon('arrow'))).join('')+'</section>').join('')+'</nav></div>';
}

export function catalog() {
  const selected = subjects.some((subject) => subject.id === view.subject) ? view.subject : 'all';
  const terms = String(view.search || '').normalize('NFKC').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const filtered = courses.filter((course) => {
    if (selected !== 'all' && course.subject !== selected) return false;
    if (view.level !== 'all' && course.level !== view.level) return false;
    if (!terms.length) return true;
    const text = [
      course.title, course.summary, getSubject(course.subject)?.title,
      ...course.chapters.map((chapter) => chapter.title),
      ...knowledge.filter((node) => node.courseId === course.id).map((node) => node.label),
    ].join(' ').normalize('NFKC').toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const levels = [...new Set(courses.map((course) => course.level).filter(Boolean))];
  const grouped = !terms.length && view.level === 'all';
  const entries = grouped ? filtered.filter(course => courseRouteEntry(course.id)?.unit.courseId === course.id) : filtered;
  const list = selected === 'all' ? interleave(entries) : entries;
  const direction = [['all', '全部'], ...subjects.map((subject) => [subject.id, subject.title])];
  return '<div class="page catalog-v2 cv-catalog">'
    + '<section class="cv-subject-grid cv-subject-grid--catalog" aria-label="学科系列">'
    + subjects.map((subject) => subjectCard(subject.id, 'catalog')).join('') + '</section>'
    + '<div class="cv-catalog-heading"><h1>课程中心</h1>'
    + search('course-search', '搜索课程、章节、知识点', view.search || '') + '</div>'
    + '<nav class="study-crosslinks" aria-label="课程拓展">' + link('#/pathways' + (selected === 'all' ? '' : '/' + selected), '学习路径规划 ' + icon('arrow')) + link('#/routes' + (selected === 'all' ? '' : '/' + selected), '课程路线 ' + icon('arrow')) + link('#/studies','专题研习 '+icon('arrow')) + '<span>选一条主线，深入理解几门相关课程</span>' + link('#/compare','方法对照 '+icon('arrow')) + link('#/diagnose','问题诊断 '+icon('arrow')) + link('#/validate','验证工作台 '+icon('arrow')) + link('#/practicum','综合实训 '+icon('arrow')) + link('#/specialty','算法与学科专项 '+icon('arrow')) + link('#/walkthrough','分步推演 '+icon('arrow')) + link('#/review','复习工作台 '+icon('arrow')) + '</nav>'
    + '<nav class="specialty-entry" aria-label="学科专项"><strong>学科专项</strong>' + Object.entries(specialties).map(([id, item]) => link('#/specialty/' + id, esc(item.title) + ' ' + icon('arrow'))).join('') + '</nav>'
    + '<div class="cv-filter-bar"><div class="cv-filter-group" role="group" aria-label="学科方向">'
    + '<span class="cv-filter-label">学科方向</span>' + filterButtons(direction, selected, 'course-subject')
    + '</div><div class="cv-filter-group cv-filter-group--level" role="group" aria-label="课程难度">'
    + '<span class="cv-filter-label">课程难度</span>'
    + filterButtons([['all', '全部'], ...levels.map((level) => [level, level])], view.level, 'course-level')
    + '</div></div>'
    + '<p class="cv-result-count" role="status">' + (selected === 'all' ? '全部学科' : esc(getSubject(selected).title))
    + ' · ' + (grouped ? entries.length + ' 个主入口 · ' + filtered.length + ' 门课程' : filtered.length + ' 门课程')
    + (terms.length ? ' · 搜索“' + esc(view.search) + '”' : '') + '</p>'
    + '<div class="cv-course-grid">' + (list.map(course => {
      const entry = grouped ? courseRouteEntry(course.id) : null;
      return courseCard(course, { routeEntry: entry?.unit.extensions.length ? entry : null });
    }).join('')
      || '<div class="cv-empty"><h2>没有找到匹配的课程</h2><p>试试更简短的关键词，或调整学科与难度。</p></div>')
    + '</div></div>';
}
