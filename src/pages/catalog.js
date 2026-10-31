import {
  courses, subjects, knowledge, icon, esc, link, state, view,
  courseBy, learnHref, search, crumb, missing,
} from '../core/context.js';
import { getSubject } from '../core/subjects.js';
import { courseArt } from '../components/course-art.js';
import { learningSystems, courseDependencies } from '../content/course-system.js';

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
    return art('assets/subject-board.png', subject.visual.cardViewBox, 'cv-subject-art ' + className);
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

export function courseCard(course, { layout = 'catalog', index } = {}) {
  const subject = getSubject(course.subject);
  const visual = subject?.visual || { accent: '#59705a', soft: '#e7ede1' };
  const completed = course.chapters.filter((chapter) => state.completed.includes(course.id + '/' + chapter.id)).length;
  return '<a class="cv-course-card cv-course-card--' + layout + '" data-course="' + esc(course.id)
    + '" href="' + learnHref(course.id)
    + '" style="--subject-accent:' + visual.accent + ';--subject-soft:' + visual.soft + ';">'
    + '<div class="cv-course-art" aria-hidden="true">' + courseArt(course.id) + '</div>'
    + '<div class="cv-course-copy">'
    + (Number.isInteger(index) ? '<span class="cv-course-order">' + String(index + 1).padStart(2, '0') + '</span>' : '')
    + '<span class="cv-course-subject">' + esc(subject?.title || '') + '</span>'
    + '<h3>' + esc(course.title) + '</h3><p>' + esc(course.summary) + '</p>'
    + '<div class="cv-course-meta"><span>' + course.chapters.length + ' 章节'
    + (course.level ? ' · ' + esc(course.level) : '') + '</span>' + icon('arrow') + '</div></div>'
    + (completed ? '<span class="cv-course-progress" aria-label="已完成 ' + completed + ' / '
      + course.chapters.length + ' 章节"><span style="width:' + completed / course.chapters.length * 100
      + '%"></span></span>' : '')
    + '</a>';
}

function resumeLesson() {
  const saved = state.lastLesson;
  const [courseId, chapterId] = typeof saved === 'string' ? saved.split('/')
    : [saved?.courseId, saved?.chapterId];
  const course = courseBy(courseId);
  const chapter = course?.chapters.find((item) => item.id === chapterId);
  if (!course || !chapter) return '';
  return '<section class="cv-resume" aria-label="继续学习"><div><span>继续上次的学习</span><h2>'
    + esc(course.title) + '<span class="cv-resume-divider"> / </span>' + esc(chapter.title)
    + '</h2></div>' + link(learnHref(courseId, chapterId), '继续学习 ' + icon('arrow'), 'button secondary')
    + '</section>';
}

export function home() {
  return '<div class="page catalog-v2 cv-home"><section class="cv-home-hero">'
    + art('assets/home-v2-art.png', '610 82 926 500', 'cv-hero-art')
    + '<div class="cv-hero-copy"><p class="cv-eyebrow">知微见远 · 系统学习与交互实践平台</p>'
    + '<h1>看见知识的联系<br>走向更远的理解</h1>'
    + '<p class="cv-hero-description">从一个概念到一套体系，在探索与实践中逐步进阶。</p>'
    + '<div class="button-row">' + link('#/courses', '开始学习 ' + icon('arrow'), 'button primary')
    + link('#/map', '探索知识图谱 ↗', 'text-link') + '</div></div></section>'
    + '<section class="cv-subject-section" aria-labelledby="cv-subject-title">'
    + '<div class="cv-section-heading"><h2 id="cv-subject-title">探索学习体系</h2>'
    + link('#/courses', '查看课程 ' + icon('arrow'), 'text-link') + '</div>'
    + '<div class="cv-subject-grid">' + subjects.map((subject) => subjectCard(subject.id)).join('')
    + '</div></section>' + resumeLesson() + '</div>';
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
  const list = selected === 'all' ? interleave(filtered) : filtered;
  const direction = [['all', '全部'], ...subjects.map((subject) => [subject.id, subject.title])];
  return '<div class="page catalog-v2 cv-catalog">'
    + '<section class="cv-subject-grid cv-subject-grid--catalog" aria-label="学科系列">'
    + subjects.map((subject) => subjectCard(subject.id, 'catalog')).join('') + '</section>'
    + '<div class="cv-catalog-heading"><h1>课程中心</h1>'
    + search('course-search', '搜索课程、章节、知识点', view.search || '') + '</div>'
    + '<div class="cv-filter-bar"><div class="cv-filter-group" role="group" aria-label="学科方向">'
    + '<span class="cv-filter-label">学科方向</span>' + filterButtons(direction, selected, 'course-subject')
    + '</div><div class="cv-filter-group cv-filter-group--level" role="group" aria-label="课程难度">'
    + '<span class="cv-filter-label">课程难度</span>'
    + filterButtons([['all', '全部'], ...levels.map((level) => [level, level])], view.level, 'course-level')
    + '</div></div>'
    + '<p class="cv-result-count" role="status">' + (selected === 'all' ? '全部学科' : esc(getSubject(selected).title))
    + ' · ' + filtered.length + ' 门课程'
    + (terms.length ? ' · 搜索“' + esc(view.search) + '”' : '') + '</p>'
    + '<div class="cv-course-grid">' + (list.map((course) => courseCard(course)).join('')
      || '<div class="cv-empty"><h2>没有找到匹配的课程</h2><p>试试更简短的关键词，或调整学科与难度。</p></div>')
    + '</div></div>';
}

