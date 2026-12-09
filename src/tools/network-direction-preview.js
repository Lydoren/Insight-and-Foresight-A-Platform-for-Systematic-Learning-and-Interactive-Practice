import { retry } from '../labs/advanced-models.js';
import { continuityModels } from '../labs/continuity-models.js';
import { sequenceCsModels } from '../labs/sequence-cs.js';
import { switchLearningFrames } from '../labs/switch-learning.js';

export const packetRouteLab = '#/experiments/packetRoute/from/n-cs-packet-delivery-hop-by-hop';
export const topologyProject = '#/computer-studio/project/topology';
export const topologyPath = '#/computer/path/topology-delivery';

export const networkPreviewModes = [
  {id:'frame', label:'交换与成帧', title:'同一链路里的帧', check:'核对出端口',
    lesson:'#/learn/cs-local-networks/cs-local-networks-switch-learning', lab:'#/experiments/switchLearning/from/n-cs-local-networks-switch-learning'},
  {id:'route', label:'前缀路由', title:'目的地址怎样匹配转发表', check:'核对最长前缀',
    lesson:'#/learn/cs-address-routing/cs-address-routing-longest-prefix', lab:'#/experiments/prefixForwarding/from/n-cs-address-routing-longest-prefix'},
  {id:'retry', label:'丢包重传', title:'停等协议的一次收发', check:'核对丢失与重传',
    lesson:'#/learn/cs-protocols/network-reliability', lab:'#/experiments/retry/from/a-network-reliability'},
  {id:'queue', label:'拥塞反馈', title:'每轮入队、送出与调整', check:'核对反馈后的发送量',
    lesson:'#/learn/cs-network-performance/cs-network-performance-queue-feedback', lab:'#/experiments/queueFeedback/from/n-cs-network-performance-queue-feedback'},
];

export const networkDefaultSettings = {
  traffic:'exchange', octet:130, routes:'full', lost:2, timeout:400, service:5, mode:'feedback',
};

const switchFrames = {
  exchange:switchLearningFrames(),
  reply:switchLearningFrames([
    {source:'B',destination:'A',ingress:2},
    {source:'A',destination:'B',ingress:1},
    {source:'B',destination:'A',ingress:2},
    {source:'C',destination:'广播',ingress:3},
  ]),
};

export function networkPreviewModel(id, changes={}) {
  const settings={...networkDefaultSettings,...changes};
  if (id==='frame') {
    const frames=switchFrames[settings.traffic] ?? switchFrames.exchange;
    return {max:frames.length-1, initial:1, at:step=>frames[step]};
  }
  if (id==='retry') {
    const at=step=>retry({rtt:100,timeout:settings.timeout,lost:settings.lost},step);
    const {events,totalSteps}=at(0);
    const missed=events.findIndex(event=>event.kind==='lost');
    return {max:totalSteps,initial:missed<0?2:missed+1,at};
  }
  if (id==='queue') {
    const at=step=>sequenceCsModels.queueFeedback(settings,step*12);
    return {max:at(0).totalSteps/12,initial:2,at};
  }
  const at=step=>continuityModels.prefixForwarding(settings,step);
  const {totalSteps}=at(0);
  return {max:totalSteps,initial:totalSteps,at};
}
