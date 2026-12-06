import test from 'node:test';
import assert from 'node:assert/strict';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerGraphCourses } from '../src/content/computer-roadmap.js';
import { labDefinitions } from '../src/labs/index.js';
import { codingLanguages } from '../src/tools/coding-workspace.js';
import {
  codingCatalogueEntries, codingCatalogueHref, codingCatalogueQueryLimit, codingCatalogueStages, codingCatalogueTopics,
  findCodingCatalogueEntries, readCodingCatalogue,
} from '../src/tools/coding-catalogue.js';

const ids = entries => entries.map(entry=>entry.id);
const hrefSegments = href => href.split('/').slice(3);
const entryById = id => codingCatalogueEntries.find(entry=>entry.id===id);

test('目录从真实任务读取名称、章、语言、原始编辑地址与配套入口',()=>{
  assert.equal(codingCatalogueEntries.length,codingExercises.length);
  assert.deepEqual(new Set(ids(codingCatalogueEntries)),new Set(ids(codingExercises)));
  for (const exercise of codingExercises) {
    const entry = entryById(exercise.id);
    const [, , courseId, chapterId] = exercise.links.lesson.split('/');
    const course = computerGraphCourses.find(item=>item.id===courseId);
    const chapter = course.chapters.find(item=>item.id===chapterId);
    assert.equal(entry.title,exercise.title);
    assert.equal(entry.description,exercise.summary);
    assert.equal(entry.stage,exercise.level);
    assert.equal(entry.href,'#/code/'+exercise.id);
    assert.deepEqual(entry.course,{id:course.id,title:course.title});
    assert.deepEqual(entry.chapter,{id:chapter.id,title:chapter.title,href:exercise.links.lesson});
    assert.deepEqual(entry.languages,Object.entries(codingLanguages)
      .filter(([id])=>Object.hasOwn(exercise.starters,id)).map(([id,label])=>({id,label})));
    assert.ok(entry.module?.title);
    assert.ok(entry.module?.href.startsWith('#/computer/'));
    const displayed = [entry.lab?.href,entry.project?.href].filter(Boolean).sort();
    assert.deepEqual(displayed,[exercise.links.lab,exercise.links.project].filter(Boolean).sort());
    if (entry.lab?.href.startsWith('#/experiments/')) assert.equal(entry.lab.title,labDefinitions[entry.lab.id].label);
  }
});

test('图形、数据、硬件和软件任务按真实主题归类，学习阶段独立',()=>{
  assert.deepEqual(codingCatalogueTopics.map(({id})=>findCodingCatalogueEntries({topic:id}).length),[46,5,10,5,14,8,4]);
  assert.deepEqual(codingCatalogueStages.map(({id})=>findCodingCatalogueEntries({stage:id}).length),[46,6,15,15,10]);
  assert.deepEqual(ids(findCodingCatalogueEntries({topic:'graphics'})),
    ['affine-transform-replay','camera-grid-projection','depth-buffer-replay','diffuse-lighting','raster-coverage-audit']);
  assert.equal(entryById('sensor-log-audit').topic,'systems');
  assert.equal(entryById('sensor-log-audit').module.id,'embedded');
  assert.equal(entryById('cable-echo-check').topic,'systems');
  assert.equal(entryById('direct-cache-trace').topic,'systems');
  assert.equal(entryById('logic-gate-trace').topic,'systems');
  assert.equal(entryById('logic-gate-trace').module.id,'hardware');
  assert.equal(entryById('audit-cpu-pipeline').stage,'systems');
  assert.equal(entryById('audit-cpu-pipeline').module.id,'hardware');
  assert.equal(entryById('project-dependency-order').topic,'algorithms');
  assert.equal(entryById('project-dependency-order').module.id,'algorithms');
  assert.equal(entryById('device-occupancy-intervals').topic,'foundation');
  assert.equal(entryById('device-occupancy-intervals').module.id,'programming');
  assert.equal(entryById('three-way-config-merge').topic,'development');
  assert.equal(entryById('topic-report').topic,'development');
  assert.equal(entryById('kmeans-iteration').topic,'data');
  assert.equal(entryById('kmeans-iteration').stage,'algorithms');
  assert.equal(entryById('group-split-audit').topic,'data');
  assert.equal(entryById('group-split-audit').stage,'research');
  assert.equal(entryById('sensor-pca-reconstruction').topic,'data');
  assert.equal(entryById('sensor-pca-reconstruction').module.id,'ai');
  assert.equal(entryById('sensor-pca-reconstruction').stage,'research');
  assert.equal(entryById('pivot-linear-system').topic,'data');
  assert.equal(entryById('pivot-linear-system').module.id,'scientific-computing');
  assert.equal(entryById('pivot-linear-system').stage,'research');
  assert.equal(entryById('report-save-recovery').stage,'systems');
  assert.equal(entryById('report-save-recovery').topic,'systems');
  assert.equal(entryById('report-save-recovery').module.id,'systems-advanced');
});

