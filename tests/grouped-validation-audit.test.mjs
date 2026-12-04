import assert from 'node:assert/strict';
import test from 'node:test';
import {
  auditGroupSplit, groupAuditCodingCase, groupAuditCodingHref, groupAuditExerciseId,
  groupAuditScenario, readGroupAuditReplay,
} from '../src/tools/grouped-validation-audit.js';

const codeRoute = '#/code/group-split-audit/trace/';
const replayRoute = '#/experiments/groupedValidation/replay/';

test('课堂样例恢复两种既有划分和逐条结果', () => {
  const {records,plans,totalSteps} = groupAuditScenario('classroom');
  assert.equal(totalSteps,4);
  assert.deepEqual(records.map(({id,group,label})=>[id,group,label]),[
    ['A1','A',0],['A2','A',0],['B1','B',1],['B2','B',1],
    ['C1','C',0],['C2','C',0],['D1','D',1],['D2','D',1],
  ]);
  assert.deepEqual(plans.record.trainRows.map(({id})=>id),['A1','B1','C1','D1']);
  assert.deepEqual(plans.record.testRows.map(({id})=>id),['A2','B2','C2','D2']);
  assert.deepEqual(plans.object.trainRows.map(({id})=>id),['A1','A2','B1','B2']);
  assert.deepEqual(plans.object.testRows.map(({id})=>id),['C1','C2','D1','D2']);
  assert.deepEqual(plans.record.result,{sharedGroups:['A','B','C','D'],predictions:[0,1,0,1],correct:4,tested:4});
  assert.deepEqual(plans.object.result,{sharedGroups:[],predictions:[0,0,0,0],correct:2,tested:4});
});

test('受控样例沿用同一组测试记录，改变训练记录的对象覆盖', () => {
  const {records,plans} = groupAuditScenario('controlled');
  assert.deepEqual(records.map(({id})=>id),['A1','A2','B1','B2','C1','C2','C3','D1','D2','D3']);
  assert.deepEqual(plans.record.input.train,['A1','B1','C1','D1']);
  assert.deepEqual(plans.object.input.train,['A1','A2','B1','B2']);
  assert.deepEqual(plans.record.input.test,['C2','C3','D2','D3']);
  assert.deepEqual(plans.object.testRows,plans.record.testRows);
  assert.deepEqual(plans.record.result,{sharedGroups:['C','D'],predictions:[0,0,1,1],correct:4,tested:4});
  assert.deepEqual(plans.object.result,{sharedGroups:[],predictions:[0,0,0,0],correct:2,tested:4});
  plans.record.input.test.pop();
  assert.equal(groupAuditScenario('controlled').plans.record.input.test.length,4);
});

test('共享组以首次出现在测试集为序，保留真实 0 与未见组的回退区别', () => {
  const records = [
    {id:'train-A',group:'__proto__',label:0}, {id:'train-B',group:'重复站点',label:1},
    {id:'B1',group:'重复站点',label:1}, {id:'A1',group:'__proto__',label:0},
    {id:'B2',group:'重复站点',label:1}, {id:'unused\u0000id',group:'重复站点\u0000',label:0},
  ];
  const input = {records,train:['train-A','train-B'],test:['B1','A1','B2','unused\u0000id'],fallback:1};
  assert.deepEqual(auditGroupSplit(input),{
    sharedGroups:['重复站点','__proto__'],predictions:[1,0,1,1],correct:3,tested:4,
  });
  assert.deepEqual(auditGroupSplit({...input,train:[],fallback:0}),{
    sharedGroups:[],predictions:[0,0,0,0],correct:2,tested:4,
  });
});

