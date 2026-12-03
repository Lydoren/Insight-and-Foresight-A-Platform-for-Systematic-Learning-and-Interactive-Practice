'use strict';

// The native search fixture can contain 10,000 signed safe integers plus its header.
const limits = { source: 16000, input: 180024, output: 4800, error: 1600 };
const jsonResultLimit = 65536;
const encoder = new TextEncoder();
const assetNames = [
  'compiler.wasm-runtime.js',
  'compiler.wasm',
  'compile-classlib-teavm.bin',
  'runtime-classlib-teavm.bin',
];
const unavailable = '当前浏览器未能启动 Java 编译环境。';
const limitsMessage = '程序的输出超过长度限制。';

const failure = (kind, error, log = []) => ({ ok: false, kind, error, log });

function shortError(error) {
  try {
    return String(error?.message ?? error ?? '').slice(0, limits.error);
  } catch {
    return '';
  }
}

async function loadRuntime(bytes) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }));
  try {
    return (await import(url)).load;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function compile(compiler, source, adapter) {
  let errors = '';
  compiler.onDiagnostic((diagnostic) => {
    if (errors.length >= limits.error) return;
    try {
      if (diagnostic.severity !== 'error') return;
      const file = diagnostic.fileName ?? '';
      const line = diagnostic.lineNumber;
      const location = file ? file + (line > 0 ? ':' + line : '') + ': ' : '';
      errors = (errors + (errors ? '\n' : '') + location + diagnostic.message).slice(0, limits.error);
    } catch {
      // TeaVM may supply a missing diagnostic field when reporting a compiler failure.
    }
  });
  compiler.addSourceFile('Learner.java', source);
  compiler.addSourceFile('Judge.java', adapter);
  if (!compiler.compile()) return { error: errors || 'Java 源码编译失败。' };
  const generated = compiler.generateWebAssembly({
    outputName: 'judge',
    mainClass: 'Judge',
    optimizationLevel: 'SIMPLE',
  });
  if (!generated) return { error: errors || '无法为这段 Java 程序生成浏览器运行程序。' };
  const program = compiler.getWebAssemblyOutputFile('judge.wasm');
  if (!program?.length) return { error: '编译器未生成可运行程序。' };
  return { program };
}

function parseResult(text, format) {
  if (format === 'json') {
    try {
      return JSON.parse(text, (_key, value) => {
        if (typeof value === 'number' && !Number.isFinite(value)) throw new RangeError('Non-finite result');
        return value;
      });
    } catch {
      return undefined;
    }
  }
  const value = Number(text);
  return /^-?(?:0|[1-9]\d*)$/u.test(text) && Number.isSafeInteger(value) ? value : undefined;
}

async function execute(load, program, input, format) {
  const structured = format === 'json';
  const stdoutLimit = structured ? jsonResultLimit + limits.output + 2 : limits.output;
  const stdin = encoder.encode(input);
  let position = 0;
  let stdout = '';
  let stderr = '';
  let printed = 0;
  let tooLong = false;
  function readCharacter(text, character, limit) {
    if ((structured || printed < limits.output) && text.length < limit) {
      printed += 1;
      return text + String.fromCharCode(character & 0xffff);
    }
    tooLong = true;
    return text;
  }
  try {
    const app = await load(program, {
      noAutoImports: true,
      installImports(imports) {
        imports.teavmConsole.readStdin = () => position < stdin.length ? stdin[position++] : -1;
        imports.teavmConsole.putcharStdout = (character) => { stdout = readCharacter(stdout, character, stdoutLimit); };
        imports.teavmConsole.putcharStderr = (character) => { stderr = readCharacter(stderr, character, limits.error); };
      },
    });
    let finished = false;
    const stopped = app.instance.exports.teavm_stopped;
    app.exports.main([], () => { finished = true; });
    while (!finished && !(typeof stopped === 'function' && stopped())) {
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  } catch (error) {
    const messages = stdout.slice(0, limits.output).trimEnd().split(/\r?\n/u).filter(Boolean);
    return failure('runtime', shortError(error) || 'Java 程序运行出错。', messages);
  }

  if (tooLong) return failure('runtime', limitsMessage, stdout.slice(0, limits.output).trimEnd().split(/\r?\n/u).filter(Boolean));
  const log = stdout.trimEnd().split(/\r?\n/u);
  const result = log.pop().trim();
  if (structured) {
    if (encoder.encode(result).byteLength > jsonResultLimit) return failure('runtime', 'JSON 结果超过 64 KiB。');
    if (log.join('\n').length + stderr.length > limits.output) return failure('runtime', limitsMessage);
  }
  const value = parseResult(result, format);
  if (value === undefined) {
    const message = format === 'json' ? '程序未返回有效的 JSON 结果。' : '程序未返回可核对的整数，请检查返回值。';
    return failure('runtime', stderr.trim() || message, log.filter(Boolean));
  }
  if (stderr.trim()) log.push(stderr.trimEnd());
  return { ok: true, value, log: log.filter(Boolean) };
}

self.onmessage = async ({ data, ports: [reply] }) => {
  if (!reply) return;
  self.onmessage = null;
  const fail = response => reply.postMessage({ type: 'failed', response });
  const { assets, language, source, adapter, stdin, format = 'integer' } = data ?? {};
  if (language !== 'java' || typeof source !== 'string' || !source.trim() || source.length > limits.source ||
      typeof adapter !== 'string' || !adapter.trim() || adapter.length > limits.source ||
      (format !== 'integer' && format !== 'json') ||
      !Array.isArray(stdin) || !stdin.length || stdin.some(input => typeof input !== 'string' || input.length > limits.input)) {
    fail(failure('input', '请检查 Java 代码与测试输入的格式。'));
    return;
  }
  if (!assetNames.every(name => assets?.[name] instanceof ArrayBuffer && assets[name].byteLength > 0)) {
    fail(failure('unavailable', unavailable));
    return;
  }

  let load;
  let compiler;
  try {
    load = await loadRuntime(assets['compiler.wasm-runtime.js']);
    const engine = await load(new Int8Array(assets['compiler.wasm']), { noAutoImports: true });
    compiler = engine.exports.createCompiler();
    compiler.setSdk(new Int8Array(assets['compile-classlib-teavm.bin']));
    compiler.setTeaVMClasslib(new Int8Array(assets['runtime-classlib-teavm.bin']));
  } catch {
    fail(failure('unavailable', unavailable));
    return;
  }

  let program;
  try {
    const built = compile(compiler, source, adapter);
    if (built.error) {
      fail(failure('compile', built.error));
      return;
    }
    program = built.program;
  } catch (error) {
    fail(failure('compile', shortError(error) || 'Java 源码编译失败。'));
    return;
  }

  for (const [index, input] of stdin.entries()) {
    reply.postMessage({ type: 'case-start', index });
    const response = await execute(load, program, input, format);
    reply.postMessage({ type: 'case-result', index, response });
  }
  reply.postMessage({ type: 'done' });
};
