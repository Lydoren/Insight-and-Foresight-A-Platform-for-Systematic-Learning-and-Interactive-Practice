import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import test from 'node:test';
import * as zlib from 'node:zlib';
import { createCompilerProjectArchive } from '../src/tools/compiler-project-download.js';

const files = [
  'README.md', 'compile.mjs', 'case-input.mjs', 'expression-compiler.mjs',
  'fixtures/expectations.json', 'test/compiler.test.mjs', 'case.json', 'fixtures/learner-cases.json',
];
const fileFetch = async url => new Response(await readFile(url));

function readStoredZip(buffer) {
  const end = buffer.length - 22;
  assert.equal(buffer.readUInt32LE(end), 0x06054b50);
  const count = buffer.readUInt16LE(end + 10);
  const start = buffer.readUInt32LE(end + 16);
  assert.equal(start + buffer.readUInt32LE(end + 12), end);
  const entries = new Map();
  let cursor = start;
  for (let entry = 0; entry < count; entry++) {
    assert.equal(buffer.readUInt32LE(cursor), 0x02014b50);
    assert.equal(buffer.readUInt16LE(cursor + 10), 0, 'storage without compression');
    const checksum = buffer.readUInt32LE(cursor + 16);
    const size = buffer.readUInt32LE(cursor + 24);
    const length = buffer.readUInt16LE(cursor + 28);
    const extra = buffer.readUInt16LE(cursor + 30);
    const comment = buffer.readUInt16LE(cursor + 32);
    const local = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + length);
    assert.equal(buffer.readUInt32LE(local), 0x04034b50);
    assert.equal(buffer.readUInt32LE(local + 14), checksum);
    assert.equal(buffer.readUInt32LE(local + 18), size);
    assert.equal(buffer.readUInt32LE(local + 22), size);
    assert.equal(buffer.readUInt16LE(local + 26), length);
    assert.equal(buffer.toString('utf8', local + 30, local + 30 + length), name);
    const data = local + 30 + length + buffer.readUInt16LE(local + 28);
    assert.ok(data + size <= start);
    const contents = buffer.subarray(data, data + size);
    if (typeof zlib.crc32 === 'function') assert.equal(zlib.crc32(contents), checksum);
    assert.ok(!entries.has(name), 'filename appears once');
    entries.set(name, contents);
    cursor += 46 + length + extra + comment;
  }
  assert.equal(cursor, end);
  return entries;
}

async function extractedProject(t, entries) {
  assert.deepEqual([...entries.keys()], files);
  const base = await realpath(tmpdir());
  const project = await mkdtemp(join(base, 'shiji-compiler-project-'));
  t.after(async () => {
    const folder = await realpath(project);
    assert.match(relative(base, folder), /^shiji-compiler-project-[^\\/]+$/u);
    await rm(folder, { recursive: true });
  });
  for (const [name, data] of entries) {
    const path = resolve(project, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }
  return project;
}

function node(cwd, ...args) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8', windowsHide: true });
  assert.ifError(result.error);
  assert.equal(result.stderr, '');
  return result;
}

test('archive fetches a fixed whitelist and preserves exact compiler bytes and case fields', async () => {
  const calls = [];
  const fetch = async (url, options) => {
    calls.push([url, options]);
    return fileFetch(url);
  };
  const sample = { source: '  q * 12 + 2\n', bindings: 'q=-.5', extra: 'not archived' };
  const archive = await createCompilerProjectArchive(sample, { fetch });
  assert.equal(archive.type, 'application/zip');
  assert.equal(calls.length, 6);
  const root = new URL('../', import.meta.url).href;
  const sourcePaths = calls.map(([url, options]) => {
    assert.equal(options.redirect, 'error');
    assert.ok(url.href.startsWith(root));
    return url.href.slice(root.length);
  });
  assert.deepEqual(sourcePaths, [
    'assets/expression-cli/README.md', 'assets/expression-cli/compile.mjs', 'assets/expression-cli/case-input.mjs',
    'src/tools/expression-compiler.js', 'assets/expression-cli/fixtures/expectations.json',
    'assets/expression-cli/compiler-fixtures.mjs',
  ]);
  const data = Buffer.from(await archive.arrayBuffer());
  const entries = readStoredZip(data);
  assert.deepEqual([...entries.keys()], files);
  assert.deepEqual(entries.get('expression-compiler.mjs'), await readFile(new URL('../src/tools/expression-compiler.js', import.meta.url)));
  assert.deepEqual(JSON.parse(entries.get('case.json')), { source: sample.source, bindings: sample.bindings });
  assert.deepEqual(JSON.parse(entries.get('fixtures/learner-cases.json')),[]);
  const again = await createCompilerProjectArchive(sample, { fetch: fileFetch });
  assert.deepEqual(Buffer.from(await again.arrayBuffer()), data);
});

