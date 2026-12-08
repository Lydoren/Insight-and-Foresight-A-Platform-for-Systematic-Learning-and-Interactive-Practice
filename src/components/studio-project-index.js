import { computerProjectIds } from '../content/computer-roadmap.js';
import { illustratedIcon } from './illustrated-icon.js';
import { esc, icon, link } from './ui.js';

const projects = [
  { id:'browser', title:'浏览器任务看板', href:'#/computer-studio/project/browser', art:'project' },
  { id:'service', title:'学习记录服务', href:'#/computer-studio/project/service', art:'systems' },
  { id:'sensor', title:'传感器记录实作', href:'#/computer-studio/project/sensor', art:'research' },
  { id:'compiler', title:'表达式编译器实作', href:'#/computer-studio/project/compiler', art:'home-code' },
];

const independentProjects = {
  'learning-web': { title:'答题学习页', art:'practice' },
  'image-tool': { title:'图片尺寸工具', art:'home-spatial' },
  schedule: { title:'任务排程', art:'calendar' },
  dashboard: { title:'数据筛选看板', art:'data' },
};

const topics = Object.entries(independentProjects)
  .filter(([id])=>computerProjectIds.has(id))
  .map(([id, details])=>({ ...details, id, href:'#/project/' + id }));

const titlePhrases = {
  browser:['浏览器','任务看板'], service:['学习记录','服务'], sensor:['传感器','记录实作'],
  compiler:['表达式','编译器','实作'], 'learning-web':['答题','学习页'], 'image-tool':['图片尺寸','工具'],
  dashboard:['数据筛选','看板'],
};

function projectIllustration(name) {
  if (name === 'home-code' || name === 'home-spatial') {
    return '<img src="assets/learning-icons/' + name + '.webp" width="208" height="208" alt="" decoding="async">';
  }
  return illustratedIcon(name);
}

function projectGroup(items, title, active, gallery, headingId, symbol) {
  return '<section><h2' + (headingId ? ' id="' + headingId + '" tabindex="-1"' : '') + '>'
    + (gallery ? icon(symbol) : '') + title + '</h2><ul>' + items.map(({id,title,href,art}) =>
    '<li><a href="' + esc(href) + '" data-studio-project-link="' + esc(id) + '"'
      + (id === active ? ' aria-current="page"' : '') + '>'
      + (gallery ? projectIllustration(art) : '')
    + '<strong>' + (gallery && titlePhrases[id]
      ? titlePhrases[id].map(phrase => '<span class="studio-project-phrase">' + phrase + '</span>').join('<wbr>')
      : esc(title)) + '</strong>' + (gallery ? icon('arrow') : '')
      + '</a></li>').join('') + '</ul></section>';
}

export function projectIndex(active, { gallery = false } = {}) {
  const menu = '<nav class="studio-project-index" data-studio-project-index="' + (gallery ? 'gallery' : 'compact')
    + '" aria-label="' + (gallery ? '选择项目' : '切换项目') + '">'
    + projectGroup(projects,'可运行的实作',active,gallery,null,'settings')
    + projectGroup(topics,'自主项目',active,gallery,gallery ? 'studio-independent-projects' : null,'layers') + '</nav>';
  if (gallery) return menu;
  const current = [...projects, ...topics].find(({id}) => id === active)?.title;
  return '<details class="studio-project-switch" data-studio-project-switch><summary>'
    + '<span>切换项目</span>' + (current ? '<strong>' + esc(current) + '</strong>' : '')
    + icon('arrow') + '</summary>' + menu
    + link('#/computer-studio/project','查看项目总览 ' + icon('arrow'),'studio-project-index-home') + '</details>';
}
