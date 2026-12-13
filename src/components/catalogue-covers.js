import { courseArt, prepareCourseArt } from './course-art.js';

// Each strip contains equal square tiles ordered from left to right. Keep the
// opening cards together so they share a single request on the first screen.
const strips = {
  'course-tiles-foundation.webp': ['cs-computer-use','math-basics','cs-programming','cs-program-design','math-proof','math-discrete'],
  'course-tiles-math.webp': ['math-geometry','math-linear','math-spectral','math-calculus','math-multivariable','math-probability','math-random-variables'],
  'course-tiles-core.webp': ['cs-algorithms','cs-sequences','cs-trees','cs-graphs','cs-architecture','cs-systems'],
  'course-tiles-core-2.webp': ['cs-memory','cs-os','cs-data','cs-database','physics-circuits'],
  'course-tiles-build.webp': ['cs-web','cs-hci','cs-engineering','cs-embedded','physics-measurement'],
  'course-tiles-research.webp': ['cs-concurrent','cs-compilers','cs-computability','cs-complexity','cs-graphics','math-real-analysis','math-optimization'],
  'course-tiles-research-2.webp': ['data-quality','data-exploration','data-pipeline','data-features','cs-ai-foundations','data-inference','data-statistical-models'],
  'course-tiles-research-3.webp': ['data-logistic','data-model-training','data-dimension','data-neural','data-evaluation','data-model-explanation'],
};
export const catalogueTiles = new Map(Object.entries(strips).flatMap(([file, ids]) =>
  ids.map((id, index) => [id, { file, position:100 * index / (ids.length - 1) }])
));

export function observeCatalogueCovers(cards, signal) {
  const Observer = cards.ownerDocument.defaultView.IntersectionObserver;
  const observer = Observer && new Observer(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      show(target);
    }
  }, { rootMargin:'180px 0px' });
  signal.addEventListener('abort', () => observer?.disconnect(), { once:true });

  function show(cover) {
    const active = () => !signal.aborted && cards.contains(cover);
    if (!active()) return;
    const id = cover.dataset.ccArt;
    const tile = catalogueTiles.get(id);
    if (tile) {
      const image = cover.ownerDocument.createElement('img');
      image.className = 'cc-course-tile';
      image.alt = '';
      image.decoding = 'async';
      image.style.objectPosition = tile.position + '% center';
      // Keep the direction icon visible during decoding and automatic retries.
      image.addEventListener('load', () => {
        cover.querySelector('.illustrated-icon')?.remove();
        image.classList.add('is-ready');
      }, { once:true });
      cover.append(image);
      image.src = 'assets/' + tile.file;
      return;
    }
    const render = () => {
      if (!active()) return;
      const fallback = cover.innerHTML;
      const art = courseArt(id, { fallback });
      if (art !== fallback) cover.innerHTML = art;
    };
    const pending = prepareCourseArt();
    if (pending) pending.then(render, () => {}); // The direction icon remains usable offline.
    else render();
  }

  return () => {
    observer?.disconnect();
    for (const cover of cards.querySelectorAll('[data-cc-art]')) {
      if (observer) observer.observe(cover);
      else show(cover);
    }
  };
}