test('an extracted package compiles downloaded input and its own tests use independent fixtures', async t => {
  const input = { source: '2 + 🌟', bindings: '' };
  const customCases=[
    {name:'自写负零',input:{source:'-x',bindings:'x=0'},expect:{kind:'number',value:'-0'}},
    {name:'我的除零预期',input:{source:'x / 0',bindings:'x=4'},expect:{kind:'diagnostic',value:'runtime'}},
  ];
  const archive = await createCompilerProjectArchive(input, { fetch: fileFetch, checks:customCases });
  const entries = readStoredZip(Buffer.from(await archive.arrayBuffer()));
  assert.deepEqual(JSON.parse(entries.get('fixtures/learner-cases.json')),customCases);
  const project = await extractedProject(t, entries);
  const result = node(project, 'compile.mjs', '--file', 'case.json');
  assert.equal(result.status, 1);
  const error = JSON.parse(result.stdout);
  assert.equal(error.ok, false);
  assert.deepEqual([error.diagnostic.phase, error.diagnostic.start, error.diagnostic.end], ['lex', 4, 6]);
  const packageTests = node(project, '--test');
  assert.equal(packageTests.status, 0, packageTests.stdout);
  assert.match(packageTests.stdout, /UTF-16 中星星占两个单元/u);
  assert.match(packageTests.stdout, /我的用例 · 自写负零/u);
  assert.match(packageTests.stdout, /我的用例 · 我的除零预期/u);

  await writeFile(join(project, 'case.json'), JSON.stringify({ source: 'price * 3 + 2', bindings: 'price=4.5' }));
  const custom = node(project, 'compile.mjs', '--file', 'case.json');
  assert.equal(custom.status, 0);
  const report = JSON.parse(custom.stdout);
  assert.equal(report.variants.raw.result, 15.5);
  assert.equal(report.variants.folded.result, 15.5);
  const missing = node(project, 'compile.mjs', '--file', 'missing.json');
  assert.equal(missing.status, 2);
  assert.equal(JSON.parse(missing.stdout).diagnostic.phase, 'read');
  customCases[0].expect.value='0';
  await writeFile(join(project,'fixtures/learner-cases.json'),JSON.stringify(customCases));
  const regression=node(project,'--test');
  assert.notEqual(regression.status,0);
  assert.match(regression.stdout,/期望 0；原始 -0，折叠 -0/u);
});

test('invalid shape and missing package assets fail atomically', async () => {
  let fetched = false;
  const unused = () => { fetched = true; };
  for (const input of [null, [], { source: '2 + 3' }, { source: 2, bindings: '' }, { source: 'x', bindings: { x: 1 } }]) {
    await assert.rejects(createCompilerProjectArchive(input, { fetch: unused }), /source 和 bindings/u);
  }
  assert.equal(fetched, false, 'bad case is rejected before fetching package files');
  await assert.rejects(createCompilerProjectArchive({source:'2',bindings:''},{checks:[{}],fetch:unused}),/用例名称/u);
  assert.equal(fetched,false);
  await assert.rejects(
    createCompilerProjectArchive({ source: '2 + 3', bindings: '' }, {
      fetch: url => url.pathname.endsWith('/compile.mjs') ? new Response('', { status: 404 }) : fileFetch(url),
    }),
    /无法读取编译器项目文件 compile\.mjs/u,
  );
});
