import { mountVisualExperimentSeries, revealVisualSeriesStep, visualExperimentSeriesPage } from './visual-experiment-series.js';

export function prepareVisualSeriesEntry([route, section, id, step]) {
  if (route !== 'computer-visual' || section !== 'series') return null;

  let series;
  return {
    html: visualExperimentSeriesPage(id, step),
    mount(main) {
      series = main.querySelector('[data-experiment-series]');
      if (series) return mountVisualExperimentSeries(series);
    },
    afterNavigation() {
      if (series && step) revealVisualSeriesStep(series, step);
    },
  };
}
