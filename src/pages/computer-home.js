import { esc, icon, link } from '../components/ui.js';
import { illustratedIcon } from '../components/illustrated-icon.js';

const experiments = '#/computer-visual';
const research = experiments + '/catalogue/research';
const studio = '#/computer-studio/';
const doors = [
  ['algorithm', '算法可视化', experiments + '/series/algorithms'],
  ['spatial', '二维／三维', '#/spatial-computing'],
  ['code', '动手编程', '#/code/catalogue'],
];
const tiles = [
  ['keyboard', '键盘练习', studio + 'typing'],
  ['course', '课程总览', '#/computer/catalogue'],
  ['project', '独立项目', studio + 'project'],
  ['research', '科研复现', research],
];

export function homeIcon(name) {
  return '<img class="cs-home-icon" src="assets/learning-icons/home-'+name+'.webp" alt="" width="208" height="208" decoding="async">';
}

export const homeResumeLink = href => link(href, '继续上次学习 '+icon('arrow'), 'cs-resume');

function homeDoor([id, label, href], codingDraft) {
  const draft = id === 'code' && codingDraft;
  return '<a class="cs-home-entry cs-home-entry-'+id+'"'+(id === 'code' ? ' data-home-coding' : '')
    +' href="'+esc(draft ? draft.href : href)+'">'
    +'<img src="assets/shiji-door-'+id+'.webp" alt="" width="224" height="189">'
    +'<span><strong>'+esc(draft ? '继续写代码' : label)+'</strong>'
    +'<span'+(draft ? '' : ' hidden')+'>'+esc(draft ? draft.title+' · '+draft.languageLabel : '')+'</span></span>'
    +icon('arrow')+'</a>';
}

export function computerHomeMarkup({ lessonHref: resume = '', codingDraft } = {}) {
  return '<div class="page cs-main cs-home cs-dome-home"><div class="cs-home-observatory"><header class="cs-home-hero">'
    + '<div class="cs-home-copy"><h1>看见计算过程，<br>从零<span>做出作品</span></h1>'
    + '<p>从键盘与代码出发，用实验理解计算机。</p>'
    + '<nav class="cs-home-actions" aria-label="开始学习">'
    + link(experiments, '打开可视化实验', 'button cs-primary')
    + link('#/computer/foundations', '从基础开始', 'button cs-secondary')
    + (resume ? homeResumeLink(resume) : '') + '</nav></div>'
    + '<figure class="shiji-home-figure" data-shiji="welcome">'
    + '<img class="dome-illustration" src="assets/shiji-home-dome.webp" alt="" width="928" height="471" fetchpriority="high">'
    + '<img class="shiji-home-mascot shiji-motion-art" alt="" width="360" height="360" hidden>'
    + '<button type="button" class="cs-motion-button" data-shiji-play aria-pressed="false">看拾迹行动</button>'
    + '<figcaption class="sr-only" role="status"></figcaption></figure></header>'
    + '<h2 class="cs-home-door-title">选择一个实验开始</h2>'
    + '<nav class="cs-home-experiences" aria-label="立即动手体验">'
    + doors.map(door => homeDoor(door, codingDraft)).join('') + '</nav></div>'
    + '<nav class="cs-home-entries" aria-label="计算机学习入口">'
    + tiles.map(([name,title,href]) => '<a '+(name === 'research' ? 'data-home-research class="cs-home-research" ' : '')+'href="'+href+'">'
      + (name === 'keyboard' || name === 'research' ? homeIcon(name) : illustratedIcon(name))
      + '<strong>'+title+'</strong>'+icon('arrow')+'</a>').join('')+'</nav>'
    + '<section class="cs-home-feature"><div><h2>顺序查找和二分查找，谁先找到？</h2>'
    + link('#/algorithm-workbench/search','对照两种查找 '+icon('arrow'),'button cs-primary')
    + '</div><img src="assets/home-compare-observatory.webp" alt="" width="840" height="202" loading="lazy"></section></div>';
}
