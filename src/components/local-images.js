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

// Batches can fail together while the browser still reports a connection.
// Give visible assets one later attempt, shared by URL and capped at two
// downloads. Leave a stalled original intact until its replacement loads.
function lateRecovery(doc, retry) {
  const win = doc.defaultView;
  if (!win.IntersectionObserver || !win.Image) return () => {};
  const waiting = new Map();
  const active = new Map();
  const observer = new win.IntersectionObserver(entries => {
    for (const entry of entries) {
      const item = waiting.get(entry.target);
      if (item) item.visible = entry.isIntersecting;
    }
    drain();
  });

  function remove(img, item) {
    waiting.delete(img);
    observer.unobserve(img);
    win.clearTimeout(item.timer);
  }

  function start(url, targets) {
    const probe = new win.Image();
    active.set(url, targets);
    function finish(loaded) {
      if (active.get(url) !== targets) return;
      win.clearTimeout(deadline);
      active.delete(url);
      probe.onload = probe.onerror = null;
      if (loaded) {
        for (const [img, original] of targets) retry(img, original, '2');
      } else {
        probe.removeAttribute('src');
      }
      drain();
    }
    const deadline = win.setTimeout(() => finish(false), 30000);
    probe.onload = () => finish(true);
    probe.onerror = () => finish(false);
    probe.src = url;
  }

  function drain() {
    for (const [img, item] of waiting) {
      if (!img.isConnected || img.naturalWidth || selectedUrl(img, doc.baseURI) !== item.original) {
        remove(img, item);
        continue;
      }
      if (!item.ready || !item.visible || doc.hidden || !win.navigator.onLine || win.navigator.connection?.saveData) continue;
      const next = new URL(item.original);
      next.searchParams.set('image-retry', '2');
      const targets = active.get(next.href);
      if (!targets && active.size >= 2) continue;
      remove(img, item);
      if (targets) targets.set(img, item.original);
      else start(next.href, new Map([[img, item.original]]));
    }
  }

  const main = doc.getElementById?.('main');
  if (main && win.MutationObserver) {
    // A removed off-screen image may never report another intersection.
    new win.MutationObserver(() => { if (waiting.size) drain(); }).observe(main, {childList:true});
  }
  doc.addEventListener('visibilitychange', drain);
  win.addEventListener('online', () => {
    for (const item of waiting.values()) item.ready = true;
    drain();
  });
  return (img, original) => {
    if (!img.isConnected || win.navigator.connection?.saveData) return;
    const previous = waiting.get(img);
    if (previous?.original === original) return;
    if (previous) remove(img, previous);
    const item = { original, ready:false, visible:false };
    waiting.set(img, item);
    observer.observe(img);
    item.timer = win.setTimeout(() => {
      item.ready = true;
      drain();
    }, 12000);
  };
}

// Check only the first screen of a new view. A connection can hang without firing
// an error. Keep the original request alive until its replacement actually loads.
function watchSlowPictures(doc, base, retry, later) {
  const win = doc.defaultView;
  const main = doc.getElementById?.('main');
  if (!main || !win.MutationObserver || !win.Image) return;
  const tried = new WeakMap();
  let timer;
  function inspect() {
    if (doc.hidden || !win.navigator.onLine || win.navigator.connection?.saveData) return;
    const probes = new Map();
    let remaining = false;
    for (const img of main.querySelectorAll('img[src]')) {
      if (img.complete || img.naturalWidth || img.srcset) continue;
      const original = selectedUrl(img, doc.baseURI);
      if (tried.get(img) === original || !original.startsWith(base.href) || new URL(original).searchParams.has('image-retry')) continue;
      const rect = img.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= win.innerHeight) continue;
      if (!probes.has(original) && probes.size === 2) {
        remaining = true;
        continue;
      }
      if (!probes.has(original)) probes.set(original, []);
      probes.get(original).push(img);
      tried.set(img, original);
    }
    for (const [original, images] of probes) {
      const next = new URL(original);
      next.searchParams.set('image-retry', '1');
      const probe = new win.Image();
      probe.onload = () => images.forEach(img => retry(img, original));
      for (const img of images) later(img, original);
      probe.src = next.href;
    }
    if (remaining) schedule();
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
  const retry = (img, original, attempt = '1') => {
    if (!img.isConnected || img.naturalWidth || selectedUrl(img, doc.baseURI) !== original) return;
    const next = new URL(original);
    next.searchParams.set('image-retry', attempt);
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
  const later = lateRecovery(doc, retry);
  watchSlowPictures(doc, base, retry, later);
  doc.addEventListener('error', event => {
    const img = event.target;
    const original = selectedUrl(img, doc.baseURI);
    if (!original.startsWith(base.href)) return;
    const attempt = new URL(original).searchParams.get('image-retry');
    if (attempt !== null) {
      if (attempt !== '1') return;
      // An unavailable mobile illustration can still use the desktop composition.
      const picture = img.tagName === 'IMG' && img.closest('picture');
      if (picture && img.src !== original) {
        for (const source of picture.querySelectorAll('source[srcset]')) {
          if (new URL(source.srcset, doc.baseURI).href === original) source.removeAttribute('srcset');
        }
      } else later(img, original);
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
