import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultOsPreviewSettings, osPreviewModes, osTimeModel } from '../src/tools/os-direction-preview.js';
import { osDirectionPreview } from '../src/pages/os-direction-preview.js';

test('event frames distinguish the active CPU task, waiting device, and newly ready process', () => {
  const rr=osTimeModel('schedule');
  const fcfs=osTimeModel('schedule',{...defaultOsPreviewSettings,scheduler:'fcfs'});
  assert.deepEqual(rr.frames.map(frame=>[frame.time,frame.running]),[[0,'A'],[2,'B'],[4,'C'],[5,'A'],[6,null]]);
  assert.deepEqual(fcfs.frames.map(frame=>[frame.time,frame.running]),[[0,'A'],[3,'B'],[5,'C'],[6,null]]);
  const io=osTimeModel('io');
  assert.deepEqual(io.frames[1].blocked,[{id:'A',until:7}]);
  const event=io.frames.find(frame=>frame.time===7);
  assert.equal(event.running,'B');
  assert.deepEqual(event.ready,['A']);
  assert.ok(event.events.some(({kind})=>kind==='wake'));
  const faster=osTimeModel('io',{...defaultOsPreviewSettings,deviceDelay:2});
  assert.equal(faster.frames.find(frame=>frame.events.some(({kind})=>kind==='wake')).time,4);
});

test('a hit may refuse a write, and visibility may precede persistence', () => {
  const protectedPage=osTimeModel('memory').frames[4];
  assert.deepEqual([protectedPage.access,protectedPage.tlbResult,protectedPage.outcome,protectedPage.physicalAddress],
    [{op:'W',address:19},'hit','protected',null]);
  const save=osTimeModel('save').frames;
  assert.deepEqual(save[4].result,{visible:'new',recovered:['old','new'],ready:false,acknowledged:false});
  assert.equal(save[5].result.ready,true);
  assert.equal(save[5].result.acknowledged,false);
  assert.equal(save[6].result.acknowledged,true);
});

test('the operating systems workbench offers every stage and a direct independent project',()=>{
  const rendered=osDirectionPreview();
  for (const {id} of osPreviewModes) assert.match(rendered,new RegExp('data-os-mode="'+id+'"','u'));
  assert.match(rendered,/#\/computer-studio\/project\/journal/u);
  assert.match(rendered,/#\/computer\/path\/journal-delivery/u);
});
