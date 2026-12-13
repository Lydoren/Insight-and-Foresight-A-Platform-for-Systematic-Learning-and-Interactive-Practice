import { esc, icon, link, missing } from '../components/ui.js';
import { discoveryBanner } from '../components/discovery-banner.js';
import { visualExperimentSeries } from '../content/visual-experiment-series.js';
import { mountSpatialExperimentSeries, spatialExperimentSeriesPage } from './spatial-experiment-series.js';

const indexIcons = {
  'logic-gates': 'wave', 'stack-code': 'layers', pipeline: 'clock', 'cache-address': 'table', 'virtual-pages': 'route',
  'cpu-scheduling': 'calendar', 'bounded-buffer': 'layers',
  'durable-journal': 'save',
};

const asset = name => 'assets/series-' + name + '.webp';

function resources(step) {
  return `<div class="vs-actions">
    <a class="vs-primary" data-series-experiment href="${esc(step.experiment)}" aria-label="${esc(step.title)} · 做实验">${icon('flask')} 做实验</a>
    ${step.comparison ? `<a data-series-comparison href="${esc(step.comparison)}">${icon('layers')} ${esc(step.comparisonTitle)}</a>` : ''}
    <a data-series-lesson href="${esc(step.lesson)}" aria-label="${esc(step.title)} · 学原理">${icon('book')} 学原理</a>
    ${step.code ? `<a data-series-code href="${esc(step.code)}" aria-label="${esc(step.title)} · 写代码">${icon('code')} 写代码</a>` : ''}
  </div>`;
}

function stageCard(step, index) {
  const title = 'series-step-' + step.id;
  return `<li data-series-step="${step.id}" aria-labelledby="${title}">
    <span class="vs-marker" aria-hidden="true">${index + 1}</span>
    <div class="vs-card">
      <div class="vs-card-copy">
        <h3 id="${title}" tabindex="-1">${esc(step.title)}</h3>
        <p>${esc(step.description)}</p>
        ${resources(step)}
      </div>
      <img src="${step.art || asset(step.id)}" alt="" width="545" height="147" loading="lazy" decoding="async">
    </div>
  </li>`;
}

// Small inline diagrams share the banner palette. Only the mascot needs a bitmap.
function algorithmIllustration(id) {
  const path = (d, gold = false) => '<path d="' + d + '"' + (gold ? ' class="va-gold"' : '') + '/>';
  const point = (x,y,gold = false) => '<circle cx="' + x + '" cy="' + y + '" r="10"' + (gold ? ' class="va-gold"' : '') + '/>';
  const tile = (x,y,w,h,gold = false) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5"'
    + (gold ? ' class="va-gold"' : '') + '/>';
  const row = points => points.map(args=>point(...args)).join('');
  const drawings = {
    search: () => Array.from({length: 6}, (_, i) => tile(11+i*37,44,30,32,i===3)).join('')
      + '<g class="va-lens"><path d="M162 84l15 14" stroke-width="12" class="va-gold"/>'
      + '<circle class="va-glass" cx="137" cy="60" r="32" stroke-width="6"/></g>',
    sort: () => [20,32,46,62,81].map((h,i)=>tile(22+i*41,96-h,30,h)).join('')
      + path('M23 60L96 10M74 10h22l-5 20'),
    traversal: () => path('M28 64L91 24L161 53L219 29M91 24L94 94L161 53L219 93')
      + path('M28 64L94 94L161 53',true)
      + row([[28,64,true],[91,24],[94,94,true],[161,53,true],[219,29],[219,93]]),
    dependencies: () => path('M46 59L97 26H145L198 59L145 91H97L46 59M77 28l20-2-8 16M78 89l19 2-8-16M180 62l18-3-5-16M180 56l18 3-4 17')
      + tile(11,42,35,35,true) + tile(98,11,45,31) + tile(98,75,45,31) + tile(198,42,33,35,true),
    weighted: () => path('M22 58L119 16L219 58') + path('M22 58L91 92H156L219 58',true)
      + row([[22,58,true],[119,16],[91,92,true],[156,92,true],[219,58,true]])
      + '<text x="57" y="26">9</text><text x="179" y="26">6</text>'
      + '<text x="42" y="100">2</text><text x="124" y="80">2</text><text x="201" y="100">3</text>',
    astar: () => path('M25 60L127 20') + path('M25 60L113 97L127 20L217 60',true)
      + row([[25,60,true],[127,20,true],[113,97,true],[217,60,true]])
      + '<text x="25" y="38">S</text><text x="151" y="23">A</text><text x="86" y="105">B</text><text x="217" y="38">G</text>',
    knapsack: () => path('M38 94V46Q38 21 61 21H99Q121 21 121 46V94Q121 103 111 103H48Q38 103 38 94ZM61 21V17Q61 7 71 7H88Q98 7 98 17V21')
      + path('M40 47Q76 83 119 47M60 78H98',true) + tile(71,56,18,15,true)
      + tile(146,63,39,39) + tile(150,23,33,33,true) + tile(193,78,24,24,true),
  };
  return '<svg class="va-art" viewBox="0 0 240 114" aria-hidden="true" focusable="false">' + drawings[id]() + '</svg>';
}

