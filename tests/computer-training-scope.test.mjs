import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { transferTasks } from '../src/content/transfer.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { readArrayAddressReplay, arrayAddressPlan } from '../src/labs/array-address-model.js';

globalThis.document = { querySelector: () => null };
const { state, view, labDefinitions, questions } = await import('../src/core/context.js');
const { transferCatalog, transferDetail, handleTransferAction } = await import('../src/pages/transfer.js');
const { diagnosticPage } = await import('../src/pages/diagnostics.js');
const { validationPage } = await import('../src/pages/validation.js');
const { comparisonPage } = await import('../src/pages/comparisons.js');
const cs = transferTasks.filter(task => task.subject === 'cs');
const cards = html => [...html.matchAll(/href="#\/transfer\/([^"]+)"/g)].map(match => match[1]);

test('training entry points default to computing and share a single active, working index', () => {
  const pages = new Map([
    ['#/transfer', transferCatalog()], ['#/compare/cs', comparisonPage()],
    ['#/diagnose/cs', diagnosticPage()], ['#/validate/cs', validationPage()],
  ]);
  for (const [route, html] of pages) {
    const nav = html.match(/<nav [^>]*aria-label="计算机训练"[^>]*>(.*?)<\/nav>/s)?.[1];
    assert.ok(nav, route);
    assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [...pages.keys()]);
    assert.deepEqual([...nav.matchAll(/href="([^"]+)"[^>]*aria-current="page"/g)].map(m => m[1]), [route]);
    assert.doesNotMatch(html, /#\/(?:validate|diagnose|compare)\/(?:physics|math|data)|全部学科/);
    const images = [...html.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)].map(m => m[1]);
    assert.ok(images.length);
    const bytes = images.reduce((sum, file) => sum + statSync(new URL('../' + file, import.meta.url)).size, 0);
    assert.ok(bytes < (route === '#/transfer' ? 600000 : 100000), route + ' ' + bytes);
  }
});

test('the catalogue covers each computing exercise once and filters preserve saved records', () => {
  const html = transferCatalog();
  assert.deepEqual(cards(html).sort(), cs.map(task => task.id).sort());
  assert.equal((html.match(/<img [^>]*loading="lazy"/g) || []).length, cs.length);
  assert.equal((html.match(/class="tr-group"/g) || []).length, 3);
  const select = (action, value) => handleTransferAction('transfer-' + action, {dataset:{value}}, () => {});
  const id = 'transfer-nov-5';
  const previous = state.transfers[id];
  const {transferFilter, transferSubject} = view;
  try {
    state.transfers[id] = { values:['112',''], choice:null, checked:false };
    select('filter', 'progress');
    assert.deepEqual(cards(transferCatalog()), [id]);
    select('subject', 'algorithms');
    assert.deepEqual(cards(transferCatalog()), []);
    assert.match(transferCatalog(), /返回全部训练/);
    select('filter', 'all');
    assert.ok(cards(transferCatalog()).includes('transfer-nov-8'));
    assert.equal(state.transfers[id].values[0], '112');
  } finally {
    if (previous) state.transfers[id] = previous;
    else delete state.transfers[id];
    Object.assign(view, {transferFilter, transferSubject});
  }
});

test('training records, course links, exercises and older subject bookmarks still resolve', () => {
  for (const task of transferTasks) {
    const html = transferDetail(task.id);
    assert.ok(html.includes('data-transfer-task="' + task.id + '"'), task.id);
    if (task.subject !== 'cs') continue;
    assert.ok(html.includes('#/learn/' + task.courseId + '/' + task.chapterId));
    assert.ok(html.includes('#/map/node/' + task.concept));
    assert.ok(questions.some(q => q.concept === task.concept));
    assert.match(html, /href="#\/experiments\//);
    for (const [, lab] of html.matchAll(/href="#\/experiments\/([^"/]+)/g)) assert.ok(labDefinitions[lab], lab);
    for (const [, code] of html.matchAll(/href="#\/code\/([^"/]+)/g)) assert.ok(codingExercises.some(c => c.id === code), code);
  }
  for (const subject of ['math','physics','data']) {
    assert.ok(diagnosticPage(subject).includes('data-diagnostic='));
    assert.ok(validationPage(subject).includes('data-validation="' + subject + '"'));
    assert.ok(comparisonPage(subject).includes('data-comparison="' + subject + '"'));
  }
  assert.match(transferDetail('transfer-nov-8'), /#\/experiments\/routingDijkstra/);
  assert.match(transferDetail('transfer-nov-6'), /#\/experiments\/boundedBuffer/);
  assert.match(diagnosticPage('cs','cs-queue'), /#\/code\/service-queue/);
  assert.match(validationPage(), /#\/code\/first-sensor-reading/);
});

test('both addressing examples reproduce the supplied conditions and expected answers', () => {
  const task = cs.find(t => t.id === 'transfer-nov-5');
  const tokens = [...transferDetail(task.id).matchAll(/#\/experiments\/arrayAddress\/replay\/([^"]+)/g)];
  assert.equal(tokens.length, 2);
  tokens.forEach(([, token], i) => {
    const {parameters, step} = readArrayAddressReplay(token);
    const {requests} = arrayAddressPlan(parameters.config);
    assert.equal(requests[step-1].address, task.scenes[i].answer);
  });
});
