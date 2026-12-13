import { traceModes } from '../tools/algorithm-workbench.js';
import { discoveryBanner } from './discovery-banner.js';
import { icon, link, sectionIcon } from './ui.js';
import { visualSeriesReturnLink } from './visual-series-return.js';
import { traceTopics as topics } from '../content/trace-topics.js';

export function traceHeader(mode) {
  return discoveryBanner(mode, topics[mode][0])
    + '<nav class="trace-modes" aria-label="切换算法实验">'
    + Object.entries(topics).map(([id, [title, short, glyph]]) =>
      `<a href="#/algorithm-workbench/${id}" title="${title}"${id === mode ? ' aria-current="page"' : ''}>${sectionIcon(glyph)}${short}</a>`
    ).join('') + '</nav>';
}

export function traceLinks(mode) {
  const { course, chapter } = traceModes[mode];
  return visualSeriesReturnLink('#/algorithm-workbench/' + mode, '算法学习路径')
    + link('#/learn/' + course + '/' + chapter, icon('book') + '配套课程', 'text-link')
    + link('#/map/node/' + topics[mode][3], icon('graph') + '知识图谱', 'text-link');
}
