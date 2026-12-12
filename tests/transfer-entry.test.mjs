import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareTransferEntry } from '../src/pages/transfer-entry.js';
import { transferTasks } from '../src/content/transfer.js';
import { transferCatalogData } from '../src/content/transfer-catalog.js';
import { transferStatus } from '../src/tools/transfer.js';
import { LEARNING_STORAGE_KEY } from '../src/core/learning-storage-key.js';
import { view } from '../src/core/view-state.js';

test('only the transfer catalogue can start without the full application', () => {
  for (const route of [[], ['transfer','transfer-nov-5'], ['validate','cs'], ['transfer','bad','extra']]) {
    assert.equal(prepareTransferEntry(route), null);
  }
  const entry = prepareTransferEntry(['transfer']);
  assert.equal(entry.section, 'computer');
  assert.equal(entry.title, '迁移训练');
  assert.equal((entry.html.match(/class="tr-task-card"/g) || []).length, transferCatalogData.tasks.length);
});

test('the reduced data keeps the full scoring rules for every computing task', () => {
  const tasks = transferTasks.filter(t => t.subject === 'cs');
  assert.deepEqual(transferCatalogData.tasks.map(t => t.id), tasks.map(t => t.id));
  for (const [i, task] of tasks.entries()) {
    const projected = transferCatalogData.tasks[i];
    const correct = {values:task.scenes.map(s => String(s.answer)), choice:task.choice, explanation:'对照', checked:true};
    assert.equal(transferStatus(projected,correct), 'done');
    for (const record of [null, correct, {...correct,checked:false}, {...correct,values:['','']}, {...correct,explanation:''}]) {
      assert.equal(transferStatus(projected,record), transferStatus(task,record));
    }
  }
  assert.ok(Buffer.byteLength(JSON.stringify(transferCatalogData)) < 4000);
});

test('saved drafts and checked answers survive local filtering and malformed records stay read-only', () => {
  const descriptors = Object.getOwnPropertyDescriptors(globalThis);
  const saved = { transferSubject:view.transferSubject, transferFilter:view.transferFilter };
  let raw = JSON.stringify({version:1,transfers:{
    'transfer-nov-5':{values:['112',''], checked:false},
    'validation-context':{values:['0','1'],choice:transferTasks.find(t=>t.id==='validation-context').choice,checked:true,explanation:'不同规则'},
  }});
  let writes=0;
  globalThis.localStorage = { getItem: key => key === LEARNING_STORAGE_KEY ? raw : null, setItem: () => writes++ };
  try {
    const entry = prepareTransferEntry(['transfer']);
    assert.match(entry.html,/继续训练/);
    assert.match(entry.html,/回看记录/);
    const main = new EventTarget();
    main.innerHTML=entry.html;
    main.querySelector=()=>null;
    const release=entry.mount(main);
    function filter(value) {
      main.closest=()=>({ dataset:{action:'transfer-filter', value} });
      main.dispatchEvent(new Event('click'));
    }
    filter('done');
    assert.match(main.innerHTML,/#\/transfer\/validation-context/);
    assert.doesNotMatch(main.innerHTML,/#\/transfer\/transfer-nov-5/);
    filter('progress');
    assert.match(main.innerHTML,/#\/transfer\/transfer-nov-5/);
    assert.doesNotMatch(main.innerHTML,/#\/transfer\/validation-context/);
    assert.equal(prepareTransferEntry(['transfer']).html, main.innerHTML);
    release();
    filter('all');
    assert.equal(view.transferFilter,'progress');
    view.transferFilter='all';
    for (raw of ['{', '{"version":2,"transfers":{"validation-context":{}}}', '{"transfers":{"constructor":{},"validation-context":0}}']) {
      assert.doesNotMatch(prepareTransferEntry(['transfer']).html,/继续训练|回看记录/);
    }
    assert.equal(writes,0);
  } finally {
    if (descriptors.localStorage) Object.defineProperty(globalThis,'localStorage',descriptors.localStorage);
    else delete globalThis.localStorage;
    Object.assign(view,saved);
  }
});
