import { esc, search } from './ui.js';
import { stickerSrc } from './exercise-sticker.js';
import { computerGraphSubjects } from '../content/computer-roadmap.js';

const views = {
  tree: ['知识树', '从课程展开到知识点', 'hypothesis'],
  route: ['学习路线', '按先修顺序，逐章学习', 'map-open'],
  neighborhood: ['概念邻域', '看先修与后续', 'surprised-branch'],
  matrix: ['课程矩阵', '按行列查看课程关系', 'match', '搜索课程名称'],
  panorama: ['课程全景', '沿连线浏览课程', 'inspect-cube', '搜索课程或章节'],
};

const subjectPaths = {
  all: 'M2 3h8v8H2zM14 3h8v8h-8zM2 14h8v7H2zM14 14h8v7h-8z',
  math: 'M1 20 12 3l11 17zM7 17l5-8 5 8zM13 17l2-3',
  cs: 'M3 3h18v14H3zM1 20h22l-1 2H2zM8 8l-2 2 2 2m8-4 2 2-2 2m-3-5-2 6',
  physics: 'M5 5h14v14H5zM9 9h6v6H9zM8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3M19 8h3m-3 4h3m-3 4h3',
  data: 'M2 7 12 2l10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
};

export function graphSubjects(active, { all = true, counts } = {}) {
  const entries = all ? [{ id: 'all', title: '全部课程' }, ...computerGraphSubjects] : computerGraphSubjects;
  return '<div role="group" class="gs-subjects" aria-label="课程方向">' + entries.map(({ id, title }) =>
    `<button type="button" data-action="graph-subject" data-value="${id}" aria-pressed="${active === id}"
      aria-label="${esc(title)}${counts ? ` (${counts[id]}) 个知识点` : ''}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${subjectPaths[id]}"/></svg>
      <span>${id === 'cs' ? '<span class="gs-word">计算机</span>课程' : esc(title)}</span>${counts ? '<span class="gs-count">'+counts[id]+'</span>' : ''}
    </button>`).join('') + '</div>';
}

const stars = [[67,119],[164,101],[277,49],[422,67],[548,20]];
const path = 'M0 115Q35 119 67 119T164 101C219 81 234 59 277 49S360 42 422 67Q484 95 548 20L570 0';
const trail = `<svg class="gs-trail" aria-hidden="true" viewBox="0 0 570 145" preserveAspectRatio="none">
  <path d="${path}" fill="none" stroke="#5fffe9" stroke-width="2.6"/>
  ${stars.map(([x,y],i)=>`<path transform="translate(${x} ${y})" style="--i:${i}" d="M0 -16Q2 -3 16 0Q2 2 0 16Q-2 2 -16 0Q-2 -2 0 -16Z" stroke="#ffb323" stroke-width="2" fill="#fffde5"/>`).join('')}
</svg>`;

export function graphHeading(mode, active, query) {
  const [title, intro, pose, placeholder = '搜索知识点或课程'] = views[mode];
  return `<header class="gs-heading">
    <div class="gs-sky" aria-hidden="true">${trail}</div>
    <div class="gs-copy"><h1>${title}</h1><p>${intro}</p></div>
    <img src="${stickerSrc(pose)}" alt="" width="360" height="360" fetchpriority="high" decoding="async">
  </header>
  <div class="gs-tools">${graphSubjects(active, { all: mode !== 'route' })}${search('graph-search', placeholder, query || '')}</div>`;
}
