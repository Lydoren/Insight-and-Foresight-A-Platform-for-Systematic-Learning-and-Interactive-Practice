import { courseBy, esc, icon, knowledgeState, learnHref, link } from '../core/context.js';
import {
  computerGraphCourses, computerGraphEdges, computerGraphNodes, computerGraphSubjects, computerKnowledgeIds,
} from '../content/computer-roadmap.js';
import { knowledgeActionPanel } from '../components/knowledge-actions.js';
import { knowledgeActions } from '../tools/knowledge-actions.js';
import { matchKnowledgeNodes } from '../tools/knowledge-search.js';
import { buildPrerequisiteNetwork, defaultPrerequisiteNode, prerequisiteFocusHref } from '../tools/prerequisite-network.js';
import { syncGraphRail } from '../components/graph-rail.js';
import { atlasShareHref } from '../tools/graph-atlas.js';

const visibleLimit = 3;
const resultLimit = 10;

function resolveFocus(id) {
  // Concept IDs are portable across the static routes and contain only letters, digits and hyphens.
  return computerKnowledgeIds.has(id) ? id : defaultPrerequisiteNode;
}

function anchors(entries) {
  const items = entries.slice(0, visibleLimit);
  const step = 76 / items.length;
  return items.map((entry,index) => ({ ...entry, center: 12 + step * (index + .5) }));
}

function networkStage({ selected, previous, next }) {
  const before = anchors(previous);
  const after = anchors(next);
  const desktopArrows = [
    ...before.map(({center}) => '<path class="nf-in" d="M264 ' + center*3 + ' C299 ' + center*3 + ' 302 150 337 150"/>'),
    ...after.map(({center}) => '<path class="nf-out" d="M559 150 C601 150 608 ' + center*3 + ' 632 ' + center*3 + '"/>'),
  ].join('');
  const column = (items, label, side, empty) => '<section class="nf-nodes nf-' + side + '"><h3>' + label + '</h3>'
    + (items.length ? '<ul>' + items.map(({node,center}) => '<li style="--nf-center:' + center + '%">'
      + link(prerequisiteFocusHref(node.id), esc(node.label), 'nf-node') + '</li>').join('') + '</ul>'
      : '<p>' + empty + '</p>') + '</section>';
  return '<section class="nf-map" aria-label="沿实际先修箭头浏览知识点">'
    + '<svg class="nf-connectors" aria-hidden="true" viewBox="0 0 900 300" preserveAspectRatio="none">'
    + '<defs><marker id="nf-amber-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L9 5L0 10Z" fill="#ffc669"/></marker>'
    + '<marker id="nf-blue-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L9 5L0 10Z" fill="#91ccff"/></marker></defs>'
    + desktopArrows + '</svg>'
    + column(before, '直接先修', 'before', '此处可以直接开始')
    + (before.length ? '<span class="nf-mobile-arrow nf-in" aria-hidden="true">↓</span>' : '')
    + '<section class="nf-nodes nf-current"><h3>当前概念</h3><div class="nf-node" aria-current="true">' + esc(selected.label) + '</div></section>'
    + (after.length ? '<span class="nf-mobile-arrow nf-out" aria-hidden="true">↓</span>' : '')
    + column(after, '后续学习', 'after', '当前没有直接后续要求')
    + ((previous.length > visibleLimit || next.length > visibleLimit)
      ? '<p class="nf-extra">详情中还有 ' + (previous.length - before.length + next.length - after.length) + ' 条直接关系。</p>' : '')
    + '</section>';
}

const summary = text => (text || '').split(/(?<=[。！？])\s*/u).slice(0,2).join('');

function relationExplanation(text) {
  return text && !/^先掌握前置概念，再使用.+的关系与条件。$/u.test(text) ? summary(text) : '';
}

function relationList(previous, next) {
  const relations = [...previous.map(entry => ({...entry,label:'先修'})), ...next.map(entry => ({...entry,label:'后续'}))];
  return '<section class="nf-relations"><h3>' + icon('graph') + '直接关系</h3>'
    + (relations.length ? '<ul>' + relations.map(({node,label,explanation}) =>
      '<li><span>' + label + '</span><div>' + link(prerequisiteFocusHref(node.id), esc(node.label))
      + (relationExplanation(explanation) ? '<p>' + esc(relationExplanation(explanation)) + '</p>' : '') + '</div></li>').join('') + '</ul>'
      : '<p>从这个概念可以独立开始学习。</p>') + '</section>';
}

function networkDetail({ selected, previous, next }) {
  const actions = knowledgeActions(selected);
  return '<aside class="nf-detail nf-paper" aria-labelledby="nf-concept"><h2 id="nf-concept">'
    + icon('layers') + esc(selected.label) + '</h2><p>' + esc(courseBy(selected.courseId)?.title || '') + '</p>'
    + '<p class="nf-def">' + esc(summary(selected.description)) + '</p>'
    + knowledgeActionPanel(actions) + relationList(previous, next)
    + link('#/map/node/' + selected.id, '查看概念详情与应用关系 ' + icon('arrow'), 'nf-view-detail') + '</aside>';
}

