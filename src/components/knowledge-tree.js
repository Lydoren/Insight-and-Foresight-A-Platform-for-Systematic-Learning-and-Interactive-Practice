import { esc, icon } from './ui.js';

const symbols = { math: '∫', cs: '⌘', physics: 'φ', data: '▥' };
const labels = { done: '章节已完成', review: '练习待复习', new: '尚未学习' };

export function renderKnowledgeTree(tree, { selectedId, opened = [], searching = false, statusOf, colorsOf }) {
  const openSet = new Set(opened);
  if (!tree.length) return '<div class="kg-search-empty"><h2>没有匹配的知识点</h2><p>试试课程名称或较短的关键词。</p></div>';
  return '<div class="kt-tree" role="region" aria-label="按学科、课程、章节排列的知识树">' + tree.map(branch => {
    const subject = branch.subject, colors = colorsOf(subject.id), subjectKey = 'subject:' + subject.id;
    return `<details class="kt-subject" data-tree-key="${esc(subjectKey)}" ${searching || openSet.has(subjectKey) ? 'open' : ''} style="--tree-color:${colors.accent};--tree-soft:${colors.soft}">
      <summary><span class="kt-chevron" aria-hidden="true">›</span><span class="kt-symbol" aria-hidden="true">${symbols[subject.id] || '○'}</span><strong>${esc(subject.title)}</strong><span class="kt-count">${branch.courses.length} 门课程 · ${branch.count} 个知识点</span></summary>
      <div class="kt-courses">${branch.courses.map(({ course, leaves }) => {
        const courseKey = 'course:' + course.id;
        const done = leaves.filter(leaf => statusOf(leaf.node) === 'done').length;
        return `<details class="kt-course" data-tree-key="${esc(courseKey)}" ${searching || openSet.has(courseKey) ? 'open' : ''}>
          <summary><span class="kt-chevron" aria-hidden="true">›</span>${icon('book')}<strong>${esc(course.title)}</strong><span class="kt-count">${leaves.length} 节<span class="kt-progress"> · 已完成 ${done}</span></span></summary>
          <ul class="kt-leaves">${leaves.map(({ node, chapter }) => {
            const status = statusOf(node), selected = node.id === selectedId;
            return `<li><button class="kt-leaf${selected ? ' is-selected' : ''}" type="button" data-action="graph-node" data-value="${esc(node.id)}" aria-pressed="${selected}"><span class="kt-dot" aria-hidden="true"></span><span class="kt-leaf-title">${esc(chapter.title)}</span><span class="kt-status ${status}" title="${labels[status]}">${status === 'done' ? icon('check') : status === 'review' ? '!' : '○'}<span class="sr-only">${labels[status]}</span></span></button></li>`;
          }).join('')}</ul></details>`;
      }).join('')}</div></details>`;
  }).join('') + '</div>';
}
