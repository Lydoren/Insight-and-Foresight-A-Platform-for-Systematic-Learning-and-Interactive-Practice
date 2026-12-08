import { checkedDashboardExpectation, checkedDashboardFilters, dashboardCSV, dashboardView, readDashboardData } from '../../assets/data-dashboard/model.mjs';
import { downloadBlob, storedZip } from './stored-zip.js';

const files = [
  'assets/data-dashboard/model.mjs',
  'assets/data-dashboard/dashboard.mjs',
  'assets/data-dashboard/verify.mjs',
  'src/tools/data-analysis.js',
  'src/labs/science-models.js',
];
const root = 'shiji-data-dashboard/';
const encoder = new TextEncoder();
const config = { name:'shiji-data-dashboard', private:true, type:'module', engines:{ node:'>=20' },
  scripts:{ start:'node assets/data-dashboard/dashboard.mjs', test:'node --test assets/data-dashboard/verify.mjs' } };
const readme = [
  '# 数据看板实作',
  '解压后进入本目录，使用 Node.js 20 或更新版本。依赖均来自 Node 内置模块。',
  '运行 `npm start`，输出当前标题、筛选条件、记录、有效分母、均值与各组比较。运行 `npm test`，核对固定教学样例、导入数据与自定预期。',
  '修改 `records.txt` 可重跑数据，内容采用 UTF-8 的 CSV 或 TSV，表头为日期、分组、数值，也支持 date、group、value。'
    + '日期使用 YYYY-MM-DD；缺失数值留空；数字 0 计入均值分母。',
  '`filters.json` 的 `group`、`from` 和 `to` 为空字符串时表示不限，日期端点计入筛选。'
    + '`expectation` 可填 `valid` 与四位小数以内的展示均值 `mean`，无有效值时 `mean` 用 `null`。整条预期可用 `null` 关闭。',
  '`selected.csv` 是当前筛选结果，表格软件可直接打开。为便于手工核对，若分组名称看起来像表格公式，导出时会加一个前置单引号。'
    + '重新运行以 `records.txt` 和 `filters.json` 为准。可以运行 `node assets/data-dashboard/dashboard.mjs other.tsv filters.json` 指定另一份原始数据。',
].join('\n\n') + '\n';

async function readPackageFile(fetchFile, path) {
  const response = await fetchFile(new URL('../../' + path, import.meta.url), { redirect:'error' });
  if (!response.ok) throw new Error('无法读取项目中的 ' + path + '。');
  return [root + path, new Uint8Array(await response.arrayBuffer())];
}

export async function createDashboardArchive(source, options, { fetch:fetchFile = globalThis.fetch } = {}) {
  const filters = checkedDashboardFilters(options?.filters);
  const expectation = checkedDashboardExpectation(options?.expectation);
  const current = dashboardView(readDashboardData(source), filters);
  const entries = await Promise.all(files.map(path => readPackageFile(fetchFile, path)));
  entries.push([root + 'package.json', encoder.encode(JSON.stringify(config, null, 2) + '\n')]);
  entries.push([root + 'records.txt', encoder.encode(source)]);
  entries.push([root + 'filters.json', encoder.encode(JSON.stringify({filters,expectation}, null, 2) + '\n')]);
  entries.push([root + 'selected.csv', encoder.encode(dashboardCSV(current.rows))]);
  entries.push([root + 'README.md', encoder.encode(readme)]);
  return storedZip(entries);
}

export async function downloadDashboard(source, options) {
  return downloadBlob(await createDashboardArchive(source, options), '拾迹数据看板-Node项目.zip');
}
