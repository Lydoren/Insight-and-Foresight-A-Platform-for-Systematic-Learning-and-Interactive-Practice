import { esc, icon } from '../components/ui.js';

const outcomes = { fill: '调入空行', hit: '缓存命中', replace: '发生替换' };
const bits = (value, width) => value == null ? '—' : value.toString(2).padStart(width, '0');
const field = (label, value, size) =>
  '<div><dt>' + label + '</dt><dd>' + bits(value, size) + '</dd></div>';

export function cacheAddressWorkbench({ active, rows, history, lineBytes, step, totalSteps, offsetBits, explanation }) {
  const tagBits = 4 - offsetBits; // Six address bits minus two index bits and the offset.
  const label = active ? outcomes[active.outcome] : '等待访问';
  return '<div class="cache-visual-workbench"><dl class="cache-address-strip">'
    + field('输入地址', active?.address, 6) + field('标签', active?.tag, tagBits)
    + field('行索引', active?.row, 2) + field('行内偏移', active?.offset, offsetBits)
    + '</dl><div class="cache-workbench-grid"><div class="cache-row-table"><table>'
    + '<caption>直映射缓存 · 4 行 × ' + lineBytes + ' 字节</caption><thead><tr>'
    + '<th scope="col">索引</th><th scope="col">有效</th><th scope="col">标签</th><th scope="col">数据块地址</th>'
    + '</tr></thead><tbody>' + rows.map((row, i) => '<tr' + (active?.row === i ? ' data-cache-row-current' : '') + '>'
      + '<th scope="row">' + bits(i, 2) + (active?.row === i ? '<span class="sr-only">（本次访问）</span>' : '') + '</th><td>'
      + (row ? '有' : '空') + '</td><td>' + bits(row?.tag, tagBits) + '</td><td>'
      + (row ? row.start + '–' + (row.start + lineBytes - 1) : '—') + '</td></tr>').join('')
    + '</tbody></table></div><div class="cache-readout"><h3>' + icon('target') + '本次结果</h3>'
    + '<strong data-cache-outcome="' + (active?.outcome ?? 'initial') + '">' + label + '</strong><p>'
    + esc(explanation) + '</p></div></div><div class="cache-history"><h3>访存轨迹 <span>' + step + ' / ' + totalSteps
    + '</span></h3>' + (history.length ? '<ol>' + history.map(({ address, outcome }) =>
      '<li data-cache-access="' + outcome + '">' + address + '<span>' + outcomes[outcome] + '</span></li>').join('') + '</ol>'
      : '<p>使用下方的“下一步”开始拆分地址。</p>') + '</div></div>';
}