test('实验工作台、空间入口和项目按各自的真实资源类型与名称呈现',()=>{
  assert.deepEqual(entryById('sensor-log-audit').lab,null);
  assert.deepEqual(entryById('sensor-log-audit').project,{
    id:'studio-sensor',title:'传感器记录实作',href:'#/computer-studio/project/sensor',
  });
  assert.deepEqual(entryById('camera-grid-projection').lab,{
    id:'spatial-computing',title:'空间计算实验室',href:'#/spatial-computing',
  });
  assert.deepEqual(entryById('stable-work-order').lab,{id:'sort',title:'稳定排序',href:'#/algorithm-workbench/sort'});
  assert.deepEqual(entryById('audit-repeatability').lab,{id:'reproduce',title:'实验复现',href:'#/reproduce'});
});

test('按入门到科研的阶段呈现，每个阶段内先找先修课和前面的章',()=>{
  const sequence = new Map(codingCatalogueStages.map(({id},index)=>[id,index]));
  const ordered = codingCatalogueEntries.map(entry=>sequence.get(entry.stage));
  assert.deepEqual(ordered,[...ordered].sort((a,b)=>a-b));
  const foundations = ids(findCodingCatalogueEntries({stage:'foundation'}));
  assert.deepEqual(foundations,['utf8-byte-budget','study-minutes','filtered-study-minutes','valid-study-records',
    'device-occupancy-intervals','logic-gate-trace']);
  const graphics = ids(findCodingCatalogueEntries({topic:'graphics',stage:'algorithms'}));
  assert.ok(graphics.indexOf('camera-grid-projection') < graphics.indexOf('depth-buffer-replay'));
  assert.ok(graphics.indexOf('depth-buffer-replay') < graphics.indexOf('diffuse-lighting'));
});

