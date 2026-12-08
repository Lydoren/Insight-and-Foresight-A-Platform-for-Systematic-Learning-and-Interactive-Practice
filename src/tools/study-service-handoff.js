import { checkedStudyServiceCase, checkedStudyServiceSuite } from '../../assets/study-service/cases.mjs';
import { createStudyServiceDemo } from './study-service-demo.js';
import { downloadBlob, storedZip } from './stored-zip.js';

const projectFolder = 'studio-study-service/';
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const starterFiles = [
  'README.md', 'package.json', 'public/app.js', 'public/index.html', 'public/shiji.webp',
  'public/style.css', 'record-store.mjs', 'server.mjs', 'tests/extension.test.mjs', 'tests/records.test.mjs',
];

export function runStudyServiceCase(value) {
  const { kind, task, minutes, status } = checkedStudyServiceCase(value);
  const model = createStudyServiceDemo();
  const first = model.add(task, minutes);
  const steps = [{ label: '提交', status: first.status }];
  const issues = [];
  if (first.status !== status) issues.push('期望 ' + status + '，首次提交实际返回 ' + first.status + '。');

  if (kind === 'invalid') {
    if (first.status !== 400 || first.body.error?.code !== 'INVALID_FIELDS') issues.push('这份输入需要触发字段拒绝。');
  } else {
    if (first.status !== 201 || first.body.record?.task !== task.trim() || first.body.record?.minutes !== minutes) {
      issues.push('创建结果应保留规范化标题与原分钟数。');
    }
    if (kind === 'replay' && first.status === 201) {
      const repeated = model.repeat();
      const conflict = model.changeWithSameKey();
      steps.push({ label: '同键重试', status: repeated.status }, { label: '同键冲突', status: conflict.status });
      if (repeated.status !== 200 || !repeated.body.replayed || repeated.body.record?.id !== first.body.record?.id) {
        issues.push('同键重试应返回原记录。');
      }
      if (conflict.status !== 409 || conflict.body.error?.code !== 'KEY_CONFLICT') issues.push('同键改写应返回冲突。');
    }
  }

  const list = model.list();
  const rejected = kind === 'invalid';
  if (list.count !== (rejected ? 0 : 1) || list.total !== (rejected ? 0 : minutes)) {
    issues.push('列表实际为 ' + list.count + ' 条记录，共 ' + list.total + ' 分钟。');
  }
  return { passed: issues.length === 0, steps, issues, count: list.count, total: list.total };
}

// The shipped starter uses stored ZIP entries. Only its known files are copied.
function starterEntries(bytes) {
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = new Map();
  const allowed = new Set(starterFiles.map(name => projectFolder + name));
  let offset = 0;
  while (offset + 4 <= bytes.length && header.getUint32(offset, true) === 0x04034b50) {
    if (offset + 30 > bytes.length) throw new Error('项目 ZIP 的文件头不完整。');
    const flags = header.getUint16(offset + 6, true);
    const method = header.getUint16(offset + 8, true);
    const size = header.getUint32(offset + 18, true);
    const nameLength = header.getUint16(offset + 26, true);
    const start = offset + 30 + nameLength + header.getUint16(offset + 28, true);
    if ((flags & ~0x800) || method !== 0 || size !== header.getUint32(offset + 22, true) || start + size > bytes.length) {
      throw new Error('项目 ZIP 的文件格式不符合预期。');
    }
    const name = decoder.decode(bytes.subarray(offset + 30, offset + 30 + nameLength));
    if (!allowed.has(name) || entries.has(name)) throw new Error('项目 ZIP 包含意外文件。');
    entries.set(name, bytes.subarray(start, start + size));
    offset = start + size;
  }
  if (entries.size !== allowed.size || offset + 4 > bytes.length || header.getUint32(offset, true) !== 0x02014b50) {
    throw new Error('项目 ZIP 缺少运行所需文件。');
  }
  return entries;
}

async function getBytes(fetchFile, relative) {
  const response = await fetchFile(new URL(relative, import.meta.url), { redirect: 'error' });
  if (!response.ok) throw new Error('无法读取项目交付文件。HTTP ' + response.status);
  return new Uint8Array(await response.arrayBuffer());
}

export async function createStudyServiceArchive(values, { fetch: fetchFile = globalThis.fetch } = {}) {
  const cases = checkedStudyServiceSuite(values);
  const [base, runner, contract] = await Promise.all([
    getBytes(fetchFile, '../../assets/studio-study-service.zip'),
    getBytes(fetchFile, '../../assets/study-service/check-mine.mjs'),
    getBytes(fetchFile, '../../assets/study-service/cases.mjs'),
  ]);
  const entries = starterEntries(base);
  const scriptsPath = projectFolder + 'package.json';
  const config = JSON.parse(decoder.decode(entries.get(scriptsPath)));
  config.scripts['check:mine'] = 'node --test acceptance/check-mine.mjs';
  entries.set(scriptsPath, encoder.encode(JSON.stringify(config, null, 2) + '\n'));
  const readme = projectFolder + 'README.md';
  const handoff = [
    '## 我的接口验收',
    '运行 `npm run check:mine`。修改 `acceptance/my-cases.json` 可重做用例。每项用例隔离运行。',
    '测试临时监听 127.0.0.1 的随机端口，用临时目录中的单独 JSON 文件检验 HTTP 和重启，不读写日常学习存档。',
    '`npm start` 的日常学习数据默认写入项目的 `data/study-records.json`，请在移动项目时一起备份。',
  ].join('\n\n');
  entries.set(readme, encoder.encode(decoder.decode(entries.get(readme)).trimEnd() + '\n\n' + handoff + '\n'));
  entries.set(projectFolder + 'acceptance/my-cases.json', encoder.encode(JSON.stringify({ cases }, null, 2) + '\n'));
  entries.set(projectFolder + 'acceptance/check-mine.mjs', runner);
  entries.set(projectFolder + 'acceptance/cases.mjs', contract);
  return storedZip(entries);
}

export async function downloadStudyServiceArchive(cases) {
  return downloadBlob(await createStudyServiceArchive(cases), '拾迹学习记录服务-我的接口验收.zip');
}
