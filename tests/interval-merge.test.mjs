import assert from 'node:assert/strict';
import test from 'node:test';
import {
  intervalCodingCase, intervalCodingHref, intervalDefaultAppointments, intervalExerciseId,
  intervalMergeTrace, parseAppointments, readIntervalReplay,
} from '../src/tools/interval-merge.js';

const codeRoute = '#/code/device-occupancy-intervals/trace/';
const replayRoute = '#/experiments/intervalMerge/replay/';

test('课内预约从原序、排序、合并到完成，每个阶段有可核对状态', () => {
  const report = intervalMergeTrace();
  assert.deepEqual(report.original,[{index:0,start:15,end:20},{index:1,start:0,end:10},{index:2,start:9,end:15}]);
  assert.deepEqual(report.sorted.map(({index})=>index),[1,2,0]);
  assert.deepEqual(report.frames.map(frame => [frame.kind,frame.processed,frame.active,frame.finished,frame.occupied,frame.overlap]),[
    ['original',0,null,[],0,0],
    ['sorted',0,null,[],0,0],
    ['start',1,[0,10],[],10,0],
    ['overlap',2,[0,15],[],15,1],
    ['touch',3,[0,20],[],20,1],
    ['complete',3,null,[[0,20]],20,1],
  ]);
  assert.equal(report.frames[2].row,report.sorted[0]);
  assert.equal(report.frames[2].row,report.original[1]);
  assert.deepEqual(report.frames.map(frame => frame.overlapRanges),[[],[],[],[[9,10]],[[9,10]],[[9,10]]]);
  assert.deepEqual(report.result,{ranges:[[0,20]],occupied:20,overlap:1});
});

test('相同起点与完全相同的预约稳定排序，三重重叠只计一次', () => {
  const report = intervalMergeTrace([[12,15],[1,7],[1,3],[1,7],[5,10],[10,12]]);
  assert.deepEqual(report.sorted.map(row=>row.index),[1,2,3,4,5,0]);
  assert.deepEqual(report.frames.map(frame=>frame.kind),['original','sorted','start','overlap','overlap','overlap','touch','touch','complete']);
  assert.deepEqual(report.result,{ranges:[[1,15]],occupied:14,overlap:6});
  assert.deepEqual(report.frames.slice(3,7).map(frame=>frame.overlapRanges),[[[1,3]],[[1,7]],[[1,7]],[[1,7]]]);
  assert.notEqual(report.result.overlap,[3,6,2,6,5,2].reduce((a,b)=>a+b,0)-report.result.occupied);
  assert.deepEqual(intervalMergeTrace([[1,5],[2,4],[3,6]]).result,{ranges:[[1,6]],occupied:5,overlap:3});
  const disjoint = intervalMergeTrace([[0,4],[1,2],[2,3],[8,12],[8,12],[11,13]]);
  assert.deepEqual(disjoint.frames.at(-1).overlapRanges,[[1,3],[8,12]]);
});

test('半开区间连续合并、留出真正空隙，并接受 1440 与空输入', () => {
  const report = intervalMergeTrace([[1439,1440],[2,5],[0,2]]);
  assert.deepEqual(report.frames.map(frame=>frame.kind),['original','sorted','start','touch','gap','complete']);
  assert.deepEqual(report.frames[4].finished,[[0,5]]);
  assert.deepEqual(report.frames[4].active,[1439,1440]);
  assert.deepEqual(report.result,{ranges:[[0,5],[1439,1440]],occupied:6,overlap:0});
  const fullDay = intervalMergeTrace([[0,1440],[0,1440],[0,1440]]);
  assert.deepEqual(fullDay.result,{ranges:[[0,1440]],occupied:1440,overlap:1440});
  assert.deepEqual(fullDay.frames.at(-1).overlapRanges,[[0,1440]]);
  const empty = intervalMergeTrace([]);
  assert.deepEqual(empty.frames.map(frame=>frame.kind),['original','sorted','complete']);
  assert.deepEqual(empty.result,{ranges:[],occupied:0,overlap:0});
  report.frames[5].finished[0][0] = 100;
  assert.deepEqual(report.frames[4].finished,[[0,5]]);
  assert.deepEqual(report.result.ranges,[[0,5],[1439,1440]]);
  fullDay.frames.at(-1).overlapRanges[0][0] = 100;
  assert.deepEqual(fullDay.frames.at(-2).overlapRanges,[[0,1440]]);
});

