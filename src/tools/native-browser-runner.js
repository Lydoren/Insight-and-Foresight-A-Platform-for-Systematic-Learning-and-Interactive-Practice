import { encodeNativeCaseInput, nativeCaseFormat, nativeFilesFor, validNativeJson } from '../../assets/native-coding/native-case.mjs';
import { sourceLimit } from './coding-workspace.js';
import { nativeBrowserFrame } from './native-browser-realm.js';

const clangAssets = [
  'bundle.js', 'wasi-host.mjs', 'llvm.core.wasm.gz', 'llvm.core2.wasm',
  'llvm.core3.wasm', 'llvm.core4.wasm', 'llvm-resources.c.tar.gz',
];
const javaAssets = ['compiler.wasm-runtime.js', 'compiler.wasm', 'compile-classlib-teavm.bin', 'runtime-classlib-teavm.bin'];
const compilers = {
  java: { directory: 'java-browser', assets: javaAssets },
  c: { directory: 'clang-browser', assets: clangAssets },
  cpp: { directory: 'clang-browser', assets: [...clangAssets, 'llvm-resources.cpp.tar.gz'] },
};
const failureKinds = new Set(['compile', 'runtime', 'input', 'unavailable', 'timeout', 'cancelled']);
const failure = (kind, error) => ({ ok: false, kind, error, log: [] });
const fetchDeadline = 90000;
const compileDeadline = 45000;
const caseDeadline = 4000;
const sandboxPolicy = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; "
  + "worker-src blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
const sandboxPage = '<!doctype html><html><head><meta charset="utf-8">'
  + '<meta http-equiv="Content-Security-Policy" content="' + sandboxPolicy + '">'
  + '</head><body><script>(' + nativeBrowserFrame.toString() + ')()</script></body></html>';
const assetRoot = new URL('../../assets/', import.meta.url);
const assetCache = new Map();

export function hasBrowserCompiler(language) {
  return typeof language === 'string' && Object.hasOwn(compilers, language);
}

async function readAsset(path, asText, signal) {
  if (assetCache.has(path)) return assetCache.get(path);
  const response = await fetch(new URL(path, assetRoot), { signal, credentials: 'omit', redirect: 'error' });
  if (!response.ok) throw new Error('编译器资源加载失败。请重试，或下载练习包。');
  const value = await response[asText ? 'text' : 'arrayBuffer']();
  if (!(asText ? value.length : value.byteLength)) throw new Error('编译器资源为空。请重试。');
  assetCache.set(path,value);
  return value;
}

async function prepareCompiler(language, { adapterAsset, header }, signal, onStage) {
  const { directory, assets: files } = compilers[language];
  const packageFiles = [
    ...files.map(name => ({name, path:directory+'/'+name, text:false})),
    {name:'workerSource', path:directory+'/worker.js', text:true},
    {name:'adapter', path:'native-coding/'+adapterAsset, text:true},
    ...(header ? [{name:header, path:'native-coding/'+header, text:false}] : []),
  ];
  const pending = new AbortController();
  const timed = AbortSignal.timeout(fetchDeadline);
  const fetchSignal = AbortSignal.any([pending.signal, timed, ...(signal ? [signal] : [])]);
  let loaded = 0;
  onStage?.({ phase:'load', loaded, total:packageFiles.length });
  try {
    const entries = await Promise.all(packageFiles.map(async ({name, path, text}) => {
      const value = await readAsset(path, text, fetchSignal);
      if (!fetchSignal.aborted) onStage?.({ phase:'load', loaded:++loaded, total:packageFiles.length });
      return [name,value];
    }));
    const { workerSource, adapter, ...assets } = Object.fromEntries(entries);
    return { workerSource, adapter, assets };
  } catch (error) {
    pending.abort();
    throw error;
  }
}

function normalized(data, format) {
  const log = Array.isArray(data?.log)
    ? data.log.filter(text => typeof text === 'string').slice(0,50).map(text => text.slice(0,4800)) : [];
  if (data?.ok === true) {
    const value = data.value;
    if (format === 'json' ? validNativeJson(value) : Number.isSafeInteger(value)) return { ok:true, value, log };
    if (format === 'json') return { ok:false, kind:'runtime', error:'程序返回的 JSON 超出可判分范围。', log };
  }
  if (data?.ok === false && failureKinds.has(data.kind)) {
    return { ok:false, kind:data.kind, error:typeof data.error === 'string' ? data.error.slice(0,4000) : '', log };
  }
  return failure('unavailable', '浏览器编译器返回了无法读取的结果。');
}

