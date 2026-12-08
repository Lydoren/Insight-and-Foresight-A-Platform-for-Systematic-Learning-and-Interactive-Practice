import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { checkedCompilerSuite, compareCompilerCase } from '../case-input.mjs';
import { analyzeExpression } from '../expression-compiler.mjs';

// The archive installs this template at test/compiler.test.mjs.
const cli = fileURLToPath(new URL('../compile.mjs', import.meta.url));
const fixtures = JSON.parse(await readFile(new URL('../fixtures/expectations.json', import.meta.url), 'utf8'));
const learnerCases = checkedCompilerSuite(JSON.parse(await readFile(new URL('../fixtures/learner-cases.json', import.meta.url), 'utf8')));

async function compileFile(contents) {
  const folder = await mkdtemp(join(tmpdir(), 'shiji-compile-case-'));
  const file = join(folder, 'case.json');
  try {
    await writeFile(file, contents, 'utf8');
    const result = spawnSync(process.execPath, [cli, '--file', file], { encoding: 'utf8' });
    assert.ifError(result.error);
    assert.equal(result.stderr, '');
    return { code: result.status, report: JSON.parse(result.stdout) };
  } finally {
    await unlink(file);
    await rmdir(folder);
  }
}

for (const fixture of fixtures) {
  test(fixture.name, async () => {
    const { code, report } = await compileFile(JSON.stringify(fixture.input));
    assert.equal(report.source, fixture.input.source);
    if (fixture.diagnostic) {
      assert.equal(code, 1);
      assert.equal(report.ok, false);
      const { phase, start, end, message } = report.diagnostic;
      assert.deepEqual([phase, start, end], fixture.diagnostic);
      assert.ok(message.length > 0);
      assert.equal(report.variants?.raw.result ?? null, null);
    } else {
      assert.equal(code, 0);
      assert.equal(report.ok, true);
      assert.equal(report.diagnostic, null);
      const variants = [report.variants.raw, report.variants.folded];
      assert.deepEqual(variants.map(variant => variant.result), [fixture.result, fixture.result]);
      assert.deepEqual(variants.map(variant => variant.instructions.length), fixture.instructions);
      for (const { frames } of variants) assert.deepEqual(frames.at(-1).stack, [fixture.result]);
    }
  });
}

for (const fixture of learnerCases) {
  test('我的用例 · '+fixture.name,()=>{
    const result=compareCompilerCase(fixture,analyzeExpression);
    assert.ok(result.passed,'期望 '+fixture.expect.value+'；原始 '+result.raw.value+'，折叠 '+result.folded.value);
  });
}

test('无效 JSON 和非文字源分别报告输入错误', async () => {
  for (const contents of ['{', '{"source":42,"bindings":""}', '{"source":"2 + 3"}']) {
    const { code, report } = await compileFile(contents);
    assert.equal(code, 2);
    assert.equal(report.ok, false);
    assert.equal(report.diagnostic.phase, 'input');
  }
});

test('UTF-8 BOM 和 Windows 换行不影响案例输入', async () => {
  const { code, report } = await compileFile('\uFEFF{\r\n "source": "x + 1",\r\n "bindings": "x=2"\r\n}');
  assert.equal(code, 0);
  assert.equal(report.variants.folded.result, 3);
});
