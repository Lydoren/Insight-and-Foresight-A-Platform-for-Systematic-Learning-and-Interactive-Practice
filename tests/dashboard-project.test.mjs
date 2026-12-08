import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { checkedDashboardFilters, dashboardCSV, dashboardView, readDashboardData, runDashboard, sampleDashboardCSV } from '../assets/data-dashboard/model.mjs';
import { createDashboardArchive } from '../src/tools/dashboard-project-download.js';

const tsv = '\uFEFFvalue\tgroup\tdate\r\n0\tA\t2025-01-01\r\n\tA\t2025-01-02\r\n-2\tA\t2025-01-03\r\n8\t"班级,北"\t2025-01-02\r\n\tC\t2025-01-02\r\n';
const filters = {group:'A',from:'2025-01-01',to:'2025-01-02'};

test('筛选后的标题、记录、有效分母、均值和分组来自同一范围', () => {
  const sample = dashboardView(readDashboardData(sampleDashboardCSV));
  assert.deepEqual(sample.totals, {count:7,valid:6,missing:1,sum:30,mean:5});
  assert.deepEqual(sample.groups.map(group => [group.name,group.mean]),[['A',4],['B',6]]);
  const imported = readDashboardData(tsv);
  const view = dashboardView(imported, filters);
  assert.match(view.title,/A 分组 · 2025-01-01 至 2025-01-02/u);
  assert.equal(imported.delimiter,'\t');
  assert.deepEqual(view.rows.map(row => row.value),[0,null]);
  assert.deepEqual(view.totals,{count:2,valid:1,missing:1,sum:0,mean:0});
  assert.deepEqual(view.groups,[{name:'A',count:2,valid:1,missing:1,sum:0,mean:0}]);
  assert.equal(runDashboard(tsv,{filters,expectation:{valid:1,mean:0}}).assertion.passed,true);
  assert.equal(runDashboard(tsv,{filters,expectation:{valid:2,mean:0}}).assertion.passed,false);
});

test('区分无结果、全部缺失和合法的零，拒绝畸形结构与日期', () => {
  const data = readDashboardData(tsv);
  assert.deepEqual(dashboardView(data,{group:'C'}).totals,{count:1,valid:0,missing:1,sum:null,mean:null});
  assert.deepEqual(dashboardView(data,{group:'D'}).totals,{count:0,valid:0,missing:0,sum:null,mean:null});
  assert.equal(dashboardView(readDashboardData('日期,分组,数值')).totals.count,0);
  assert.throws(() => readDashboardData('日期,分组,数值\n2025-02-30,A,2'),/日历/u);
  assert.throws(() => readDashboardData('日期,分组,数值\n2025-01-02,A,0x7'),/十进制/u);
  assert.throws(() => checkedDashboardFilters({from:'2025-01-04',to:'2025-01-02'}),/开始日期/u);
});

test('CSV 筛选副本防公式，原始数据逐字节保留于项目包', async () => {
  const source = '\uFEFF日期,分组,数值\r\n2025-02-28,=候选组,0\r\n2025-03-02,A,2\r\n';
  const dataset = readDashboardData(source);
  const selected = dashboardCSV(dataset.rows);
  assert.match(selected,/'=候选组/u);
  const options = {filters:{group:'=候选组'},expectation:{valid:1,mean:0}};
  const zip = await createDashboardArchive(source,options,{fetch:async url => new Response(await readFile(url))});
  const bytes = Buffer.from(await zip.arrayBuffer());
  const entries = new Map();
  let offset = 0;
  while (bytes.readUInt32LE(offset) === 0x04034b50) {
    const length = bytes.readUInt16LE(offset+26);
    const start = offset+30+length+bytes.readUInt16LE(offset+28);
    const end = start+bytes.readUInt32LE(offset+18);
    entries.set(bytes.toString('utf8',offset+30,offset+30+length),bytes.toString('utf8',start,end));
    offset=end;
  }
  assert.equal(entries.size,10);
  const file = name => entries.get('shiji-data-dashboard/'+name);
  assert.equal(file('records.txt'),source);
  assert.deepEqual(JSON.parse(file('filters.json')),{filters:{group:'=候选组',from:'',to:''},expectation:options.expectation});
  assert.doesNotMatch(file('selected.csv'),/,A,2/u);
  assert.match(file('selected.csv'),/'=候选组/u);
  assert.equal(JSON.parse(file('package.json')).scripts.test,'node --test assets/data-dashboard/verify.mjs');
});
