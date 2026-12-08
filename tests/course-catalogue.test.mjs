import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { catalogueRuntimeData } from '../scripts/catalogue-runtime-data.mjs';
import { computerGraphCourses } from '../src/content/computer-roadmap.js';
import {
  catalogueDirections,chooseCatalogueChapter,courseCatalogueEntries,courseCatalogueHref,
  findCatalogueCourses,readCourseCatalogue,
} from '../src/tools/course-catalogue.js';
import { courseCataloguePage } from '../src/pages/course-catalogue.js';
import { createCatalogueSearchLoader } from '../src/tools/catalogue-search-loader.js';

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

test('课程总览地址可还原方向、关键词和分页',()=>{
  const input={direction:'core',query:'操作系统 / 工作集 #💻',page:1};
  const href=courseCatalogueHref(input);
  assert.equal(href,'#/computer/catalogue/core/q/'+encodeURIComponent(input.query)+'/page/2');
  assert.deepEqual(readCourseCatalogue(href.split('/').slice(3)),input);
  assert.equal(courseCatalogueHref(),'#/computer/catalogue');
  assert.equal(courseCatalogueHref({direction:'foundation'}),'#/computer/catalogue/foundation');
  assert.deepEqual(readCourseCatalogue(['q','Python']),{direction:'all',query:'Python',page:0});
  assert.deepEqual(readCourseCatalogue(['core','q','%FF']),{direction:'core',query:'',page:0});
  assert.deepEqual(readCourseCatalogue(['unknown','page','00']),{direction:'all',query:'',page:0});
  assert.deepEqual(readCourseCatalogue(['core','page','9007199254740992']),{direction:'core',query:'',page:0});
  for (const invalid of [['core','q','raw/slash'],['core','q'],['core','q','word','q','other']]) {
    assert.deepEqual(readCourseCatalogue(invalid),{direction:'all',query:'',page:0});
  }
  const tooLong='课'.repeat(99)+'💻';
  assert.equal(courseCatalogueHref({query:tooLong}),'#/computer/catalogue/all/q/'+encodeURIComponent('课'.repeat(99)));
});

const runtimeModuleUrl = 'https://example.test/project/assets/site-runtime/catalogue.js';

test('方向检索包按完整课程数据分区，内容摘要和发布字节稳定',()=>{
  const {searchFiles} = catalogueRuntimeData();
  const directions = catalogueDirections.slice(1).map(({id})=>id);
  assert.equal(searchFiles.length,directions.length);
  for (const [index,direction] of directions.entries()) {
    const {name,contents} = searchFiles[index];
    const expected = Object.fromEntries(courseCatalogueEntries.filter(item=>item.direction===direction)
      .flatMap(({course,chapters})=>chapters.map(({chapter,baseSearch,topics})=>[course.id+'/'+chapter.id,[baseSearch,topics]])));
    const hash = createHash('sha256').update(contents).digest('hex').slice(0,16);
    assert.equal(name,'catalogue-search-'+direction+'-'+hash+'.json');
    assert.deepEqual(JSON.parse(contents.toString()),expected);
  }
  assert.deepEqual(catalogueRuntimeData().searchFiles,searchFiles);
});

