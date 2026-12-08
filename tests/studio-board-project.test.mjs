import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { boardDocument, decodeBoardRecords, extractBoardFiles } from '../src/tools/studio-board-project.js';

test('完整的项目模板能拆成三部分，下载文件保留编辑且不携带预览桥或预览记录',async()=>{
  const source=await readFile(new URL('../assets/studio-task-board.html',import.meta.url),'utf8');
  const files=extractBoardFiles(source);
  assert.match(files.html,/board-search/u);
  assert.match(files.css,/board-heading/u);
  assert.match(files.js,/search.addEventListener/u);
  const patched={...files,js:files.js+'\nconst example = "</script>测试";'};
  const exported=boardDocument(patched);
  assert.ok(exported.includes('<\\/script>测试'));
  assert.doesNotMatch(exported,/board-evidence|Content-Security-Policy/u);
  assert.match(boardDocument(patched,{token:'example',mode:'preview',seed:'[]'}),
    /Content-Security-Policy/u);
  assert.equal(extractBoardFiles('<main>没有样式或脚本</main>'),null);
});

test('预览只恢复有独立编号、标题合法、完成状态明确的任务记录',()=>{
  const stored=[{id:1,title:'照相机🧪',done:false},{id:2,title:'照相机🧪',done:true}];
  assert.deepEqual(decodeBoardRecords(JSON.stringify(stored)),stored);
  assert.equal(decodeBoardRecords(JSON.stringify([stored[0],stored[0]])),null);
  assert.equal(decodeBoardRecords(JSON.stringify([{...stored[0],title:'  '}])),null);
  assert.equal(decodeBoardRecords('{'),null);
});
