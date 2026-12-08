import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const allowed = new Map([
  ['/',['index.html','text/html']],
  ['/open.mjs',['open.mjs','text/javascript']],
  ['/scene.json',['scene.json','application/json']],
  ['/assets/render-stage/player.mjs',['assets/render-stage/player.mjs','text/javascript']],
  ['/assets/render-stage/model.mjs',['assets/render-stage/model.mjs','text/javascript']],
  ['/src/tools/triangle-sample.js',['src/tools/triangle-sample.js','text/javascript']],
  ['/src/styles/render-stage-project.css',['src/styles/render-stage-project.css','text/css']],
]);
const root = new URL('../../',import.meta.url);
const requested = process.env.PORT ?? '4196';
if (!/^\d{1,5}$/u.test(requested) || Number(requested)>65535) throw new Error('PORT 须为 0 至 65535 的整数。');

const server=createServer(async (request,response)=>{
  if (request.method!=='GET' || request.headers.host!=='127.0.0.1:'+server.address().port) {
    response.writeHead(403).end();
    return;
  }
  const file=allowed.get(request.url);
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  try {
    const data=await readFile(new URL(file[0],root));
    response.writeHead(200,{
      'Content-Type':file[1]+'; charset=utf-8',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':'no-store',
    }).end(data);
  } catch {
    response.writeHead(500).end();
  }
});
server.listen(Number(requested),'127.0.0.1',()=>{
  console.log('http://127.0.0.1:'+server.address().port+'/');
});
