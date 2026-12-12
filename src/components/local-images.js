const svgNamespace = 'http://www.w3.org/2000/svg';
const xlink = 'http://www.w3.org/1999/xlink';

function selectedUrl(img, baseURI) {
  if (img.tagName === 'IMG') {
    if (img.currentSrc) return img.currentSrc;
    const picture = img.closest('picture');
    if (picture && !img.complete && img.ownerDocument) {
      const source = [...picture.querySelectorAll('source[srcset]')].find(item =>
        !item.media || img.ownerDocument.defaultView.matchMedia(item.media).matches);
      if (source) return new URL(source.srcset, baseURI).href;
    }
    return img.src;
  }
  if (img.namespaceURI !== svgNamespace || img.localName !== 'image') return '';
  const href = img.getAttribute('href') ?? img.getAttributeNS(xlink, 'href');
  if (!href) return '';
  try { return new URL(href, img.baseURI || baseURI).href; }
  catch { return ''; }
}


// Check only the first screen of a new view. A connection can hang without firing
// an error. Keep the original request alive until its replacement actually loads.
function watchSlowPictures(doc, base, retry) {
  const win = doc.defaultView;
  const main = doc.getElementById?.('main');
  if (!main || !win.MutationObserver || !win.Image) return;
  const tried = new WeakSet();
  let timer;
  function inspect() {
    if (doc.hidden || !win.navigator.onLine || win.navigator.connection?.saveData) return;
    const probes = new Set();
    for (const img of main.querySelectorAll('img[src]')) {
      if (img.complete || img.naturalWidth || img.srcset || tried.has(img)) continue;
      const original = selectedUrl(img, doc.baseURI);
      if (!original.startsWith(base.href) || new URL(original).searchParams.has('image-retry')) continue;
      const rect = img.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= win.innerHeight) continue;
      if (probes.has(original)) continue;
      probes.add(original);
      tried.add(img);
      const next = new URL(original);
      next.searchParams.set('image-retry', '1');
      const probe = new win.Image();
      probe.onload = () => retry(img, original);
      probe.src = next.href;
      if (probes.size === 2) break;
    }
  }
  function schedule() {
    win.clearTimeout(timer);
    timer = win.setTimeout(inspect, 6500);
  }
  new win.MutationObserver(schedule).observe(main, {childList:true});
  doc.addEventListener('visibilitychange', () => { if (!doc.hidden) schedule(); });
  win.addEventListener('online', schedule);
  schedule();
}

// Reuse one retry URL across icons on the page, so the browser can coalesce requests.
// All responsive sources in this site contain one local image per media query.
export function watchLocalImages(doc) {
  const base = new URL('assets/', doc.baseURI);
  const pending = new Map();
  const win = doc.defaultView;
  const retry = (img, original) => {
    if (!img.isConnected || img.naturalWidth || selectedUrl(img, doc.baseURI) !== original) return;
    const next = new URL(original);
    next.searchParams.set('image-retry', '1');
    if (img.namespaceURI === svgNamespace) {
      if (img.getAttribute('href') !== null) img.setAttribute('href', next.href);
      else img.setAttributeNS(xlink, 'xlink:href', next.href);
      return;
    }
    const picture = img.closest('picture');
    const source = picture && [...picture.querySelectorAll('source[srcset]')].find(item =>
      new URL(item.srcset, doc.baseURI).href === original);
    if (source) source.srcset = next.href;
    else if (img.src === original && !img.srcset) img.src = next.href;
  };
  watchSlowPictures(doc, base, retry);
  doc.addEventListener('error', event => {
    const img = event.target;
    const original = selectedUrl(img, doc.baseURI);
    if (!original.startsWith(base.href)) return;
    if (new URL(original).searchParams.has('image-retry')) {
      if (img.tagName !== 'IMG') return;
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
