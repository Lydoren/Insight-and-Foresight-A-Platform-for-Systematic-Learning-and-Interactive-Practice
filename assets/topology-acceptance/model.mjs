export const topologyRouters=Object.freeze(['R1','R2','R3','R4']);
export const topologyTables=Object.freeze({primary:'主路由表',backup:'备用路由表'});
export const topologyStatuses=Object.freeze({
  delivered:'已交付','no-route':'无路由','link-down':'链路不可用','ttl-expired':'TTL 耗尽','not-direct':'直连网段不匹配',
});
export const topologyTargets=Object.freeze({R1:'192.0.2.1',R2:'192.0.2.2',R3:'192.0.2.3',R4:'198.51.100.1'});
export const topologyLinks=Object.freeze(['R1–R2','R1–R3','R1–R4','R2–R3','R2–R4','R3–R4']);
const documentation=['192.0.2','198.51.100','203.0.113'].map(prefix=>parseAddress(prefix+'.0'));
const destination='198.51.100.42';
const packet=(id,label,start,table,ttl,path,status,remaining,dest=destination)=>({
  id,label,start,table,ttl,destination:dest,expected:{path,status,remaining},
});

export const topologyExample={
  links:{'R1–R2':true,'R1–R3':true,'R1–R4':false,'R2–R3':false,'R2–R4':true,'R3–R4':true},
  routes:{
    primary:[
      {at:'R1',prefix:'198.51.100.0/24',next:'R3'},
      {at:'R1',prefix:'198.51.100.0/25',next:'R2'},
      {at:'R2',prefix:'198.51.100.0/24',next:'R4'},
      {at:'R3',prefix:'198.51.100.0/24',next:'R4'},
      {at:'R4',prefix:'198.51.100.0/24',next:'direct'},
    ],
    backup:[
      {at:'R1',prefix:'198.51.100.0/24',next:'R3'},
      {at:'R3',prefix:'198.51.100.0/24',next:'R4'},
      {at:'R4',prefix:'198.51.100.0/24',next:'direct'},
    ],
  },
  flows:[
    packet('F1','主表转发','R1','primary',6,['R1','R2','R4',destination],'delivered',3),
    packet('F2','备表转发','R1','backup',6,['R1','R3','R4',destination],'delivered',3),
    packet('F3','直连交付','R4','primary',6,['R4',destination],'delivered',5),
    packet('F4','TTL 耗尽','R1','primary',2,['R1','R2'],'ttl-expired',0),
    packet('F5','无路由','R1','primary',6,['R1'],'no-route',6,'203.0.113.42'),
    packet('F6','本地交付','R4','primary',1,['R4'],'delivered',1,topologyTargets.R4),
  ],
};

function parseAddress(input){
  if(typeof input!=='string')throw new Error('请输入 IPv4 地址。');
  const parts=input.trim().split('.');
  if(parts.length!==4||parts.some(part=>!/^(?:0|[1-9]\d{0,2})$/u.test(part)||Number(part)>255))throw new Error('请输入有效的点分十进制 IPv4 地址。');
  return parts.reduce((sum,part)=>sum*256+Number(part),0);
}
function docAddress(address){
  return documentation.some(prefix=>(address>>>8)===(prefix>>>8));
}
function destinationField(value){
  const address=parseAddress(value);
  if(!docAddress(address))throw new Error('目标必须使用 RFC 5737 文档地址段。');
  return value.trim();
}
function parsePrefix(input){
  if(typeof input!=='string')throw new Error('请输入 CIDR 前缀。');
  const [base,length,...rest]=input.trim().split('/');
  const ip=parseAddress(base);
  if(rest.length||!(/^(?:0|[1-9]\d?)$/u.test(length??'')))throw new Error('请输入合法 CIDR，例如 198.51.100.0/25。');
  const bits=Number(length);
  if(bits>32||(!(bits===0&&ip===0)&&(bits<24||!docAddress(ip))))throw new Error('路由前缀须是文档地址中的 /24 至 /32，或默认 0.0.0.0/0。');
  const mask=bits===0?0:(0xffffffff<<(32-bits))>>>0;
  if(((ip&mask)>>>0)!==ip)throw new Error('CIDR 须填写网络地址，主机位必须为 0。');
  return {prefix:base+'/'+bits,bits,mask,ip};
}
function integer(value,min,max,label){
  if(!Number.isInteger(value)||value<min||value>max)throw new Error(label+'应为 '+min+' 至 '+max+' 的整数。');
  return value;
}

