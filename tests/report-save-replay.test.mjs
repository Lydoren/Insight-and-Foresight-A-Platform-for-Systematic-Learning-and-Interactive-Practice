import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  readReportSaveReplay, reportSaveCodingCase, reportSaveCodingHref, reportSaveExerciseId,
  reportSaveFrames, reportSaveReplayHref, reportSaveResult,
} from '../src/tools/report-save-replay.js';

function checkScenario(method, expected) {
  const frames = reportSaveFrames(method);
  assert.equal(frames.length, expected.length);
  for (const [stop, [visible, recovered, ready, acknowledged, temporary]] of expected.entries()) {
    const input = { method, stop };
    const frame = frames[stop];
    const result = { visible, recovered, ready, acknowledged };
    assert.deepEqual(reportSaveResult(input), result);
    assert.deepEqual(frame.input, input);
    assert.deepEqual(frame.result, result);
    assert.equal(frame.temporary, temporary);
    assert.ok(frame.label && frame.explanation);
  }
}

test('overwriting the formal file exposes empty and partial versions until the write completes', () => {
  checkScenario('overwrite', [
    ['old', ['old'], false, false, 'absent'],
    ['empty', ['old', 'empty'], false, false, 'absent'],
    ['partial', ['old', 'empty', 'partial'], false, false, 'absent'],
    ['new', ['old', 'empty', 'partial', 'new'], false, false, 'absent'],
    ['new', ['new'], true, false, 'absent'],
    ['new', ['new'], true, true, 'absent'],
  ]);
});

test('replacement keeps readers on a complete version and waits for directory sync before acknowledgement', () => {
  checkScenario('replace', [
    ['old', ['old'], false, false, 'absent'],
    ['old', ['old'], false, false, 'empty'],
    ['old', ['old'], false, false, 'new'],
    ['old', ['old'], false, false, 'synced'],
    ['new', ['old', 'new'], false, false, 'absent'],
    ['new', ['new'], true, false, 'absent'],
    ['new', ['new'], true, true, 'absent'],
  ]);
});

test('chosen crash point gives the same data in code and the experiment on return', () => {
  assert.equal(reportSaveReplayHref({ method: 'replace', stop: 4 }), '#/experiments/reportSave/replay/v1.replace.4');
  assert.equal(reportSaveCodingHref({ method: 'replace', stop: 4 }), '#/code/' + reportSaveExerciseId + '/trace/v1.replace.4');
  for (const method of ['overwrite', 'replace']) {
    for (const frame of reportSaveFrames(method)) {
      const { input } = frame;
      const href = reportSaveReplayHref(input);
      const token = href.split('/').at(-1);
      assert.deepEqual(readReportSaveReplay(token), { parameters: { input }, step: input.stop });
      const exercise = reportSaveCodingCase(token);
      assert.deepEqual(exercise.input, input);
      assert.deepEqual(exercise.expected, frame.result);
      assert.equal(exercise.replay.href, href);
    }
  }
});

test('rejects malformed inputs, unrecognized methods, and noncanonical tokens', () => {
  for (const input of [null, {}, { method: 'constructor', stop: 0 }, { method: 'overwrite', stop: 6 },
    { method: 'replace', stop: 7 }, { method: 'replace', stop: '4' }, { method: 'replace', stop: -1 },
    { method: 'replace', stop: 4.1 }]) {
    assert.equal(reportSaveResult(input), null);
    assert.equal(reportSaveCodingHref(input), null);
    assert.equal(reportSaveReplayHref(input), null);
  }
  for (const token of [null, [], 'v1.replace.05', 'v1.overwrite.6', 'v1.replace.4\n', 'v1.replace.4/again',
    'v1.replace.-0', 'v2.replace.4', 'v1.constructor.1', 'v1.replace.7', '#/experiments/reportSave/replay/v1.replace.4']) {
    assert.equal(readReportSaveReplay(token), null);
    assert.equal(reportSaveCodingCase(token), null);
  }
  assert.deepEqual(reportSaveFrames('void'), []);
});

test('returned frames and recovery arrays do not mutate future replays', () => {
  const input = { method: 'replace', stop: 4 };
  const frames = reportSaveFrames('replace');
  frames[4].input.stop = 6;
  frames[4].result.recovered.push('partial');
  frames[4].label = '';
  reportSaveResult(input).recovered.length = 0;
  reportSaveCodingCase('v1.replace.4').expected.recovered[0] = 'partial';
  assert.deepEqual(reportSaveResult(input).recovered, ['old', 'new']);
  assert.equal(reportSaveFrames('replace')[4].input.stop, 4);
  assert.ok(reportSaveFrames('replace')[4].label);
});