function integrateEvents(appointments) {
  const events = new Map();
  for (const [begin,end] of appointments) {
    events.set(begin,(events.get(begin) ?? 0)+1);
    events.set(end,(events.get(end) ?? 0)-1);
  }
  const ranges=[], overlapRanges=[];
  let occupied=0, overlap=0, count=0, start=null, overlapStart=null, previous=0;
  for (const [time,delta] of [...events].sort((left,right)=>left[0]-right[0])) {
    const width = time-previous;
    if (count > 0) occupied+=width;
    if (count > 1) overlap+=width;
    const next = count+delta;
    if (count===0 && next>0) start=time;
    if (count>0 && next===0) ranges.push([start,time]);
    if (count<2 && next>=2) overlapStart=time;
    if (count>=2 && next<2) overlapRanges.push([overlapStart,time]);
    count=next;
    previous=time;
  }
  return {result:{ranges,occupied,overlap},overlapRanges};
}

test('用独立端点积分核对多组不规则预约的每一个已处理前缀', () => {
  let seed = 294160;
  const random = modulus => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) % modulus;
  for (let trial=0;trial<40;trial++) {
    const maximum = trial%2===0 ? 1440 : 9;
    const appointments = Array.from({length:random(49)},()=>{
      const start = random(maximum);
      return [start,start+1+random(maximum-start)];
    });
    const before = structuredClone(appointments);
    const report = intervalMergeTrace(appointments);
    assert.deepEqual(report.result,integrateEvents(appointments).result);
    assert.deepEqual(appointments,before);
    for (const frame of report.frames) {
      const acted = report.sorted.slice(0,frame.processed).map(({start,end})=>[start,end]);
      const expected = integrateEvents(acted);
      assert.deepEqual({ranges:[...frame.finished,...(frame.active ? [frame.active] : [])],occupied:frame.occupied,overlap:frame.overlap},expected.result);
      assert.deepEqual(frame.overlapRanges,expected.overlapRanges);
      assert.equal(frame.overlapRanges.reduce((sum,[start,end])=>sum+end-start,0),frame.overlap);
    }
  }
});

test('实验文本严格读取区间和 12 条上限，纯模型与练习支持 48 条', () => {
  assert.deepEqual(parseAppointments(' １５，２０\r\n 0, 10\n\n\t9 , 15  '),{appointments:intervalDefaultAppointments});
  assert.deepEqual(parseAppointments(' \n\t\r\n'),{appointments:[]});
  for (const text of [null,'0 20','1,','1,3,5','1.5,3','-1,4','2,2','5,4','1440,1441','0,1441','0,2 # 注释']) {
    assert.equal(typeof parseAppointments(text).error,'string',String(text));
  }
  assert.match(parseAppointments('\n12,x').error,/第 2 行/u);
  assert.equal(parseAppointments(Array(12).fill('1439,1440').join('\n')).appointments.length,12);
  assert.match(parseAppointments(Array(13).fill('1,2').join('\n')).error,/12 条/u);
  assert.equal(intervalMergeTrace(Array(48).fill([0,1440])).frames.length,51);
  assert.equal(intervalMergeTrace(Array(49).fill([0,1440])),null);
  assert.equal(intervalMergeTrace([[0,2],,]),null);
});

test('回放编码保留原始顺序和任意有效帧，判题核对的是完整区间集', () => {
  assert.equal(intervalExerciseId,'device-occupancy-intervals');
  assert.equal(intervalCodingHref(intervalDefaultAppointments,3),codeRoute+'v1.3.15-20_0-10_9-15');
  const fixtures = [[],intervalDefaultAppointments,Array(12).fill([1439,1440])];
  for (const appointments of fixtures) {
    for (let step=0;step<=appointments.length+2;step++) {
      const token = intervalCodingHref(appointments,step).slice(codeRoute.length);
      assert.deepEqual(readIntervalReplay(token),{parameters:{appointments},step});
      const coding = intervalCodingCase(token);
      assert.deepEqual(coding.input,{appointments});
      assert.deepEqual(coding.expected,integrateEvents(appointments).result);
      assert.equal(coding.replay.href,replayRoute+token);
    }
  }
  for (const token of ['v1.03.0-6','v1.3.empty','v1.0.01-6','v1.0.2-2','v1.0.0-1441',
    'v1.4.0-4','v1.0.0-8_','v1.0.0-8\n','v2.0.empty','v1.0.0-8/1','v1.0.'+Array(13).fill('0-1').join('_')]) {
    assert.equal(readIntervalReplay(token),null,token);
    assert.equal(intervalCodingCase(token),null,token);
  }
  assert.equal(intervalCodingHref(intervalDefaultAppointments,6),null);
  assert.equal(intervalCodingHref(intervalDefaultAppointments,'3'),null);
});