test('允许空划分和 48 条记录，严格核对编号、标签和组的一致性', () => {
  const atLimit = '🐁'.repeat(12);
  const records = [{id:atLimit,group:atLimit,label:1},{id:'下一条',group:atLimit,label:1}];
  const valid = {records,train:[atLimit],test:['下一条'],fallback:0};
  assert.deepEqual(auditGroupSplit(valid),{sharedGroups:[atLimit],predictions:[1],correct:1,tested:1});
  assert.deepEqual(auditGroupSplit({records:[],train:[],test:[],fallback:1}),{sharedGroups:[],predictions:[],correct:0,tested:0});
  const full = Array.from({length:48},(_,i)=>({id:String(i),group:'G',label:0}));
  assert.equal(auditGroupSplit({records:full,train:['0'],test:['47'],fallback:1}).correct,1);
  for (const input of [
    null,{...valid,fallback:true},{...valid,train:['missing']},{...valid,test:[atLimit]},
    {...valid,train:[atLimit,atLimit],test:[]},{...valid,train:[],test:['下一条','下一条']},
    {...valid,records:[records[0],{...records[1],label:0}]},{...valid,records:[records[0],records[0]]},
    {...valid,records:[records[0],{...records[1],group:''}]},{...valid,records:[records[0],{...records[1],id:''}]},
    {...valid,records:[records[0],{...records[1],group:atLimit+'字'}]},
    {...valid,records:[records[0],{...records[1],id:'\uD800'}]},
    {...valid,records:[...full,{id:'48',group:'G',label:0}],train:[],test:[]},
    {...valid,records:[records[0],,],train:[],test:[]},
  ]) assert.equal(auditGroupSplit(input),null,JSON.stringify(input));
});

test('用独立逐行搜索核对不同测试顺序、空训练和未使用记录', () => {
  const makeRecords = Array.from({length:9},(_,i)=>({id:'R'+i,group:'G'+(i%3),label:(i%3)%2}));
  for (let cut=0;cut<=makeRecords.length;cut++) {
    for (const fallback of [0,1]) {
      const train = makeRecords.slice(0,cut).filter((_,i)=>i%2===0);
      const test = makeRecords.slice(cut).reverse();
      const predictions = test.map(row => train.find(prior => prior.group===row.group)?.label ?? fallback);
      const sharedGroups = test.filter(row => train.some(prior => prior.group===row.group)).map(row=>row.group)
        .filter((group,index,all)=>all.indexOf(group)===index);
      const expected = {sharedGroups,predictions,correct:predictions.filter((prediction,i)=>prediction===test[i].label).length,tested:test.length};
      assert.deepEqual(auditGroupSplit({records:makeRecords,train:train.map(row=>row.id),test:test.map(row=>row.id),fallback}),expected);
    }
  }
});

test('同组编程链接恢复原场景、划分与帧，同时核对完整测试集', () => {
  assert.equal(groupAuditExerciseId,'group-split-audit');
  assert.equal(groupAuditCodingHref({scenario:'controlled',split:'record'},3),codeRoute+'v1.controlled.record.3');
  for (const scenario of ['classroom','controlled']) {
    const experiment = groupAuditScenario(scenario);
    for (const split of ['record','object']) {
      for (let step=0;step<=experiment.totalSteps;step++) {
        const token = groupAuditCodingHref({scenario,split},step).slice(codeRoute.length);
        assert.deepEqual(readGroupAuditReplay(token),{parameters:{scenario,split},step});
        const coding = groupAuditCodingCase(token);
        assert.deepEqual(coding.input,experiment.plans[split].input);
        assert.deepEqual(coding.expected,experiment.plans[split].result);
        assert.equal(coding.replay.href,replayRoute+token);
      }
    }
  }
  for (const token of [null,'v2.controlled.record.3','v1.missing.record.3','v1.controlled.random.3',
    'v1.classroom.object.5','v1.classroom.object.03','v1.classroom.object.-1','v1.classroom.object.2\n']) {
    assert.equal(readGroupAuditReplay(token),null);
    assert.equal(groupAuditCodingCase(token),null);
  }
  assert.equal(groupAuditCodingHref({scenario:'controlled',split:['record']},3),null);
  assert.equal(groupAuditCodingHref({scenario:'controlled',split:'record'},'3'),null);
  assert.equal(groupAuditScenario('missing'),null);
});
