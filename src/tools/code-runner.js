import { frameMain, workerMain } from './code-runner-realm.js';

const deadlineMs = 3000;
const launchDeadlineMs = 5500;
const runtimeFetchDeadlineMs = 10000;
const limits = { source: 20000, input: 24000, result: 32000, log: 4800, error: 1600 };
const messages = {
  compile: '请检查代码语法。',
  input: '请选择运行语言，并检查程序与输入是否符合本题格式。',
  unavailable: '当前浏览器未能启动练习运行环境，请重试。',
  timeout: '运行超时。请检查循环的结束条件或缩小计算范围。',
  cancelled: '本次运行已停止。',
  runtime: '程序运行出错。',
};
const runtimeRoot = new URL('../../assets/code-runner/', import.meta.url);
const sandboxPolicy = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; " +
  "worker-src blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
const sandboxPage = '<!doctype html><html><head><meta charset="utf-8">' +
  '<meta http-equiv="Content-Security-Policy" content="' + sandboxPolicy + '">' +
  '</head><body><script>(' + frameMain.toString() + ')()</script></body></html>';
const workerSource = '(' + workerMain.toString() + ')()';
let cachedPython;

const failure = (kind, detail, log = []) => ({ ok: false, kind, error: detail || messages[kind], log });

function loadPython() {
  if (!cachedPython) {
    const signal = AbortSignal.timeout(runtimeFetchDeadlineMs);
    const fetchOptions = { signal, credentials: 'omit' };
    const file = async (name, reader) => {
      const response = await fetch(new URL(name, runtimeRoot), fetchOptions);
      if (!response.ok) throw new Error('Python 运行资源加载失败。');
      return response[reader]();
    };
    cachedPython = Promise.all([file('micropython.mjs', 'text'), file('micropython.wasm', 'arrayBuffer')])
      .then(([module, wasm]) => ({ module, wasm }));
    cachedPython.catch(() => { cachedPython = null; });
  }
  return cachedPython;
}

function normalizeResponse(data) {
  if (!data || typeof data !== 'object') return failure('unavailable');
  const log = Array.isArray(data.log) ? data.log.filter((entry) => typeof entry === 'string') : [];
  if (data.ok === true && typeof data.valueJson === 'string' && data.valueJson.length <= limits.result) {
    try {
      return { ok: true, value: JSON.parse(data.valueJson), log };
    } catch {
      return failure('runtime', '返回结果不是有效的 JSON 值。', log);
    }
  }
  const kind = Object.hasOwn(messages, data.kind) ? data.kind : 'unavailable';
  const result = failure(kind, typeof data.error === 'string' ? data.error.slice(0, limits.error) : '', log);
  if (Number.isSafeInteger(data.line) && data.line>0 && data.line<=limits.source) result.line=data.line;
  return result;
}

function runInFrame(payload, signal) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.referrerPolicy = 'no-referrer';
  frame.hidden = true;
  frame.title = '编程练习运行环境';
  frame.srcdoc = sandboxPage;
  const channel = new MessageChannel();

  return new Promise((resolve) => {
    let started = false;
    let done = false;
    let cancelTimer;
    const watchdog = setTimeout(() => finish(failure(started ? 'timeout' : 'unavailable')), launchDeadlineMs);
    function finish(result) {
      if (done) return;
      done = true;
      clearTimeout(watchdog);
      clearTimeout(cancelTimer);
      signal?.removeEventListener('abort', stop);
      channel.port1.close();
      if (!started) channel.port2.close();
      frame.remove();
      resolve(result);
    }
    function stop() {
      if (started) {
        channel.port1.postMessage('cancel');
        cancelTimer = setTimeout(() => finish(failure('cancelled')), 100);
      } else {
        finish(failure('cancelled'));
      }
    }
    if (signal?.aborted) {
      stop();
      return;
    }
    signal?.addEventListener('abort', stop, { once: true });
    channel.port1.onmessage = ({ data }) => finish(signal?.aborted ? failure('cancelled') : normalizeResponse(data));
    frame.addEventListener('load', () => {
      if (done) return;
      try {
        frame.contentWindow.postMessage({ type: 'code-runner:start', workerSource, payload, deadline: deadlineMs },
          '*', [channel.port2]);
        started = true;
      } catch {
        finish(failure('unavailable'));
      }
    }, { once: true });
    document.body.append(frame);
  });
}

function whenActive(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.resolve(undefined);
  return new Promise((resolve, reject) => {
    function abort() {
      resolve(undefined);
    }
    signal.addEventListener('abort', abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

/**
 * Executes a learner's solve(input) function in a disposable browser environment.
 * Input and return values use JSON. Local runs time out after three seconds.
 */
export async function runLearnerCode(request, { signal } = {}) {
  if (signal?.aborted) return failure('cancelled');
  const { language, source, input } = request ?? {};
  if (!['javascript', 'python'].includes(language) || typeof source !== 'string' ||
    source.trim() === '' || source.length > limits.source) return failure('input');

  let inputJson;
  try {
    inputJson = JSON.stringify(input);
  } catch {
    return failure('input');
  }
  if (typeof inputJson !== 'string' || inputJson.length > limits.input) return failure('input');
  if (typeof document === 'undefined' || !document.body || typeof MessageChannel !== 'function') return failure('unavailable');

  try {
    const python = language === 'python' ? await whenActive(loadPython(), signal) : null;
    if (signal?.aborted) return failure('cancelled');
    return await runInFrame({ language, source, inputJson, python, limits }, signal);
  } catch {
    return failure(signal?.aborted ? 'cancelled' : 'unavailable');
  }
}
