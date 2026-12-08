import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';

const files=new Map([
  ['/',['index.html','text/html']],
  ['/open.mjs',['open.mjs','text/javascript']],
  ['/records.txt',['records.txt','text/plain']],
  ['/options.json',['options.json','application/json']],
  ['/assets/prediction-training/player.mjs',['assets/prediction-training/player.mjs','text/javascript']],
  ['/assets/prediction-training/model.mjs',['assets/prediction-training/model.mjs','text/javascript']],
  ['/src/tools/data-analysis.js',['src/tools/data-analysis.js','text/javascript']],
  ['/src/labs/science-models.js',['src/labs/science-models.js','text/javascript']],
  ['/src/styles/prediction-project.css',['src/styles/prediction-project.css','text/css']],
]);
const root=new URL('../../',import.meta.url);
const port=process.env.PORT??'4197';
if(!/^\d{1,5}$/u.test(port)||Number(port)>65535)throw new Error('PORT 须为 0 至 65535 的整数。');
const server=createServer(async(request,response)=>{
  if(request.method!=='GET'||request.headers.host!=='127.0.0.1:'+server.address().port){response.writeHead(403).end();return;}
  const file=files.get(request.url);
  if(!file){response.writeHead(request.url==='/favicon.ico'?204:404).end();return;}
  try{
    const data=await readFile(new URL(file[0],root));
    response.writeHead(200,{'Content-Type':file[1]+'; charset=utf-8',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}).end(data);
  }catch{response.writeHead(500).end();}
});
server.listen(Number(port),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
