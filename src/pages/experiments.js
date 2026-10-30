import { courses, subjectList, getSubject, icon, esc, link, view, button, learnHref } from '../core/context.js';
import { labDefinitions } from '../labs/index.js';
import { workspaceHero } from '../components/workspace-hero.js';

const subjectNotes = {
  math: '图形与关系',
  cs: '步骤与算法',
  physics: '运动与规律',
  data: '样本与模型',
};

function relatedChapters(type) {
  const chapters = courses.flatMap((course) => course.chapters
    .filter((chapter) => chapter.simulation === type)
    .map((chapter) => ({ course, chapter })));
  if (!chapters.length) return '';
  return '<section class="exp-related" aria-label="相关课程"><h2>' + icon('book') + '相关课程</h2><div>'
    + chapters.slice(0, 3).map(({ course, chapter }) => link(learnHref(course.id, chapter.id),
      '<span><small>' + esc(course.title) + '</small><strong>' + esc(chapter.title) + '</strong></span>'
      + icon('arrow'), 'exp-related-link')).join('') + '</div></section>';
}

export function labs() {
  const entries = Object.entries(labDefinitions);
  if (!Object.hasOwn(labDefinitions, view.lab)) view.lab = entries[0][0];
  const selected = labDefinitions[view.lab];
  const selectedSubject = getSubject(selected.subject);
  const groups = subjectList.map((subject) => ({
    subject,
    items: entries.filter(([, lab]) => lab.subject === subject.id),
  })).filter(({ items }) => items.length);

  const shortcuts = '<nav class="exp-subject-switcher" aria-label="切换实验学科">'
    + groups.map(({ subject, items }) => button('lab',
      '<span class="exp-subject-icon">' + icon(subject.visual.icon) + '</span><span class="exp-subject-copy"><strong>'
      + esc(subject.title) + '</strong><small>' + subjectNotes[subject.id] + '</small></span><span class="exp-subject-count">'
      + items.length + '<span> 个实验</span></span>',
      'exp-subject-option exp-theme-' + subject.id + (selected.subject === subject.id ? ' active' : ''),
      'data-value="' + (selected.subject === subject.id ? view.lab : items[0][0]) + '" aria-pressed="'
      + (selected.subject === subject.id) + '"')).join('') + '</nav>';

  const directory = '<aside class="exp-directory" aria-label="全部实验"><div class="exp-directory-heading">'
    + '<span>实验目录</span><small>' + entries.length + ' 个实验</small></div>'
    + groups.map(({ subject, items }) => '<section class="exp-directory-group exp-theme-' + subject.id
      + (selected.subject === subject.id ? ' is-current' : '') + '"><h2>' + icon(subject.visual.icon)
      + esc(subject.title) + '<small>' + items.length + '</small></h2><div class="exp-directory-items">'
      + items.map(([id, lab], index) => button('lab', '<span class="exp-item-index">'
        + String(index + 1).padStart(2, '0') + '</span><span>' + esc(lab.label) + '</span>'
        + (view.lab === id ? icon('arrow') : ''), 'exp-lab-option' + (view.lab === id ? ' active' : ''),
        'data-value="' + id + '" aria-pressed="' + (view.lab === id) + '"')).join('')
      + '</div></section>').join('') + '</aside>';

  return '<div class="page experiments-v4 subject-' + selected.subject + '">'
    + workspaceHero({
      title: '实验中心',
      description: '改变条件，观察结果，再用知识解释它。',
      subject: selected.subject,
      kicker: subjectNotes[selected.subject],
      actions: link('#/me/experiments', icon('notes') + '我的实验记录', 'button secondary'),
    })
    + shortcuts + '<div class="exp-layout">' + directory + '<div class="exp-main">'
    + '<section class="exp-station" aria-labelledby="exp-current-title"><header class="exp-station-heading">'
    + '<span class="exp-current-subject">' + icon(selectedSubject.visual.icon) + esc(selectedSubject.title)
    + '<span>/</span>' + esc(selected.label) + '</span><span class="exp-live-label"><i></i>交互实验</span></header>'
    + '<h2 id="exp-current-title" class="sr-only">' + esc(selected.label) + '</h2><div id="simulation-host"></div></section>'
    + relatedChapters(view.lab) + '</div></div><section class="exp-analysis-entry"><div class="exp-analysis-icon">'
    + icon('table') + '</div><div><h2>用自己的数据，继续探索</h2><p>检查缺失值、选择变量、绘制图像，并保存分析摘要。</p></div>'
    + link('#/analysis', '打开数据分析 ' + icon('arrow'), 'button secondary') + '</section></div>';
}
