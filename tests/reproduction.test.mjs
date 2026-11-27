import test from 'node:test';
import assert from 'node:assert/strict';
import { advancedDefinitions, defaultParameters } from '../src/labs/advanced-config.js';
import { advancedModels } from '../src/labs/advanced-models.js';
import { comparePacket, examplePacket, makePacket, packetByteLimit, packetText, readPacket } from '../src/labs/reproduction.js';

test('所有可播放模型的默认、参数边界及选项都能通过文件导出和重算', () => {
  for (const [id, config] of Object.entries(advancedDefinitions)) {
    const defaults = defaultParameters(config);
    const candidates = [defaults];
    for (const [key,,min,max] of config.fields) {
      candidates.push({...defaults,[key]:min}, {...defaults,[key]:max});
    }
    if (config.select) for (const [value] of config.select[2]) {
      candidates.push({...defaults,[config.select[0]]:value});
    }
    for (const candidate of candidates) {
      for (const [key,bounds] of Object.entries(config.fieldBounds || {})) {
        const [min,max] = bounds(candidate);
        candidate[key] = Math.max(min, Math.min(max,candidate[key]));
      }
      const result = readPacket(packetText(makePacket(id,candidate)));
      assert.equal(result.id,id);
      assert.equal(result.samples.length,2);
      assert.equal(result.samples[1].step,advancedModels[id](candidate,0).totalSteps,id);
      assert.equal(result.different,0,id);
    }
  }
});

test('实验文件保留选中阶段和显式参数，去除笔记，非零差值可定位到单独观察点', () => {
  const packet = makePacket('integratingFactor',{ decay:1,initial:2,amplitude:4,input:'pulse',observation:'私人笔记' },23);
  assert.equal(packet.samples[1].step,23);
  assert.doesNotMatch(packetText(packet),/私人笔记|observation/u);
  packet.samples[1].values.value += .05;
  const result = comparePacket(packet);
  assert.equal(result.different,1);
  assert.ok(result.samples[0].rows.every(row => row.match));
  assert.equal(result.samples[1].rows.find(row=>!row.match).key,'value');
});

test('仅双端空值表示当步无读数，不计入已核对读数', () => {
  const packet = examplePacket('physics');
  const result = comparePacket(packet);
  const rows = result.samples.flatMap(s=>s.rows);
  assert.ok(rows.some(row=>row.unavailable));
  assert.equal(result.checked,rows.filter(row=>!row.unavailable).length);
  const absent = Object.keys(packet.samples[0].values).find(key=>packet.samples[0].values[key] === null);
  packet.samples[0].values[absent] = 0;
  assert.equal(comparePacket(packet).different,1);
});

test('尺寸、格式、版本、原型名、参数、步骤、读数缺失均被拒绝', () => {
  assert.throws(()=>readPacket('a'.repeat(packetByteLimit+1)),/64 KB/);
  assert.throws(()=>readPacket('{"error"}'),/无法读取 JSON/);
  for (const [edit,error] of [
    [p=>{p.version=2},/版本/],
    [p=>{p.lab='constructor'},/没有这项实验/],
    [p=>{p.conditions.extra=1},/参数/],
    [p=>{p.conditions.input='bad'},/选项/],
    [p=>{p.conditions.decay=0.123},/取值/],
    [p=>{p.samples[1].step=-1},/步骤/],
    [p=>{p.samples[1].step=p.samples[0].step},/步骤/],
    [p=>{p.samples[1].values.value='2'},/有限数/],
    [p=>{delete p.samples[1].values.value},/不完整/],
  ]) {
    const packet = examplePacket('math');
    edit(packet);
    assert.throws(()=>comparePacket(packet),error);
  }
});
