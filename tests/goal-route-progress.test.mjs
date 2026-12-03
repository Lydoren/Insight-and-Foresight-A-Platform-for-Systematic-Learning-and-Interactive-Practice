import assert from 'node:assert/strict';
import test from 'node:test';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { createDefaultState, normalizeState } from '../src/core/storage.js';
import { readLearningBackup } from '../src/tools/learning-backup.js';
import {
  goalRouteProgress, normalizeGoalPath, normalizeGoalRouteProgress, setGoalStep,
} from '../src/tools/goal-route-progress.js';

const firstProject = computerLearningPaths.find(path => path.id === 'first-project');
const commandLine = computerLearningPaths.find(path => path.id === 'command-line-tool');

test('路线仅统计自己的手动勾选，允许重新打开已勾选的步骤', () => {
  const stored = Object.freeze(['programming']);
  const state = Object.freeze({
    completed: ['cs-computer-use/cs-computer-use-terminal'],
    goalRouteProgress: Object.freeze({ [firstProject.id]: stored }),
  });

  assert.deepEqual(goalRouteProgress(firstProject, state), {
    completed: 1, total: firstProject.steps.length, nextStepId: 'foundations',
  });
  assert.deepEqual(goalRouteProgress(commandLine, state), {
    completed: 0, total: commandLine.steps.length, nextStepId: 'foundations',
  });

  const progress = setGoalStep(state, firstProject.id, 'foundations', true);
  assert.deepEqual(progress, { [firstProject.id]: ['foundations', 'programming'] });
  assert.deepEqual(stored, ['programming']);
  const updatedState = { ...state, goalRouteProgress: progress };
  assert.equal(goalRouteProgress(firstProject, updatedState).nextStepId, 'data');
  assert.deepEqual(setGoalStep(updatedState, firstProject.id, 'foundations', false), state.goalRouteProgress);
  assert.deepEqual(setGoalStep(state, firstProject.id, 'programming', false), {});
});

test('所有已发布路线均可完成，首个未完成步骤按路线顺序返回', () => {
  for (const path of computerLearningPaths) {
    const state = createDefaultState();
    for (const { id } of [...path.steps].reverse()) {
      state.goalRouteProgress = setGoalStep(state, path.id, id, true);
    }
    assert.deepEqual(state.goalRouteProgress[path.id], path.steps.map(step => step.id));
    assert.deepEqual(goalRouteProgress(path, state), {
      completed: path.steps.length, total: path.steps.length, nextStepId: null,
    });
    const remove = path.steps[0].id;
    state.goalRouteProgress = setGoalStep(state, path.id, remove, false);
    assert.equal(goalRouteProgress(path, state).nextStepId, remove);
  }
});

test('忽略历史已删除、未知和危险标识，保留已知勾选且去重', () => {
  const bad = JSON.parse(`{
    "first-project": ["programming", "gone", "constructor", "__proto__", "foundations", "programming", 2],
    "command-line-tool": {"foundations": true},
    "older-route": ["foundations"],
    "__proto__": {"polluted": true},
    "prototype": ["foundations"],
    "constructor": ["foundations"]
  }`);
  const valid = { [firstProject.id]: ['foundations', 'programming'] };
  assert.deepEqual(normalizeGoalRouteProgress(bad), valid);
  assert.deepEqual(normalizeGoalRouteProgress(Object.create(valid)), {});
  assert.deepEqual(normalizeGoalRouteProgress([]), {});
  assert.equal(Object.prototype.polluted, undefined);

  const state = { goalRouteProgress: valid };
  assert.deepEqual(setGoalStep(state, firstProject.id, 'constructor', true), valid);
  assert.deepEqual(setGoalStep(state, firstProject.id, 'embedded', true), valid);
  assert.deepEqual(setGoalStep(state, 'prototype', 'foundations', true), valid);
  assert.deepEqual(setGoalStep(state, firstProject.id, 'engineering', 'true'), valid);
  assert.deepEqual(goalRouteProgress({ id: '__proto__' }, state), { completed: 0, total: 0, nextStepId: null });
  assert.equal(normalizeGoalPath(null), null);
  assert.equal(normalizeGoalPath('older-route'), null);
  assert.equal(normalizeGoalPath(firstProject.id), firstProject.id);
});

test('旧版备份无需迁移，新备份恢复有效路线和自检记录', () => {
  const old = { version: 1, completed: [], bookmarks: [], notes: {}, answers: {} };
  const previous = readLearningBackup(JSON.stringify(old)).state;
  assert.equal(previous.goalPath, null);
  assert.deepEqual(previous.goalRouteProgress, {});
  assert.equal(normalizeState({ ...old, goalPath: 'unknown-route' }).goalPath, null);

  const current = {
    ...old, goalPath: firstProject.id,
    goalRouteProgress: { [firstProject.id]: ['foundations', 'removed-step'], 'removed-route': ['foundations'] },
  };
  const backup = readLearningBackup(JSON.stringify(current)).state;
  assert.equal(backup.goalPath, firstProject.id);
  assert.deepEqual(backup.goalRouteProgress, { [firstProject.id]: ['foundations'] });
});
