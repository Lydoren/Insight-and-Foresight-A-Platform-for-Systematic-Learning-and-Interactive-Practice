import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

function readArchive(buffer) {
  const files = new Map();
  const folder = 'studio-study-service/';
  let offset = 0;
  while (buffer.readUInt32LE(offset) === 0x04034b50) {
    assert.equal(buffer.readUInt16LE(offset + 8), 0, 'entries use the existing stored ZIP format');
    const size = buffer.readUInt32LE(offset + 18);
    const nameEnd = offset + 30 + buffer.readUInt16LE(offset + 26);
    const name = buffer.toString('utf8', offset + 30, nameEnd);
    const start = nameEnd + buffer.readUInt16LE(offset + 28);
    const path = name.slice(folder.length);
    assert.ok(name.startsWith(folder) && !files.has(path), name);
    files.set(path, buffer.subarray(start, start + size));
    offset = start + size;
  }
  assert.equal(buffer.readUInt32LE(offset), 0x02014b50);
  return files;
}

test('学习记录服务下载包独立保留启动、基础测试和筛选验收命令', async () => {
  const bytes = await readFile(new URL('../assets/studio-study-service.zip', import.meta.url));
  const files = readArchive(bytes);
  assert.deepEqual([...files.keys()].sort(), [
    'README.md', 'package.json', 'public/app.js', 'public/index.html', 'public/shiji.webp', 'public/style.css',
    'record-store.mjs', 'server.mjs', 'tests/extension.test.mjs', 'tests/records.test.mjs',
  ]);
  const { scripts, dependencies } = JSON.parse(files.get('package.json').toString('utf8'));
  assert.equal(dependencies, undefined);
  assert.deepEqual(scripts, {
    start: 'node server.mjs',
    test: 'node --test tests/records.test.mjs',
    'check:extension': 'node --test tests/extension.test.mjs',
  });
  const readme = files.get('README.md').toString('utf8');
  assert.match(readme, /http:\/\/127\.0\.0\.1:4191\//u);
  assert.match(readme, /npm run check:extension/u);
  assert.match(readme, /筛选用例预计失败/u);
  assert.match(readme, /GET \/api\/records\?q=/u);
  assert.match(readme, /手动验收与交付/u);
});
