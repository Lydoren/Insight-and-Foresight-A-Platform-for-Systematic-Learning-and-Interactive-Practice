import assert from 'node:assert/strict';
import test from 'node:test';
import { batchSavepointLesson } from '../src/components/batch-savepoint-lesson.js';
import { databaseDirectionPreview } from '../src/pages/database-direction-preview.js';
import { batchStudyLinks } from '../src/tools/batch-study-links.js';

test('数据库方向首屏提供四个过程和三个可直接到达的实践入口',()=>{
  const markup=databaseDirectionPreview();
  const modes=[...markup.matchAll(/data-database-mode="([^"]+)" aria-controls="database-instrument" aria-pressed="(true|false)"/gu)];
  assert.deepEqual(modes.map(([,mode,active])=>[mode,active]),[
    ['guard','false'],['deduct','false'],['savepoint','true'],['audit','false'],
  ]);
  for (const path of [batchStudyLinks.route,batchStudyLinks.code,batchStudyLinks.project]) assert.ok(markup.includes(path));
  assert.match(markup,/data-playback-range/u);
});

test('课内暂存和已提交读数对齐重复回执的撤回与外层提交',()=>{
  const markup=batchSavepointLesson();
  const rows=[...markup.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>(\d+)<\/td><td>(\d+)<\/td>/gu)]
    .map(([,label,working,committed])=>[label,Number(working),Number(committed)]);
  assert.deepEqual(rows,[
    ['第一笔释放保存点',2,5],
    ['第二笔执行扣减',1,5],
    ['撤回第二笔',2,5],
    ['提交通过的领用',1,1],
  ]);
  for (const path of [batchStudyLinks.lab,batchStudyLinks.code,batchStudyLinks.project]) assert.ok(markup.includes(path));
});
