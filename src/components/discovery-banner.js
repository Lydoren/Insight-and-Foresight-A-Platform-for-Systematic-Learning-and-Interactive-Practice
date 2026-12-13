import { esc } from './ui.js';

const names = new Set(['search','sort','path','knapsack','astar','space','algorithms']);

export function discoveryBanner(scene, title) {
  if (!names.has(scene)) throw new Error('Unknown discovery illustration ' + scene);
  return '<header class="discovery-banner" data-discovery="' + scene + '">'
    + '<h1>' + esc(title) + '</h1>'
    + '<svg class="discovery-stars" viewBox="0 0 320 116" aria-hidden="true"><path d="M4 91L69 62L111 71L166 22L207 37L288 13M111 71L173 96L216 73" fill="none" stroke="#83d7fa" stroke-width=".85"/>'
    + '<path fill="#ffdd90" d="M69 52l2 8 8 2-8 2-2 8-2-8-8-2 8-2zM166 10l2 10 10 2-10 2-2 10-2-10-10-2 10-2z"/>'
    + '<g fill="#c6f6ff"><circle cx="111" cy="71" r="3"/><circle cx="207" cy="37" r="2.5"/><circle cx="173" cy="96" r="2.5"/></g></svg>'
    + '<img src="assets/discovery-' + scene + '.webp" width="408" height="328" alt="" fetchpriority="high" decoding="async">'
    + '</header>';
}
