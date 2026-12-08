import { downloadBlob, storedZip } from './stored-zip.js';
import { checkedCompilerCase, checkedCompilerSuite } from '../../assets/expression-cli/case-input.mjs';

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

export async function createCompilerProjectArchive(caseData, { fetch: fetchFile = globalThis.fetch, checks=[] } = {}) {
  const input = checkedCompilerCase(caseData);
  const suite=checkedCompilerSuite(checks);
  const entries = await Promise.all(packageFiles.map(([filename, source]) => fetchPackageFile(fetchFile, filename, source)));
  entries.push(['case.json', encoder.encode(JSON.stringify(input, null, 2) + '\n')]);
  entries.push(['fixtures/learner-cases.json', encoder.encode(JSON.stringify(suite, null, 2) + '\n')]);
  return storedZip(entries);
}

export async function downloadCompilerProject(caseData, checks) {
  const archive = await createCompilerProjectArchive(caseData,{checks});
  return downloadBlob(archive, '拾迹表达式编译器.zip');
}
