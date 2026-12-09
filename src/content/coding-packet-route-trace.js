import { check, example, links, starters } from './coding-exercise-definition.js';

const destination = '198.51.100.42';
const match24 = '198.51.100.0/24';
const match25 = '198.51.100.0/25';
const documentNet = '203.0.113.0/24';
const topology = [['R1','R2'], ['R2','R3'], ['R1','R4'], ['R4','R3']];
const defaultRoutes = {
  R1: [['0.0.0.0/0','R4'], [match24,'R4'], [match25,'R2'], ['198.51.100.128/25','R4']],
  R2: [[match24,'R3']],
  R3: [[match24,'direct']],
  R4: [[match24,'R3'], [documentNet,'direct']],
};
const input = (changes = {}) => ({ start:'R1', destination, ttl:6, routes:defaultRoutes, links:topology, ...changes });
const output = (path, status, ttl) => ({ path, status, ttl });

export const packetRouteTrace = {
  id: 'packet-route-trace',
  title: '复算 IPv4 分组的逐跳路径',
  level: 'algorithms',
  summary: '对每台路由器选择最长前缀，核对可用边和 TTL，给出真实经过的节点与停止原因。',
  task: '为离线拓扑实现一次分组推演。从起点逐跳查表，直到交给目标直连出口，或在某一步无法继续。',
  input: '对象含 start（路由器编号）、destination（IPv4 地址）、ttl、routes 与 links。routes 按路由器提供有序的 [CIDR,下一跳] 数组，下一跳为另一台路由器或 direct。links 只含已启用的无向路由器边。',
  output: '返回 {path,status,ttl}。path 包含触及的各路由器，可重复，最后的主机地址无需加入。status 为 delivered、no-route、link-down 或 ttl-expired。ttl 是停止时的剩余值。',
  constraints: [
    '目标使用 IPv4 文档地址。转发表支持 /0 至 /32，CIDR 的地址部分已对齐网络块的起点。TTL 为 1～32 的整数。没有当前路由器的表时按空表处理。',
    '先筛出覆盖目标地址的项，再选其中前缀最长的一项。等长时取表内先出现的候选。',
    '先查表，再检查所选下一跳的无向边。无匹配返回 no-route，边缺失返回 link-down，两个状态保持本跳进入时的 TTL。direct 出口不需要路由器边。',
    '成功进入转发步骤时 TTL 减 1，变成零就停在当前路由器，返回 ttl-expired。减后仍大于零，若出口为 direct 就返回 delivered，否则继续下一跳。',
  ],
  pseudocode: [
    '将点分 IPv4 变成四段字节的无符号整数。用 CIDR 块的起点和大小判断目标是否落在其中。',
    '记录进入的路由器，再扫描其表。仅在前缀严格更长且匹配时更新最佳项，以保留等长的第一条。',
    '查不到表或所选链路停用就返回。否则减 TTL，先检查耗尽，再处理直连或继续下一跳。',
  ],
  hints: [
    '/0 包含全部地址，/32 只包含一个地址。用乘法或除法计算 IPv4 和前缀区间可以避免 JavaScript 位运算的有符号边界。',
    '路径包括报告失败的当前路由器。若下一跳的边断开，返回的是已经触及的设备，候选设备不在路径尾部。',
    '循环可以重复设备，TTL 自然给出结束条件。',
  ],
  links: links('cs-packet-delivery', 'cs-packet-delivery-hop-by-hop', 'n-cs-packet-delivery-hop-by-hop', {
    lab: '#/experiments/packetRoute/from/n-cs-packet-delivery-hop-by-hop',
  }),
  starters: starters('const { start, destination, ttl, routes, links } = input;', 'start, destination, ttl, routes, links = (input[key] for key in ("start", "destination", "ttl", "routes", "links"))'),
  cases: [
    example('具体前缀覆盖表中的默认项和较短匹配项', input(), output(['R1','R2','R3'],'delivered',3)),
    example('目标落在另一半网段，缺少该半的 /25 时走较短前缀',
      input({ destination:'198.51.100.128', routes:{ ...defaultRoutes, R1:defaultRoutes.R1.slice(0,3) },
        links:topology.map(([left,right]) => [right,left]) }),
      output(['R1','R4','R3'],'delivered',3)),
    check('默认项适用于未覆盖目标地址，第二跳仍查自己的表',
      input({ destination:'203.0.113.42' }), output(['R1','R4'],'delivered',4)),
    check('选中的长前缀遇到断链，当前结果保留原 TTL',
      input({ links:topology.slice(1) }), output(['R1'],'link-down',6)),
    check('到达下一台路由器后发现表为空',
      input({ routes:{ R1:defaultRoutes.R1, R3:defaultRoutes.R3 } }), output(['R1','R2'],'no-route',5)),
    check('高位文档地址的单主机 /32 优先于 /25',
      input({ routes:{ ...defaultRoutes, R1:[...defaultRoutes.R1,['198.51.100.42/32','direct']] } }),
      output(['R1'],'delivered',5)),
    check('同长度取第一条，重排会改变选定的下一跳',
      input({ routes:{ ...defaultRoutes, R1:[[match25,'R4'],[match25,'R2']] } }), output(['R1','R4','R3'],'delivered',3)),
    check('末跳直连时 TTL 已耗尽，保留最后触及的路由器',
      input({ ttl:3 }), output(['R1','R2','R3'],'ttl-expired',0)),
    check('循环路由保留重复访问，直到 TTL 耗尽',
      input({ ttl:4, routes:{ R1:[[match24,'R2']],R2:[[match24,'R1']] } }), output(['R1','R2','R1','R2'],'ttl-expired',0)),
    check('无路由比 TTL 更新先判定，TTL 仍为 1',
      input({ ttl:1, routes:{ R1:[[documentNet,'direct']] } }), output(['R1'],'no-route',1)),
  ],
};
