import { visualExperimentSeries, visualSeriesHref } from '../content/visual-experiment-series.js';
import { esc } from './ui.js';

function experimentRoute(href) {
  if (typeof href !== 'string' || !href.startsWith('#/')) return null;
  const [page, experiment, scenario] = href.slice(2).split('/');
  if (page === 'experiments' && experiment) return '#/experiments/' + experiment;
  if (page === 'algorithm-workbench') return '#/algorithm-workbench/' + (experiment || 'search');
  if (page === 'spatial-computing') return '#/spatial-computing';
  if (page === 'computer-visual' && experiment === 'traversal' && scenario) {
    return '#/computer-visual/traversal/' + (scenario === 'weighted' ? 'weighted' : 'shorter');
  }
  return null;
}

const seriesByExperiment = new Map(Object.entries(visualExperimentSeries).flatMap(([id, series]) =>
  series.steps.flatMap(step => {
    const entry = {
      section: visualSeriesHref(id),
      href: visualSeriesHref(id) + '/' + step.id,
      title: '返回' + series.title + ' · ' + step.title,
    };
    return [step.experiment, step.comparison].map(experimentRoute).filter(Boolean).map(route => [route, entry]);
  }),
));

export const visualSeriesLocation = experimentHref => seriesByExperiment.get(experimentRoute(experimentHref));

export function visualSeriesReturnLink(experimentHref, label) {
  const entry = visualSeriesLocation(experimentHref);
  if (!entry) return '';
  return '<a class="text-link" data-series-return href="' + esc(entry.href) + '">'
    + '<span aria-hidden="true">‹</span><span>' + esc(label ?? entry.title) + '</span></a>';
}
