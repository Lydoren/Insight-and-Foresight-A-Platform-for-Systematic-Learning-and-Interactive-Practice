import { esc, icon, link } from '../components/ui.js';
import { nextIntroLesson } from '../content/introductory-path.js';
import { homeVisuals } from '../components/home-visuals.js';

const experiments = '#/computer-visual';
const studio = '#/computer-studio/';
const stages = [
  ['foundations', '键盘与文件', '练打字，保存网页文件'],
  ['programming', '编程基础', '写函数，计算设备费用'],
  ['data', '组织数据', '清理记录，统计学习用时'],
  ['development', '应用开发', '做出能保存任务的看板'],
  ['deployment', '本机服务', '在本机运行记录服务'],
  ['engineering', '工程交付', '增加筛选，测试并交付'],
];
const doors = [
  ['code', '编程练习', '#/code/catalogue', 'shiji-door-code.webp', '学完变量和循环，试着用代码解题'],
  ['algorithm', '算法可视化', experiments + '/series/algorithms', 'visual-door-algorithms.webp', '学过数组后，对照查找与排序过程'],
  ['spatial', '二维与三维', '#/spatial-computing', 'visual-door-spatial.webp', '熟悉坐标后，观察立体投影'],
  ['research', '科研复现', experiments + '/catalogue/research', 'learning-icons/home-research.webp', '有统计基础后，复现实验并核对结果'],
];

export function homeIcon(name) {
  return '<img class="cs-home-icon" src="assets/learning-icons/home-'+name+'.webp" alt="" width="208" height="208" decoding="async">';
}

export const homeResumeLink = href => link(href, '继续上次学习 '+icon('arrow'), 'cs-resume');

function homeDoor([id, label, href, image, hint], codingDraft) {
  const draft = id === 'code' && codingDraft;
  const flag = id === 'code' ? ' data-home-coding' : id === 'research' ? ' data-home-research' : '';
  return '<a class="cs-home-entry cs-home-entry-'+id+'"'+flag+' href="'+esc(draft ? draft.href : href)+'">'
    +'<img src="assets/'+image+'" alt="" width="86" height="72" loading="lazy" decoding="async" fetchpriority="low">'
    +'<span><strong>'+esc(draft ? '继续写代码' : label)+'</strong>'
    +'<span>'+esc(draft ? draft.title+' · '+draft.languageLabel : hint)+'</span></span>'
    +icon('arrow')+'</a>';
}

function homeJourney() {
  const steps = stages.map(([id, title, task], index) =>
    `<li><a href="#/computer/${id}">
      <span class="cs-station" aria-hidden="true"><img src="assets/home-milestones.webp" width="612" height="408" alt="" decoding="async" style="--col:${index % 3};--row:${Math.floor(index / 3)}"></span>
      <strong><span class="sr-only">第${index+1}步，</span>${title}</strong><span>${task.replace("，","，<wbr>")}</span>
    </a></li>`).join('');
  return `<section class="cs-journey" aria-labelledby="cs-journey-title">
    <div class="cs-band"><h2 id="cs-journey-title">从入门到第一个项目</h2>
      ${link('#/computer/path/first-project', '任务看板 · 完整项目路线 '+icon('arrow'))}</div>
    <ol>${steps}</ol>
  </section>`;
}

export function computerHomeMarkup({ lessonHref: resume = '', codingDraft, completed } = {}) {
  const start = nextIntroLesson(completed);
  return `<div class="page cs-main cs-home cs-dome-home">
    <header class="cs-home-hero">
      <div class="cs-home-copy">
        <h1>系统学计算机<br><span>从零基础到独立开发</span></h1>
        <p>从<a class="cs-home-typing" href="${studio}typing">键盘练习</a>学起，108 门课程覆盖数学、编程与软硬件。<br>用<button type="button" data-show-visuals aria-controls="cs-visual-title">四种可视化</button>看懂概念、拆解算法、验证猜想、跟踪进度。</p>
        <nav class="cs-home-actions" aria-label="开始学习">
          ${link(start.href, start.label, 'button cs-primary')}
          ${link('#/computer', '查看课程体系', 'button cs-secondary')}
          ${resume ? homeResumeLink(resume) : ''}
        </nav>
      </div>
      <figure class="shiji-home-figure" data-shiji="welcome">
        <img class="dome-illustration" src="assets/shiji-home-dome.webp" alt="" width="928" height="471" fetchpriority="high">
        <img class="shiji-home-mascot shiji-motion-art" alt="" width="360" height="360" hidden>
        <button type="button" class="cs-motion-button" data-shiji-play aria-pressed="false">看拾迹行动</button>
        <figcaption class="sr-only" role="status"></figcaption>
      </figure>
    </header>
    ${homeJourney()}
    <section class="cs-visual-learning" aria-labelledby="cs-visual-title">
      <div class="cs-band"><h2 id="cs-visual-title" tabindex="-1">四种可视化学习方式</h2>
        <div class="cs-scope">${link('#/computer/catalogue','108 门课程')}<span>·</span>${link('#/computer/path','32 条学习路线')}</div>
      </div>
      ${homeVisuals(completed)}
    </section>
    <section aria-labelledby="cs-deeper-title">
      <div class="cs-band"><h2 id="cs-deeper-title">进阶实践</h2>
        <div class="cs-scope">${link(experiments,'实验目录')}<span>·</span>${link(studio+'project','独立项目 '+icon('arrow'))}</div>
      </div>
      <nav class="cs-home-experiences" aria-labelledby="cs-deeper-title">${doors.map(door => homeDoor(door, codingDraft)).join('')}</nav>
    </section>
  </div>`;
}
