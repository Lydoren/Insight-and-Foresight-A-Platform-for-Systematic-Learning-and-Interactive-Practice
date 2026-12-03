import { computerVisualTopics } from '../content/computer-visual-data.js';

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

export function readComputerVisualCatalogue(segments = []) {
  const [leading, ...rest] = Array.isArray(segments) ? segments : [];
  const options = leading === 'code' || leading === 'q' ? [leading, ...rest] : rest;
  const state = { topic: catalogueTopic(leading), query: '', codeOnly: false };
  for (let index = 0; index < options.length; index += 1) {
    if (options[index] === 'code') state.codeOnly = true;
    if (options[index] === 'q') {
      state.query = decodeQuery(options[index + 1]);
      index += 1;
    }
  }
  return state;
}

export function computerVisualCatalogueHref({ topic, query, codeOnly } = {}) {
  const selected = catalogueTopic(topic);
  const keyword = normalizeComputerVisualQuery(query);
  const withCode = codeOnly === true;
  if (selected === 'all' && !keyword && !withCode) return catalogueHref;
  return catalogueHref + '/' + selected + (withCode ? '/code' : '')
    + (keyword ? '/q/' + encodeURIComponent(keyword) : '');
}
