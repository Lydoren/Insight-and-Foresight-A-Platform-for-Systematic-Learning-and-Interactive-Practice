import { readFile } from 'node:fs/promises';
import { checkedCompilerCase } from './case-input.mjs';
import { analyzeExpression } from './expression-compiler.mjs';

const usage = '用法：node compile.mjs --file case.json';

function publish(report, exitCode) {
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  process.exitCode = exitCode;
}

function inputError(phase, message) {
  publish({ ok: false, diagnostic: { phase, message } }, 2);
}

async function main(args) {
  if (args.length === 1 && ['-h', '--help'].includes(args[0])) {
    process.stdout.write(usage + "\n");
    return;
  }
  if (args.length !== 2 || args[0] !== '--file' || !args[1]) {
    inputError('usage', usage);
    return;
  }

  let contents;
  try {
    contents = await readFile(args[1], 'utf8');
  } catch (error) {
    inputError('read', '无法读取案例文件 ' + args[1] + '（' + (error.code ?? '读取失败') + '）。');
    return;
  }

  let data;
  try {
    data = JSON.parse(contents.replace(/^\uFEFF/u, ''));
  } catch {
    inputError('input', '案例文件须为有效的 JSON。');
    return;
  }

  let input;
  try {
    input = checkedCompilerCase(data);
  } catch (error) {
    inputError('input', error.message);
    return;
  }

  const report = analyzeExpression(input.source, input.bindings);
  const diagnostic = report.diagnostic ?? report.variants?.raw.diagnostic ?? report.variants?.folded.diagnostic ?? null;
  publish({ ok: diagnostic === null, ...report, diagnostic }, diagnostic ? 1 : 0);
}

await main(process.argv.slice(2));
