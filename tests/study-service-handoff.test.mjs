import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createStudyServiceArchive, runStudyServiceCase } from '../src/tools/study-service-handoff.js';

const replay = { kind: 'replay', task: '  阅读接口文档  ', minutes: 1440, status: 201 };
const rejected = { kind: 'invalid', task: '', minutes: null, status: 400 };
const seed = new URL('../assets/studio-study-service.zip', import.meta.url);

function entryList(archive) {
  const bytes = Buffer.from(archive);
  const files = new Map();
  let offset = 0;
  while (bytes.readUInt32LE(offset) === 0x04034b50) {
    const length = bytes.readUInt16LE(offset + 26);
    const start = offset + 30 + length + bytes.readUInt16LE(offset + 28);
    const name = bytes.toString('utf8', offset + 30, offset + 30 + length);
    const end = start + bytes.readUInt32LE(offset + 18);
    files.set(name, bytes.subarray(start, end));
    offset = end;
  }
  return files;
}

test('浏览器用例检查同键冲突、拒绝后的空列表和学员的错误断言', () => {
  const success = runStudyServiceCase(replay);
  assert.deepEqual(success.steps.map(step => step.status), [201, 200, 409]);
  assert.equal(success.total, 1440);
  assert.equal(success.passed, true);
  assert.equal(runStudyServiceCase(rejected).count, 0);
  assert.equal(runStudyServiceCase(rejected).passed, true);
  assert.deepEqual(runStudyServiceCase({ ...rejected, status: 201 }).issues, ['期望 201，首次提交实际返回 400。']);
});

test('个性化 ZIP 带原始可运行服务、独立用例、验收脚本和存档说明', async () => {
  const readAsset = async url => new Response(await readFile(url));
  const original = entryList(await readFile(seed));
  const archive = await createStudyServiceArchive([replay, rejected], { fetch: readAsset });
  const packed = entryList(await archive.arrayBuffer());
  assert.equal(packed.size, original.size + 3);
  const read = path => packed.get('studio-study-service/' + path).toString('utf8');
  assert.equal(read('server.mjs'), original.get('studio-study-service/server.mjs').toString('utf8'));
  assert.deepEqual(JSON.parse(read('acceptance/my-cases.json')), { cases: [replay, rejected] });
  assert.equal(JSON.parse(read('package.json')).scripts['check:mine'], 'node --test acceptance/check-mine.mjs');
  assert.match(read('README.md'), /临时目录.*日常学习存档/u);
  assert.match(read('acceptance/check-mine.mjs'), /重启后仍保留重试键/u);

  await assert.rejects(createStudyServiceArchive([replay], {
    fetch: url => url.href === seed.href ? new Response(new Uint8Array([80, 75, 3, 4])) : readAsset(url),
  }), /文件头不完整/u);
  await assert.rejects(createStudyServiceArchive([], { fetch: readAsset }), /验收用例/u);
});
