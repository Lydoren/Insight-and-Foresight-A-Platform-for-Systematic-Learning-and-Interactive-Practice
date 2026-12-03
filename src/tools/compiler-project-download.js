import { checkedCompilerCase } from '../../assets/expression-cli/case-input.mjs';

const projectAssets = '../../assets/expression-cli/';
const packageFiles = [
  ['README.md', projectAssets + 'README.md'],
  ['compile.mjs', projectAssets + 'compile.mjs'],
  ['case-input.mjs', projectAssets + 'case-input.mjs'],
  ['expression-compiler.mjs', './expression-compiler.js'],
  ['fixtures/expectations.json', projectAssets + 'fixtures/expectations.json'],
  ['test/compiler.test.mjs', projectAssets + 'compiler-fixtures.mjs'],
];
const encoder = new TextEncoder();
const utf8Names = 0x0800;
const dosEpochDate = 0x0021; // ZIP's earliest date is 1980-01-01.

function crc32(bytes) {
  let checksum = 0xffffffff;
  for (const byte of bytes) {
    checksum ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      checksum = (checksum >>> 1) ^ ((checksum & 1) ? 0xedb88320 : 0);
    }
  }
  return (checksum ^ 0xffffffff) >>> 0;
}

function localHeader(name, size, checksum) {
  const header = new Uint8Array(30 + name.length);
  const fields = new DataView(header.buffer);
  fields.setUint32(0, 0x04034b50, true);
  fields.setUint16(4, 20, true);
  fields.setUint16(6, utf8Names, true);
  fields.setUint16(12, dosEpochDate, true);
  fields.setUint32(14, checksum, true);
  fields.setUint32(18, size, true);
  fields.setUint32(22, size, true);
  fields.setUint16(26, name.length, true);
  header.set(name, 30);
  return header;
}

function centralHeader(name, size, checksum, offset) {
  const header = new Uint8Array(46 + name.length);
  const fields = new DataView(header.buffer);
  fields.setUint32(0, 0x02014b50, true);
  fields.setUint16(4, 20, true);
  fields.setUint16(6, 20, true);
  fields.setUint16(8, utf8Names, true);
  fields.setUint16(14, dosEpochDate, true);
  fields.setUint32(16, checksum, true);
  fields.setUint32(20, size, true);
  fields.setUint32(24, size, true);
  fields.setUint16(28, name.length, true);
  fields.setUint32(42, offset, true);
  header.set(name, 46);
  return header;
}

function endOfDirectory(count, size, offset) {
  const footer = new Uint8Array(22);
  const fields = new DataView(footer.buffer);
  fields.setUint32(0, 0x06054b50, true);
  fields.setUint16(8, count, true);
  fields.setUint16(10, count, true);
  fields.setUint32(12, size, true);
  fields.setUint32(16, offset, true);
  return footer;
}

function storedZip(entries) {
  const parts = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;
  for (const [filename, contents] of entries) {
    const name = encoder.encode(filename);
    const checksum = crc32(contents);
    const local = localHeader(name, contents.length, checksum);
    const central = centralHeader(name, contents.length, checksum, offset);
    parts.push(local, contents);
    directory.push(central);
    offset += local.length + contents.length;
    directorySize += central.length;
  }
  return new Blob([...parts, ...directory, endOfDirectory(entries.length, directorySize, offset)], { type: 'application/zip' });
}

async function fetchPackageFile(fetchFile, filename, source) {
  try {
    const response = await fetchFile(new URL(source, import.meta.url), { redirect: 'error' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length) throw new Error('文件为空');
    return [filename, bytes];
  } catch (error) {
    throw new Error('无法读取编译器项目文件 ' + filename + '。', { cause: error });
  }
}

export async function createCompilerProjectArchive(caseData, { fetch: fetchFile = globalThis.fetch } = {}) {
  const input = checkedCompilerCase(caseData);
  const entries = await Promise.all(packageFiles.map(([filename, source]) => fetchPackageFile(fetchFile, filename, source)));
  entries.push(['case.json', encoder.encode(JSON.stringify(input, null, 2) + '\n')]);
  return storedZip(entries);
}

export async function downloadCompilerProject(caseData) {
  const archive = await createCompilerProjectArchive(caseData);
  const url = URL.createObjectURL(archive);
  const link = document.createElement('a');
  link.href = url;
  link.download = '拾迹表达式编译器.zip';
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return true;
}
