import { esc, icon, link } from '../components/ui.js';
import { visualExperimentSeries } from '../content/visual-experiment-series.js';
import { missing } from '../core/context.js';
import { mountSpatialExperimentSeries, spatialExperimentSeriesPage } from './spatial-experiment-series.js';

const indexIcons = {
  search: 'search', sort: 'layers', traversal: 'graph', dependencies: 'layers', weighted: 'route', astar: 'route', knapsack: 'table',
  'logic-gates': 'wave', 'stack-code': 'layers', pipeline: 'clock', 'cache-address': 'table', 'virtual-pages': 'route',
  'cpu-scheduling': 'calendar', 'bounded-buffer': 'layers',
  'durable-journal': 'save',
};

const asset = name => 'assets/series-' + name + '.webp';

function stageCard(step, index) {
  const title = 'series-step-' + step.id;
  return `<li data-series-step="${step.id}" aria-labelledby="${title}">
    <span class="vs-marker" aria-hidden="true">${index + 1}</span>
    <div class="vs-card">
      <div class="vs-card-copy">
        <h3 id="${title}" tabindex="-1">${esc(step.title)}</h3>
        <p>${esc(step.description)}</p>
        <div class="vs-actions">
          <a class="vs-primary" data-series-experiment href="${esc(step.experiment)}">${icon('flask')} 做实验</a>
          <a data-series-lesson href="${esc(step.lesson)}">${icon('book')} 学原理</a>
          ${step.code ? `<a data-series-code href="${esc(step.code)}">${icon('code')} 写代码</a>` : ''}
        </div>
      </div>
      <img src="${step.art || asset(step.id)}" alt="" width="545" height="147" loading="lazy" decoding="async">
    </div>
  </li>`;
}

export function visualExperimentSeriesPage(id, step) {
  if (!Object.hasOwn(visualExperimentSeries, id)) return missing('#/computer-visual', '查看可视化实验');
  if (id==='spatial') return spatialExperimentSeriesPage(visualExperimentSeries.spatial,step);
  const { title, description, catalogue, steps } = visualExperimentSeries[id];
  const active = steps.some(item=>item.id===step) ? step : steps[0].id;
  const titleEnd = '系列';
  const titleStart = title.slice(0, -titleEnd.length);
  return `<div class="page visual-series-page" data-experiment-series="${id}">
    <nav class="vs-breadcrumb" aria-label="当前位置">
      ${link('#/computer-visual', icon('flask') + ' 可视化实验')}${icon('arrow')}<span aria-current="page">${esc(title)}</span>
    </nav>
    <header class="vs-hero">
      <picture><source media="(max-width: 680px)" srcset="${asset(id + '-mobile')}">
        <img src="${asset(id)}" alt="" width="941" height="262" fetchpriority="high">
      </picture>
      <div class="vs-hero-copy">
        <h1><span>${esc(titleStart)}</span><span>${esc(titleEnd)}</span></h1>
        <p>${esc(description)}</p>
        ${link(steps[0].experiment, '开始第一项 ' + icon('arrow'), 'vs-primary')}
      </div>
    </header>
    <div class="vs-layout">
      <nav class="vs-index" data-series-index aria-labelledby="vs-index-title">
        <h2 id="vs-index-title">${icon('layers')} 学习顺序</h2>
        <div class="vs-index-buttons">
          ${steps.map(step => `<button type="button" data-series-jump="${step.id}" aria-controls="series-step-${step.id}"${step.indexTitle ? ` aria-label="${esc(step.title)}"` : ''}${step.id === active ? ' aria-current="location"' : ''}>
            ${icon(indexIcons[step.id])}<span class="vs-index-name">${esc(step.title)}</span>${step.indexTitle ? `<span class="vs-index-short" aria-hidden="true">${esc(step.indexTitle)}</span>` : ''}</button>`).join('')}
        </div>
      </nav>
      <section class="vs-content" aria-labelledby="vs-work-title">
        <h2 id="vs-work-title">按顺序做实验</h2>
        <ol class="vs-steps" role="list">${steps.map(stageCard).join('')}</ol>
        ${link(catalogue,'查看同主题的全部实验 ' + icon('arrow'),'vs-catalogue')}
      </section>
    </div>
  </div>`;
}

export function revealVisualSeriesStep(root, id) {
  if (root.dataset.experimentSeries==='spatial') {
    root.dispatchEvent(new CustomEvent('spatial-series-jump',{detail:id}));
    return;
  }
  const buttons = Array.from(root.querySelectorAll('[data-series-jump]'));
  const active = buttons.find(button => button.dataset.seriesJump === id);
  if (!active) return;
  for (const button of buttons) {
    if (button === active) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
  }
  const index = active.parentElement;
  const overflow = active.offsetLeft + active.offsetWidth - index.clientWidth - index.scrollLeft;
  if (active.offsetLeft < index.scrollLeft) index.scrollLeft = active.offsetLeft;
  else if (overflow > 0) index.scrollLeft += overflow;
  const heading = root.querySelector('#' + active.getAttribute('aria-controls'));
  heading.closest('li').scrollIntoView({ block: 'start', behavior: 'instant' });
  heading.focus({ preventScroll: true });
}

export function mountVisualExperimentSeries(root) {
  if (root.dataset.experimentSeries==='spatial') return mountSpatialExperimentSeries(root,visualExperimentSeries.spatial.steps);
  const index = root.querySelector('[data-series-index]');
  const jump = event => {
    const target = event.target.closest('[data-series-jump]');
    if (target) revealVisualSeriesStep(root, target.dataset.seriesJump);
  };
  index.addEventListener('click', jump);
  return () => index.removeEventListener('click', jump);
}