function checkedFlow(input){
  const {id,label,start,table,ttl,expected}=input??{};
  if(typeof id!=='string'||!/^[A-Z][A-Za-z0-9_-]{0,15}$/u.test(id))throw new Error('测试流编号须以大写字母开头，最多 16 位。');
  if(typeof label!=='string'||!label.trim()||label.length>32)throw new Error('测试流名称须为 1 至 32 个字符。');
  if(!topologyRouters.includes(start)||!Object.hasOwn(topologyTables,table))throw new Error('请选择起点与静态路由表。');
  if(!Array.isArray(expected?.path)||expected.path.length<1||expected.path.length>33)throw new Error('预期路径至少填一个节点，最多 33 个节点。');
  if(!Object.hasOwn(topologyStatuses,expected.status))throw new Error('请选择预期状态。');
  return {id,label:label.trim(),start,table,destination:destinationField(input.destination),ttl:integer(ttl,1,32,'进入 TTL'),expected:{
    path:expected.path.map(item=>topologyRouters.includes(item)?item:destinationField(item)),status:expected.status,
    remaining:integer(expected.remaining,0,32,'预期剩余 TTL'),
  }};
}

export function checkedTopology(input=topologyExample){
  const links=Object.fromEntries(topologyLinks.map(key=>{
    const on=input?.links?.[key];
    if(typeof on!=='boolean')throw new Error('请明确设置链路 '+key+' 的开关。');
    return [key,on];
  }));
  const routes=Object.fromEntries(Object.keys(topologyTables).map(key=>{
    const rows=input?.routes?.[key];
    if(!Array.isArray(rows)||rows.length>24)throw new Error(topologyTables[key]+'最多可有 24 条路由。');
    const seen=new Set();
    return [key,rows.map(row=>{
      if(!topologyRouters.includes(row?.at)||(row.next!=='direct'&&!topologyRouters.includes(row.next))||row.at===row.next)throw new Error('路由器与下一跳须有效，下一跳不能是自己。');
      const {prefix}=parsePrefix(row.prefix);
      const routeKey=row.at+'|'+prefix;
      if(seen.has(routeKey))throw new Error(topologyTables[key]+'中 '+row.at+' 的 '+prefix+' 重复。');
      seen.add(routeKey);
      return {at:row.at,prefix,next:row.next};
    })];
  }));
  if(!Array.isArray(input?.flows)||input.flows.length<1||input.flows.length>12)throw new Error('测试流须在 1 至 12 条之间。');
  const flows=input.flows.map(checkedFlow);
  if(new Set(flows.map(flow=>flow.id)).size!==flows.length)throw new Error('测试流编号不能重复。');
  return {links,routes,flows};
}

function routePacket(links,rows,flow) {
  const target=parseAddress(flow.destination);
  const path=[flow.start],steps=[];
  let current=flow.start,remaining=flow.ttl;
  let status;
  const finish=(state,record)=>{
    if(record)steps.push(record);
    status=state;
  };
  while(!status){
    const at=current;
    const enter=remaining;
    if(flow.destination===topologyTargets[at]){
      finish('delivered',{at,enter,leave:enter,prefix:null,next:null,decision:'local'});
      break;
    }
    const route=rows.find(row=>row.at===at&&((target&row.mask)>>>0)===row.ip);
    if(!route){finish('no-route',{at,enter,leave:enter,prefix:null,next:null,decision:'no-route'});break;}
    const base={at,enter,prefix:route.prefix,next:route.next};
    if(route.next==='direct'){
      if(at!=='R4'||(target>>>8)!==(documentation[1]>>>8)){
        finish('not-direct',{...base,leave:enter,decision:'not-direct'});break;
      }
    }else{
      const key=[at,route.next].sort().join('–');
      if(!links[key]){finish('link-down',{...base,leave:enter,decision:'link-down'});break;}
    }

    remaining-=1;
    if(!remaining){finish('ttl-expired',{...base,leave:remaining,decision:'ttl-expired'});break;}
    if(route.next==='direct'){
      path.push(flow.destination);
      finish('delivered',{...base,leave:remaining,decision:'direct'});
      break;
    }
    steps.push({...base,leave:remaining,decision:'forward'});
    current=route.next;
    path.push(current);
  }
  return {path,status,remaining,steps};
}

export function firstTopologyMismatch(expected,actual){
  const count=Math.max(expected.path.length,actual.path.length);
  for(let index=0;index<count;index+=1){
    if(expected.path[index]!==actual.path[index])return {field:'path',index,expected:expected.path[index]??null,actual:actual.path[index]??null};
  }
  for(const field of ['status','remaining']){
    if(expected[field]!==actual[field])return {field,expected:expected[field],actual:actual[field]};
  }
  return null;
}

export function topologyReport(input){
  const data=checkedTopology(input);
  const tables=Object.fromEntries(Object.entries(data.routes).map(([name,rows])=>[
    name,rows.map(row=>({...row,...parsePrefix(row.prefix)})).sort((a,b)=>b.bits-a.bits),
  ]));
  const flows=data.flows.map(flow=>{
    const actual=routePacket(data.links,tables[flow.table],flow);
    const mismatch=firstTopologyMismatch(flow.expected,actual);
    return {flow,actual,mismatch,passed:mismatch===null};
  });
  return {flows,passed:flows.filter(flow=>flow.passed).length,total:flows.length};
}
