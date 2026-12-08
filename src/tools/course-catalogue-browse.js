const all = { id:'all', label:'全部课程', icon:'course' };

export const directionDesign = [
  { id:'foundation', label:'基础起步', icon:'home' },
  { id:'math', label:'数学支撑', icon:'data' },
  { id:'core', label:'计算机主干', icon:'systems' },
  { id:'build', label:'应用开发', icon:'code' },
  { id:'research', label:'进阶与科研', icon:'research' },
];

export const catalogueDirections = [all,...directionDesign];
export const courseCatalogueQueryLimit = 100;
const catalogueHref = '#/computer/catalogue';
const directionById = new Map(catalogueDirections.map(direction => [direction.id,direction]));

export function normalizeCatalogueSearch(value) {
  return String(value).normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/[‐‑–—−]/gu,'-');
}

export function catalogueDirection(value) {
  return directionById.get(value) ?? all;
}

export function normalizeCourseCatalogueBrowse(raw = {}) {
  const {direction,query,page} = raw ?? {};
  const cleaned = typeof query === 'string' ? query.replace(/[\u0000-\u001f\u007f\uD800-\uDFFF]/gu,' ').trim() : '';
  return {
    direction:catalogueDirection(direction).id,
    query:cleaned.slice(0,courseCatalogueQueryLimit).replace(/[\uD800-\uDBFF]$/u,'').trimEnd(),
    page:Number.isSafeInteger(page) && page >= 0 && page < Number.MAX_SAFE_INTEGER ? page : 0,
  };
}

export function courseCatalogueHref(raw = {}) {
  const {direction,query,page} = normalizeCourseCatalogueBrowse(raw);
  if (direction === 'all' && !query && page === 0) return catalogueHref;
  return catalogueHref + '/' + direction + (query ? '/q/' + encodeURIComponent(query) : '')
    + (page ? '/page/' + (page+1) : '');
}

export function readCourseCatalogue(segments = []) {
  if (!Array.isArray(segments)) return normalizeCourseCatalogueBrowse();
  const firstIsOption = segments[0] === 'q' || segments[0] === 'page';
  const raw = { direction:firstIsOption ? 'all' : segments[0] };
  const options = firstIsOption ? segments : segments.slice(1);
  const seen = new Set();
  for (let index=0;index<options.length;index+=2) {
    const key = options[index];
    const value = options[index+1];
    if (seen.has(key) || typeof value !== 'string' || value.includes('/')) return normalizeCourseCatalogueBrowse();
    seen.add(key);
    if (key === 'q') {
      if (value.length > courseCatalogueQueryLimit*12) continue;
      try { raw.query = decodeURIComponent(value); } catch { raw.query = ''; }
    } else if (key === 'page') {
      if (/^[1-9]\d*$/u.test(value)) {
        const number = Number(value);
        if (Number.isSafeInteger(number)) raw.page = number-1;
      }
    } else return normalizeCourseCatalogueBrowse();
  }
  return normalizeCourseCatalogueBrowse(raw);
}
