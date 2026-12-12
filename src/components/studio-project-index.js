import { computerProjectIds } from '../content/computer-project-ids.js';
import { esc, icon, link } from './ui.js';

export const runnableProjects = [
  { id:'quiz', title:'答题学习页', deliverable:'写一道题，试答并交付离线网页。', cardArt:'assets/studio-quiz-hero-mobile.jpg' },
  { id:'browser', title:'浏览器任务看板', deliverable:'做出可添加任务、搜索和保存的网页。', cardArt:'assets/studio-board-mascot-mobile.jpg' },
  { id:'service', title:'学习记录服务', deliverable:'实现可重试、可验收的记录接口。', cardArt:'assets/studio-service-acceptance-mobile.jpg' },
  { id:'image-tool', title:'图片尺寸工具', deliverable:'裁切、留边或拉伸，批量输出 PNG。', cardArt:'assets/studio-resize-hero-mobile.webp' },
  { id:'sensor', title:'传感器采集', deliverable:'采集读数，检查异常并交付记录。', cardArt:'assets/sensor-review-shiji-mobile.jpg' },
  { id:'compiler', title:'表达式编译器实作', deliverable:'解析并运行表达式，验证优化结果。', cardArt:'assets/compiler-acceptance-shiji-mobile.jpg' },
  { id:'planner', title:'任务取舍实作', deliverable:'比较不同任务组合，交付能复算的方案。', cardArt:'assets/studio-planner-hero-mobile.jpg' },
  { id:'dashboard-studio', href:'#/computer-studio/project/dashboard', title:'数据看板实作', deliverable:'比较分组指标和完整分母，交付可核对的看板。', cardArt:'assets/studio-dashboard-hero-mobile.jpg' },
  { id:'render-stage', title:'三维展台渲染实作', deliverable:'从同一场景核对空间、像素和纹理，交付可复算的渲染器。', cardArt:'assets/studio-render-stage-hero-mobile.jpg' },
  { id:'prediction', title:'任务耗时预测实作', deliverable:'比较训练配方、冻结一个模型，用留出数据核对分钟误差。', cardArt:'assets/studio-prediction-hero-mobile.jpg' },
  { id:'batch', title:'器材领用批次验收', deliverable:'定位哪笔领用被撤回，用独立连接和回执核对整批提交结果。', cardArt:'assets/studio-batch-hero-mobile.jpg' },
  { id:'topology', title:'教学拓扑验收实作', deliverable:'对照主备路由表，定位第一处转发或 TTL 差异，交付离线验收工具。', cardArt:'assets/studio-topology-hero-mobile.jpg' },
  { id:'journal', title:'可恢复记录簿实作', deliverable:'复查已提交的记录、找出不完整尾部，交付可重启验收的本机日志。', cardArt:'assets/studio-journal-hero-mobile.jpg' },
].map(project => ({ ...project, href: project.href ?? '#/computer-studio/project/' + project.id }));

// Keep the original aspect ratios. Each crop has a replicated 8 px border so
// fractional device pixels cannot sample artwork from the adjacent project.
const coverBoxes = {
  quiz: '8 8 416 193',
  browser: '8 232 404 131',
  service: '8 392 403 131',
  'image-tool': '8 552 405 131',
  sensor: '8 712 292 127',
  compiler: '8 856 292 126',
  planner: '8 1000 416 238',
  'dashboard-studio': '8 1256 416 207',
  'render-stage': '8 1480 416 192',
  prediction: '8 1688 416 201',
  batch: '8 1912 416 213',
  topology: '8 2152 416 286',
  journal: '8 2456 312 298',
};

export function projectCover(id) {
  return '<svg class="studio-project-cover" viewBox="' + coverBoxes[id] + '" preserveAspectRatio="xMidYMid slice"'
    + ' overflow="hidden" aria-hidden="true" focusable="false">'
    + '<image href="assets/studio-project-cards.webp" width="432" height="2768"/></svg>';
}

const independentLabels = {
  'learning-web': '答题页工作簿',
  schedule: '任务排程工作簿',
  dashboard: '数据看板工作簿',
};

export const independentProjects = Object.entries(independentLabels)
  .filter(([id]) => computerProjectIds.has(id))
  .map(([id, title]) => ({ id, title, href: '#/project/' + id }));

function projectGroup(items, title, active) {
  return '<section><h2>' + title + '</h2><ul>' + items.map(({ id, title, href }) =>
    '<li><a href="' + esc(href) + '" data-studio-project-link="' + esc(id) + '"'
    + (id === active ? ' aria-current="page"' : '') + '><strong>' + esc(title) + '</strong></a></li>'
  ).join('') + '</ul></section>';
}

export function projectIndex(active) {
  const current = [...runnableProjects, ...independentProjects].find(({ id }) => id === active)?.title;
  return '<details class="studio-project-switch" data-studio-project-switch><summary>'
    + '<span>切换项目</span>' + (current ? '<strong>' + esc(current) + '</strong>' : '')
    + icon('arrow') + '</summary><nav class="studio-project-index" data-studio-project-index="compact" aria-label="切换项目">'
    + projectGroup(runnableProjects, '可运行的实作', active)
    + projectGroup(independentProjects, '自主项目', active) + '</nav>'
    + link('#/computer-studio/project', '查看项目总览 ' + icon('arrow'), 'studio-project-index-home') + '</details>';
}