function studyOrder({ studyGroups, prerequisiteCount, selected, cycle }) {
  if (cycle) return '<section class="nf-order nf-paper"><h2>先修顺序</h2><p>先修关系存在循环，请按直接关系逐项核对。</p></section>';
  const pendingByGroup = studyGroups.map(group => group.filter(node => knowledgeState(node) !== 'done'));
  const next = pendingByGroup.find(group => group.length)?.[0];
  const nextHref = learnHref((next || selected).courseId, (next || selected).chapterId);
  const nextAction = next ? '从 ' + esc(next.label) + ' 补学' : '学习 ' + esc(selected.label);
  const stages = studyGroups.map((nodes,index) => '<li><h3>第 ' + (index+1) + ' 组</h3>'
    + '<ul>' + nodes.map(node => '<li>' + link(prerequisiteFocusHref(node.id), esc(node.label))
      + (knowledgeState(node) === 'done' ? '<span>已完成</span>' : '') + '</li>').join('') + '</ul></li>').join('');
  return '<section class="nf-order nf-paper" aria-labelledby="nf-order-title"><div><h2 id="nf-order-title">'
    + icon('route') + '先修顺序</h2>'
    + '<p>' + (prerequisiteCount
      ? '已完成 ' + (prerequisiteCount - pendingByGroup.flat().length) + ' / ' + prerequisiteCount + ' 项先修。'
      : '没有额外先修要求。') + '</p></div>'
    + link(nextHref, nextAction + ' ' + icon('arrow'), 'button primary')
    + (stages ? '<details' + (prerequisiteCount <= 4 ? ' open' : '') + '><summary>展开完整的先修顺序</summary>'
      + '<p>先完成前一组。同一组内可并行学习。</p><ol class="nf-order-stages">' + stages
      + '<li><h3>目标</h3><span class="nf-final">' + esc(selected.label) + '</span></li></ol></details>' : '') + '</section>';
}

export function prerequisiteNetworkPage(id) {
  const network = buildPrerequisiteNetwork(computerGraphNodes, computerGraphEdges, resolveFocus(id));
  return '<div class="page prerequisite-page" data-prerequisite-network="' + esc(network.selected.id) + '"><header class="nf-hero">'
    + '<div><h1>先修关系网</h1><p>选一个知识点，沿箭头找到该先学的内容。</p></div>'
    + '<picture><source media="(max-width: 760px)" srcset="assets/shiji-prerequisite-hero-mobile.webp">'
    + '<img src="assets/shiji-prerequisite-hero.webp" width="797" height="219" alt="" fetchpriority="high"></picture></header>'
    + '<div class="nf-searchbar nf-paper"><form data-nf-search role="search">'
    + '<label class="sr-only" for="nf-query">搜索知识点或课程</label>' + icon('search')
    + '<input type="search" maxlength="120" id="nf-query" placeholder="搜索知识点或课程" required>'
    + '<button type="submit" class="button primary">搜索</button></form><nav aria-label="切换图谱视图">'
    + link(atlasShareHref(network.selected.id), icon('graph') + '完整关系图', 'button secondary')
    + link('#/map', icon('layers') + '其他图谱', 'button secondary') + '</nav></div>'
    + '<section class="nf-results nf-paper" data-nf-results aria-label="搜索结果" hidden></section>'
    + (id && !computerKnowledgeIds.has(id) ? '<p class="nf-message" role="status">该链接中的知识点不在计算机课程图谱内。可以从当前示例或搜索开始。</p>' : '')
    + '<div class="nf-main">' + networkStage(network) + networkDetail(network) + '</div>'
    + studyOrder(network) + '</div>';
}

export function mountPrerequisiteNetwork(main) {
  const root = main.querySelector('[data-prerequisite-network]');
  if (!root) return () => {};
  syncGraphRail(root, root.dataset.prerequisiteNetwork);
  const controller = new AbortController();
  const form = root.querySelector('[data-nf-search]');
  const input = form.querySelector('input');
  const results = root.querySelector('[data-nf-results]');
  const { signal } = controller;
  function closeResults() {
    results.hidden = true;
    results.innerHTML = '';
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) return closeResults();
    const matches = matchKnowledgeNodes(computerGraphNodes,computerGraphCourses,{ query, subjects:computerGraphSubjects });
    const rank = node => node.label === query ? 0 : node.label.includes(query) ? 1 : 2;
    matches.sort((a,b) => rank(a) - rank(b));
    results.hidden = false;
    results.innerHTML = '<h2 tabindex="-1">' + (matches.length ? '找到 ' + matches.length + ' 个知识点' : '未找到相关知识点') + '</h2>'
      + (matches.length ? '<ul>' + matches.slice(0, resultLimit).map(node => '<li>'
        + link(prerequisiteFocusHref(node.id), esc(node.label)) + '<span>' + esc(courseBy(node.courseId)?.title || '') + '</span></li>').join('') + '</ul>' : '')
      + (matches.length > resultLimit ? '<p>这里显示前 ' + resultLimit + ' 项。缩小关键词可查看其他结果。</p>' : '');
    results.querySelector('h2').focus();
  }, { signal });
  form.addEventListener('input', () => { if (!input.value) closeResults(); }, { signal });
  return () => controller.abort();
}
