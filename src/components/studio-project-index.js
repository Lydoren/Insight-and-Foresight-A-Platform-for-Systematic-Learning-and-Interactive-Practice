import { computerProjectIds } from '../content/computer-roadmap.js';
import { illustratedIcon } from './illustrated-icon.js';
import { esc, icon } from './ui.js';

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

function projectIllustration(name) {
  if (name === 'home-code' || name === 'home-spatial') {
    return '<img src="assets/learning-icons/' + name + '.webp" width="208" height="208" alt="" decoding="async">';
  }
  return illustratedIcon(name);
}

function projectGroup(items, title, active, gallery) {
  return '<section><h2>' + title + '</h2><ul>' + items.map(({id,title,href,art}) =>
    '<li><a href="' + esc(href) + '" data-studio-project-link="' + esc(id) + '"'
      + (id === active ? ' aria-current="page"' : '') + '>'
      + (gallery ? projectIllustration(art) : '')
      + '<strong>' + esc(title) + '</strong>' + (gallery ? icon('arrow') : '')
      + '</a></li>').join('') + '</ul></section>';
}

export function projectIndex(active, { gallery = false } = {}) {
  return '<nav class="studio-project-index" data-studio-project-index="' + (gallery ? 'gallery' : 'compact')
    + '" aria-label="' + (gallery ? '选择项目' : '切换项目') + '">'
    + projectGroup(projects,'可运行的实作',active,gallery)
    + projectGroup(topics,'自主项目',active,gallery) + '</nav>';
}