test('单方向只拉一个索引，全部方向与并发搜索复用请求并保留完整检索字段',async()=>{
  const {searchFiles} = catalogueRuntimeData();
  const files = Object.fromEntries(catalogueDirections.slice(1).map(({id},index)=>[id,searchFiles[index].name]));
  const entries = courseCatalogueEntries.map(({course,direction,chapters})=>({
    course,direction,chapters:chapters.map(({chapter})=>({chapter})),
  }));
  const inflight = new Map();
  const prepare = createCatalogueSearchLoader(entries,files,runtimeModuleUrl,url=>{
    const name = url.pathname.split('/').at(-1);
    assert.equal(url.href,new URL(name,runtimeModuleUrl).href);
    assert.equal(inflight.has(name),false);
    return new Promise(resolve=>inflight.set(name,resolve));
  });
  const finish = name=>inflight.get(name)({ok:true,json:async()=>{
    const {contents} = searchFiles.find(file=>file.name===name);
    return JSON.parse(contents.toString());
  }});
  assert.equal(prepare({direction:'core',query:'  '}),null);
  assert.equal(inflight.size,0);
  const selected = prepare({direction:'core',query:'操作系统'});
  assert.deepEqual([...inflight.keys()],[files.core]);
  assert.equal(prepare({direction:'core',query:'举例'}),selected);
  const all = prepare({query:'Python'});
  assert.equal(inflight.size,searchFiles.length);
  finish(files.core);
  await selected;
  assert.equal(prepare({direction:'core',query:'操作系统'}),null);
  assert.ok(entries.find(entry=>entry.direction==='core').chapters[0].search);
  assert.equal(entries.find(entry=>entry.direction==='math').chapters[0].search,undefined);
  for (const {name} of searchFiles) if (name!==files.core) finish(name);
  await all;
  assert.equal(prepare({query:'Python'}),null);
  for (const [index,{chapters}] of entries.entries()) {
    assert.deepEqual(chapters,courseCatalogueEntries[index].chapters.map(({conceptId,...item})=>item));
  }
});

test('索引缺失或损坏可以重试，禁止提交不完整章节数据',async()=>{
  const chapters = ['first','second'].map(id=>({chapter:{id}}));
  const entries = [{course:{id:'course'},direction:'core',chapters}];
  const requested = {direction:'core',query:'测试'};
  const first = ['内容',[]];
  const second = ['', [{id:'topic',title:'概念',search:'正文'}]];
  const httpMissing = {ok:false};
  const badJson = {ok:true,json:async()=>({'course/first':first,'course/second':['坏记录']})};
  const valid = {ok:true,json:async()=>({'course/first':first,'course/second':second})};
  const attempts = [httpMissing,badJson,valid];
  const prepare = createCatalogueSearchLoader(entries,{core:'core.json'},runtimeModuleUrl,async()=>attempts.shift());
  const missingManifest = createCatalogueSearchLoader(entries,{},runtimeModuleUrl,()=>assert.fail('unexpected fetch'));
  await assert.rejects(missingManifest(requested),/Missing chapter search: core/u);
  await assert.rejects(prepare(requested),/Could not load chapter search: core/u);
  await assert.rejects(prepare(requested),/Invalid chapter search: core/u);
  assert.deepEqual(chapters,[{chapter:{id:'first'}},{chapter:{id:'second'}}]);
  await prepare(requested);
  assert.deepEqual(chapters.map(item=>item.search),['内容','正文']);
  assert.equal(prepare(requested),null);
  assert.equal(attempts.length,0);
});

test('手机首图独立，深链分页和当前学习进度在初次渲染即生效',()=>{
  const firstPage=courseCataloguePage();
  assert.match(firstPage,/<source media="\(max-width: 560px\)" srcset="assets\/course-catalogue-observatory-mobile\.webp"/u);
  assert.match(firstPage,/<img class="cc-hero-scene" src="assets\/course-catalogue-observatory\.webp"/u);
  assert.match(firstPage,/data-cc-search role="search"/u);
  assert.equal([...firstPage.matchAll(/data-cc-direction=/gu)].length,catalogueDirections.length);
  const secondPage=courseCataloguePage({},readCourseCatalogue(['all','page','2']));
  assert.match(secondPage,/显示 10–18/u);
  assert.doesNotMatch(secondPage,/data-catalogue-course="cs-computer-use"/u);

  const first=courseCatalogueEntries.find(entry=>entry.course.id==='cs-computer-use');
  const saved={completed:[first.course.id+'/'+first.chapters[0].chapter.id],lastLesson:first.course.id+'/'+first.chapters[1].chapter.id};
  const html=courseCataloguePage(saved,readCourseCatalogue(['foundation','q','UTF-8']));
  assert.match(html,/data-cc-direction="foundation" aria-pressed="true"/u);
  assert.match(html,/id="course-catalogue-query"[^>]+value="UTF-8"/u);
  assert.match(html,/已完成 1 \/ \d+ 节/u);
  assert.match(html,/继续学习/u);
  assert.match(html,/data-catalogue-chapter="cs-computer-use-editor"/u);
});

