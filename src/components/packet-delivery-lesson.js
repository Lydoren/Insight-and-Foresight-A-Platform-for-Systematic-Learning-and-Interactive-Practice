import { esc, icon, link } from './ui.js';
import { packetPreset, tracePacketRoute } from '../labs/packet-route.js';

export function packetDeliveryLesson() {
  const config=packetPreset('normal');
  const hops=tracePacketRoute(config).frames.slice(1);
  const nodes=[...hops.map(({router})=>router),'目标'];
  const rows=hops.map(({router,winner,ttlAfter,via})=>'<tr><th scope="row">'+esc(router)+'</th><td><code>'
    +esc(winner.prefix)+'</code></td><td>'+ttlAfter+'</td><td>'+esc(via==='direct'?'直连交付':'转发到 '+via)+'</td></tr>').join('');
  return '<section class="lesson-packet-result" aria-labelledby="lesson-packet-title">'
    +'<h2 id="lesson-packet-title">同一个目的地址 <code>'+config.destination+'</code></h2><div class="lesson-packet-layout">'
    +'<ol class="lesson-packet-path" aria-label="从起始路由器到目标主机">'+nodes.map(node=>'<li><span>'+node+'</span></li>').join('')+'</ol>'
    +'<div class="lesson-packet-table"><table><thead><tr><th scope="col">本跳</th><th scope="col">匹配前缀</th>'
    +'<th scope="col">出 TTL</th><th scope="col">结果</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'
    +'<div class="lesson-packet-actions">'+link('#/experiments/packetRoute/from/n-cs-packet-delivery-hop-by-hop',icon('flask')+' 打开逐跳实验','lesson-training-action')
    +link('#/computer-studio/project/topology',icon('cube')+' 做拓扑验收','lesson-training-action')
    +link('#/code/packet-route-trace',icon('code')+' 用代码复算','lesson-training-action')+'</div></section>';
}
