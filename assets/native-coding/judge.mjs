import { spawnSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import {
  copyNativeCase, encodeNativeCaseInput, nativeCaseFormat, nativeFilesFor, sameNativeJson, validNativeJson,
} from './native-case.mjs';

const windows = process.platform === 'win32';
const executable = windows ? 'submission.exe' : 'submission';
const project = new URL('./', import.meta.url);
const timeLimit = 2000;
const compileLimit = 45000;
const runnerLimit = 262144;
const jsonResultLimit = 65536;

function decode(bytes) {
  if (!bytes) return '';
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder(windows ? 'gb18030' : 'utf-8').decode(bytes);
  }
}

function launch(command, args, options) {
  const { status, error, stdout, stderr, signal } = spawnSync(command, args, {
    ...options, windowsHide: true, maxBuffer: runnerLimit, killSignal: 'SIGKILL',
  });
  return {
    exitCode: status,
    signal,
    error: error?.code ?? null,
    stdout: decode(stdout),
    stderr: decode(stderr),
  };
}

function succeeded(result) {
  return result.exitCode === 0 && result.error === null;
}

function readManifest(text) {
  const entry = JSON.parse(text.replace(/^\uFEFF/u, ''));
  const files = typeof entry?.exercise === 'string' && typeof entry?.language === 'string'
    ? nativeFilesFor(entry.exercise, entry.language) : null;
  if (!entry || entry.version !== 1 || typeof entry.title !== 'string'
    || !files || entry.source !== files.source
    || !Array.isArray(entry.cases) || !entry.cases.length) {
    throw new Error('exercise.json 的题目、语言、源码或用例格式无效。');
  }
  const cases = entry.cases.map((item, index) => {
    const check = copyNativeCase(entry.exercise, item);
    if (!check) throw new Error('第 ' + (index + 1) + ' 项用例的输入、标签或答案无效。');
    return check;
  });
  return { ...entry, cases };
}

function windowsDeveloperScript(cwd) {
  if (process.env.SHIJI_VCVARS64) return process.env.SHIJI_VCVARS64;
  const roots = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles].filter(Boolean);
  for (const root of new Set(roots)) {
    const found = launch(join(root, 'Microsoft Visual Studio', 'Installer', 'vswhere.exe'), [
      '-latest', '-prerelease', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64',
      '-find', 'VC\\Auxiliary\\Build\\vcvars64.bat', '-utf8',
    ], { cwd, timeout: 5000 });
    if (succeeded(found) && found.stdout.trim()) return found.stdout.trim().split(/\r?\n/u)[0];
  }
  return null;
}

function chooseTools(language, files, cwd) {
  const { source, adapter } = files;
  if (language === 'java') {
    const compiler = launch('javac', ['-version'], { cwd, timeout: 5000 });
    const runtime = launch('java', ['-version'], { cwd, timeout: 5000 });
    if (!succeeded(compiler) || !succeeded(runtime)) throw new Error('找不到 javac 和 java。请安装 JDK 17 或更新版本并加入 PATH。');
    const version = compiler.stdout.trim() || compiler.stderr.trim();
    const major = /(?:^|\s)javac\s+(\d+)/u.exec(version)?.[1];
    if (major && Number(major) < 17) throw new Error('当前 javac 版本低于 17。请让 PATH 指向 JDK 17 或更新版本。');
    return {
      compiler: 'javac',
      compile: ['-encoding', 'UTF-8', '--release', '17', source, adapter],
      command: 'java',
      run: ['-classpath', '.', 'Judge'],
      version,
    };
  }
  const c = language === 'c';
  const msvc = windows && launch('cl.exe', [], { cwd, timeout: 5000 });
  const msvcReady = windows && msvc.error === null && process.env.INCLUDE && process.env.LIB;
  const vcvars = windows && !msvcReady ? windowsDeveloperScript(cwd) : null;
  if (msvcReady || vcvars) {
    return {
      compiler: 'cl.exe', vcvars, command: join(cwd, executable), run: [],
      compile: [
        '/nologo', '/utf-8',
        ...(c ? ['/std:c17', '/TC', '/D_CRT_SECURE_NO_WARNINGS'] : ['/std:c++17', '/Zc:__cplusplus', '/EHsc', '/TP']),
        source, adapter, '/Fe:' + executable,
      ],
    };
  }
  for (const compiler of c ? ['cc', 'gcc', 'clang'] : ['c++', 'g++', 'clang++']) {
    const version = launch(compiler, ['--version'], { cwd, timeout: 5000 });
    if (succeeded(version)) {
      return {
        compiler, command: join(cwd, executable), run: [],
        compile: [
          c ? '-std=c17' : '-std=c++17',
          ...(!c && adapter.endsWith('.c') ? ['-x', 'c++'] : []),
          source, adapter, ...(c && files.header ? ['-lm'] : []), '-o', executable,
        ],
        version: version.stdout.split(/\r?\n/u)[0],
      };
    }
  }
  throw new Error(c ? '找不到 C17 编译器。请使用 MSVC、GCC 或 Clang。'
    : '找不到 C++17 编译器。请使用 MSVC、G++ 或 Clang++。');
}

