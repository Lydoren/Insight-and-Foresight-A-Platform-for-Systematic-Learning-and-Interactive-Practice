import { esc, getSubject } from '../core/context.js';
import { teachingPlans } from '../content/teaching-plans.js';

export const stepNumber = index => String(index + 1).padStart(2, '0');

export function teachingFrame({ subject, route, heading, subtitle, detail = '', navigation, content, illustration }) {
  const { title, visual } = getSubject(subject);
  const image = illustration || (route === 'routes' && subject === 'cs' ? 'practicum-route.jpg' : 'practicum-' + subject + '.jpg');
  const accent = { math: '#516e45', cs: '#2d5c94', physics: '#8c4c17', data: '#176763' }[subject];
  const tabs = Object.keys(teachingPlans).map(id =>
    '<a href="#/' + route + '/' + id + '"' + (id === subject ? ' aria-current="page"' : '')
    + '>' + esc(getSubject(id).title) + '</a>').join('');
  return `<div class="page teaching-page teaching-${route}" style="--teaching-accent:${accent};--teaching-soft:${visual.soft}">
    <header class="teaching-hero">
      <div class="teaching-heading">
        <p class="teaching-discipline">${esc(title)}</p>
        <h1>${esc(heading)}</h1>
        <p class="teaching-subtitle">${esc(subtitle)}</p>
        ${detail}
      </div>
      <img class="teaching-art" src="assets/${esc(image)}" alt="" width="940" height="320" fetchpriority="high">
    </header>
    <nav class="teaching-tabs" aria-label="${esc(heading)}学科">${tabs}</nav>
    <div class="teaching-layout">${navigation}${content}</div>
  </div>`;
}

export function teachingNavigation({ label, route, subject, stages, selected, stageLabel, marker }) {
  const rows = stages.map((stage, index) =>
    '<a href="#/' + route + '/' + subject + '/' + stage.id + '"'
    + (stage === selected ? ' aria-current="step"' : '')
    + '><span class="teaching-index">' + stepNumber(index) + '</span><span>'
    + esc(stageLabel(stage)) + '</span>' + (marker?.(stage) || '') + '</a>').join('');
  return '<nav class="teaching-sidebar" aria-label="' + label + '"><h2>' + label + '</h2>' + rows + '</nav>';
}
