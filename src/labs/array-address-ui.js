import { icon, link } from '../components/ui.js';
import {
  arrayAddressPlan, arrayAddressCodingHref, arrayAddressReplayHref,
} from './array-address-model.js';

export const arrayAddressDefinition = {
  label: '数组寻址', subject: 'cs',
  intro: '改变下标和元素宽度，观察每个元素占用哪些字节，并在越界时停止本次读取。',
};

const firstLook = { base: 100, width: 4, length: 4, indices: [2] };
const sticker = 'assets/shiji-stickers/lab-observe.webp';
const course = '#/learn/cs-sequences/cs-sequences-1';
const fields = [
  ['base', '起始地址', 0, 1000000],
  ['width', '每项字节', 1, 64],
  ['length', '数组长度', 0, 1000000],
  ['index', '下标', -1000000, 1000000],
];

export function arrayAddressPage(back = '', related = '') {
  return '<article class="page aa-page" data-lab="arrayAddress">'
    + '<header class="aa-hero"><div><h1>数组寻址</h1><p>从下标找到第一个字节</p></div>'
    + '<img src="' + sticker + '" width="235" height="249" alt="" fetchpriority="high"></header>'
    + '<div id="simulation-host"></div>' + (back ? '<nav class="aa-context" aria-label="实验位置">' + back + '</nav>' : '')
    + related + '</article>';
}

export function arrayAddressThumbnail() {
  return '<img src="' + sticker + '" width="80" height="85" alt="" loading="lazy" decoding="async">';
}

function workbench() {
  const controls = fields.map(([name, label, min, max]) =>
    '<label>' + label + '<input data-aa-input="' + name + '" type="number" inputmode="' + (min < 0 ? 'text' : 'numeric')
    + '" min="' + min + '" max="' + max + '" step="1" autocomplete="off" required></label>').join('');
  return '<section class="aa-lab" aria-label="连续内存寻址">'
    + '<div class="aa-controls">' + controls + '</div>'
    + '<p class="aa-error" role="alert" data-aa-error hidden></p>'
    + '<div class="aa-trace" data-aa-trace hidden><label>请求回放 <select data-aa-jump></select></label>'
    + '<button type="button" data-aa-action="reset">恢复原序列</button></div>'
    + '<div data-aa-frame></div>'
    + '<div class="aa-actions"><button type="button" data-aa-action="previous"><span></span></button>'
    + '<button type="button" data-aa-action="next"><span></span></button>'
    + '<button type="button" data-aa-action="bounds">' + icon('flask') + '试试越界</button></div>'
    + '<nav class="aa-links" aria-label="实验与练习">' + link(course, icon('arrow') + '返回课程', 'aa-course')
    + '<a data-aa-replay>' + icon('refresh') + '回放此步</a>'
    + '<a data-aa-code>编程练习' + icon('arrow') + '</a></nav></section>';
}

// 只绘制当前下标附近的四个元素。大数组的首尾地址仍按完整输入计算。
function memoryWindow(input, current) {
  const { length, base, width } = input;
  if (!length) return '<p class="aa-empty">空数组没有可访问的字节。</p>';
  const size = Math.min(4, length);
  const start = Math.min(length - size, Math.max(0, (current?.index ?? 0) - 2));
  const indices = Array.from({ length: size }, (_, i) => start + i);
  const cells = arrayAddressPlan({ ...input, indices }).requests;
  const wide = cells.at(-1).end > 9999 || indices.at(-1) > 999;
  const bytes = width <= 4 ? '<i>00</i>'.repeat(width) : '<b>' + width + ' 字节</b>';
  const labels = cells.map(({ index, address, end }) => {
    const selected = current?.index === index;
    const range = width === 1 ? String(address) : address + '–<wbr>' + end;
    return '<button type="button" data-aa-cell="' + index + '" aria-pressed="' + selected
      + '" aria-label="下标 ' + index + '，字节地址 ' + address + ' 到 ' + end + '">'
      + '<strong>a[' + index + ']</strong><span class="aa-bytes" aria-hidden="true">' + bytes
      + '</span><span class="aa-range">' + range + '</span></button>';
  }).join('');
  return (length > size ? '<p class="aa-window">显示下标 ' + start + ' 至 ' + (start + size - 1) + '，共 ' + length + ' 项</p>' : '')
    + '<div class="aa-memory' + (wide ? ' aa-wide' : '') + '" role="group" aria-label="按字节排列的数组">' + labels + '</div>';
}

function equation(plan, current) {
  const { base, width, length } = plan.input;
  if (!current) return '<p class="aa-message">' + (plan.requests.length
    ? '尚未处理请求，下一次访问 a[' + plan.requests[0].index + ']。'
    : '请求序列为空。输入下标或点选一个元素开始寻址。') + '</p>';
  if (!current.valid) {
    const reason = length ? '允许的下标为 0 至 ' + (length - 1) : '数组长度为 0';
    return '<p class="aa-message aa-invalid"><strong>a[' + current.index + '] 越界</strong>'
      + reason + '，本次不读取内存，返回 null。</p>';
  }
  const long = String(base).length + String(current.address).length + String(current.index).length > 11;
  return '<p class="aa-equation' + (long ? ' aa-long' : '') + '" data-aa-equation>'
    + '<span>' + base + '</span> + <span>' + current.index + '</span> × <b>' + width
    + '</b> = <b>' + current.address + '</b></p>';
}

