import { checkedStagePacket } from '../../assets/render-stage/model.mjs';
import { downloadBlob, storedZip } from './stored-zip.js';

const files = [
  ['assets/render-stage/model.mjs','assets/render-stage/model.mjs'],
  ['assets/render-stage/player.mjs','assets/render-stage/player.mjs'],
  ['assets/render-stage/render.mjs','assets/render-stage/render.mjs'],
  ['assets/render-stage/verify.mjs','assets/render-stage/verify.mjs'],
  ['assets/render-stage/serve.mjs','assets/render-stage/serve.mjs'],
  ['open.mjs','assets/render-stage/open.mjs'],
  ['src/tools/triangle-sample.js','src/tools/triangle-sample.js'],
  ['src/styles/render-stage-project.css','src/styles/render-stage-project.css'],
];
const prefix = 'shiji-render-stage/';
const encoder = new TextEncoder();
const index = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
  + '<title>三维展台渲染实作</title><link rel="stylesheet" href="src/styles/render-stage-project.css"></head>'
  + '<body class="stage-offline"><main id="main"><header><h1>三维展台渲染实作</h1><p>本机离线工作台。通过 scene.json 修改初始场景与验收。</p></header>'
  + '<div data-offline-stage>正在读取场景…</div></main><script type="module" src="open.mjs"></script></body></html>';
const npm = { name:'shiji-render-stage', private:true, type:'module', engines:{node:'>=20'}, scripts:{
  view:'node assets/render-stage/serve.mjs', start:'node assets/render-stage/render.mjs', test:'node --test assets/render-stage/verify.mjs',
} };
const readme = [
  '# 三维展台渲染实作',
  '使用 Node.js 20 或以上，在解压后的目录运行命令。无需安装依赖。',
  '- `npm run view` 启动本机工作台。在浏览器打开命令输出的回环地址，可旋转场景并检查像素；Ctrl+C 停止。',
  '- `npm start` 用 `scene.json` 生成 `stage.ppm`，并输出当前像素的覆盖、深度、纹理坐标和颜色。PPM 使用 P6 RGB 格式。',
  '- `npm test` 验收固定例与自定预期。预期不符时退出码非零。',
  '`scene.json` 中，像素位置为整数坐标，X 取 0–95，Y 取 0–63；采样位置是像素中心。'
    + '可编辑 `scene`、`pixel` 和预期 `expected`（front、back、none 或 null）。',
  '紫色展板 A 与青色展板 B 各由两个三角形组成。模型用左上填充规则确定覆盖，用相机空间深度找最近片元。'
    + '纹理 UV 按每个顶点的倒数深度加权。屏幕线性模式用于比较两种 UV，深度模式和覆盖模式改变颜色而不改变深度判定。',
].join('\n\n') + '\n';

export async function createRenderStageArchive(packet, { fetch:fetchFile=globalThis.fetch } = {}) {
  const state=checkedStagePacket(packet);
  const copies=await Promise.all(files.map(async ([name,source])=>{
    const response=await fetchFile(new URL('../../'+source,import.meta.url),{redirect:'error'});
    if (!response.ok) throw new Error('无法读取项目资源。');
    return [prefix+name,new Uint8Array(await response.arrayBuffer())];
  }));
  for (const [name,content] of [['index.html',index],['README.md',readme],['scene.json',JSON.stringify(state,null,2)+'\n'],
    ['package.json',JSON.stringify(npm,null,2)+'\n']]) copies.push([prefix+name,encoder.encode(content)]);
  return storedZip(copies);
}

export async function downloadRenderStage(packet) {
  return downloadBlob(await createRenderStageArchive(packet),'拾迹三维展台-可运行项目.zip');
}