test('中文英文混合、全角分隔符和连字符可从课程、图形、代码与项目词中正确找题',()=>{
  for (const [query,expected] of [
    ['深度缓冲Python','depth-buffer-replay'],
    ['三维遮挡、depth-buffer','depth-buffer-replay'],
    ['LAMbert、法线','diffuse-lighting'],
    ['光照sRGB','diffuse-lighting'],
    ['软件工程 Git 合并','three-way-config-merge'],
    ['图上选路 Dijkstra','campus-route-costs'],
    ['拓扑排序 Java','project-dependency-order'],
    ['域名 DNS','dns-cache-replay'],
    ['电缆 TDR','cable-echo-check'],
    ['事务 SQL','snapshot-visible-value'],
    ['配对计时','paired-timing'],
    ['真值表 XOR','logic-gate-trace'],
    ['流水线 Java','audit-cpu-pipeline'],
    ['设备预约 半开区间','device-occupancy-intervals'],
    ['分组划分 同组泄漏','group-split-audit'],
    ['主成分 PCA','sensor-pca-reconstruction'],
    ['部分主元 Java','pivot-linear-system'],
    ['报告落盘 目录同步','report-save-recovery'],
    ['Ｋ－ＭＥＡＮＳ','kmeans-iteration'],
    ['KMeans','kmeans-iteration'],
  ]) assert.deepEqual(ids(findCodingCatalogueEntries({query})),[expected],query);
  assert.deepEqual(ids(findCodingCatalogueEntries({query:'图搜索'})),[
    'graph-route-bfs','graph-route-traversal','campus-route-costs',
  ]);
  assert.deepEqual(ids(findCodingCatalogueEntries({query:'传感器 ADC'})),['sensor-log-audit','cable-echo-check']);
  assert.deepEqual(ids(findCodingCatalogueEntries({query:'ＵＴＦ－８'})),ids(findCodingCatalogueEntries({query:'UTF8'})));
  assert.deepEqual(ids(findCodingCatalogueEntries({topic:'graphics',stage:'research',query:'覆盖'})),['raster-coverage-audit']);
  assert.deepEqual(findCodingCatalogueEntries({topic:'foundation',query:'深度缓冲'}),[]);
  for (const query of ['Java','C','C++','本机编译']) {
    assert.deepEqual(ids(findCodingCatalogueEntries({query})),[
      'study-minutes','filtered-study-minutes','device-occupancy-intervals','logic-gate-trace','first-sensor-reading','service-queue','stable-dispatch-queue',
      'parcel-hash-index','graph-route-bfs','graph-route-traversal','project-dependency-order','campus-route-costs','stable-work-order','knapsack-capacity-limit',
      'affine-transform-replay','camera-grid-projection','depth-buffer-replay','diffuse-lighting',
      'audit-cpu-pipeline','direct-cache-trace','scheduler-log-metrics','page-fault-counter','report-save-recovery','raster-coverage-audit','pivot-linear-system','sensor-pca-reconstruction','group-split-audit',
    ],query);
  }
});

test('目录地址能够还原主题、阶段和混合查询，来源题目不干扰筛选',()=>{
  const input = {topic:'graphics',stage:'research',query:'3D // 覆盖？#',from:'study-minutes'};
  const href = codingCatalogueHref(input);
  assert.match(href, /^#\/code\/catalogue\/graphics\/stage\/research\/q\/[^/]+\/from\/study-minutes$/u);
  assert.deepEqual(readCodingCatalogue(hrefSegments(href)),input);
  assert.deepEqual(findCodingCatalogueEntries(input),findCodingCatalogueEntries({...input,from:null}));
  assert.equal(codingCatalogueHref(),'#/code/catalogue');
  assert.equal(codingCatalogueHref({}), '#/code/catalogue');
  assert.deepEqual(readCodingCatalogue(['from','study-minutes']),{topic:'all',stage:'all',query:'',from:'study-minutes'});
  const defaultFilters = {topic:'all',stage:'all',query:'',from:null};
  assert.deepEqual(readCodingCatalogue(['javascript','stage','constructor','q','%FF','from','not-a-task']),defaultFilters);
  assert.deepEqual(readCodingCatalogue(['graphics','q','query','q','again']),defaultFilters);
  assert.deepEqual(readCodingCatalogue(['graphics','q','raw/query']),defaultFilters);
  assert.equal(codingCatalogueHref({topic:'https://example.test',stage:'code',from:'../study-minutes'}),'#/code/catalogue');
});

test('查询在字符边界截断，损坏的代理对和路径分隔符无法破坏地址',()=>{
  const query = '测'.repeat(codingCatalogueQueryLimit-2)+'🚀'+'测'+'\uD800'+':/#';
  const href = codingCatalogueHref({query});
  assert.ok(href);
  assert.equal([...readCodingCatalogue(hrefSegments(href)).query].length,codingCatalogueQueryLimit);
  const shortBroken = codingCatalogueHref({query:'实验\uD800 / 结果'});
  assert.match(shortBroken,/%2F/u);
  assert.equal(readCodingCatalogue(hrefSegments(shortBroken)).query,'实验� / 结果');
  assert.deepEqual(readCodingCatalogue(['systems','q','%E0']),{topic:'systems',stage:'all',query:'',from:null});
});
