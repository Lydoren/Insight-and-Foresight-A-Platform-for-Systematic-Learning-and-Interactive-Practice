const workerUrl = new URL('./sql-workbench-worker.js', import.meta.url);
const timeoutMs = 10000;
const actions = new Set(['query', 'check', 'plan']);
const failure = error => ({ ok: false, error });

export function createSqlWorkbenchRunner() {
  let worker = null;
  let pending = null;
  let disposed = false;
  let requestId = 0;

  function finish(result) {
    if (!pending) return;
    const { resolve, timer } = pending;
    pending = null;
    clearTimeout(timer);
    resolve(result);
  }

  function terminate(result) {
    worker?.terminate();
    worker = null;
    finish(result);
  }

  function launch() {
    const instance = new Worker(workerUrl, { type: 'module' });
    instance.onmessage = ({ data }) => {
      if (instance !== worker || !pending || data?.id !== pending.id) return;
      finish(data.result);
    };
    instance.onerror = event => {
      if (instance !== worker) return;
      event.preventDefault();
      terminate(failure('SQLite 工作线程无法启动，请检查网页资源后重试。'));
    };
    instance.onmessageerror = () => {
      if (instance !== worker) return;
      terminate(failure('SQLite 结果无法读取，请重试。'));
    };
    return instance;
  }

  function stop() {
    if (pending) terminate(failure('本次 SQL 已停止。'));
  }

  function run(input = {}) {
    const { sql, taskId, action = 'query', indexed = false } = input ?? {};
    if (disposed) return Promise.resolve(failure('SQL 工作台已关闭。'));
    if (typeof sql !== 'string' || !sql.trim() || sql.length > 8000 || !actions.has(action)) {
      return Promise.resolve(failure('请输入一条 SQL 查询，长度最多 8000 个字符。'));
    }
    stop();
    return new Promise(resolve => {
      const id = ++requestId;
      const timer = setTimeout(() => terminate(failure('SQLite 运行超时，请缩小查询范围后重试。')), timeoutMs);
      pending = { id, resolve, timer };
      try {
        worker ??= launch();
        worker.postMessage({ id, request: { sql, taskId, action, indexed: indexed === true } });
      } catch {
        terminate(failure('当前浏览器无法启动 SQLite 工作线程。'));
      }
    });
  }

  function dispose() {
    disposed = true;
    terminate(failure('SQL 工作台已关闭。'));
  }

  return { run, stop, dispose };
}
