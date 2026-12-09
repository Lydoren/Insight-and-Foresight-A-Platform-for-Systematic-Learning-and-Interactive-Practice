export const packetRouteExerciseId='packet-route-trace';
const experimentRoute='#/experiments/packetRoute';
const routerId=/^[A-Z][A-Z0-9]{0,7}$/u;
const ipPattern=/^(0|[1-9]\d{0,2})(?:\.(0|[1-9]\d{0,2})){3}$/u;
const documentationNetworks=['192.0.2.','198.51.100.','203.0.113.'];
const maxTtl=32;
const maxRows=8;

export const packetRouters=Object.freeze(['R1','R2','R3','R4']);
export const packetLinks=Object.freeze([['R1','R2'],['R2','R3'],['R1','R4'],['R4','R3']].map(Object.freeze));
const defaultRoutes={
  R1:[['0.0.0.0/0','R4'],['198.51.100.0/24','R4'],['198.51.100.0/25','R2'],['198.51.100.128/25','R4']],
  R2:[['198.51.100.0/24','R3']],
  R3:[['198.51.100.0/24','direct']],
  R4:[['198.51.100.0/24','R3'],['203.0.113.0/24','direct']],
};
export const packetPresets=Object.freeze([
  {id:'normal',label:'正常到达'},
  {id:'link-down',label:'链路断开'},
  {id:'no-route',label:'缺少路由'},
  {id:'loop',label:'循环耗尽'},
].map(Object.freeze));

const validRouter=value=>typeof value==='string'&&routerId.test(value);
const validHop=value=>value==='direct'||validRouter(value);
export const packetEdgeKey=(a,b)=>[a,b].sort().join('–');

export function packetIPv4(value) {
  if (typeof value!=='string'||!ipPattern.test(value)) return null;
  const bytes=value.split('.').map(Number);
  return bytes.some(byte=>byte>255)?null:bytes.reduce((sum,byte)=>sum*256+byte,0);
}

export function packetPrefix(value) {
  if(typeof value!=='string') return null;
  const match=/^([^/]+)\/(0|[1-9]\d?)$/u.exec(value);
  if(!match) return null;
  const address=packetIPv4(match[1]),bits=Number(match[2]);
  if(address===null||bits>32) return null;
  const size=2**(32-bits);
  const lower=Math.floor(address/size)*size;
  return {bits,lower,upper:lower+size-1};
}

export function isDocumentPacketAddress(value) {
  return packetIPv4(value)!==null&&documentationNetworks.some(network=>value.startsWith(network));
}

export function comparePacketRoutes(rows,destination) {
  const address=packetIPv4(destination);
  if (address===null) return {candidates:[],winner:null};
  let winner=null;
  const candidates=(rows??[]).map(([prefix,next],index)=>{
    const block=packetPrefix(prefix);
    const match=Boolean(block&&address>=block.lower&&address<=block.upper);
    const row={prefix,next,index,bits:block?.bits??null,match};
    if(match&&(!winner||row.bits>winner.bits)) winner=row;
    return row;
  });
  return {candidates,winner};
}

function readInput(input) {
  const {start,destination,ttl,routes,links}=input??{};
  if(!validRouter(start)||!isDocumentPacketAddress(destination)||!Number.isInteger(ttl)||ttl<1||ttl>maxTtl
    || !routes || typeof routes!=='object'||Array.isArray(routes)||!Array.isArray(links)) return null;
  for(const [router,rows] of Object.entries(routes)) {
    if(!validRouter(router)||!Array.isArray(rows)
      ||!rows.every(row=>Array.isArray(row)&&row.length===2&&packetPrefix(row[0])&&validHop(row[1]))) return null;
  }
  if(!links.every(link=>Array.isArray(link)&&link.length===2&&link.every(validRouter)&&link[0]!==link[1])) return null;
  return {start,destination,ttl,routes,links};
}

export function tracePacketRoute(input) {
  const config=readInput(input);
  if(!config) return null;
  const {destination,routes}=config;
  const enabled=new Set(config.links.map(link=>packetEdgeKey(...link)));
  const tableAt=router=>comparePacketRoutes(Object.hasOwn(routes,router)?routes[router]:null,destination);
  let router=config.start,ttl=config.ttl,path=[router];
  const frames=[{step:0,router,path,ttlBefore:ttl,ttlAfter:ttl,status:'ready',...tableAt(router),via:null}];
  while (ttl>0) {
    const {candidates,winner}=tableAt(router);
    const via=winner?.next??null;
    const ttlBefore=ttl;
    let status;
    if(!winner) status='no-route';
    else if(via!=='direct'&&!enabled.has(packetEdgeKey(router,via))) status='link-down';
    else {
      ttl--;
      if(ttl===0) status='ttl-expired';
      else status=via==='direct'?'delivered':'forward';
    }
    frames.push({step:frames.length,router,path,ttlBefore,ttlAfter:ttl,status,candidates,winner,via});
    if(status!=='forward') return {frames,result:{path,status,ttl}};
    router=via;
    path=[...path,router];
  }
  return null;
}

export function packetRouteResult(input) {
  return tracePacketRoute(input)?.result??null;
}

function validLabPrefix(value) {
  const block=packetPrefix(value);
  if(!block) return false;
  if(value==='0.0.0.0/0') return true;
  const address=value.split('/')[0];
  return block.bits>=24&&isDocumentPacketAddress(address)&&packetIPv4(address)===block.lower;
}

