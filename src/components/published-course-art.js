const artKey = Symbol.for('shiji.published-course-art');
const artwork = globalThis[artKey] ??= { data:null, request:null, clip:0 };

export function prepareCourseArt() {
  if (artwork.data) return null;
  artwork.request ??= fetch(new URL('../../assets/site-runtime/graph-route-art.json', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('Could not load course art');
      return response.json();
    }).then(data => {
      if (!Array.isArray(data?.templates) || !data.courses) throw new Error('Invalid course art');
      artwork.data = data;
    }).finally(() => { artwork.request = null; });
  return artwork.request;
}

export function courseArt(id, { fallback } = {}) {
  const template = artwork.data?.templates[artwork.data.courses[id]];
  if (!template || (fallback && template.startsWith('<span class="cv-course-art-fallback">'))) return fallback ?? '';
  return template.replaceAll('%%clip%%', 'published-course-art-'+(++artwork.clip));
}
