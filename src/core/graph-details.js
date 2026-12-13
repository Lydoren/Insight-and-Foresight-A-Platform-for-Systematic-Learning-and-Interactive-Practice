// A null definition is an explicit marker in the published graph. The source
// application contains complete nodes and never requests this module's data.
export function graphDetailsLoader(nodes, courses) {
  const missing = nodes.filter(node => node.description === null);
  if (!missing.length) return () => null;
  const byId = new Map(courses.map(course => [course.id, course]));
  const owners = missing.map(node => byId.get(node.courseId).chapters.find(ch => ch.id === node.chapterId));
  let attempt = 0;

  function install(rows) {
    if (!missing.length) return;
    // Check the complete package before mutating any object. In particular, an
    // old edge cache must not attach a different chapter's example to a node.
    if (!Array.isArray(rows) || rows.length !== missing.length || !missing.every((node, i) => {
      const row = rows[i];
      return owners[i] && Array.isArray(row) && row[0] === node.id && typeof row[1] === 'string'
        && (row.length === 2 || (row.length === 3 && typeof row[2] === 'string'));
    })) throw new Error('知识点详解与当前图谱版本不一致');
    for (const [i, [, description, example]] of rows.entries()) {
      missing[i].description = description;
      if (example !== undefined) owners[i].example = example;
    }
    missing.length = owners.length = 0;
  }

  return function prepareDetails() {
    if (!missing.length) return null;
    const boot = document.getElementById('site-boot');
    const url = new URL('graph-details.js', boot.href);
    url.search = new URL(boot.href).search;
    const request = attempt;
    if (request) url.searchParams.set('reload', String(request));
    const hash = location.hash;
    // The shared loader coalesces requests and updates its navigation guard
    // when the user returns to the same module before it has finished.
    const pending = boot.loadModule?.(url, () => location.hash === hash) ?? import(url.href);
    return pending.then(module => install(module.default)).catch(error => {
      if (request === attempt) attempt++;
      throw error;
    });
  };
}

// Wait only for actions that need the text. Even after an interrupted download
// the route and its course controls remain usable. Never replay a stale action.
export function graphDetailGate(root, signal, prepareDetails) {
  let notice;
  function cancelPending() {
    notice?.remove();
    notice = null;
  }

  function defer(needsText, resume) {
    cancelPending();
    const pending = needsText && prepareDetails?.();
    if (!pending) return false;
    const hash = location.hash;
    const message = notice = document.createElement('div');
    message.className = 'site-load-status';
    message.setAttribute('role', 'status');
    message.textContent = '正在加载知识点详解…';
    root.append(message);
    const active = () => !signal.aborted && notice === message && hash === location.hash;
    pending.then(() => {
      if (!active()) return;
      cancelPending();
      resume();
    }, () => {
      if (!active()) return;
      message.textContent = '详解加载失败，仍可浏览图谱。';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = '重试';
      retry.addEventListener('click', () => { if (active()) resume(); }, {once:true});
      message.append(retry);
    });
    return true;
  }
  signal.addEventListener('abort', cancelPending, {once:true});
  return { defer, cancelPending };
}
