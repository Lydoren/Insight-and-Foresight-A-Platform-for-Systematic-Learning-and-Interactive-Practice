import { icon, link } from '../components/ui.js';
import { logicGateCodingHref, logicGateRows } from '../tools/logic-gate-bridge.js';
import { playbackMarkup } from './playback.js';

const gateNames = { AND: '与门', OR: '或门', XOR: '异或门' };
const bits = [['a', 'A', 4], ['b', 'B', 2], ['c', 'C', 1]];
const firstGateOutlines = {
  AND: 'M0 0H49a42 42 0 0 1 0 84H0Z',
  OR: 'M0 0Q60 -4 104 42Q60 88 0 84Q45 42 0 0Z',
};
const xorArc = 'M-9 0Q36 42 -9 84';

function firstSignal({gate, first}) {
  const reason = gate === 'AND' ? (first ? 'A、B 都是 1' : 'A、B 中有 0')
    : gate === 'OR' ? (first ? 'A、B 中有 1' : 'A、B 都是 0')
    : (first ? 'A、B 不同' : 'A、B 相同');
  return reason + '，' + gateNames[gate] + '输出 F = ' + first + '。';
}

function predictionFeedback(result, answer) {
  const {first, c, output} = result;
  const verdict = answer === undefined ? '' : Number(answer) === output ? '答对了。' : '你选了 ' + answer + '。';
  const compare = first === c ? 'F 和 C 都是 ' + c : 'F 和 C 不同（' + first + ' 和 ' + c + '）';
  return verdict + firstSignal(result) + compare + '，异或门输出 Y = ' + output + '。';
}

