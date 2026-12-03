const localOrigin = 'https://shiji-clang.invalid';
const coreNames = ['llvm.core2.wasm', 'llvm.core3.wasm', 'llvm.core4.wasm'];
const sourceLimit = 16000;
const textLimit = 4096;
const inputLimit = 180024;
const jsonResultLimit = 65536;
const encoder = new TextEncoder();

const failure = (kind, error) => ({ ok: false, kind, error, log: [] });

function pickBytes(assets, filename) {
  const bytes = assets?.[filename];
  if (!(bytes instanceof ArrayBuffer) || !bytes.byteLength) throw new Error('缺少 ' + filename);
  return bytes;
}

function unpackAsset(bytes, type) {
  if (typeof DecompressionStream !== 'function') throw new Error('浏览器缺少 gzip 解压功能。');
  const body = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(body, { headers: { 'Content-Type': type } });
}

function localCompilerFiles(assets, language) {
  const compressedCompiler = pickBytes(assets, 'llvm.core.wasm.gz');
  const cHeaders = pickBytes(assets, 'llvm-resources.c.tar.gz');
  const cppHeaders = language === 'cpp' ? pickBytes(assets, 'llvm-resources.cpp.tar.gz') : null;
  const smallModules = new Map(coreNames.map(name => [name, pickBytes(assets, name)]));
  return async input => {
    const url = new URL(input);
    if (url.origin !== localOrigin) throw new Error('编译器资源地址超出本机包。');
    const name = url.pathname.slice(1);
    if (name === 'llvm.core.wasm') return unpackAsset(compressedCompiler, 'application/wasm');
    if (smallModules.has(name)) {
      return new Response(smallModules.get(name), { headers: { 'Content-Type': 'application/wasm' } });
    }
    if (name !== 'llvm-resources.tar') throw new Error('编译器包内没有 ' + name);
    const c = unpackAsset(cHeaders, 'application/octet-stream');
    if (!cppHeaders) return c;
    const [base, extra] = await Promise.all([
      c.arrayBuffer(),
      unpackAsset(cppHeaders, 'application/octet-stream').arrayBuffer(),
    ]);
    if (base.byteLength < 1024) throw new Error('本机头文件包不完整。');
    // Replace the base TAR end record with the supplemental libc++ records.
    const combined = new Uint8Array(base.byteLength - 1024 + extra.byteLength);
    combined.set(new Uint8Array(base, 0, base.byteLength - 1024));
    combined.set(new Uint8Array(extra), base.byteLength - 1024);
    return new Response(combined);
  };
}

function rewriteCompilerResourceBase(bytes) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  let replaced = 0;
  const translated = text.replace(
    /new URL\("\.\/(llvm\.core[234]?\.wasm|llvm-resources\.tar)", import\.meta\.url\)/gu,
    (_, filename) => {
      replaced++;
      return 'new URL("' + localOrigin + '/' + filename + '")';
    },
  );
  if (replaced !== 5) throw new Error('浏览器编译器与锁定版本不匹配。');
  return translated;
}

