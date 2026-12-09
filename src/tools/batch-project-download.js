import { checkedBatchScenario } from '../../assets/stock-batch/model.mjs';
import { downloadBlob, storedZip } from './stored-zip.js';

const root='shiji-stock-batch/';
const modules=['model','player','sqlite','report','verify','serve'].map(name=>'assets/stock-batch/'+name+'.mjs');
const sourceFiles=[
  ...['src/labs/batch-savepoint.js','src/styles/batch-project.css',...modules].map(path=>[path,path]),
  ['open.mjs','assets/stock-batch/open.mjs'],
];
const encoder=new TextEncoder();
const packageFile={
  name:'shiji-stock-batch',private:true,type:'module',engines:{node:'>=24'},
  scripts:{
    start:'node assets/stock-batch/report.mjs',
    test:'node --test assets/stock-batch/verify.mjs',
    view:'node assets/stock-batch/serve.mjs',
  },
};
const index='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
  +'<meta name="viewport" content="width=device-width,initial-scale=1"><title>器材领用批次验收</title>'
  +'<link rel="stylesheet" href="src/styles/batch-project.css"></head><body class="batch-offline">'
  +'<main id="main"><header><h1>器材领用批次验收</h1><p>读取本机配置并核对批次证据。</p></header>'
  +'<div data-batch-offline>正在打开本机工作区…</div></main>'
  +'<script type="module" src="open.mjs"></script></body></html>';
const readme=[
  '# 器材领用批次验收',
  '进入解压目录，使用 Node.js 24 或更新版本。项目使用内置 SQLite，无需安装依赖。',
  '- `npm start` 读取 `scenario.json`，执行真实 SQLite 批次并输出回执、库存与读者观察。',
  '- `npm test` 核对固定案例和当前配置中的断言。',
  '- `npm run view` 在回环地址启动本机工作区。终端会显示可打开的地址，使用 Ctrl+C 结束。',
  '`scenario.json` 的 `input` 保存初始库存、通过策略和有序请求。可在 `expected` 独立声明预期的余额与有序回执编号，也可将它设为 `null`。',
  '保留通过项时，失败的领用先回到该项保存点，再继续尝试后续项。要求整批成功时，一项失败会撤回整个批次。',
  '项目在同一 WAL 文件上分别打开写者和读者。比较释放保存点后的观察、外层提交后仍在原事务中的读者，以及重开读事务后的结果。',
].join('\n\n')+'\n';

function json(value) {
  return JSON.stringify(value,null,2)+'\n';
}

export async function createBatchArchive(scenario,{fetch:fetchFile=globalThis.fetch}={}) {
  const data=checkedBatchScenario(scenario);
  const files=await Promise.all(sourceFiles.map(async([name,source])=>{
    const response=await fetchFile(new URL('../../'+source,import.meta.url),{redirect:'error'});
    if (!response.ok) throw new Error('无法读取交付文件 '+name+'。');
    return [root+name,new Uint8Array(await response.arrayBuffer())];
  }));
  const documents=[
    ['scenario.json',json(data)],['package.json',json(packageFile)],
    ['index.html',index],['README.md',readme],
  ];
  for (const [name,content] of documents) files.push([root+name,encoder.encode(content)]);
  return storedZip(files);
}

export async function downloadBatch(scenario) {
  return downloadBlob(await createBatchArchive(scenario),'拾迹器材领用批次-可运行项目.zip');
}
