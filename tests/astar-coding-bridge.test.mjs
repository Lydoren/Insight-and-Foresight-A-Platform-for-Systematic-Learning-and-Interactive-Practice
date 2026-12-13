import test from 'node:test';
import assert from 'node:assert/strict';
import { codingExercises } from '../src/content/coding-exercises.js';
import { copyNativeCase, encodeNativeCaseInput } from '../assets/native-coding/native-case.mjs';
import { courses } from '../src/content/index.js';
import { astarCases, readAstarInput, astarTrace } from '../src/labs/astar-reopening.js';
import { readTraceLink, traceModes } from '../src/tools/algorithm-workbench.js';
import { astarCodingCase, astarCodingHref, astarExerciseId as id, astarReplayHref } from '../src/tools/astar-coding-bridge.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { traceToken } from '../src/tools/coding-draft-resume.js';
import { codingCaseReplay, labCaseFor } from '../src/tools/coding-workspace-trace.js';
import { knowledgeActions } from '../src/tools/knowledge-actions.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';

const task = codingExercises.find(item => item.id === id);
const sample = { network:'campus', estimate:4 };

test('A* chapter, graph and exercise point to the same reopening experiment', () => {
  const {course: courseId, chapter: chapterId} = traceModes.astar;
  const course = courses.find(item => item.id === courseId);
  const chapter = course.chapters.find(item => item.id === chapterId);
  const node = knowledgeActions({id:'n-' + chapterId});
  const action = {id, label:task.title, href:'#/code/astar-reopen'};
  assert.equal(id,'astar-reopen');
  assert.ok(chapter.concepts.includes('n-' + chapterId));
  assert.deepEqual(chapterActionLinks(course,chapter,{scope:'computer'}).code,[action]);
  assert.deepEqual(node.code,[action]);
  assert.deepEqual(node.chapterCode,[]);
  assert.equal(task.links.lesson,node.course.href);
  assert.equal(task.links.graph,'#/map/node/n-' + chapterId);
  assert.equal(task.links.lab,'#/algorithm-workbench/astar');
  assert.ok(node.labs.some(lab=>lab.href===task.links.lab));
  assert.deepEqual(Object.keys(task.starters),['javascript','python','java','c','cpp']);
});

test('all maps and heuristics have independently specified expected costs for both policies', () => {
  assert.equal(task.cases.length,14);
  for (const network of Object.keys(astarCases)) for (let estimate=0;estimate<=6;estimate++) {
    const entry = task.cases.find(item=>item.input.network===network && item.input.estimate===estimate);
    const {input,expected} = entry;
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(id,input)), input);
    assert.deepEqual(copyNativeCase(id,entry), entry);
    const closed = network==='blocked';
    // At h=2 the g tie-break picks B before A. At h=5 it picks B before G.
    // At h=6 a reachable G terminates first; with G absent B still improves A.
    assert.deepEqual(expected,{
      lockedCost: closed ? null : estimate<=2 ? 5 : 6,
      reopenCost: closed ? null : estimate===6 ? 6 : 5,
      reopens: estimate>=3 && (closed || estimate<6) ? 1 : 0,
    });
  }
});

test('each frame restores its exact map and position while judging the complete search', () => {
  for (const {input, expected} of task.cases) {
    const lab = readAstarInput(input.network,String(input.estimate));
    const stop = Math.max(astarTrace(lab,false).length,astarTrace(lab,true).length);
    assert.equal(codingCaseReplay(id,input).href,astarReplayHref(lab));
    for (let step=0;step<stop;step++) {
      const href = astarCodingHref(lab,step);
      const token = href.split('/').at(-1);
      assert.equal(traceToken(token),token);
      assert.equal(href,astarCodingHref(input,step));
      assert.equal(href,'#/code/astar-reopen/trace/' + token);
      const linked = labCaseFor(id,token);
      assert.equal(linked.lab,true);
      assert.deepEqual(linked.input,input);
      assert.deepEqual(linked.expected,expected);
      assert.equal(linked.replay.href,astarReplayHref(lab,step));
      assert.deepEqual(readTraceLink('astar',linked.replay.href.split('/').at(-1)),{input:lab,step});
    }
    assert.equal(astarCodingHref(lab,stop),null);
    assert.equal(astarReplayHref(input,stop),null);
  }
  const token = astarCodingHref(sample,5).split('/').at(-1);
  const page = codingWorkspacePage(id,true,token);
  assert.match(page,/data-code-run="lab"/);
  assert.ok(page.includes('href="' + astarReplayHref(sample,5) + '"'));
});

test('unknown maps, malformed estimates and impossible replay positions cannot create trial data', () => {
  for (const patch of [{network:'unknown'}, {network:'constructor'}, {network:'__proto__'}, {estimate:'4'}, {estimate:1.5}, {estimate:7}, {estimate:-1}, {estimate:null}]) {
    const input = {...sample,...patch};
    assert.equal(astarCodingHref(input),null);
    assert.equal(astarReplayHref(input),null);
    assert.equal(encodeNativeCaseInput(id,input),null);
  }
  for (const step of ['1',-1,0.7,NaN,100]) assert.equal(astarCodingHref(sample,step),null);
  for (const token of [undefined,'','v1.campus.4.5.','v2.campus.4.5','v1.campus.4.05','v1.blocked.4.99','v1.campus.4.5\n','v1.campus.4.-1','v1.campus.04.1']) {
    assert.equal(astarCodingCase(token),null);
    assert.equal(labCaseFor(id,token),null);
  }
});
