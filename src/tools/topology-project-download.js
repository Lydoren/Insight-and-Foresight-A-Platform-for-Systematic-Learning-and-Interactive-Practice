import {checkedTopology} from '../../assets/topology-acceptance/model.mjs';
import {downloadBlob,storedZip} from './stored-zip.js';

const root='shiji-topology-acceptance/';
const files=['model','player','report','verify','serve'].map(file=>['assets/topology-acceptance/'+file+'.mjs','assets/topology-acceptance/'+file+'.mjs']);
files.push(['open.mjs','assets/topology-acceptance/open.mjs'],['src/styles/topology-project.css','src/styles/topology-project.css']);
const encoder=new TextEncoder();
const packageConfig={name:'shiji-topology-acceptance',private:true,type:'module',engines:{node:'>=20'},scripts:{
  start:'node assets/topology-acceptance/report.mjs',
  report:'node assets/topology-acceptance/report.mjs topology.json report.json',
  test:'node --test assets/topology-acceptance/verify.mjs',view:'node assets/topology-acceptance/serve.mjs',
}};
const index='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  +'<title>教学拓扑验收实作</title><link rel="stylesheet" href="src/styles/topology-project.css"></head>'
  +'<body class="topology-offline"><main id="main"><header><h1>教学拓扑验收实作</h1><p>本机工作区使用 topology.json 中的拓扑与断言。</p></header>'
  +'<div data-topology-offline>正在读取拓扑…</div></main><script type="module" src="open.mjs"></script></body></html>';
const readme=[
  '# 教学拓扑验收实作',
  '进入解压目录，使用 Node.js 20 或更新版本。无需安装依赖。',
  '- `npm test` 检查固定示例及 `topology.json` 中自己写的整条路径、状态与剩余 TTL。',
  '- `npm start` 直接打印 JSON 报告，`npm run report` 同时将报告写入 `report.json`。有失败用例时退出码为 1，报告仍保留首个差异。',
  '- `npm run view` 在回环地址启动编辑工作区。退出使用 Ctrl+C。用浏览器临时调整后的结果与磁盘文件分开，可直接编辑 `topology.json` 后复跑命令。',
  '目的地址限 RFC 5737 文档段。路由表 `primary`、`backup` 分开，每行有 at、prefix 与 next。'
    +'next 是另一设备名或 direct。R4 连接 198.51.100.0/24；198.51.100.1 是 R4 自身。',
  '到设备自身先本地交付。否则查最长前缀、检查链路或直连，再减 TTL。TTL 减到 0 时，路径停在当前路由器。'
    +'链路断开保持 TTL，停止处理；需要手动改路由或明确选备用表。模型不主动发送网络分组。',
  '报告先对路径逐节点比较，再看状态和剩余 TTL。每条测试流可独立选择路由表。',
].join('\n\n')+'\n';

export async function createTopologyArchive(input,{fetch:fetchFile=globalThis.fetch}={}){
  const data=checkedTopology(input);
  const entries=await Promise.all(files.map(async([name,source])=>{
    const response=await fetchFile(new URL('../../'+source,import.meta.url),{redirect:'error'});
    if(!response.ok)throw new Error('无法读取交付文件 '+name+'。');
    return [root+name,new Uint8Array(await response.arrayBuffer())];
  }));
  const json=value=>JSON.stringify(value,null,2)+'\n';
  for(const [name,text] of [['topology.json',json(data)],['package.json',json(packageConfig)],['index.html',index],['README.md',readme]])entries.push([root+name,encoder.encode(text)]);
  return storedZip(entries);
}
export async function downloadTopology(data){
  return downloadBlob(await createTopologyArchive(data),'拾迹教学拓扑验收-可运行项目.zip');
}
