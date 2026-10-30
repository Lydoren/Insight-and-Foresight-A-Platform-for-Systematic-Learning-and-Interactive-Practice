import { getSubject } from '../core/subjects.js';
import { icon, esc } from './ui.js';

// The four reference paintings share a visual language. Only their artwork is
// displayed here; all interface text and controls are real, separate elements.
const visualRegions = Object.freeze({
  math: { file: 'math', box: '0 110 1536 914' },
  cs: { file: 'cs', box: '0 80 1536 944' },
  physics: { file: 'physics', box: '0 175 1536 720' },
  data: { file: 'data', box: '0 100 1536 840' },
});
export function workspaceArt(subject = 'math', className = '') {
  const region = visualRegions[subject] || visualRegions.math;
  return '<svg class="workspace-art ' + esc(className) + '" viewBox="' + region.box
    + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">'
    + '<image href="assets/workspace-' + region.file + '-v4.png" width="1536" height="1024"/></svg>';
}
export function workspaceHero({ title, description, subject = 'math', kicker = '', actions = '' }) {
  const item = getSubject(subject), theme = item?.visual || getSubject('math').visual;
  return '<header class="workspace-hero" style="--workspace-accent:' + theme.accent
    + ';--workspace-soft:' + theme.soft + '"><div class="workspace-hero-copy">'
    + (kicker ? '<p class="workspace-kicker">' + esc(kicker) + '</p>' : '')
    + '<h1>' + esc(title) + '</h1><p class="workspace-description">' + esc(description) + '</p>'
    + '<div class="workspace-hero-meta">'
    + (item ? '<span class="workspace-subject-tag">' + icon(theme.icon) + esc(item.title) + '</span>' : '')
    + (actions ? '<div class="workspace-hero-actions">' + actions + '</div>' : '')
    + '</div></div><div class="workspace-hero-visual">' + workspaceArt(subject) + '</div></header>';
}