export function series(id) {
  if (id === 'computing') id = 'cs';
  const subject = getSubject(id), system = learningSystems[id];
  if (!subject || !system) return missing();
  const list = subjectCourses(id);
  const next = list.find(course => course.chapters.some(chapter => !state.completed.includes(course.id + '/' + chapter.id))) || list[0];
  const nextChapter = next.chapters.find(chapter => !state.completed.includes(next.id + '/' + chapter.id)) || next.chapters[0];
  const experiment = list.flatMap(course => course.chapters).find(chapter => chapter.simulation)?.simulation;
  const hero = subject.visual.art ? art(subject.visual.art, subject.visual.heroViewBox, 'cv-hero-art') : '';
  const tile = course => {
    const prereqs = (courseDependencies[course.id] || []).map(courseBy).filter(Boolean);
    const completed = course.chapters.filter(chapter => state.completed.includes(course.id + '/' + chapter.id)).length;
    return '<article class="system-course"><a class="system-course-main" href="' + learnHref(course.id) + '"><h3>' + esc(course.title) + icon('arrow') + '</h3><p>'
      + esc(course.summary) + '</p><div class="system-course-art">' + courseArt(course.id) + '</div><span class="system-course-count">' + course.chapters.length + ' 章 · ' + esc(course.level)
      + (completed ? ' · 已完成 ' + completed : '') + '</span></a><details class="system-course-goal"><summary>学习目标与前置</summary><p><strong>完成后尝试</strong>'
      + esc(course.outcome) + '</p><p><strong>建议先学</strong>' + (prereqs.length ? prereqs.map(p => link(learnHref(p.id), esc(p.title))).join('、') : '从本课基础解释开始') + '</p></details></article>';
  };
  return '<div class="page catalog-v2 cv-series system-series" style="' + subjectStyle(subject) + '" data-subject="' + esc(id) + '">'
    + crumb([['课程中心','#/courses'],[subject.title]])
    + '<section class="cv-series-hero">' + hero + '<div class="cv-hero-copy"><h1>' + esc(subject.title) + '</h1><p class="cv-hero-description">' + esc(system.title)
    + '</p><p class="system-hero-caption">' + esc(system.description) + '</p><p class="cv-series-count">' + list.length + ' 门课程 · ' + chapterCount(list) + ' 章节 · 3 个学习阶段</p></div></section>'
    + '<nav class="cv-series-tabs" aria-label="系列学习入口">' + link('#/series/'+id,'课程体系','active') + link('#/map/route/'+id,'学习路线')
    + link('#/map/'+id,'知识图谱') + (experiment ? link('#/experiments/'+experiment,'交互实验') : '') + link('#/practice/'+id,'练习中心') + link('#/projects/'+id,'项目实践') + '</nav>'
    + '<ol class="system-stage-strip">' + system.stages.map((stage,index) => '<li><span>'+String(index+1).padStart(2,'0')+'</span><strong>'+esc(stage.title)+'</strong></li>').join('') + '</ol>'
    + '<div class="system-layout"><section class="system-stages" aria-label="'+esc(subject.title)+'学习阶段">' + system.stages.map((stage,index) => '<details class="system-stage"'+(index===0?' open':'')+'><summary><span class="system-stage-number">'+String(index+1).padStart(2,'0')+'</span><div><h2>'+esc(stage.title)+'</h2><p>'+esc(stage.description)+'</p></div></summary><div class="system-course-grid">'+stage.courseIds.map(courseBy).filter(Boolean).map(tile).join('')+'</div></details>').join('')
    + '</section><aside class="system-guide"><h2>'+icon('target')+'学习建议</h2><h3>下一门课程</h3>'+link(learnHref(next.id,nextChapter.id),'<strong>'+esc(next.title)+'</strong><span>'+esc(nextChapter.title)+'</span>'+icon('arrow'),'system-next')
    + '<h3>开始前准备</h3><ul>'+system.entry.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul><h3>这套体系的成果</h3><p>'+esc(system.outcome)+'</p><p class="small">阶段给出建议顺序；已有基础可以直接进入课程，具体先修在章节中查看。</p>'
    + link('#/map/route/'+id,icon('graph')+'查看学习路线','button primary')+'</aside></div></div>';
}
