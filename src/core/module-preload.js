// This small loader is inlined in index.html, so a stalled shell can recover
// without waiting for any external bootstrap code. Only the winning URL is
// imported: evaluating both scripts would register listeners and reset input.
export function installModuleLoader(win, importModule = href => import(href)) {
  const { document, navigator } = win;
  const boot = document.getElementById('site-boot');
  const jobs = new Map();
  const supported = boot.relList.supports?.('modulepreload');
  const delayed = new Set();

  function stage(url, link = document.createElement('link')) {
    return new Promise(resolve => {
      function finish(event) {
        link.onload = link.onerror = null;
        if (link !== boot) link.remove();
        resolve(event.type === 'load' ? url.href : null);
      }
      link.onload = link.onerror = finish;
      link.href = url.href;
      link.rel = 'modulepreload';
      if (link !== boot) document.head.append(link);
    });
  }

  // Only show a recovery message while loading the current view. A page may
  // have changed since an earlier preload started.
  function notify(text) {
    const label = document.getElementById('site-opening-label') ?? document.querySelector('.site-load-status');
    if (label && !label.querySelector('button')) label.textContent = text;
  }

  function standby(job) {
    if (!job.due || job.settled || job.retrying) return;
    if (!job.current() || document.hidden || !navigator.onLine) {
      if (job.current() && !navigator.onLine) notify('网络已断开，连接恢复后继续加载。');
      delayed.add(job);
      return;
    }
    if (!job.failed && navigator.connection?.saveData) return;
    delayed.delete(job);
    job.retrying = true;
    notify('连接较慢，正在重试…');
    stage(job.alternate).then(href => {
      job.backupFailed = !href;
      if (href || job.failed) job.finish(href);
    });
  }

  function resume() {
    for (const job of delayed) standby(job);
  }
  win.addEventListener('online', resume);
  document.addEventListener('visibilitychange', resume);

  function prepare(address, link) {
    const url = new URL(address, document.baseURI);
    if (jobs.has(url.href)) return jobs.get(url.href);
    const alternate = new URL(url);
    alternate.searchParams.set('retry', '1');
    const job = { url, alternate, started: win.performance.now() };
    jobs.set(url.href, job);
    if (supported) job.first = stage(url, link);
    return job;
  }

  // Preserve a still-pending primary if the standby fails first. A successful
  // standby may render immediately, without waiting for the original to end.
  function choose(job) {
    return new Promise(resolve => {
      const timer = win.setTimeout(() => {
        job.due = true;
        standby(job);
      }, Math.max(0, 7000 - (win.performance.now() - job.started)));
      job.finish = href => {
        if (job.settled) return;
        job.settled = true;
        delayed.delete(job);
        win.clearTimeout(timer);
        resolve(href);
      };
      job.first.then(href => {
        if (href || job.backupFailed) return job.finish(href);
        job.failed = job.due = true;
        standby(job);
      });
    });
  }

  boot.prepareModule = address => { prepare(address); };
  boot.loadModule = (address, current = () => true) => {
    const job = prepare(address);
    job.current = current;
    if (!supported) {
      return job.promise ??= importModule(job.url.href).catch(() => importModule(job.alternate.href));
    }
    if (!job.promise) {
      job.promise = choose(job).then(href => {
        if (!href) throw new Error('页面资源载入失败');
        return importModule(href);
      });
    } else standby(job);
    return job.promise;
  };
  prepare(boot.href, boot);
}

if (typeof window !== 'undefined') installModuleLoader(window);
