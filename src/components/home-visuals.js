import { icon, link } from './ui.js';

// Keep the landing page independent of the course / lab bundle. The data test
// checks these keys against the curriculum and against the progress store.
export const introductoryCourses = [
  ['入门', 'cs-computer-use', ['keyboard','files','paths','editor','terminal','browser-check'].map(id => 'cs-computer-use-'+id)],
  ['编程', 'cs-programming', ['programming-variables','programming-control','programming-functions','programming-errors','cs-programming-application','cs-programming-transfer']],
  ['数据', 'cs-data', ['data-structures','data-cleaning','data-grouping','data-reproducibility','cs-data-application','cs-data-transfer']],
];

function progressChart(completed) {
  const keys = new Set(Array.isArray(completed) ? completed : []);
  let done = 0, total = 0;
  const rows = introductoryCourses.map(([name, course, chapters]) => {
    const n = chapters.filter(id => keys.has(course+'/'+id)).length;
    done += n;
    total += chapters.length;
    return `<div><span>${name}</span><progress aria-label="${name}已完成章节" max="${chapters.length}" value="${n}"></progress><span>${n}/${chapters.length}</span></div>`;
  });
  return `<div class="hv-progress"><div class="hv-ring" style="--portion:${done/total}turn">
    <strong>${done}/${total}</strong><span>已学章节</span></div><div>${rows.join('')}</div></div>`;
}

const weights = [8,4,2,1];
function bitPanel() {
  return `<div class="hv-bits">${weights.map(value =>
    `<button type="button" data-bit="${value}" aria-label="数位权值 ${value}" aria-pressed="${value !== 4}">
      <span>${value}</span><i></i><b>${Number(value !== 4)}</b></button>`).join('')}</div>
    <output data-sum>8 + 2 + 1 = 11</output>`;
}

function insertionSteps(input) {
  const values = [...input];
  const steps = [{ values: [...values], note: '从第一个数开始' }];
  for (let i = 1; i < values.length; i++) {
    const next = values[i];
    let at = i;
    while (at && values[at-1] > next) {
      values[at] = values[at-1];
      at--;
    }
    values[at] = next;
    steps.push({values: [...values], note: '把 '+next+' 插到第 '+(at+1)+' 位'});
  }
  return steps;
}

const frames = insertionSteps([5,3,2,4]);
function sortPanel() {
  return `<div class="hv-sort">
    <div class="hv-numbers">${frames[0].values.map((n,i) =>
      `<span style="--pos:${i}" class="${i===0?'is-sorted':''}" aria-hidden="true">${n}</span>`).join('')}</div>
    <output data-sort-note><span class="sr-only">5，3，2，4。</span>${frames[0].note}</output>
    <button type="button" data-sort-step>下一步</button>
  </div>`;
}

function andPanel() {
  return `<div class="hv-gate" data-lit="true"><div>${['A','B'].map(input =>
    `<button type="button" aria-pressed="true" data-switch="${input}" aria-label="输入 ${input}">${input}<i></i></button>`).join('')}</div>
    <svg viewBox="0 0 140 90" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round">
      <path d="M0 22H18V34H35M0 68H18V56H35M95 45H140"/>
      <path d="M35 19H66A26 26 0 0 1 66 71H35Z" fill="#fff9ea"/>
      <text fill="currentColor" stroke="none" x="60" y="51" text-anchor="middle" font-size="17" font-weight="750">与</text>
    </svg>
    <span class="hv-lamp" aria-hidden="true"></span></div><output data-light>1 与 1 = 1，灯亮</output>`;
}

function panel(id, glyph, title, hint, inner, href, label) {
  return `<article class="hv-panel hv-${id}">
    <h3>${icon(glyph)}${title}</h3><p>${hint}</p>
    <div class="hv-sample">${inner}</div>
    ${link(href, label+' '+icon('arrow'))}
  </article>`;
}

export function homeVisuals(completed) {
  return `<div class="hv-grid">
    ${panel('content','table','内容可视化','拨动开关，把二进制转成十进制。',bitPanel(),'#/learn/cs-digital/digital-binary','学习二进制')}
    ${panel('algorithm','code','算法可视化','插入排序中，蓝色部分已排好。',sortPanel(),'#/algorithm-workbench/sort','对照两种排序')}
    ${panel('experiment','flask','实验可视化','拨动两个开关，找出亮灯条件。',andPanel(),'#/experiments/gates/from/a-digital-logic','探索逻辑门')}
    ${panel('progress','chart','学习过程可视化','查看这三门基础课的完成进度。',progressChart(completed),'#/me','查看我的学习')}
  </div>`;
}

export function mountHomeVisuals(root) {
  const grid = root.querySelector('.hv-grid');
  if (!grid) return () => {};
  let frame = 0;
  function interact(event) {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.hasAttribute('data-sort-step')) {
      frame = (frame+1) % frames.length;
      const { values, note } = frames[frame];
      grid.querySelectorAll('.hv-numbers span').forEach((cell,index) => {
        const position = values.indexOf(frames[0].values[index]);
        cell.style.setProperty('--pos',position);
        cell.classList.toggle('is-sorted',position <= frame);
      });
      grid.querySelector('[data-sort-note]').innerHTML = '<span class="sr-only">'+values.join('，')+'。</span>'+note;
      target.textContent = frame === frames.length-1 ? '重播' : '下一步';
      return;
    }
    const on = target.getAttribute('aria-pressed') !== 'true';
    target.setAttribute('aria-pressed',String(on));
    if (target.hasAttribute('data-bit')) {
      target.querySelector('b').textContent = Number(on);
      const bits = [...grid.querySelectorAll('[data-bit][aria-pressed="true"]')].map(el => Number(el.dataset.bit));
      grid.querySelector('[data-sum]').textContent = (bits.join(' + ') || '0')+' = '+bits.reduce((a,b)=>a+b,0);
    } else {
      const [a,b] = [...grid.querySelectorAll('[data-switch]')].map(el => Number(el.getAttribute('aria-pressed')==='true'));
      grid.querySelector('.hv-gate').dataset.lit = String(Boolean(a && b));
      grid.querySelector('[data-light]').textContent = a+' 与 '+b+' = '+(a && b ? '1，灯亮' : '0，灯灭');
    }
  }
  grid.addEventListener('click', interact);
  return () => grid.removeEventListener('click', interact);
}
