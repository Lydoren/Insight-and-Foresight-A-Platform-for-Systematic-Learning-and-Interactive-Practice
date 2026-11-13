import { courses, subjectList, icon, esc, link, view, button, learnHref } from '../core/context.js';
import { disciplineArt } from '../components/discipline-art.js';
import { labDefinitions } from '../labs/index.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { extensionDefinitions } from '../labs/extension-config.js';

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
  const explicit=advancedDefinitions[type];
  if(explicit?.courseId){const course=courses.find(c=>c.id===explicit.courseId),chapter=course?.chapters.find(c=>c.id===explicit.chapterId);if(course&&chapter&&!chapters.some(x=>x.chapter.id===chapter.id))chapters.push({course,chapter});}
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
  const instrument = advancedDefinitions[view.lab]?.instrument;
  const intro = advancedDefinitions[view.lab]?.intro || extensionDefinitions[view.lab]?.intro || ({derivative:'让割线逐渐靠近切线，理解瞬时变化率。',vector:'改变两个向量的分量，观察合成结果。',function:'调节系数，看抛物线的形状与位置如何变化。',matrix:'把矩阵作用到平面，观察方向、长度与面积的变化。',binary:'逐步缩小查找范围，读懂每次比较的作用。',sort:'逐步比较元素，观察不同排序方法的过程。',motion:'改变初速度与加速度，对照位置和速度图像。',pendulum:'改变摆长与振幅，观察周期和近似条件。',circuit:'搭配电阻并切换连接方式，比较电压和电流。',regression:'把观测数据放进坐标系，比较拟合值与残差。',sampling:'用同一组观测，比较均值和两种方差口径。'}[view.lab]);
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

  const currentGroup = groups.find(({ subject }) => subject.id === selected.subject);
  const mobileDirectory = '<label class="exp-mobile-directory" for="exp-mobile-lab">选择实验<select id="exp-mobile-lab">'
    + currentGroup.items.map(([id, item]) => '<option value="' + id + '"' + (id === view.lab ? ' selected' : '') + '>'
      + esc(item.label) + '</option>').join('') + '</select></label>';
  const directory = '<aside class="exp-directory" aria-label="全部实验"><div class="exp-directory-heading">'
    + '<span>实验目录</span><small>' + currentGroup.items.length + ' 项</small></div>' + mobileDirectory
    + groups.filter(({ subject }) => subject.id === selected.subject).map(({ subject, items }) => '<section class="exp-directory-group exp-theme-' + subject.id
      + (selected.subject === subject.id ? ' is-current' : '') + '"><h2>' + icon(subject.visual.icon)
      + esc(subject.title) + '<small>' + items.length + '</small></h2><div class="exp-directory-items">'
      + items.map(([id, lab], index) => button('lab', '<span class="exp-item-index">'
        + String(index + 1).padStart(2, '0') + '</span><span>' + esc(lab.label) + '</span>'
        , 'exp-lab-option' + (view.lab === id ? ' active' : ''),
        'data-value="' + id + '" aria-pressed="' + (view.lab === id) + '"')).join('')
      + '</div></section>').join('') + '</aside>';

  return '<div class="page experiments-v4 subject-' + selected.subject + (instrument ? ' exp-instrument' : '') + '" data-lab="' + view.lab + '">'
    + '<div class="exp-layout">' + directory + '<div class="exp-main">'
    + '<div class="exp-heading-tools">' + shortcuts + link('#/me/experiments','实验记录','text-link') + '</div>'
    + '<header class="exp-page-heading"><div><p class="exp-heading-subject">' + esc(currentGroup.subject.title)
    + ' · ' + subjectNotes[selected.subject] + '</p><h1>' + esc(selected.label) + '</h1><p>' + esc(intro) + '</p></div>'
    + (instrument ? '' : '<div class="curriculum-apparatus">' + disciplineArt(selected.subject, 'experiment') + '</div>') + '</header>'
    + '<section class="exp-station" aria-label="' + esc(selected.label) + '工作台"><div id="simulation-host"></div></section>'
    + relatedChapters(view.lab) + '</div></div><section class="exp-analysis-entry"><div class="exp-analysis-icon">'
    + icon('table') + '</div><div><h2>用自己的数据，继续探索</h2><p>检查缺失值、选择变量、绘制图像，并保存分析摘要。</p></div>'
    + link('#/analysis', '打开数据分析 ' + icon('arrow'), 'button secondary') + '</section></div>';
}
