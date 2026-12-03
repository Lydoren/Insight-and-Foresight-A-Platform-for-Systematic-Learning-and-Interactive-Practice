export function mountSiteLight(doc) {
  const { body, documentElement, defaultView: viewport } = doc;
  const mouse = viewport.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const reduced = viewport.matchMedia('(prefers-reduced-motion: reduce)');
  const forced = viewport.matchMedia('(forced-colors: active)');
  const layer = doc.createElement('div');
  layer.className = 'site-light';
  layer.setAttribute('aria-hidden', 'true');
  body.prepend(layer);

  const controller = new AbortController();
  const { signal } = controller;
  const passive = { passive: true, signal };
  let frame = null;
  let x = 0;
  let y = 0;

  const canShow = () => mouse.matches && !reduced.matches && !forced.matches
    && !doc.hidden && !body.classList.contains('reduce-motion');

  function clear() {
    if (frame !== null) viewport.cancelAnimationFrame(frame);
    frame = null;
    layer.removeAttribute('data-site-light-active');
  }

  function draw() {
    frame = null;
    if (!canShow()) {
      clear();
      return;
    }
    layer.style.setProperty('--site-light-x', x + 'px');
    layer.style.setProperty('--site-light-y', y + 'px');
    layer.toggleAttribute('data-site-light-active', true);
  }

  function respectPreferences() {
    if (!canShow()) clear();
  }

  doc.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !canShow()) {
      clear();
      return;
    }
    x = event.clientX;
    y = event.clientY;
    if (frame === null) frame = viewport.requestAnimationFrame(draw);
  }, { ...passive, capture: true });
  doc.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') clear();
  }, { ...passive, capture: true });
  doc.addEventListener('pointercancel', clear, passive);
  documentElement.addEventListener('pointerleave', clear, passive);
  doc.addEventListener('visibilitychange', clear, { signal });
  viewport.addEventListener('blur', clear, { signal });
  viewport.addEventListener('hashchange', clear, { signal });
  for (const media of [mouse, reduced, forced]) media.addEventListener('change', respectPreferences, { signal });
  const settings = new viewport.MutationObserver(respectPreferences);
  settings.observe(body, { attributes: true, attributeFilter: ['class'] });

  return () => {
    controller.abort();
    settings.disconnect();
    clear();
    layer.remove();
  };
}
