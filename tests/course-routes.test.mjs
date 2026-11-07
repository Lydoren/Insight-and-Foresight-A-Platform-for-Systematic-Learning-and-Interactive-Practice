import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courses } from '../src/content/index.js';
import { courseDependencies } from '../src/content/course-system.js';
import { chapterConsolidations, coursePaths, courseRouteEntry, stageCourseIds } from '../src/content/course-paths.js';

test('consolidated routes keep every course reachable in prerequisite order', () => {
  const located = new Set();
  for (const [subject, path] of Object.entries(coursePaths)) {
    const ids = path.stages.flatMap(stageCourseIds);
    const order = new Map(ids.map((id, index) => [id, index]));
    for (const stage of path.stages) {
      assert.ok(stage.goal && stage.units.length, stage.id);
      for (const id of stageCourseIds(stage)) {
        assert.ok(!located.has(id), id);
        assert.equal(courses.find(course => course.id === id)?.subject, subject, id);
        assert.equal(courseRouteEntry(id)?.stage, stage, id);
        for (const prior of courseDependencies[id] || []) {
          if (order.has(prior)) assert.ok(order.get(prior) < order.get(id), prior + ' must precede ' + id);
        }
        located.add(id);
      }
    }
  }
  assert.deepEqual(located, new Set(courses.map(course => course.id)));
});

test('shared explanations target an existing standalone chapter in the same subject', () => {
  const keys = new Map(courses.flatMap(course =>
    course.chapters.map(chapter => [course.id + '/' + chapter.id, course.subject])));
  for (const [source, { canonical, focus }] of Object.entries(chapterConsolidations)) {
    const target = canonical.courseId + '/' + canonical.chapterId;
    assert.ok(keys.has(source) && keys.has(target), source + ' → ' + target);
    assert.equal(keys.get(source), keys.get(target));
    assert.ok(!Object.hasOwn(chapterConsolidations, target), 'standalone target ' + target);
    assert.ok(focus.trim(), source);
  }
});
