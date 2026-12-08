import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPanorama} from '../src/tools/knowledge-panorama.js';
import {courses} from '../src/content/index.js';
import {learningSystems,courseDependencies} from '../src/content/course-system.js';
import { computerGraphCourses } from '../src/content/computer-roadmap.js';
import { computerGraphSystems } from '../src/content/computer-graph-systems.js';
test('panorama represents every course exactly once with genuine prerequisites',()=>{
 const graph=buildPanorama(courses,learningSystems,courseDependencies);
 assert.equal(graph.nodes.length,courses.length);assert.equal(new Set(graph.nodes.map(n=>n.id)).size,courses.length);
 for(const edge of graph.edges)assert.ok(courseDependencies[edge.to.id].includes(edge.from.id));
 for(const lane of graph.lanes)for(const node of lane.nodes){assert.ok(node.y>=lane.y);assert.ok(node.y+35<lane.y+lane.height);}
});
test('panorama finds chapter names without removing course relationships and respects subject',()=>{
 const course=courses.find(c=>c.subject==='cs'),query=course.chapters[0].title;
 const graph=buildPanorama(courses,learningSystems,courseDependencies,{subject:'cs',query});
 assert.ok(graph.nodes.every(n=>n.course.subject==='cs'));assert.ok(graph.nodes.find(n=>n.id===course.id).matches);
 assert.equal(buildPanorama(courses,learningSystems,courseDependencies,{query:'not_a_real_chapter_098'}).matched,0);
});

test('图谱的课程全景保留范围内的课程及先修，硬件支撑使用专属阶段', () => {
  const model = buildPanorama(computerGraphCourses, computerGraphSystems, courseDependencies);
  assert.equal(model.nodes.length, computerGraphCourses.length);
  assert.deepEqual(new Set(model.nodes.map(node => node.id)), new Set(computerGraphCourses.map(course => course.id)));
  assert.ok(model.lanes.every(lane => lane.stages.every(stage => stage.courseIds.length > 0)));
  const hardwareLane = model.lanes.find(lane => lane.id === 'physics');
  assert.deepEqual(hardwareLane.stages.map(({ title, courseIds }) => [title, courseIds]), [
    ['测量与标定', ['physics-measurement']],
    ['电路与信号', ['physics-circuits', 'physics-ac-circuits', 'physics-transmission-lines']],
  ]);
  assert.ok(model.edges.some(({ from, to }) => from.id === 'physics-ac-circuits' && to.id === 'physics-transmission-lines'));
  assert.equal(learningSystems.physics.stages[0].title, '运动与守恒');
  assert.ok(learningSystems.physics.stages.some(stage => stage.courseIds.includes('physics-waves')));
});
