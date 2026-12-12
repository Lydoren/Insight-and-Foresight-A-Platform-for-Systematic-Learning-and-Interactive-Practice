// The boot build provides the five small pictures needed to navigate. Keep one URL per picture
// even when the same tile is used in both wide and compact navigation.
// The same document can switch from the fast entry to app.js without reloading boot.js.
const key = Symbol.for('zhiwei:shell-art');
const { artwork, sources } = globalThis[key] ??= {
  artwork: typeof SHIJI_SHELL_ART === 'undefined' ? {} : SHIJI_SHELL_ART,
  sources: new Map(),
};

export function shellArt(name) {
  if (!Object.hasOwn(artwork, name)) return 'assets/' + name;
  if (!sources.has(name)) {
    const bytes = Uint8Array.from(atob(artwork[name]), character => character.charCodeAt(0));
    sources.set(name, URL.createObjectURL(new Blob([bytes], {type:'image/webp'})));
  }
  return sources.get(name);
}