function algorithmSeries(steps, active, catalogue) {
  const path = steps.map((item,index) =>
    '<button type="button" data-series-jump="' + item.id + '" aria-controls="series-step-' + item.id
    + '" aria-label="第 ' + (index + 1) + ' 项，' + esc(item.title) + '"' + (item.id===active ? ' aria-current="location"' : '') + '>'
    + '<b>' + (index + 1) + '</b><span>' + esc(item.title) + '</span><span class="va-short">' + esc(item.indexTitle) + '</span></button>').join('');
  const cards = steps.map((item,index) =>
    '<li data-series-step="' + item.id + '" aria-labelledby="series-step-' + item.id + '"' + (item.id===active ? ' data-selected' : '') + '>'
    + '<div class="va-illustration"><h3 id="series-step-' + item.id + '" tabindex="-1"><span>' + (index + 1) + '</span>'
    + esc(item.title) + '</h3>' + algorithmIllustration(item.id) + '</div>'
    + '<p>' + esc(item.description) + '</p>' + resources(item) + '</li>').join('');
  return '<div class="page visual-series-page va-page" data-experiment-series="algorithms">'
    + discoveryBanner('algorithms','算法可视化')
    + '<nav class="va-route" data-series-index aria-labelledby="vs-index-title">'
    + '<div class="va-label"><h2 id="vs-index-title">' + icon('route') + '学习路径</h2>'
    + link('#/computer-visual', icon('flask') + ' 实验总览') + '</div>'
    + '<div class="va-track">' + path + link(catalogue, '算法目录' + icon('arrow'), 'va-directory') + '</div></nav>'
    + '<section aria-label="算法实验与练习"><ol class="va-cards" role="list">' + cards + '</ol></section></div>';
}

export function visualExperimentSeriesPage(id, step) {
  if (!Object.hasOwn(visualExperimentSeries, id)) return missing('#/computer-visual', '查看可视化实验');
  if (id==='spatial') return spatialExperimentSeriesPage(visualExperimentSeries.spatial,step);
  const { title, description, catalogue, steps } = visualExperimentSeries[id];
  const active = steps.some(item=>item.id===step) ? step : steps[0].id;
  if (id === 'algorithms') return algorithmSeries(steps, active, catalogue);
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
        ${link(steps[0].experiment, '开始实验 ' + icon('arrow'), 'vs-primary')}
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
  const heading = root.querySelector('#' + active.getAttribute('aria-controls'));
  for (const card of root.querySelectorAll('[data-series-step]')) {
    card.toggleAttribute('data-selected', card.dataset.seriesStep === id);
  }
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