async function compileNative(tools, cwd) {
  if (!tools.vcvars) return launch(tools.compiler, tools.compile, { cwd, timeout: compileLimit });
  if (/["%!&|<>\r\n^]/u.test(tools.vcvars)) throw new Error('Visual Studio 初始化脚本的路径无效。');
  const batch = [
    '@echo off',
    'call "%SHIJI_NATIVE_VCVARS%"',
    'if errorlevel 1 exit /b 86',
    [tools.compiler, ...tools.compile].join(' '),
    '',
  ].join('\r\n');
  await writeFile(join(cwd, 'build.cmd'), batch, 'utf8');
  return launch('cmd.exe', ['/d', '/c', 'build.cmd'], {
    cwd, timeout: compileLimit, env: { ...process.env, SHIJI_NATIVE_VCVARS: tools.vcvars },
  });
}

function checkCase({ exercise }, item, tools, cwd) {
  const input = encodeNativeCaseInput(exercise, item.input);
  const run = launch(tools.command, tools.run, { cwd, input, timeout: timeLimit });
  const info = { label: item.label, input: item.input, ...run };
  if (Object.hasOwn(item, 'expected')) info.expected = item.expected;
  if (run.error === 'ETIMEDOUT') return { ...info, status: 'timeout' };
  if (!succeeded(run)) return { ...info, status: 'runtime-error' };
  const text = run.stdout.trim();
  if (nativeCaseFormat(exercise) === 'json') {
    if (Buffer.byteLength(text) > jsonResultLimit) {
      return { ...info, status: 'invalid-output', message: 'JSON 结果超过 64 KiB。' };
    }
    let actual;
    try {
      actual = JSON.parse(text);
    } catch {
      return { ...info, status: 'invalid-output', message: '输出应为一个有效的 JSON 值。' };
    }
    if (!validNativeJson(actual)) {
      return { ...info, status: 'invalid-output', message: '输出超出可判分的 JSON 格式或数值范围。' };
    }
    const status = !Object.hasOwn(item, 'expected') ? 'ungraded' : sameNativeJson(actual, item.expected) ? 'passed' : 'wrong-answer';
    return { ...info, status, actual };
  }
  if (!/^-?(?:0|[1-9]\d*)$/u.test(text)) {
    return { ...info, status: 'invalid-output', message: '输出应为一个完整的十进制整数。' };
  }
  const number = Number(text);
  const actual = Number.isSafeInteger(number) ? number : text;
  const status = !Object.hasOwn(item, 'expected') ? 'ungraded' : actual === item.expected ? 'passed' : 'wrong-answer';
  return { ...info, status, actual };
}

async function judge(input) {
  const parent = await realpath(tmpdir());
  const cwd = await mkdtemp(join(parent, 'shiji-native-'));
  try {
    const { exercise, language, source } = input;
    const files = nativeFilesFor(exercise, language);
    const { adapter, header } = files;
    await copyFile(new URL(source, project), join(cwd, source));
    await copyFile(new URL(adapter, project), join(cwd, adapter));
    if (header) await copyFile(new URL(header, project), join(cwd, header));
    const identity = { exercise, language, source };
    let tools;
    try {
      tools = chooseTools(language, files, cwd);
    } catch (error) {
      return { ...identity, status: 'toolchain-error', message: error.message, cases: [] };
    }
    const build = await compileNative(tools, cwd);
    const compilation = { command: [tools.compiler, ...tools.compile], version: tools.version, ...build };
    if (!succeeded(build)) {
      const status = build.error === 'ETIMEDOUT' ? 'compile-timeout'
        : build.exitCode === 86 || build.error === 'ENOENT' ? 'toolchain-error' : 'compile-error';
      return { ...identity, status, compilation, cases: [] };
    }
    const cases = input.cases.map(item => checkCase(input, item, tools, cwd));
    const failed = cases.find(item => !['passed', 'ungraded'].includes(item.status));
    const status = failed?.status ?? (cases.some(item => item.status === 'passed') ? 'passed' : 'ungraded');
    return { ...identity, status, compilation, cases };
  } finally {
    const target = await realpath(cwd).catch(() => null);
    if (target === cwd && /^shiji-native-[^\\/]+$/u.test(relative(parent, target))) {
      await rm(target, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    }
  }
}

let result;
try {
  if (Number(process.versions.node.split('.')[0]) < 20) throw new Error('请使用 Node.js 20 或更新版本。');
  if (process.argv.length !== 2) throw new Error('请在项目目录运行 node judge.mjs。');
  const manifest = readManifest(await readFile(new URL('exercise.json', project), 'utf8'));
  result = await judge(manifest);
} catch (error) {
  result = { status: 'input-error', message: error.message, cases: [] };
}
process.stdout.write(JSON.stringify(result, null, 2) + '\n');
process.exitCode = ['passed', 'ungraded'].includes(result.status) ? 0
  : ['toolchain-error', 'input-error'].includes(result.status) ? 2 : 1;
