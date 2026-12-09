import {checkedJournalScenario} from '../../assets/durable-journal/model.mjs';
import {downloadBlob,storedZip} from './stored-zip.js';

const prefix='shiji-durable-journal/';
const assets=['model','player','store','journal','verify','serve'].map(file=>['assets/durable-journal/'+file+'.mjs','assets/durable-journal/'+file+'.mjs']);
assets.push(['open.mjs','assets/durable-journal/open.mjs'],['src/styles/journal-project.css','src/styles/journal-project.css']);
const encoder=new TextEncoder();
const settings={name:'shiji-durable-journal',private:true,type:'module',engines:{node:'>=20'},scripts:{
  start:'node assets/durable-journal/journal.mjs',view:'node assets/durable-journal/serve.mjs',test:'node --test assets/durable-journal/verify.mjs',
  append:'node assets/durable-journal/journal.mjs append',inspect:'node assets/durable-journal/journal.mjs inspect',
}};
const index='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  +'<title>可恢复记录簿实作</title><link rel="stylesheet" href="src/styles/journal-project.css"></head>'
  +'<body class="journal-offline"><main id="main"><header><h1>可恢复记录簿实作</h1><p>本机演示使用与 Node 日志相同的帧与恢复模型。</p></header>'
  +'<div data-journal-offline>正在读取场景…</div></main><script type="module" src="open.mjs"></script></body></html>';
const docs=[
  '# 可恢复记录簿实作',
  '使用 Node.js 20 或以上。在解压后的目录运行命令，无需安装依赖。',
  '- `npm start` 从 `scenario.json` 读取自定场景，在真实临时文件模拟留下的字节并关闭重开。与自定预期不一致时退出码非零。',
  '- `npm test` 验证同步确认、代表性截断位置、去重、拒绝损坏追加及自定预期。',
  '- `npm run view` 启动可本机打开的浏览器演示，Ctrl+C 停止。此页面操作的是模拟字节。',
  '- `npm run append -- journal.bin transaction.json` 追加事务。相同编号、相同操作可安全重试。'
    +'支持 `npm run inspect -- journal.bin` 只读核对状态。',
  '磁盘上每帧包含 16 字节头：4 字节 JNL1、4 字节正文长度、4 字节正文 CRC32、4 字节头 CRC32。'
    +'正文是 UTF-8 的事务编号和有序 SET/DEL 操作。完整且校验通过才一起应用；末尾字节不足回到已验证前缀。'
    +'完整校验错误和冲突都停止恢复，写入命令会拒绝追加。CRC32 用于检测常见损坏。',
  '一个本机文件只由一个写者使用。写命令在 FileHandle.sync() 成功后返回确认。'
    +'测试覆盖临时文件、代表性中断字节与关闭重开；文件系统、目录项和设备的物理掉电保证属于额外验证范围。',
].join('\n\n')+'\n';

export async function createJournalArchive(input,{fetch:fetchFile=globalThis.fetch}={}){
  const scenario=checkedJournalScenario(input);
  const entries=await Promise.all(assets.map(async ([name,source])=>{
    const response=await fetchFile(new URL('../../'+source,import.meta.url),{redirect:'error'});
    if(!response.ok)throw new Error('无法下载项目文件 '+name+'。');
    return [prefix+name,new Uint8Array(await response.arrayBuffer())];
  }));
  const asJson=value=>JSON.stringify(value,null,2)+'\n';
  for(const [name,value] of [['package.json',asJson(settings)],['index.html',index],['README.md',docs],
    ['scenario.json',asJson(scenario)],['transaction.json',asJson(scenario.transaction)]])entries.push([prefix+name,encoder.encode(value)]);
  return storedZip(entries);
}

export async function downloadJournal(scenario){
  return downloadBlob(await createJournalArchive(scenario),'拾迹可恢复记录簿-可运行项目.zip');
}
