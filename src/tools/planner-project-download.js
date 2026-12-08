import { checkedPlanCase } from '../../assets/task-planner/model.mjs';
import { downloadBlob, storedZip } from './stored-zip.js';

const encoder = new TextEncoder();
const templates = ['model.mjs', 'planner.mjs', 'verify.mjs'];
const folder = 'shiji-task-planner/';
const npmConfig = { name: 'shiji-task-planner', private: true, type: 'module', engines: { node: '>=20' },
  scripts: { start: 'node planner.mjs', test: 'node --test verify.mjs' } };
const guide = [
  '# 任务取舍实作',
  '解压后进入本目录，使用 Node.js 20 或更新版本。项目只使用 Node 内置模块。',
  '运行 `npm start`，读取 `case.json` 并显示手选、最优见证、可行方案、时间变化和独立验收。也可以运行 `node planner.mjs other-case.json`。',
  '运行 `npm test`，核对固定教学基线、见证中的任务与总耗时、枚举与独立 0/1 动态规划，以及你写入的收益预期。',
  '`case.json` 的 `plan` 包含整数小时预算 `budget` 与 1–8 个任务。任务编号是 A–H 且唯一，耗时 1–24 小时，收益 0–99 分。'
    + '`selected` 标记学习者手选，`mandatory` 标记必做。每项任务只能取一次。',
  '`change` 用一个任务编号和调整后的 `hours` 表示时长变化，原任务清单仍作为基准。`check` 可选填 `stage` 为 `baseline` 或 `changed`，'
    + '`value` 是你独立算出的收益，`null` 代表无可行方案。程序发现验收不符会返回非零退出码。',
  '同等收益优先总时长较短的方案，仍相同按输入顺序的子集编号选出一个见证。输出同时保留符合约束的其他方案。',
].join('\n\n') + '\n';

async function readSource(fetchFile, filename) {
  const response = await fetchFile(new URL('../../assets/task-planner/' + filename, import.meta.url), { redirect: 'error' });
  if (!response.ok) throw new Error('无法读取项目文件 ' + filename + '。');
  return [folder + filename, new Uint8Array(await response.arrayBuffer())];
}

export async function createPlannerArchive(input, { fetch: fetchFile = globalThis.fetch } = {}) {
  const data = checkedPlanCase(input);
  const files = await Promise.all(templates.map(filename => readSource(fetchFile, filename)));
  files.push([folder + 'package.json', encoder.encode(JSON.stringify(npmConfig, null, 2) + '\n')]);
  files.push([folder + 'case.json', encoder.encode(JSON.stringify(data, null, 2) + '\n')]);
  files.push([folder + 'README.md', encoder.encode(guide)]);
  return storedZip(files);
}

export async function downloadPlanner(input) {
  return downloadBlob(await createPlannerArchive(input), '拾迹任务取舍-Node项目.zip');
}