export function validatePacketConfig(input) {
  const info=readInput(input);
  if(!info||!packetRouters.includes(info.start)) return null;
  const available=new Set(packetLinks.map(link=>packetEdgeKey(...link)));
  const active=new Set(info.links.map(link=>packetEdgeKey(...link)));
  if(active.size!==info.links.length||[...active].some(key=>!available.has(key))) return null;
  const routes=Object.fromEntries(packetRouters.map(id=>[id,Object.hasOwn(info.routes,id)?info.routes[id]:[]]));
  if(Object.keys(info.routes).some(id=>!packetRouters.includes(id))||Object.values(routes).some(rows=>rows.length>maxRows
      ||rows.some(([prefix,next])=>!validLabPrefix(prefix)||(next!=='direct'&&!packetRouters.includes(next))))) return null;
  for (const [id,rows] of Object.entries(routes)) {
    if(rows.some(([,next])=>next===id)) return null;
    routes[id]=rows.map(row=>[...row]);
  }
  return {...info,routes,links:packetLinks.filter(link=>active.has(packetEdgeKey(...link))).map(link=>[...link])};
}

export function packetPreset(id) {
  if(!packetPresets.some(item=>item.id===id)) return null;
  const config=validatePacketConfig({start:'R1',destination:'198.51.100.42',ttl:6,routes:defaultRoutes,links:packetLinks});
  if(id==='link-down') config.links=config.links.filter(link=>packetEdgeKey(...link)!==packetEdgeKey('R2','R3'));
  else if(id==='no-route') config.routes.R2=[];
  else if(id==='loop') {
    config.routes.R2=[['198.51.100.0/24','R1']];
    config.ttl=4;
  }
  return config;
}

export function formatPacketEditor(routes) {
  return packetRouters.flatMap(id=>routes[id].map(row=>[id,...row].join(' '))).join('\n');
}

export function parsePacketEditor(text) {
  if(typeof text!=='string'||text.length>1350) return {error:'路由表最多支持每台路由器八项。'};
  const routes=Object.fromEntries(packetRouters.map(id=>[id,[]]));
  for(const [index,line] of text.split(/\r?\n/u).entries()) {
    if(!line.trim()) continue;
    const row=line.trim().split(/\s+/u);
    const [id,prefix,next]=row;
    if(row.length!==3||!Object.hasOwn(routes,id)||!validLabPrefix(prefix)
      ||(next!=='direct'&&(!packetRouters.includes(next)||next===id))) {
      return {error:'第 '+(index+1)+' 行无效。请填写路由器、规范的文档网段或 /0、下一跳，空格分隔。'};
    }
    if(routes[id].length>=maxRows) return {error:id+' 最多可以填写八项。'};
    routes[id].push([prefix,next]);
  }
  return {routes};
}

function replayState(config,step) {
  const normalized=validatePacketConfig(config);
  const trace=normalized?tracePacketRoute(normalized):null;
  const frame=Number.isInteger(step)&&step>=0?trace?.frames[step]:null;
  return frame?{config:normalized,frame,trace}:null;
}

function encode(config,step) {
  const entry=replayState(config,step);
  if(!entry) return '';
  const {start,destination,ttl,routes,links}=entry.config;
  const pack=[start,destination,ttl,packetRouters.map(router=>routes[router]),links];
  const ascii=JSON.stringify(pack);
  return 'v1.'+btoa(ascii).replaceAll('+','-').replaceAll('/','_').replace(/=+$/u,'')+'.'+step;
}

export function readPacketRouteReplay(token) {
  if(typeof token!=='string'||token.length>2000||!/^v1\.[a-zA-Z0-9_-]+\.(0|[1-9]\d?)$/u.test(token)) return null;
  try {
    const [,embedded,index]=token.split('.');
    const unpacked=JSON.parse(atob(embedded.replaceAll('-','+').replaceAll('_','/')));
    if(!Array.isArray(unpacked)||unpacked.length!==5) return null;
    const [start,destination,ttl,tables,links]=unpacked;
    if(!Array.isArray(tables)||tables.length!==packetRouters.length) return null;
    const routes=Object.fromEntries(packetRouters.map((router,i)=>[router,tables[i]]));
    const step=Number(index);
    const config=validatePacketConfig({start,destination,ttl,routes,links});
    return config&&encode(config,step)===token?{parameters:{config},step}:null;
  } catch {
    return null;
  }
}

export function packetRouteReplayHref(config,step) {
  const token=encode(config,step);
  return token?experimentRoute+'/replay/'+token:'';
}

export function packetRouteCodingHref(config,step) {
  const token=encode(config,step);
  return '#/code/'+packetRouteExerciseId+(token?'/trace/'+token:'');
}

export function packetRouteCodingCase(token) {
  const session=readPacketRouteReplay(token);
  if(!session) return null;
  const {config}=session.parameters;
  return {label:'当前拓扑的逐跳追踪',input:config,expected:packetRouteResult(config),
    replay:{href:packetRouteReplayHref(config,session.step),label:'返回原拓扑与观察步骤'},
    note:'路径只包含触及的路由器。从同一配置复算最终状态和停止时的 TTL。'};
}

export function packetRouteEvidence(config,step) {
  const entry=replayState(config,step);
  if(!entry) return null;
  const {frame,trace}=entry;
  return {experiment:'packetRoute',version:1,input:entry.config,step,
    observed:{path:frame.path,status:frame.status,ttl:frame.ttlAfter},
    hops:trace.frames.slice(1,step+1),result:trace.result,replay:packetRouteReplayHref(config,step)};
}
