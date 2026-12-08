import test from 'node:test';
import assert from 'node:assert/strict';
import {
  boundedBufferCodingCase,boundedBufferFrames,boundedBufferPresets,boundedBufferReplayHref,
  boundedBufferResult,readBoundedBufferReplay,validBoundedBufferInput,
} from '../src/tools/bounded-buffer.js';

const [empty,full,again,fifo]=boundedBufferPresets.map(preset=>preset.input);

test('通知两个消费者时 P 仍然持锁，B 重获锁时队列已被 A 取空',()=>{
  const frames=boundedBufferFrames(empty);
  assert.deepEqual(frames[4].result.phases,[2,2,0,0]);
  assert.equal(frames[4].result.owner,-1);
  assert.deepEqual(frames[6].event.wakes,[0,1]);
  assert.deepEqual(frames[6].result,{buffer:[1],consumed:[],faults:[],owner:2,phases:[3,3,5,0]});
  assert.deepEqual(frames[9].result.consumed,[[0,1]]);
  assert.equal(frames[11].result.owner,1);
  assert.deepEqual(frames[11].result.buffer,[]);
  assert.equal(frames[12].event.type,'again');
  assert.deepEqual(frames.at(-1).result.phases,[0,2,0,0]);
});

test('同一份排程中跳过重检记录空取与满写，缓冲区不越界',()=>{
  for (const [input,actor,buffer] of [[empty,1,[]],[full,3,[8]]]) {
    const looping=boundedBufferFrames(input);
    const skipping=boundedBufferFrames({...input,mode:'if'});
    assert.equal(looping[12].result.owner,-1);
    assert.equal(skipping[12].result.owner,actor);
    assert.deepEqual(skipping[12].result.faults,[[12,actor]]);
    assert.deepEqual(looping[12].result.buffer,buffer);
    assert.deepEqual(skipping[12].result.buffer,buffer);
  }
});

test('最初等待会释放锁，第二次通知让线程继续，取值维持先进先出',()=>{
  assert.deepEqual(boundedBufferResult(again).consumed,[[0,1],[1,2]]);
  assert.deepEqual(boundedBufferResult(fifo).consumed,[[0,4],[1,6],[0,7]]);
  const contention=boundedBufferFrames({capacity:1,initial:[0],mode:'while',schedule:[0,1,1,0,1,0]});
  assert.equal(contention[2].event.type,'busy');
  assert.deepEqual(contention[2].result,contention[1].result);
  assert.deepEqual(contention[5].result,contention[4].result);
  assert.equal(contention[6].result.owner,-1);
});

test('两种策略的所有预设合法步可被精确分享',()=>{
  for (const preset of [empty,full,again,fifo]) for (const mode of ['while','if']) {
    const input={...preset,mode};
    for (const {step} of boundedBufferFrames(input)) {
      const href=boundedBufferReplayHref(input,step);
      const token=href.split('/').at(-1);
      assert.deepEqual(readBoundedBufferReplay(token),{parameters:{input},step});
      assert.equal(boundedBufferCodingCase(token).replay.href,href);
      assert.deepEqual(boundedBufferCodingCase(token).expected,boundedBufferResult(input));
    }
  }
});

test('支持空排程并拒绝容量、角色越界和非规范回放',()=>{
  const idle={capacity:1,initial:[0],mode:'while',schedule:[]};
  assert.deepEqual(boundedBufferResult(idle),{buffer:[0],consumed:[],faults:[],owner:-1,phases:[0,0,0,0]});
  assert.ok(boundedBufferReplayHref(idle,0));
  assert.equal(boundedBufferReplayHref(idle,1),'');
  for(const invalid of [{...idle,capacity:0},{...idle,initial:[1,2]},{...idle,initial:Array(1)},
    {...idle,schedule:[4]},{...idle,schedule:Array(1)},{...idle,schedule:Array(27).fill(0)},{...idle,mode:'other'}]) {
    assert.equal(validBoundedBufferInput(invalid),false);
    assert.equal(boundedBufferResult(invalid),null);
  }
  for(const token of ['v1.w.1.z.z.00','v1.i.1.01.1.0','v1.w.1.z.4.0','v1.w.1.z.z.1']) {
    assert.equal(readBoundedBufferReplay(token),null);
  }
});