async function importBytes(contents) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/javascript' }));
  try {
    return await import(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function validRequest(data) {
  if (!data || !['c', 'cpp'].includes(data.language)) return false;
  if (data.format !== undefined && !['scalar', 'json'].includes(data.format)) return false;
  if (typeof data.source !== 'string' || data.source.length > sourceLimit) return false;
  if (typeof data.adapter !== 'string' || !data.adapter || data.adapter.length > (data.format === 'json' ? 32000 : sourceLimit)) return false;
  return Array.isArray(data.stdin) && data.stdin.length > 0 && data.stdin.length <= 64
    && data.stdin.every(input => typeof input === 'string' && input.length <= inputLimit);
}

async function compileProgram(compiler, data) {
  const c = data.language === 'c';
  const structured = data.format === 'json';
  const driver = compiler.commands[c ? 'clang' : 'clang++'];
  const learner = c ? 'learner.c' : 'learner.cpp';
  const adapter = structured ? 'json-runner.c' : c ? 'judge.c' : 'judge.cpp';
  const flags = c ? ['-std=c17'] : ['-std=c++17', '-fno-exceptions'];
  const decoder = new TextDecoder();
  let diagnostic = '';
  const args = ['--target=wasm32-wasip1', ...flags, '-O0', '-ferror-limit=4',
    '-Wl,--max-memory=33554432', learner, ...(structured && !c ? ['-x', 'c++'] : []), adapter,
    ...(structured && c ? ['-lm'] : []), '-o', 'program.wasm'];
  const sources = { [learner]: data.source, [adapter]: data.adapter };
  if (structured) sources['shiji-json.h'] = new Uint8Array(pickBytes(data.assets, 'shiji-json.h'));
  try {
    const files = await driver(args, sources, {
      decodeASCII: false,
      fetchProgress: () => {},
      stderr: bytes => {
        if (bytes && diagnostic.length < textLimit) diagnostic += decoder.decode(bytes, { stream: true }).slice(0, textLimit - diagnostic.length);
      },
    });
    return { module: await WebAssembly.compile(files['program.wasm']) };
  } catch (error) {
    const actual = (diagnostic + decoder.decode()).trim();
    return { response: error instanceof compiler.Exit
      ? failure('compile', actual || error.message)
      : failure('unavailable', '无法启动本机 C/C++ 编译器。' + (error?.message ? ' ' + error.message : '')) };
  }
}

function readJsonResult(text) {
  return JSON.parse(text, (_, value) => {
    if (typeof value === 'number' && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
      throw new RangeError('超出可判分的数值范围。');
    }
    return value;
  });
}

async function executeCase(createWasi, module, input, format) {
  const structured = format === 'json';
  let stdout = '';
  let stderr = '';
  let stdoutBytes = 0;
  const wasi = createWasi({
    args: ['program'],
    stdin: encoder.encode(input),
    write(fd, text) {
      if (structured && fd !== 2) {
        stdoutBytes += encoder.encode(text).byteLength;
        if (stdoutBytes > jsonResultLimit + 1) throw new Error('JSON 结果超过 64 KiB。');
      } else {
        const stashed = structured ? stderr.length : stdout.length + stderr.length;
        if (stashed + text.length > textLimit) throw new Error('程序输出超出长度限制。');
      }
      if (fd === 2) stderr += text;
      else stdout += text;
    },
  });
  try {
    const program = await WebAssembly.instantiate(module, wasi.imports);
    const code = wasi.start(program);
    if (code !== 0) {
      const invalidInput = structured && code === 2 && stderr.startsWith('JSON input:');
      return failure(invalidInput ? 'input' : 'runtime', stderr.trim() || '程序退出码为 ' + code + '。');
    }
    const output = stdout.trim();
    if (structured) {
      if (encoder.encode(output).byteLength > jsonResultLimit) return failure('runtime', 'JSON 结果超过 64 KiB。');
      try {
        return { ok: true, value: readJsonResult(output), log: [] };
      } catch {
        return failure('runtime', '程序输出应为一个有效的 JSON 值。');
      }
    }
    const value = /^-?(?:0|[1-9]\d*)$/u.test(output) ? Number(output) : NaN;
    if (!Number.isSafeInteger(value)) return failure('runtime', '程序输出应为一个整数。');
    return { ok: true, value, log: [] };
  } catch (error) {
    return failure('runtime', stderr.trim() || error.message || '程序运行失败。');
  }
}

self.addEventListener('message', async ({ data, ports: [reply] }) => {
  if (!reply) return;
  try {
    if (!validRequest(data)) {
      reply.postMessage({ type: 'failed', response: failure('input', '语言、源码或用例格式无效。') });
      return;
    }
    // This worker receives all resources as bytes and never calls the browser's native fetch.
    globalThis.fetch = localCompilerFiles(data.assets, data.language);
    const [compiler, { createWasi }] = await Promise.all([
      importBytes(rewriteCompilerResourceBase(pickBytes(data.assets, 'bundle.js'))),
      importBytes(pickBytes(data.assets, 'wasi-host.mjs')),
    ]);
    const { module, response } = await compileProgram(compiler, data);
    if (response) {
      reply.postMessage({ type: 'failed', response });
      return;
    }
    for (const [index, input] of data.stdin.entries()) {
      reply.postMessage({ type: 'case-start', index });
      const outcome = await executeCase(createWasi, module, input, data.format);
      reply.postMessage({ type: 'case-result', index, response: outcome });
    }
    reply.postMessage({ type: 'done' });
  } catch (error) {
    reply.postMessage({ type: 'failed', response: failure('unavailable', error.message || '浏览器编译器无法加载。') });
  } finally {
    reply.close();
  }
}, { once: true });
