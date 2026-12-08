import {checkedPredictionOptions,readPredictionData} from '../../assets/prediction-training/model.mjs';
import {downloadBlob,storedZip} from './stored-zip.js';

const copies=[
  ['assets/prediction-training/model.mjs','assets/prediction-training/model.mjs'],
  ['assets/prediction-training/player.mjs','assets/prediction-training/player.mjs'],
  ['assets/prediction-training/report.mjs','assets/prediction-training/report.mjs'],
  ['assets/prediction-training/verify.mjs','assets/prediction-training/verify.mjs'],
  ['assets/prediction-training/serve.mjs','assets/prediction-training/serve.mjs'],
  ['open.mjs','assets/prediction-training/open.mjs'],
  ['src/tools/data-analysis.js','src/tools/data-analysis.js'],
  ['src/labs/science-models.js','src/labs/science-models.js'],
  ['src/styles/prediction-project.css','src/styles/prediction-project.css'],
];
const root='shiji-prediction-training/';
const encoder=new TextEncoder();
const config={name:'shiji-prediction-training',private:true,type:'module',engines:{node:'>=20'},
  scripts:{view:'node assets/prediction-training/serve.mjs',start:'node assets/prediction-training/report.mjs',test:'node --test assets/prediction-training/verify.mjs'}};
const index='<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  +'<title>任务耗时预测实作</title><link rel="stylesheet" href="src/styles/prediction-project.css"></head>'
  +'<body class="prediction-offline"><main id="main"><header><h1>任务耗时预测实作</h1><p>本机浏览器工作区。编辑 records.txt 与 options.json 可复算新设置。</p></header>'
  +'<div data-prediction-offline>正在读取数据…</div></main><script type="module" src="open.mjs"></script></body></html>';
const readme=[
  '# 任务耗时预测实作',
  '用 Node.js 20 或更新版本进入本目录。项目不依赖第三方包。',
  '- `npm run view` 启动本机浏览器工作区，打开命令输出的地址。Ctrl+C 停止。',
  '- `npm start` 输出候选梯度、训练换算、验证选参、留出残差和阈值结果。',
  '- `npm test` 回归固定样例、分段独立性、作者数据和自定 MAE 上限。自定验收失败时退出码非零。',
  '`records.txt` 保存原始 UTF-8 CSV/TSV。需要 split、items、minutes 三列。split 的取值为 train、validation、holdout。'
    +'项数为整数，耗时采用分钟。空白排除，0 保留。',
  '训练用训练段拟合均值和总体尺度，以半均方损失进行 24 次批量梯度更新。候选学习率 0.05、0.2、0.6 的最终结果由验证 MAE 选定。'
    +'留出段仅比较原单位误差。没有有效验证或训练尺度为零时，拟合结果不可估。',
  '`options.json` 的 `anomalyLimit` 设定残差提示阈值，`maeLimit` 是可选验收上限（null 表示不设）。命令复跑时可修改文件。',
].join('\n\n')+'\n';

export async function createPredictionArchive(source,input,{fetch:fetchFile=globalThis.fetch}={}) {
  readPredictionData(source);
  const options=checkedPredictionOptions(input);
  const entries=await Promise.all(copies.map(async([name,path])=>{
    const response=await fetchFile(new URL('../../'+path,import.meta.url),{redirect:'error'});
    if(!response.ok)throw new Error('无法读取项目文件 '+path+'。');
    return [root+name,new Uint8Array(await response.arrayBuffer())];
  }));
  for(const [name,data] of [['package.json',JSON.stringify(config,null,2)+'\n'],['index.html',index],['README.md',readme],
    ['records.txt',source],['options.json',JSON.stringify(options,null,2)+'\n']])entries.push([root+name,encoder.encode(data)]);
  return storedZip(entries);
}

export async function downloadPrediction(source,options) {
  return downloadBlob(await createPredictionArchive(source,options),'拾迹任务耗时预测-可运行项目.zip');
}
