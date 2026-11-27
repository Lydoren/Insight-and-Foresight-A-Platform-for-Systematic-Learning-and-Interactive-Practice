import { subjectList, icon, esc, link, view, button, learnHref, nodeBy, search } from '../core/context.js';
import { disciplineArt } from '../components/discipline-art.js';
import { labDefinitions } from '../labs/index.js';
import { labLessons, orderedLabStages } from '../labs/course-labs.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { extensionDefinitions } from '../labs/extension-config.js';

const normalize = value => value.normalize('NFKC').toLowerCase().trim();
const experimentSearchIndex = Object.entries(labDefinitions).map(([id,definition])=>{
  const subject=subjectList.find(item=>item.id===definition.subject);
  const chapters=labLessons(id);
  const matches=[definition.label,subject.title,...chapters.flatMap(({course,chapter})=>[course.title,chapter.title])];
  return {id,title:definition.label,subject:subject.title,terms:normalize(matches.join(' '))};
});

function searchExperiments() {
  const query=view.experimentSearch||'';
  const lookup=normalize(query).split(/\s+/u).filter(Boolean);
  const field=search('experiment-search','搜索实验或课程',query);
  if(!lookup.length)return field;
  const results=experimentSearchIndex.filter(row=>lookup.every(term=>row.terms.includes(term)));
  return field+'<p class="exp-search-status" aria-live="polite">'+(results.length?results.length+' 个实验':'没有找到匹配的实验')+'</p>'
    +(results.length?'<ul class="exp-search-results" aria-label="实验搜索结果">'+results.map(row=>'<li>'
      +link('#/experiments/'+row.id,'<strong>'+esc(row.title)+'</strong><span>'+esc(row.subject)+'</span>')+'</li>').join('')+'</ul>':'');
}

function relatedChapters(type) {
  const chapters = labLessons(type);
  if (!chapters.length) return '';
  const node = chapters[0].chapter.concepts[0];
  return '<section class="exp-related" aria-label="关联学习"><h2>' + icon('book') + '关联学习</h2><div>'
    + chapters.slice(0, 3).map(({ course, chapter }) => link(learnHref(course.id, chapter.id),
      '<strong>' + esc(chapter.title) + '</strong>' + icon('arrow'), 'exp-related-link')).join('')
    + link('#/map/node/' + node, '<strong>查看知识图谱</strong>' + icon('graph'), 'exp-related-link') + '</div></section>';
}

export function labs(originId) {
  const entries = Object.entries(labDefinitions);
  if (!Object.hasOwn(labDefinitions, view.lab)) view.lab = entries[0][0];
  const selected = labDefinitions[view.lab];
  const origin = originId ? nodeBy(originId) : null;
  const back = origin && labLessons(view.lab).some(({chapter})=>chapter.id===origin.chapterId)
    ? link(learnHref(origin.courseId, origin.chapterId), icon('book') + '返回课程 · ' + esc(origin.label), 'exp-return-lesson text-link')
    : '';
  const instrument = advancedDefinitions[view.lab]?.instrument;
  const intro = advancedDefinitions[view.lab]?.intro || extensionDefinitions[view.lab]?.intro || ({derivative:'让割线逐渐靠近切线，理解瞬时变化率。',vector:'改变两个向量的分量，观察合成结果。',function:'调节系数，看抛物线的形状与位置如何变化。',matrix:'把矩阵作用到平面，观察方向、长度与面积的变化。',binary:'逐步缩小查找范围，读懂每次比较的作用。',sort:'逐步比较元素，观察不同排序方法的过程。',motion:'改变初速度与加速度，对照位置和速度图像。',pendulum:'改变摆长与振幅，观察周期和近似条件。',circuit:'搭配电阻并切换连接方式，比较电压和电流。',regression:'把观测数据放进坐标系，比较拟合值与残差。',sampling:'用同一组观测，比较均值和两种方差口径。'}[view.lab]);
  const groups = subjectList.map(subject => ({
    subject,
    stages: orderedLabStages(subject.id),
  })).filter(({ stages }) => stages.length);

  const shortcuts = '<nav class="exp-subject-switcher" aria-label="切换实验学科">'
    + groups.map(({ subject, stages }) => {
      const active = selected.subject === subject.id;
      return button('lab',
        '<strong>' + esc(subject.title) + '</strong>',
        'exp-subject-option exp-theme-' + subject.id + (active ? ' active' : ''),
        'data-value="' + (active ? view.lab : stages[0].items[0].id) + '" aria-pressed="' + active + '"');
    }).join('') + '</nav>';

  const { subject, stages } = groups.find(group => group.subject.id === selected.subject);
  const mobileDirectory = '<label class="exp-mobile-directory" for="exp-mobile-lab">选择实验<select id="exp-mobile-lab">'
    + stages.map(stage => '<optgroup label="' + esc(stage.title) + '">' + stage.items.map(({ id, lab }) =>
      '<option value="' + id + '"' + (id === view.lab ? ' selected' : '') + '>' + esc(lab.label) + '</option>'
    ).join('') + '</optgroup>').join('') + '</select></label>';
  const directory = '<aside class="exp-directory" aria-label="按课程阶段排列的实验目录"><div class="exp-directory-heading">'
    + '<span>实验目录</span></div><div class="exp-directory-search">' + searchExperiments() + '</div>' + mobileDirectory
    + stages.map(stage => '<section class="exp-directory-group exp-directory-stage" aria-label="' + esc(stage.title) + '"><h2>'
      + esc(stage.title) + '</h2><div class="exp-directory-items">'
      + stage.items.map(({ id, lab }) => button('lab', esc(lab.label),
        'exp-lab-option' + (view.lab === id ? ' active' : ''),
        'data-value="' + id + '" aria-pressed="' + (view.lab === id) + '"')).join('')
      + '</div></section>').join('') + '</aside>';

  return '<div class="page experiments-v4 subject-' + selected.subject + (instrument ? ' exp-instrument' : '') + '" data-lab="' + view.lab + '">'
    + '<div class="exp-layout">' + directory + '<div class="exp-main">'
    + '<div class="exp-heading-tools">' + shortcuts + '<nav class="exp-heading-links" aria-label="实验工具">'
    + link('#/reproduce','实验复现','text-link') + link('#/me/experiments','实验记录','text-link') + '</nav></div>'
    + back + '<header class="exp-page-heading"><div><p class="exp-heading-subject">' + esc(subject.title)
    + '</p><h1>' + esc(selected.label) + '</h1><p>' + esc(intro) + '</p></div>'
    + (instrument ? '' : '<div class="curriculum-apparatus">' + disciplineArt(selected.subject, 'experiment') + '</div>') + '</header>'
    + '<section class="exp-station" aria-label="' + esc(selected.label) + '工作台"><div id="simulation-host"></div></section>'
    + relatedChapters(view.lab) + (selected.subject === 'data' ? '<nav class="exp-analysis-entry" aria-label="相关工具">'
      + link('#/analysis', '分析自己的数据 ' + icon('arrow'), 'text-link') + '</nav>' : '') + '</div></div></div>';
}
