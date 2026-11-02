import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPanorama} from '../src/tools/knowledge-panorama.js';
import {courses} from '../src/content/index.js';
import {learningSystems,courseDependencies} from '../src/content/course-system.js';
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
