import test from 'node:test';
import assert from 'node:assert/strict';
import { computerGraphCourses } from '../src/content/computer-roadmap.js';
import { catalogueDirections,courseCatalogueEntries,findCatalogueCourses,chooseCatalogueChapter } from '../src/tools/course-catalogue.js';
import { courseCataloguePage } from '../src/pages/course-catalogue.js';

test('目录使用计算机图谱范围，按先修顺序提供原有章节',()=>{
  assert.deepEqual(new Set(courseCatalogueEntries.map(entry=>entry.course.id)),new Set(computerGraphCourses.map(course=>course.id)));
  const positions=new Map(courseCatalogueEntries.map(({course},i)=>[course.id,i]));
  for(const [i,entry] of courseCatalogueEntries.entries()) {
    assert.deepEqual(entry.chapters.map(item=>item.chapter.id),entry.course.chapters.map(chapter=>chapter.id));
    assert.ok(entry.chapters.length>0);
    assert.ok(catalogueDirections.some(({id})=>id!=='all'&&id===entry.direction),entry.course.id);
    for(const prerequisite of entry.prerequisites) assert.ok(positions.get(prerequisite.id)<i,entry.course.id);
    if(entry.course.subject==='physics') assert.equal(entry.subjectLabel,'硬件支撑');
  }
});

test('搜索同时匹配课程、章节和概念，并按方向收窄',()=>{
  const results=findCatalogueCourses('all','ＵＴＦ‑８');
  const first=results.find(({entry})=>entry.course.id==='cs-computer-use');
  assert.deepEqual(first.matchingChapters.map(({chapter})=>chapter.id),['cs-computer-use-editor']);
  assert.equal(findCatalogueCourses('core','ＵＴＦ‑８').some(({entry})=>entry.course.id==='cs-computer-use'),false);
  const matching=findCatalogueCourses('core','操作系统 工作集');
  assert.ok(matching.some(({matchingChapters})=>matchingChapters.some(({chapter})=>chapter.id==='cs-os-working-set')));
  assert.ok(findCatalogueCourses('core','时间复杂度').some(({matchingChapters})=>matchingChapters
    .some(({matchingTopics})=>matchingTopics.some(topic=>topic.id.startsWith('topic-algorithms-sort-')))));
  assert.ok(findCatalogueCourses('all','Python').some(({matchingChapters})=>matchingChapters.some(({chapter})=>chapter.id==='cs-computer-use-editor')));
  assert.deepEqual(findCatalogueCourses('unknown','无此课程 987987'),[]);
});

test('目录按钮优先恢复未完成的上次章节，按完成进度决定后续入口',()=>{
  const entry=courseCatalogueEntries.find(({course})=>course.id==='cs-computer-use');
  const [first,second,third]=entry.chapters;
  const key=item=>entry.course.id+'/'+item.chapter.id;
  assert.equal(chooseCatalogueChapter(entry,new Set()).label,'开始课程');
  assert.equal(chooseCatalogueChapter(entry,new Set([key(first)]),key(third)).next,third);
  assert.equal(chooseCatalogueChapter(entry,new Set([key(first)]),key(first)).next,second);
  assert.equal(chooseCatalogueChapter(entry,new Set(entry.chapters.map(key))).label,'复习课程');
  assert.equal(chooseCatalogueChapter(entry,new Set(),'expired').next,first);
});

test('章节清单使用真实实验、代码和知识图谱链接',()=>{
  const html=courseCataloguePage();
  assert.match(html,/data-course-catalogue/u);
  assert.match(html,/assets\/shiji-stickers\/map-open\.webp/u);
  assert.match(html,/href="#\/experiments\/textBytes\/from\/n-cs-computer-use-editor"/u);
  assert.match(html,/href="#\/code\/utf8-byte-budget"/u);
  assert.match(html,/href="#\/map\/node\/n-cs-computer-use-editor"/u);
});

