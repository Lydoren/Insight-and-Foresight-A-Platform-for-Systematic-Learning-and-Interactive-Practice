import { atlasShareHref } from '../tools/graph-atlas.js';
import { prerequisiteFocusHref } from '../tools/prerequisite-network.js';

// Keep the route used for highlighting independent of the deep link for this concept.
export function syncGraphRail(root, id, subject) {
  const rail = root.ownerDocument?.querySelector('#site-section-rail[data-section="map"]');
  if (!rail) return;
  for (const link of rail.querySelectorAll('[data-map-route]')) {
    const route = link.dataset.mapRoute;
    if (route === '#/map/network/focus') link.href = prerequisiteFocusHref(id);
    if (/^#\/map\/(route|matrix|tree|neighborhood|panorama)$/.test(route)) {
      link.href = subject && subject !== 'all' ? route + '/' + encodeURIComponent(subject) : route;
    }
    if (route === '#/map/network') link.href = id ? atlasShareHref(id) : route;
  }
}
