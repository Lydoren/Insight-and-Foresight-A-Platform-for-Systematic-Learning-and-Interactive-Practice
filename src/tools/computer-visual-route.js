import { computerVisualTopics } from '../content/computer-visual-filters.js';

const catalogueHref = '#/computer-visual/catalogue';
const queryLimit = 120;
const catalogueTopic = value => computerVisualTopics.some(({ id }) => id === value) ? value : 'all';

export function normalizeComputerVisualQuery(value) {
  if (typeof value !== 'string') return '';
  const singleLine = value.replace(/[\r\n]/gu, '');
  const prefix = singleLine.slice(0, queryLimit);
  const complete = prefix.length < singleLine.length ? prefix.replace(/[\uD800-\uDBFF]$/u, '') : prefix;
  return complete.replace(/[\u0000\uD800-\uDFFF]/gu, '\uFFFD');
}

function decodeQuery(value) {
  if (typeof value !== 'string') return '';
  try {
    return normalizeComputerVisualQuery(decodeURIComponent(value));
  } catch {
    return '';
  }
}

function decodePage(value) {
  const number = typeof value === 'string' && value.length <= 16 ? Number(value) : 0;
  return Number.isSafeInteger(number) && number > 0 && String(number) === value ? number-1 : null;
}

export function readComputerVisualCatalogue(segments = []) {
  const [leading, ...rest] = Array.isArray(segments) ? segments : [];
  const options = ['code','q','page'].includes(leading) ? [leading, ...rest] : rest;
  const state = { topic: catalogueTopic(leading), query: '', codeOnly: false, page: 0 };
  for (let index = 0; index < options.length; index += 1) {
    const option = options[index];
    if (option === 'code') {
      state.codeOnly = true;
    } else if (option === 'q') {
      state.query = decodeQuery(options[index + 1]);
      index += 1;
    } else if (option === 'page') {
      const page = decodePage(options[index + 1]);
      state.page = page ?? 0;
      if (page !== null) index += 1;
    }
  }
  return state;
}

export function computerVisualCatalogueHref({ topic, query, codeOnly, page } = {}) {
  const selected = catalogueTopic(topic);
  const keyword = normalizeComputerVisualQuery(query);
  const withCode = codeOnly === true;
  const hasPage = Number.isSafeInteger(page) && page > 0 && page < Number.MAX_SAFE_INTEGER;
  if (selected === 'all' && !keyword && !withCode && !hasPage) return catalogueHref;
  return catalogueHref + '/' + selected + (withCode ? '/code' : '')
    + (keyword ? '/q/' + encodeURIComponent(keyword) : '')
    + (hasPage ? '/page/' + (page+1) : '');
}

export function researchExperimentHref(experimentHref, filters) {
  const supportsReturn = experimentHref === '#/usability-lab'
    || /^#\/experiments\/[A-Za-z0-9-]+(?:\/from\/[A-Za-z0-9-]+)?$/u.test(experimentHref);
  if (filters?.topic !== 'research' || !supportsReturn) {
    return experimentHref;
  }
  return experimentHref + '/catalogue-back/' + encodeURIComponent(computerVisualCatalogueHref(filters));
}

export function readResearchExperimentReturn(segments = []) {
  const start = segments[0] === 'from' ? 2 : 0;
  if (segments.length !== start + 2 || segments[start] !== 'catalogue-back') return '';
  try {
    const href = decodeURIComponent(segments[start + 1]);
    const filters = readComputerVisualCatalogue(href.split('/').slice(3));
    return filters.topic === 'research' && computerVisualCatalogueHref(filters) === href ? href : '';
  } catch {
    return '';
  }
}
