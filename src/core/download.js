export function downloadText(filename, text, mime = 'text/plain') {
  const document = globalThis.document;
  const URL = globalThis.URL;
  if (!document?.body || typeof document.createElement !== 'function'
    || typeof globalThis.Blob !== 'function'
    || typeof URL?.createObjectURL !== 'function'
    || typeof URL?.revokeObjectURL !== 'function') return false;

  let objectURL;
  let anchor;
  try {
    const safeName = String(filename || 'download.txt')
      .replace(/[<>:"/\\|?*\u0000-\u001f]/gu, '_');
    const type = typeof mime === 'string' && mime ? mime : 'text/plain';
    objectURL = URL.createObjectURL(new Blob([String(text)], { type }));
    anchor = document.createElement('a');
    anchor.href = objectURL;
    anchor.download = safeName;
    anchor.hidden = true;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    const revoke = URL.revokeObjectURL.bind(URL);
    const timer = globalThis.setTimeout(() => revoke(objectURL), 1000);
    timer?.unref?.();
    return true;
  } catch {
    anchor?.remove?.();
    if (objectURL) URL.revokeObjectURL(objectURL);
    return false;
  }
}
