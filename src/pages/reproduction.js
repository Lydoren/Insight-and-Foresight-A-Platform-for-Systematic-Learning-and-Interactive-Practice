import { esc, icon, link } from '../components/ui.js';
import { subjectList } from '../core/subjects.js';
import { downloadText } from '../core/storage.js';
import { comparePacket, examplePacket, packetByteLimit, packetText, readPacket } from '../labs/reproduction.js';

let subject = 'math';
let imported = null;
let status = '';
let fileRequest = 0;
const number = new Intl.NumberFormat('zh-CN', { maximumSignificantDigits:10, useGrouping:false });
const reading = (value, unit) => value === null ? '—' : number.format(value) + (unit ? ' ' + unit : '');
const examples = new Map(subjectList.map(({id}) => [id, comparePacket(examplePacket(id))]));
const current = () => imported || examples.get(subject);

function resultTable(result) {
  const header = '<thead><tr><th class="repro-step-column" scope="col">观察点</th><th scope="col">读数项目</th><th scope="col">本机重算</th><th scope="col">文件读数</th><th scope="col">核对</th></tr></thead>';
  const body = result.samples.map(({step, rows}) => '<tbody><tr class="repro-step-row"><th scope="rowgroup" colspan="4">第 ' + step + ' 步</th></tr>'
    + rows.map(({title,actual,expected,unit,match,unavailable}, i) => '<tr>'
    + (i === 0 ? '<th class="repro-step-column" scope="rowgroup" rowspan="' + rows.length + '">第 ' + step + ' 步</th>' : '')
    + '<th scope="row">' + esc(title) + '</th><td>' + esc(reading(actual,unit)) + '</td><td>' + esc(reading(expected,unit))
    + '</td><td class="' + (match ? 'repro-agrees' : 'repro-different') + '">' + (unavailable ? '当步无读数' : match ? '一致' : '有差异') + '</td></tr>').join('') + '</tbody>').join('');
  return '<div class="repro-table" role="region" aria-label="观察点读数核对表" tabindex="0"><table>' + header + body + '</table></div>';
}

function conditions(result) {
  const { config, parameters, id } = result;
  const entries = config.fields.map(([key,title,,,,,unit]) => [title, reading(parameters[key],unit)]);
  if (config.select) {
    const [key,title,options] = config.select;
    entries.push([title, options.find(([value]) => value === parameters[key])?.[1] || parameters[key]]);
  }
  return '<aside class="repro-conditions"><h2>实验条件</h2><p>' + esc(config.label) + '</p>'
    + (entries.length ? '<dl>' + entries.map(([label,value]) => '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>').join('') + '</dl>' : '<p>此实验使用固定输入。</p>')
    + '<a class="button primary" href="#/experiments/' + id + '/replay" data-repro-replay>打开交互实验 ' + icon('arrow') + '</a></aside>';
}

export function reproductionPage() {
  const result = current();
  const active = result.config.subject;
  const theme = subjectList.find(item => item.id === active).visual;
  const message = result.different ? result.different + ' 项读数与文件有差异。' : result.checked + ' 项可比较读数一致。';
  return '<div class="page repro-page" style="--repro-accent:' + theme.accent + ';--repro-soft:' + theme.soft + '">'
    + '<header class="repro-hero"><div class="repro-copy">' + link('#/experiments','实验中心','repro-parent')
    + '<h1>实验复现</h1><p>用同一份实验条件，<br>核对两处观察点。</p>'
    + '<div class="repro-actions"><button type="button" class="button primary" data-repro-open>' + icon('upload') + '打开实验文件</button>'
    + '<input type="file" id="repro-file" accept=".json,application/json" hidden>'
    + '<button type="button" class="button secondary" data-repro-download>下载示例</button></div></div>'
    + '<div class="repro-art" aria-hidden="true"><img src="assets/reproduce-apparatus.jpg" alt="" width="952" height="440"></div></header>'
    + '<nav class="repro-subjects" aria-label="分学科试用示例">' + subjectList.map(({id,title}) =>
      '<button type="button" data-repro-example="' + id + '" aria-pressed="' + (!imported && id === subject) + '">' + esc(title) + '</button>').join('') + '</nav>'
    + '<p class="repro-notice" id="repro-status" role="status">' + esc(status) + '</p>'
    + '<div class="repro-workspace"><section aria-labelledby="repro-title"><h2 id="repro-title">观察点核对</h2>'
    + '<p class="repro-summary">' + esc(imported ? imported.name : '示例 · ' + result.config.label) + ' · ' + esc(message) + '</p>'
    + resultTable(result)
    + (result.different ? '<p>请和提供文件的同学确认参数、步骤和使用的模型版本。</p>' : '') + '</section>'
    + conditions(result) + '</div></div>';
}

function refresh(render, selector) {
  render();
  document.querySelector(selector)?.focus({preventScroll:true});
}

export function handleReproductionClick(event, render, openExperiment) {
  const control = event.target.closest?.('[data-repro-open], [data-repro-download], [data-repro-example], [data-repro-replay]');
  if (!control) return false;
  if (control.hasAttribute('data-repro-replay')) {
    const { id, parameters, samples } = current();
    if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      openExperiment(id, { parameters, step:samples[1].step, speed:1, observation:'' });
    }
    return true;
  }
  if (control.hasAttribute('data-repro-open')) document.getElementById('repro-file')?.click();
  else if (control.hasAttribute('data-repro-download')) {
    const packet = examplePacket(subject);
    const saved = downloadText(packet.lab + '-示例实验.json', packetText(packet), 'application/json');
    status = saved ? '已下载当前示例。' : '无法下载文件，请检查浏览器设置。';
    document.getElementById('repro-status').textContent = status;
  } else {
    subject = control.dataset.reproExample;
    imported = null;
    status = '';
    refresh(render,'[data-repro-example="' + subject + '"]');
  }
  return true;
}

export function handleReproductionInput(event, render) {
  const input = event.target;
  if (input.id !== 'repro-file') return false;
  const file = input.files?.[0];
  if (!file) return true;
  const request = ++fileRequest;
  const pending = () => input.isConnected && request === fileRequest;
  (async () => {
    try {
      if (file.size > packetByteLimit) throw new Error('实验文件超过 64 KB。');
      const candidate = readPacket(await file.text());
      if (!pending()) return;
      subject = candidate.config.subject;
      imported = { ...candidate, name:file.name };
      status = '已打开实验文件。';
    } catch (error) {
      if (!pending()) return;
      status = error.message || '读取文件失败，请重试。';
    }
    refresh(render,'[data-repro-open]');
  })();
  return true;
}
