import { transferCatalogData } from '../content/transfer-catalog.js';
import { view } from '../core/view-state.js';
import { transferStatus } from '../tools/transfer.js';
import { trainingArt, trainingNavigation } from './training-navigation.js';
import { esc, link, icon, button, pills } from './ui.js';

const entry = (id, pose, title, code) => ({ id, pose, title, code });
// Only the catalogue is scoped. Existing saved work and direct links remain valid.
const groups = [
  { id:'programming', title:'编程与边界', icon:'code', tasks:[
    entry('validation-context', 'inspect-console', '输入校验', 'valid-study-records'),
    entry('pagination-context', 'read-code', '分页与取整'),
    entry('transfer-nov-5', 'inspect-cube', '数组寻址', 'array-byte-address'),
  ] },
  { id:'algorithms', title:'数据结构与算法', icon:'graph', tasks:[
    entry('interval-context', 'think', '二分查找与求根', 'first-sensor-reading'),
    entry('transfer-nov-6', 'retry', '环形队列'),
    entry('transfer-nov-7', 'dispatch-queue', '优先队列', 'stable-dispatch-queue'),
    entry('transfer-nov-8', 'map-open', '带权最短路径', 'campus-route-costs'),
  ] },
  { id:'systems', title:'计算机系统', icon:'chip', tasks:[
    entry('transfer-nov-9', 'timing', '执行时间与速率', 'audit-cpu-pipeline'),
    entry('transfer-nov-11', 'surprised-branch', '表达式与语法树', 'expression-stack-machine'),
    entry('queue-context', 'dock', '排队与等待时间', 'service-queue'),
    entry('transfer-nov-10', 'match', '页表与地址映射'),
    entry('cache-context', 'retest', '缓存与访问顺序'),
    entry('retry-context', 'compare-notes', '请求重试与去重', 'study-service-retry'),
  ] },
];
const entries = new Map(groups.flatMap(group=>group.tasks).map(item=>[item.id, item]));
export const transferExerciseEntry = id => entries.get(id);
const { tasks, accent, soft } = transferCatalogData;
const byId = new Map(tasks.map(task=>[task.id, task]));
const style = '--tr-accent:' + accent + ';--tr-soft:' + soft;
const statusLabels={new:'开始训练',progress:'继续训练',done:'回看记录'};

function transferCard({id, pose, title}, filter, transfers) {
  const task = byId.get(id);
  const status = transferStatus(task, transfers[id]);
  if (filter !== 'all' && filter !== status) return '';
  const image = '<img class="tr-card-art" loading="lazy" decoding="async" width="360" height="360" alt="" src="assets/shiji-stickers/' + pose + '.webp">';
  return link('#/transfer/' + id,
    '<div class="tr-card-copy"><h3>' + esc(title) + '</h3>'
    + '<p class="tr-contexts">' + task.scenes.map(scene=>esc(scene.title)).join(' → ') + '</p>'
    + '<div class="tr-thumbnail" aria-hidden="true">' + image + '</div>'
    + '<span class="tr-open">' + statusLabels[status] + ' ' + icon('arrow') + '</span></div>', 'tr-task-card');
}

export function transferCatalogMarkup(transfers) {
  const selected = groups.find(group=>group.id===view.transferSubject);
  const filter = view.transferFilter || 'all';
  const sections = (selected ? [selected] : groups).map(group=>{
    const cards = group.tasks.map(entry=>transferCard(entry, filter, transfers)).join('');
    if (!cards) return '';
    const toggle = button('transfer-subject', (selected ? '全部训练' : '只看本组') + ' ' + icon('arrow'), 'secondary',
      'data-value="' + (selected ? 'all' : group.id) + '" aria-label="' + (selected ? '返回全部训练' : '只看' + group.title) + '"');
    return '<section class="tr-group" style="' + style + '"><header><span class="tr-subject-symbol">'
      + icon(group.icon) + '</span><h2>' + group.title + '</h2>' + toggle + '</header><div class="tr-cards">' + cards + '</div></section>';
  }).join('');
  const empty = '<div class="tr-empty"><h2>' + (selected?.title || '当前范围') + '没有符合条件的训练</h2>'
    + button('transfer-filter','查看全部状态','primary','data-value="all"')
    + (selected ? button('transfer-subject','返回全部训练','secondary','data-value="all"') : '') + '</div>';
  return '<div class="page wide transfer-page tr-catalog">'
    + '<header class="tr-hero"><div><h1>迁移训练</h1><p>换一个场景，同一种算法还能用吗？</p></div>'
    + '<div class="tr-hero-art" aria-hidden="true">' + trainingArt('transfer') + '</div></header>'
    + '<div class="tr-filters">' + trainingNavigation('transfer')
    + pills([['all','全部'],['new','未开始'],['progress','进行中'],['done','已完成']],filter,'transfer-filter') + '</div>'
    + '<div class="tr-groups">' + (sections || empty) + '</div>'
    + '<p class="tr-record-note">数值和关系选择会自动核对。你写下的解释会保存在本机，方便回看。</p></div>';
}

export function handleTransferFilter(action, control, render) {
  if (action === 'transfer-subject') view.transferSubject = control.dataset.value;
  else if (action === 'transfer-filter') view.transferFilter = control.dataset.value;
  else return false;
  render();
  return true;
}
