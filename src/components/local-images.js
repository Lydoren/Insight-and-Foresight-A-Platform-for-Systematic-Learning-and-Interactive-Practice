// Reuse one retry URL across icons on the page, so the browser can coalesce requests.
// All responsive sources in this site contain one local image per media query.
export function watchLocalImages(doc) {
  const base = new URL('assets/', doc.baseURI);
  const pending = new Map();
  const win = doc.defaultView;
  const retry = (img, original) => {
    if (!img.isConnected || img.naturalWidth || (img.currentSrc || img.src) !== original) return;
    const next = new URL(original);
    next.searchParams.set('image-retry', '1');
    const picture = img.closest('picture');
    const source = picture && [...picture.querySelectorAll('source[srcset]')].find(item =>
      new URL(item.srcset, doc.baseURI).href === original);
    if (source) source.srcset = next.href;
    else if (img.src === original && !img.srcset) img.src = next.href;
  };
  doc.addEventListener('error', event => {
    const img = event.target;
    if (img.tagName !== 'IMG') return;
    const original = img.currentSrc || img.src;
    if (!original.startsWith(base.href)) return;
    if (new URL(original).searchParams.has('image-retry')) {
      // An unavailable mobile illustration can still use the desktop composition.
      const picture = img.closest('picture');
      if (picture && img.src !== original) {
        for (const source of picture.querySelectorAll('source[srcset]')) {
          if (new URL(source.srcset, doc.baseURI).href === original) source.removeAttribute('srcset');
        }
      }
      return;
    }
    win.setTimeout(() => {
      if (!img.isConnected) return;
      if (win.navigator.onLine) retry(img, original);
      else {
        for (const previous of pending.keys()) if (!previous.isConnected) pending.delete(previous);
        pending.set(img, original);
      }
    }, 350);
  }, true);
  win.addEventListener('online', () => {
    pending.forEach((url, img) => retry(img, url));
    pending.clear();
  });
}