function runFrame(workerSource, payload, { signal, onStage, onCase }) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox','allow-scripts');
  frame.referrerPolicy = 'no-referrer';
  frame.title = '隔离的浏览器编译环境';
  frame.hidden = true;
  frame.srcdoc = sandboxPage;
  const channel = new MessageChannel();
  const total = payload.stdin.length;

  return new Promise(resolve => {
    let done = false;
    let transferred = false;
    const responses = [];
    const unavailable = () => failure('unavailable','无法连接浏览器编译环境。');
    const timer = setTimeout(() => finish(unavailable()), compileDeadline + caseDeadline * total + 5000);

    function finish(last) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort',cancel);
      channel.port1.close();
      if (!transferred) channel.port2.close();
      frame.remove();
      if (last && responses.length < total) responses.push(last);
      resolve(responses);
    }

    function cancel() {
      if (transferred) channel.port1.postMessage('cancel');
      finish(failure('cancelled','本次运行已停止。'));
    }

    if (signal?.aborted) { cancel(); return; }
    signal?.addEventListener('abort',cancel,{ once:true });
    channel.port1.onmessage = ({data}) => {
      if (data?.type === 'case-start' && data.index === responses.length) {
        onStage?.({ phase:'run', index:data.index, total });
      } else if (data?.type === 'case-result' && data.index === responses.length && data.index < total) {
        const response = normalized(data.response,payload.format);
        responses.push(response);
        onCase?.(response,data.index);
      } else if (data?.type === 'failed') {
        finish(normalized(data.response,payload.format));
      } else if (data?.type === 'done') {
        finish(responses.length === total ? undefined : unavailable());
      }
    };
    frame.addEventListener('load', () => {
      if (done) return;
      try {
        onStage?.({ phase:'compile', total });
        frame.contentWindow.postMessage({ workerSource, payload, compileDeadline, caseDeadline },'*',[channel.port2]);
        transferred = true;
      } catch {
        finish(unavailable());
      }
    },{ once:true });
    document.body.append(frame);
  });
}

export async function runNativeBrowserSuite(request, { signal, onStage, onCase } = {}) {
  if (signal?.aborted) return [failure('cancelled','本次运行已停止。')];
  const { language, exercise, source, inputs } = request ?? {};
  if (!hasBrowserCompiler(language) || typeof source !== 'string' || !source.trim() || source.length > sourceLimit
    || !Array.isArray(inputs) || !inputs.length || inputs.length > 64) {
    return [failure('input','请检查语言、源码和用例。')];
  }
  const format = nativeCaseFormat(exercise);
  const languageFiles = nativeFilesFor(exercise,language);
  if (!format || !languageFiles) return [failure('input','这道题暂未提供所选语言的浏览器编译。')];
  const stdin = inputs.map(input => encodeNativeCaseInput(exercise,input));
  if (stdin.includes(null)) {
    return [failure('input',format === 'json' ? '输入不符合题目的 JSON 格式或范围。'
      : '输入不符合题目格式。请检查整数范围、字段和数组顺序。')];
  }
  if (!globalThis.document?.body || typeof MessageChannel !== 'function' || typeof WebAssembly !== 'object') {
    return [failure('unavailable','当前浏览器无法启动编译器。可用练习包在本机运行。')];
  }
  try {
    const { workerSource, assets, adapter } = await prepareCompiler(language,languageFiles,signal,onStage);
    const payload = {assets,language,source,adapter,stdin};
    if (format === 'json') payload.format = format;
    return await runFrame(workerSource,payload,{signal,onStage,onCase});
  } catch (error) {
    return signal?.aborted
      ? [failure('cancelled','本次运行已停止。')]
      : [failure('unavailable',error?.name === 'TimeoutError'
        ? '编译器资源加载超时。请重试，或下载练习包。'
        : '无法加载浏览器编译器。请重试，或下载练习包。')];
  }
}
