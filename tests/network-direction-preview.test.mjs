import assert from 'node:assert/strict';
import test from 'node:test';
import { networkPreviewModel } from '../src/tools/network-direction-preview.js';
import { networkDirectionPreview } from '../src/pages/network-direction-preview.js';
import { packetDeliveryLesson } from '../src/components/packet-delivery-lesson.js';

test('网络方向的交换与选路分别使用真实帧和最长前缀模型',()=>{
  const frame=networkPreviewModel('frame');
  assert.deepEqual(frame.at(1).egress,[2,3,4]);
  assert.deepEqual(frame.at(2).egress,[1]);
  assert.equal(networkPreviewModel('frame',{traffic:'reply'}).at(1).frame.source,'B');
  const more=networkPreviewModel('route',{octet:130});
  assert.equal(more.at(more.max).match.length,26);
  const less=networkPreviewModel('route',{octet:130,routes:'fallback'});
  assert.equal(less.at(less.max).match.length,25);
  assert.equal(networkPreviewModel('route',{octet:34}).at(4).match.length,24);
});

test('切换丢失规则和反馈模式时，进度长度和读数来自原实验',()=>{
  const retry=networkPreviewModel('retry');
  assert.equal(retry.at(retry.initial).shown.at(-1).kind,'lost');
  assert.equal(retry.at(retry.initial+1).shown.at(-1).kind,'retry');
  assert.equal(retry.at(retry.max).retransmissions,1);
  assert.equal(networkPreviewModel('retry',{lost:0}).max,8);
  assert.equal(networkPreviewModel('queue').at(2).nextRate,4);
  assert.equal(networkPreviewModel('queue',{mode:'fixed'}).at(2).nextRate,8);
});

test('课内逐跳读数由实验默认拓扑生成，三个实践入口可直接打开',()=>{
  const lesson=packetDeliveryLesson();
  assert.match(lesson,/R1<\/th><td><code>198[.]51[.]100[.]0\/25<\/code><\/td><td>5<\/td>/u);
  assert.match(lesson,/R3<\/th><td><code>198[.]51[.]100[.]0\/24<\/code><\/td><td>3<\/td><td>直连交付/u);
  for (const route of ['experiments/packetRoute/from/','computer-studio/project/topology','code/packet-route-trace']) {
    assert.ok(lesson.includes('#/'+route));
  }
  const preview=networkDirectionPreview();
  assert.equal((preview.match(/data-network-mode=/gu)??[]).length,4);
  assert.match(preview,/#\/computer\/path\/topology-delivery/u);
});