export function mountArrayAddress(host, options = {}) {
  const session = options.session ?? options;
  const replay = arrayAddressPlan(session.parameters?.config);
  let plan = replay ?? arrayAddressPlan(firstLook);
  const restoredStep = replay && Number.isInteger(session.step) && session.step >= 0
    && session.step <= replay.requests.length ? session.step : replay ? 0 : 1;
  let step = restoredStep;

  host.innerHTML = workbench();
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const fieldsByName = Object.fromEntries(fields.map(([key]) => [key, q('[data-aa-input="' + key + '"]')]));
  const previous = q('[data-aa-action="previous"]');
  const next = q('[data-aa-action="next"]');
  const bounds = q('[data-aa-action="bounds"]');
  const jump = q('[data-aa-jump]');
  const error = q('[data-aa-error]');
  const frame = q('[data-aa-frame]');
  const code = q('[data-aa-code]');
  const replayLink = q('[data-aa-replay]');
  const isBatch = () => plan.requests.length > 1;

  function paint(editing = false) {
    const { input, requests } = plan;
    const current = requests[step - 1];
    const batch = isBatch();
    root.dataset.aaStep = String(step);
    error.hidden = true;
    jump.disabled = false;
    frame.hidden = false;
    if (!editing) {
      for (const field of Object.values(fieldsByName)) field.removeAttribute('aria-invalid');
      for (const key of ['base', 'width', 'length']) fieldsByName[key].value = input[key];
      fieldsByName.index.value = (current ?? requests[0])?.index ?? '';
    }
    for (const field of Object.values(fieldsByName)) {
      field.setAttribute('data-aa-long', String(String(field.value).length > 4));
    }
    q('[data-aa-trace]').hidden = !batch;
    if (batch) {
      jump.innerHTML = '<option value="0">开始前</option>' + requests.map(({ index }, i) =>
        '<option value="' + (i + 1) + '">' + (i + 1) + ' / ' + requests.length + ' · a[' + index + ']</option>').join('');
      jump.value = String(step);
    }
    frame.innerHTML = memoryWindow(input, current)
      + '<div role="status" aria-live="polite">' + equation(plan, current) + '</div>';
    previous.firstElementChild.textContent = batch ? '上一步' : '上一项';
    next.firstElementChild.textContent = batch ? '下一步' : '下一项';
    previous.disabled = batch ? step === 0 : !current || !input.length || current.index <= 0;
    next.disabled = batch ? step === requests.length : !requests.length || (step > 0 && (!input.length || current.index >= input.length - 1));
    bounds.disabled = false;
    bounds.innerHTML = icon('flask') + (current && !current.valid && input.length ? '回到范围内' : '试试越界');
    code.href = arrayAddressCodingHref(input, step);
    replayLink.href = arrayAddressReplayHref(input, step);
  }

  function updateIndex(index) {
    const indices = plan.input.indices.slice();
    indices[Math.max(0, step - 1)] = index;
    plan = arrayAddressPlan({ ...plan.input, indices });
    step = Math.max(1, step);
    paint();
  }

  function edit(event) {
    if (!event.target.hasAttribute('data-aa-input')) return;
    const values = {};
    let problem = '';
    for (const [key, label, min, max] of fields) {
      const control = fieldsByName[key];
      const value = control.valueAsNumber;
      const optional = key === 'index' && !plan.requests.length && control.value === '';
      const bad = !optional && (!Number.isInteger(value) || value < min || value > max);
      control.setAttribute('aria-invalid', String(bad));
      if (bad && !problem) problem = label + '请填写 ' + min + ' 到 ' + max + ' 之间的整数。';
      values[key] = value;
    }
    if (problem) {
      error.textContent = problem;
      error.hidden = false;
      frame.hidden = true;
      previous.disabled = next.disabled = bounds.disabled = jump.disabled = true;
      code.removeAttribute('href');
      replayLink.removeAttribute('href');
      return;
    }
    const { base, width, length, index } = values;
    const indices = plan.input.indices.slice();
    if (Number.isInteger(index)) indices[Math.max(0, step - 1)] = index;
    plan = arrayAddressPlan({ base, width, length, indices });
    if (event.target === fieldsByName.index && indices.length) step = Math.max(1, step);
    paint(true);
  }

  function choose(event) {
    if (event.target !== jump) return;
    step = Number(jump.value);
    paint();
  }

  function act(event) {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { aaAction, aaCell } = button.dataset;
    const { input, requests } = plan;
    if (aaCell !== undefined) {
      const focused = root.ownerDocument.activeElement === button;
      updateIndex(Number(aaCell));
      if (focused) q('[data-aa-cell="' + aaCell + '"]')?.focus({ preventScroll: true });
    } else if (aaAction === 'reset' && replay) {
      plan = replay;
      step = restoredStep;
      paint();
    } else if (aaAction === 'bounds') {
      const current = requests[step - 1];
      updateIndex(current && !current.valid && input.length
        ? Math.max(0, Math.min(input.length - 1, current.index)) : input.length);
    } else if (aaAction === 'previous' || aaAction === 'next') {
      const delta = aaAction === 'next' ? 1 : -1;
      if (isBatch() || !step) {
        step += delta;
        paint();
      } else {
        updateIndex(Math.max(0, Math.min(input.length - 1, requests[0].index + delta)));
      }
    }
  }
  root.addEventListener('input', edit);
  root.addEventListener('change', choose);
  root.addEventListener('click', act);
  paint();
  return () => {
    options.onSuspend?.({ parameters: { config: plan.input }, step });
    root.removeEventListener('input', edit);
    root.removeEventListener('change', choose);
    root.removeEventListener('click', act);
    root.remove();
  };
}