export function logicGatePage(back, related) {
  return '<article class="page logic-gate-page" data-lab="gates">'
    + '<nav class="logic-crumb" aria-label="实验位置">'
    + link('#/computer-visual', icon('flask') + '可视化实验', 'text-link')
    + '<span aria-hidden="true">›</span><span aria-current="page">逻辑门电路</span>' + back + '</nav>'
    + '<header class="logic-hero"><picture>'
    + '<source media="(max-width: 640px)" srcset="assets/logic-gate-shiji-mobile.webp">'
    + '<img src="assets/logic-gate-shiji.webp" width="1280" height="427" alt="" fetchpriority="high">'
    + '</picture><div><h1>逻辑门电路</h1><p>先看中间值 F，再拨动 C 观察输出 Y。</p></div></header>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

function circuitMarkup() {
  const switches = bits.map(([bit, name]) => '<button type="button" class="logic-bit" data-logic-toggle="' + bit
    + '" aria-pressed="false" aria-label="输入 ' + name + '"><span>' + name
    + '</span><strong data-logic-value>0</strong></button>').join('');
  return '<div class="logic-circuit">' + switches
    + '<svg viewBox="0 0 600 266" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
    + '<path data-logic-wire="a" d="M101 55H135V84H174"/><path data-logic-wire="b" d="M101 117H137V126H174"/>'
    + '<path data-logic-wire="first" d="M267 105H337V167H394"/><path data-logic-wire="c" d="M101 207H394"/>'
    + '<path data-logic-wire="output" d="M484 187H515"/>'
    + '<g class="logic-symbol" transform="translate(174 63)">'
    + '<path data-logic-gate-outline d="' + firstGateOutlines.AND + '"/><path data-logic-gate-extra d="' + xorArc + '" visibility="hidden"/>'
    + '<text x="47" y="53" data-logic-gate-label>AND</text></g>'
    + '<g class="logic-symbol" transform="translate(380 145)">'
    + '<path d="' + firstGateOutlines.OR + '"/><path d="' + xorArc + '"/><text x="54" y="53">XOR</text></g></svg>'
    + '<span class="logic-result logic-intermediate">F <strong data-logic-intermediate>0</strong></span>'
    + '<span class="logic-result logic-final">Y <strong data-logic-output>0</strong></span></div>';
}

function tableMarkup(id) {
  const rows = logicGateRows('AND').map(row => '<tr data-logic-row="' + row.step
    + '"><td><button type="button" aria-label="选择输入 A ' + row.a + '，B ' + row.b + '，C ' + row.c
    + '" aria-pressed="false">' + row.a + '</button></td><td>' + row.b + '</td><td>' + row.c
    + '</td><td data-logic-row-first></td><td data-logic-row-output></td></tr>').join('');
  return '<section class="logic-table-panel" aria-labelledby="' + id + '-truth">'
    + '<h3 id="' + id + '-truth">真值表</h3><p>点选一行，电路随输入更新。</p>'
    + '<div class="logic-table-wrap"><table aria-labelledby="' + id + '-truth">'
    + '<thead><tr><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th>'
    + '<th scope="col"><abbr title="第一级输出">F</abbr></th><th scope="col"><abbr title="最终输出">Y</abbr></th></tr></thead>'
    + '<tbody>' + rows + '</tbody></table></div>'
    + '<div class="logic-actions"><button type="button" data-logic-predict>预测下一行</button>'
    + '<a data-logic-code>' + icon('code') + '用这张表写代码</a></div>'
    + '<div class="logic-guess" data-logic-guess hidden role="group" aria-label="选择最终输出">'
    + '<span data-logic-question></span><button type="button" data-logic-answer="0">0</button>'
    + '<button type="button" data-logic-answer="1">1</button>'
    + '<button type="button" data-logic-reveal>查看输出</button></div>'
    + '<p class="logic-feedback" data-logic-feedback role="status"></p></section>';
}

export function logicGateWorkspace(id) {
  const gates = Object.entries(gateNames).map(([gate,name]) => '<button type="button" data-logic-gate="'
    + gate + '" aria-pressed="false" aria-label="' + name + ' ' + gate + '">' + gate + '</button>').join('');
  const reset = '<button type="button" data-advanced-action="reset">恢复默认门与输入</button>';
  return '<div class="logic-workspace"><section class="logic-console" aria-label="两级逻辑电路">'
    + '<div class="logic-gates" role="group" aria-label="选择第一级逻辑门">' + gates + '</div>'
    + '<p class="logic-explain" data-logic-rule></p>'
    + circuitMarkup() + '<p class="logic-explain" data-logic-effect></p>'
    + '<p class="logic-equation" data-logic-equation></p>'
    + playbackMarkup(id, { extraSettings: reset })
    + '</section>' + tableMarkup(id) + '</div>';
}

export function bindLogicGateWorkspace(root, { seek, setGate, refresh }) {
  const q = selector => root.querySelector(selector);
  const gateButtons = [...root.querySelectorAll('[data-logic-gate]')];
  const table = [...root.querySelectorAll('[data-logic-row]')].map(row => ({
    row, button: row.querySelector('button'), first: row.querySelector('[data-logic-row-first]'),
    output: row.querySelector('[data-logic-row-output]'),
  }));
  const switches = bits.map(([bit, , mask]) => {
    const button = q('[data-logic-toggle="' + bit + '"]');
    return { bit, mask, button, value: button.querySelector('[data-logic-value]') };
  });
  const wires = Object.fromEntries([...root.querySelectorAll('[data-logic-wire]')]
    .map(wire => [wire.dataset.logicWire, wire]));
  const code = q('[data-logic-code]');
  const guess = q('[data-logic-guess]');
  const status = q('[data-logic-feedback]');
  const predict = q('[data-logic-predict]');
  let current;
  let prediction = null;
  let feedback = '';
  const frameKey = (gate, step) => gate + '.' + step;

  function render(result, baseline) {
    if (current && frameKey(current.gate, current.step) !== frameKey(result.gate, result.step)) feedback = '';
    current = result;
    const { a, b, c, gate, first, output, step } = result;
    const key = frameKey(gate, step);
    if (prediction !== key) prediction = null;
    const concealed = prediction === key;
    root.dataset.logicPredicting = String(concealed);
    root.dataset.logicBaseline = String(Boolean(baseline));
    for (const button of gateButtons) button.setAttribute('aria-pressed', String(button.dataset.logicGate === gate));
    for (const item of switches) {
      item.button.setAttribute('aria-pressed', String(Boolean(result[item.bit])));
      item.value.textContent = result[item.bit];
    }
    for (const [signal,wire] of Object.entries(wires)) {
      wire.dataset.level = signal === 'output' && concealed ? 'hidden' : result[signal];
    }
    const isAnd = gate === 'AND';
    const inlet = isAnd ? 174 : gate === 'OR' ? 192 : 183;
    wires.a.setAttribute('d', 'M101 55H135V84H' + inlet);
    wires.b.setAttribute('d', 'M101 117H137V126H' + inlet);
    wires.first.setAttribute('d', 'M' + (isAnd ? 265 : 278) + ' 105H337V167H394');
    q('[data-logic-gate-outline]').setAttribute('d', isAnd ? firstGateOutlines.AND : firstGateOutlines.OR);
    q('[data-logic-gate-extra]').setAttribute('visibility', gate === 'XOR' ? 'visible' : 'hidden');
    q('[data-logic-gate-label]').textContent = gate;
    q('[data-logic-intermediate]').textContent = first;
    q('[data-logic-output]').textContent = concealed ? '?' : output;
    q('[data-logic-rule]').textContent = firstSignal(result);
    q('[data-logic-effect]').textContent = concealed ? '异或门会保留 F 还是翻转 F？'
      : 'C = ' + c + '，异或门' + (c ? '翻转' : '保留') + ' F，Y = ' + output + '。';
    q('[data-logic-equation]').textContent = '(' + a + ' ' + gate + ' ' + b + ') XOR ' + c + ' = ' + (concealed ? '?' : output);
    const rows = logicGateRows(gate);
    for (const [index, entry] of table.entries()) {
      entry.row.toggleAttribute('data-active', index === step);
      entry.button.setAttribute('aria-pressed', String(index === step));
      entry.first.textContent = rows[index].first;
      entry.output.textContent = concealed ? '—' : rows[index].output;
    }
    code.href = logicGateCodingHref({ gate }, step);
    q('[data-logic-question]').textContent = concealed ? 'F = ' + first + '，C = ' + c + '，Y 是多少？' : '';
    guess.hidden = !concealed;
    predict.disabled = concealed;
    status.textContent = feedback;
  }

  const activate = event => {
    const gate = event.target.closest('[data-logic-gate]')?.dataset.logicGate;
    if (gate) {
      setGate(gate);
      return;
    }
    const bit = event.target.closest('[data-logic-toggle]')?.dataset.logicToggle;
    if (bit) {
      seek(current.step ^ switches.find(item => item.bit === bit).mask);
      return;
    }
    const row = event.target.closest('[data-logic-row]')?.dataset.logicRow;
    if (row !== undefined) {
      seek(Number(row));
      return;
    }
    if (event.target.closest('[data-logic-predict]')) {
      const next = (current.step + 1) % table.length;
      prediction = frameKey(current.gate, next);
      seek(next);
      q('[data-logic-answer="0"]').focus();
      return;
    }
    const answer = event.target.closest('[data-logic-answer]')?.dataset.logicAnswer;
    const reveal = event.target.closest('[data-logic-reveal]');
    if ((answer === undefined && !reveal) || prediction === null) return;
    prediction = null;
    feedback = predictionFeedback(current, answer);
    refresh();
    predict.focus();
  };
  root.addEventListener('click', activate);
  return {
    render,
    clearPrediction() { prediction = null; feedback = ''; },
    dispose: () => root.removeEventListener('click', activate),
  };
}
