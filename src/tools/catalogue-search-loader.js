import { directionDesign, normalizeCourseCatalogueBrowse } from './course-catalogue-browse.js';

export function createCatalogueSearchLoader(entries, files, moduleUrl, fetchPack = url => fetch(url)) {
  const chaptersByDirection = new Map(directionDesign.map(({id}) => [id,new Map()]));
  for (const {course,direction,chapters} of entries) {
    const directionChapters = chaptersByDirection.get(direction);
    for (const item of chapters) directionChapters.set(course.id+'/'+item.chapter.id,item);
  }

  const loaded = new Set();
  const requests = new Map();

  async function load(direction) {
    if (!Object.hasOwn(files,direction)) throw new Error('Missing chapter search: '+direction);
    const response = await fetchPack(new URL(files[direction],moduleUrl));
    if (!response.ok) throw new Error('Could not load chapter search: '+direction);
    const index = await response.json();
    const chapters = chaptersByDirection.get(direction);
    const invalid = () => new Error('Invalid chapter search: '+direction);
    if (!index || typeof index !== 'object' || Array.isArray(index)
      || Object.keys(index).length !== chapters.size) throw invalid();

    const updates = [];
    for (const [key,item] of chapters) {
      const data = index[key];
      if (!Object.hasOwn(index,key) || !Array.isArray(data) || data.length !== 2) throw invalid();
      const [baseSearch,topics] = data;
      if (typeof baseSearch !== 'string' || !Array.isArray(topics)
        || topics.some(topic => !topic || typeof topic.id !== 'string'
          || typeof topic.title !== 'string' || typeof topic.search !== 'string')) throw invalid();
      const search = [baseSearch,...topics.map(topic => topic.search)].filter(Boolean).join(' ');
      updates.push([item,{baseSearch,topics,search}]);
    }
    for (const [item,data] of updates) Object.assign(item,data);
    loaded.add(direction);
  }

  function request(direction) {
    if (!requests.has(direction)) {
      requests.set(direction,load(direction).finally(() => requests.delete(direction)));
    }
    return requests.get(direction);
  }

  return raw => {
    const {direction,query} = normalizeCourseCatalogueBrowse(raw);
    if (!query) return null;
    if (direction !== 'all') return loaded.has(direction) ? null : request(direction);
    const missing = [...chaptersByDirection.keys()].filter(id => !loaded.has(id));
    return missing.length ? Promise.all(missing.map(request)) : null;
  };
}
