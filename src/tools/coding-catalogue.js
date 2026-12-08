import { codingCatalogueEntries } from '../content/coding-catalogue-data.js';
import { codingCatalogueWords, normalizeCodingCatalogueBrowse } from './coding-catalogue-browse.js';

export { codingCatalogueEntries };
export {
  codingCatalogueHref, codingCatalogueQueryLimit, codingCatalogueStages, codingCatalogueTopics, readCodingCatalogue,
} from './coding-catalogue-browse.js';

export function findCodingCatalogueEntries(raw = {}) {
  const { topic,stage,query,language } = normalizeCodingCatalogueBrowse(raw);
  const terms = codingCatalogueWords(query);
  const languageQuery = query.toLowerCase();
  const exactLanguage = ['java','c','c++'].includes(languageQuery);
  return codingCatalogueEntries.filter(entry => (topic==='all' || entry.topic===topic) &&
    (!language || entry.languages.some(({id})=>id===language)) &&
    (stage==='all' || entry.stage===stage) && (exactLanguage
      ? entry.languages.some(({label})=>label.toLowerCase()===languageQuery)
      : terms.every(term=>entry.search.includes(term))));
}
