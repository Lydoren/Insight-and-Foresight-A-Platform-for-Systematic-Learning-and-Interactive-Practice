import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import {
  eliminationCodingHref, eliminationFrames, eliminationInputLimit, eliminationPresets,
  eliminationReplayHref, validEliminationInput,
} from '../tools/elimination-workbench.js';
import { eliminationLines } from './elimination-lines.js';
import { bindPlayback, playbackMarkup } from './playback.js';

export const eliminationDefinition = {
  label:'消元与主元',subject:'math',
  intro:'对同一个增广矩阵逐步选主元、换行和回代，用原方程核对两种策略的残差。',
};

const courseHref = '#/learn/math-numerical-linear/math-numerical-linear-pivoted-elimination';
const methods = { first:'首个非零主元', largest:'部分主元' };
const labels = { pending:'尚未完成',unique:'唯一解',infinite:'多解',none:'无解',overflow:'超出演示数值范围' };
const [nearPivot] = eliminationPresets;
const initial = { rows:nearPivot.rows,digits:nearPivot.digits,strategy:'largest' };
const firstStep = 1;
const xNames = ['x₁','x₂','x₃'];
const rowName = index => '第 '+(index+1)+' 行';
const decimal = (value,scale=1000) => String(value/scale);
const vector = (items,scale) => items.length ? '('+items.map(value => decimal(value,scale)).join('，')+')' : '—';
let sequence = 0;

function codeLink(step) {
  return '<a class="ge-code" data-ge-code href="'+eliminationCodingHref(initial,step)+'">'
    + icon('code') + '用代码复算' + icon('arrow') + '</a>';
}

export function eliminationPage(back,related) {
  return '<article class="page ge-page" data-lab="gaussianElimination"><nav class="ge-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/catalogue/math',icon('flask')+'数学基础实验','text-link') + back + '</nav>'
    + '<header class="ge-hero"><div class="ge-hero-copy"><h1>消元与主元</h1>'
    + '<p>换一行，看看舍入误差怎样变。</p><div class="ge-actions">'
    + link(courseHref,icon('book')+'学主元法','ge-lesson') + codeLink(firstStep) + '</div></div>'
    + '<picture><source media="(max-width:680px)" srcset="assets/elimination-shiji-mobile.webp" width="570" height="343">'
    + '<img src="assets/elimination-shiji.webp" width="1350" height="450" alt="" fetchpriority="high"></picture></header>'
    + '<div id="simulation-host"></div>'+related+'</article>';
}

export function eliminationThumbnail() {
  return '<img src="assets/elimination-shiji-mobile.webp" width="570" height="343" alt="" decoding="async" loading="lazy">';
}

function methodsMarkup() {
  return '<div class="ge-methods" role="group" aria-label="消元方法">'
    + Object.entries(methods).map(([strategy,label]) => '<button type="button" data-ge-strategy="'+strategy
      +'" aria-pressed="false">'+label+'</button>').join('') + '</div>';
}

function settingsMarkup(id) {
  return '<section class="ge-editor" aria-labelledby="'+id+'-editor"><h2 id="'+id+'-editor" tabindex="-1">'
    + icon('table')+'输入方程组</h2><div class="ge-presets" aria-label="预设示例" role="group">'
    + eliminationPresets.map(({ id,label })=>'<button type="button" data-ge-preset="'+id+'" aria-pressed="false">'
      +label+'</button>').join('') + '</div><form data-ge-form novalidate>'
    + '<label class="ge-form-setting">未知数个数<select data-ge-size><option value="2">2 个</option><option value="3">3 个</option></select></label>'
    + '<div class="ge-inputs" data-ge-inputs></div>'
    + '<label class="ge-form-setting">乘除保留小数<select data-ge-digits><option value="2">2 位</option><option value="3">3 位</option></select></label>'
    + '<button type="submit" class="ge-primary" data-ge-apply>'+icon('check')+'应用修改</button>'
    + '<p class="ge-status" data-ge-editor-status role="status"></p></form></section>';
}

function comparisonMarkup(id) {
  return '<section class="ge-comparison" aria-labelledby="'+id+'-comparison"><h2 id="'+id+'-comparison">'
    +icon('chart')+'两种方法的结果</h2><p>用原方程计算残差 Ax−b。'
    +'与课文的 b−Ax 符号相反，绝对值相同。</p><div class="ge-compare-grid" data-ge-comparison></div></section>';
}

function workbenchMarkup(id,inline,canSave) {
  return '<div class="ge-workbench" data-ge-workbench>'
    + (inline?'<div class="ge-actions">'+codeLink(0)+'</div>':'')
    + '<div class="ge-layout"><div class="ge-player">'+methodsMarkup()
    + '<section class="ge-board" data-ge-kind="start" aria-label="当前增广矩阵">'
    + '<header><h2>'+icon('layers')+'<span>第 <span data-ge-current="0">0</span> 步</span></h2>'
    + '<button type="button" class="ge-jump" data-ge-jump>改方程 '+icon('arrow')+'</button></header>'
    + '<div class="ge-live-matrix" data-ge-matrix></div>'
    + '<div class="ge-status-row"><span>换行 <strong data-ge-swaps>0</strong> 次</span>'
    + '<span data-ge-status="pending">尚未完成</span></div></section>'+playbackMarkup(id)
    + '<div class="ge-event" data-ge-event role="status">'+icon('wave')+'<p data-ge-explanation></p></div>'
    + '<dl class="ge-readout"><div><dt>当前回代</dt><dd data-ge-solution>—</dd></div>'
    + '<div><dt>原方程残差 Ax−b</dt><dd data-ge-residual>—</dd></div></dl></div>'
    + settingsMarkup(id)+comparisonMarkup(id)
    + '<details class="ge-graph" data-ge-graph><summary>原方程的两条直线</summary>'
    + '<button type="button" data-ge-zoom aria-pressed="false">放大交点</button><div data-ge-plot></div></details></div>'
    + '<div class="ge-footer"><a class="text-link" data-ge-replay>'+icon('route')+'本步回放</a>'
    + '<button type="button" data-ge-download>'+icon('download')+'下载计算记录</button></div>'
    + '<p class="ge-status" data-ge-download-status role="status"></p>'
    + '<details class="ge-notes"><summary>这次实验怎样舍入</summary>'
    + '<p>输入先舍入到所选的小数位，再对每一次乘、除舍入。半格向远离零的一侧取值。'
    + ' 消去的位置直接记作零。无解或多解是当前舍入后的矩阵给出的判定。</p>'
    + '<p>原方程的系数保留输入值。残差是在这些原值上复算的，残差小不能单独保证解离真值近。'
    + ' 超出 ±30,000 的中间量时，实验停止并指出超界。</p></details>'
    + (canSave?'<details class="ge-notes"><summary>记录你的观察</summary>'
      + '<label for="'+id+'-note">说明换行对这组数据的残差产生了什么影响。</label>'
      + '<textarea rows="2" maxlength="800" data-ge-note id="'+id+'-note"></textarea>'
      + '<button type="button" data-ge-save>保存实验记录</button><p class="ge-status" data-ge-save-status role="status"></p></details>':'')
    + '</div>';
}

function inputTable(values) {
  const n=values.length;
  return '<table><thead><tr><th scope="col">行</th>'+[...xNames.slice(0,n),'b'].map(name =>
    '<th scope="col">'+name+'</th>').join('')+'</tr></thead><tbody>'
    + values.map((row,i)=>'<tr><th scope="row" aria-label="'+rowName(i)+'">R'+(i+1)+'</th>'+row.map((value,j) =>
      '<td><input type="text" inputmode="decimal" autocomplete="off" maxlength="12" data-ge-cell="'+i+':'+j
      +'" aria-label="'+rowName(i)+' '+(j===n?'右端 b':xNames[j]+' 的系数')+'" value="'+esc(value)+'"></td>').join('')
      +'</tr>').join('')+'</tbody></table>';
}

function plotMatrix(frame) {
  const { rows,row,column,source,kind } = frame;
  const n = rows.length;
  return '<table aria-label="当前增广矩阵"><thead><tr><th scope="col">行</th>'
    +[...xNames.slice(0,n),'b'].map(name=>'<th scope="col">'+name+'</th>').join('')+'</tr></thead><tbody>'
    + rows.map((line,i)=>'<tr'+(i===row||i===source?' data-ge-highlight':'')+'>'
      +'<th scope="row">R'+(i+1)+'</th>'+line.map((value,j) => '<td data-ge-matrix-value="'+i+':'+j+'"'
        +(j===n?' data-ge-rhs':'')+(i===row&&j===column?' data-ge-focus="'+kind+'"':'')+'>'+decimal(value)+'</td>').join('')
      +'</tr>').join('')+'</tbody></table>';
}

function phaseMessage(frame,strategy,digits) {
  const {kind,row,source,column,value,factor,result} = frame;
  if (kind==='start') return '原输入已按 '+digits+' 位小数放到工作矩阵。下一步在第 1 列选择主元。';
  if (kind==='pivot') return (strategy==='largest'?'从这一列选绝对值最大的一项':'从这一列选首个非零项')
    +'。选中'+rowName(row)+'的 '+decimal(value)+'。';
  if (kind==='swap') return '交换'+rowName(row)+'和'+rowName(source)+'，把主元放到接下来要用的位置。';
  if (kind==='eliminate') return rowName(row)+'减去 '+decimal(factor)+' × '+rowName(source)+'，消去 '+xNames[column]+' 的系数。';
  if (kind==='skip') return xNames[column]+' 在待处理行里的系数都为零。此列没有新主元。';
  if (kind==='back') return '从'+rowName(row)+'回代，得到 '+xNames[column]+' = '+decimal(value)+'。';
  if (result.status==='unique') return '回代完成。把解代回原始方程，检查逐行残差。';
  if (result.status==='infinite') return '主元不足，没有矛盾行。至少有一个变量可以自由取值。';
  if (result.status==='none') return '工作矩阵出现左侧全零、右端非零的一行，当前舍入下方程无解。';
  return '中间值超过演示范围，已停止。试着更换主元策略或调整系数。';
}

function parseNumber(text) {
  const formatted = text.trim().normalize('NFKC').replace(/^−/u,'-');
  if (!/^[+-]?(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/u.test(formatted)) return null;
  const amount = Math.round(Number(formatted)*1000);
  return Math.abs(amount)<=eliminationInputLimit ? amount || 0 : null;
}

export function mountElimination(host,{session,onSuspend,onSave}={}) {
  const page = host.closest('.ge-page');
  const id = 'elimination-'+(++sequence);
  const restored = session?.parameters?.input;
  let input = validEliminationInput(restored) ? restored : initial;
  let frames = [];
  let outcomes = [];
  let zoom = false;
  let disposed = false;
  let saving = false;
  host.innerHTML = workbenchMarkup(id,!page,onSave);
  const root = host.firstElementChild;
  const q = selector=>root.querySelector(selector);
  const editor = q('[data-ge-form]');
  const editorStatus = q('[data-ge-editor-status]');
  const dimensions = q('[data-ge-size]');
  const digits = q('[data-ge-digits]');
  const code = (page ?? root).querySelector('[data-ge-code]');
  const note = q('[data-ge-note]');
  const controls = q('.lab-timeline');
  controls.prepend(q('[data-playback="previous"]'),q('[data-playback="next"]'));
  if (note) note.value=session?.observation ?? '';

  function updateInputs(rows) {
    q('[data-ge-inputs]').innerHTML = inputTable(rows);
    dimensions.value = String(rows.length);
  }

  function updatePlot() {
    q('[data-ge-graph]').hidden = input.rows.length!==2;
    if (input.rows.length!==2) return;
    const [[a,b],[c,d]]=input.rows;
    const button=q('[data-ge-zoom]');
    button.disabled=a*d===b*c;
    button.textContent=zoom?'查看全图':'放大交点';
    button.setAttribute('aria-pressed',String(zoom));
    q('[data-ge-plot]').innerHTML=eliminationLines(input.rows,outcomes,zoom);
  }

  function loadCalculation() {
    outcomes=Object.entries(methods).map(([strategy,label])=>{
      const trace=eliminationFrames({...input,strategy});
      return { strategy,label,trace,result:trace.at(-1).result };
    });
    frames=outcomes.find(item=>item.strategy===input.strategy).trace;
    for (const button of root.querySelectorAll('[data-ge-strategy]')) {
      button.setAttribute('aria-pressed',String(button.dataset.geStrategy===input.strategy));
    }
    for (const button of root.querySelectorAll('[data-ge-preset]')) {
      const preset=eliminationPresets.find(row=>row.id===button.dataset.gePreset);
      button.setAttribute('aria-pressed',String(preset.digits===input.digits&&JSON.stringify(preset.rows)===JSON.stringify(input.rows)));
    }
    q('[data-ge-comparison]').innerHTML=outcomes.map(({strategy,label,result})=>{
      const norm=result.residual.length?decimal(Math.max(...result.residual.map(Math.abs)),1000000):'—';
      return '<article data-ge-compare="'+strategy+'"><h3>'+label+'</h3><p>'+labels[result.status]+'</p>'
        +'<dl><div><dt>解</dt><dd>'+vector(result.solution,1000)+'</dd></div>'
        +'<div><dt>最大绝对残差</dt><dd data-ge-final-residual>'+norm+'</dd></div>'
        +'<div><dt>换行</dt><dd>'+result.swaps+' 次</dd></div></dl></article>';
    }).join('');
    updatePlot();
  }

  function renderFrame(step) {
    const frame=frames[step];
    const status=frame.result?.status ?? 'pending';
    q('[data-ge-current]').dataset.geCurrent=String(step);
    q('[data-ge-current]').textContent=step;
    q('.ge-board').dataset.geKind=frame.kind;
    q('[data-ge-swaps]').textContent=frame.swaps;
    const statusElement=q('[data-ge-status]');
    statusElement.dataset.geStatus=status;
    statusElement.textContent=labels[status];
    q('[data-ge-matrix]').innerHTML=plotMatrix(frame);
    q('[data-ge-explanation]').textContent=phaseMessage(frame,input.strategy,input.digits);
    const parts=frame.solved.flatMap((value,index)=>value===null?[]:[xNames[index]+' = '+decimal(value)]);
    q('[data-ge-solution]').textContent=frame.result?vector(frame.result.solution,1000):parts.join('，')||'—';
    q('[data-ge-residual]').textContent=vector(frame.result?.residual ?? [],1000000);
    code.href=eliminationCodingHref(input,step);
    q('[data-ge-replay]').href=eliminationReplayHref(input,step);
  }

  updateInputs(input.rows.map(row=>row.map(value=>decimal(value))));
  digits.value=String(input.digits);
  loadCalculation();
  const playback=bindPlayback(root,{
    getMax:()=>frames.length-1,onFrame:renderFrame,interval:910,initialStep:session?.step ?? (page?firstStep:0),
  });
  playback.speed(session?.speed);
  q('[data-playback-speed]').value=String(playback.state().speed);
  q('[data-playback="reset"]').textContent='↺ 重置';

  function changeInput(next) {
    input=next;
    zoom=false;
    loadCalculation();
    playback.seek(0);
  }

  function rawRows() {
    return [...q('[data-ge-inputs] tbody').rows].map(row=>[...row.querySelectorAll('[data-ge-cell]')].map(cell=>cell.value));
  }

  editor.addEventListener('input',()=>{ editorStatus.textContent='输入已修改，应用后开始计算。'; });
  dimensions.addEventListener('change',()=>{
    const draft=rawRows();
    const size=Number(dimensions.value);
    const resized=Array.from({length:size},(_,row)=>[
      ...xNames.slice(0,size).map((_,column)=>column<draft.length?draft[row]?.[column] ?? '0':'0'),
      draft[row]?.at(-1) ?? '0',
    ]);
    updateInputs(resized);
  });
  editor.addEventListener('submit',event=>{
    event.preventDefault();
    const cells=[...editor.querySelectorAll('[data-ge-cell]')];
    const malformed=cells.find(cell=>parseNumber(cell.value)===null);
    if (malformed) {
      editorStatus.textContent='请输入 −24 至 24 的数，最多三位小数。';
      malformed.focus();
      return;
    }
    changeInput({...input,rows:rawRows().map(row=>row.map(parseNumber)),digits:Number(digits.value)});
    editorStatus.textContent='已应用这组输入，可以开始逐步消元。';
  });
  root.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const preset=eliminationPresets.find(item=>item.id===button.dataset.gePreset);
    if (preset) {
      updateInputs(preset.rows.map(row=>row.map(value=>decimal(value))));
      digits.value=String(preset.digits);
      changeInput({rows:preset.rows,digits:preset.digits,strategy:input.strategy});
      editorStatus.textContent='已载入'+preset.label+'示例。';
    } else if (Object.hasOwn(methods,button.dataset.geStrategy)) {
      if (input.strategy!==button.dataset.geStrategy) changeInput({...input,strategy:button.dataset.geStrategy});
    } else if (button.hasAttribute('data-ge-jump')) {
      q('.ge-editor h2').focus({preventScroll:true});
      q('.ge-editor').scrollIntoView({block:'start'});
    } else if (button.hasAttribute('data-ge-zoom')) {
      zoom=!zoom;
      updatePlot();
    } else if (button.hasAttribute('data-ge-download')) {
      playback.pause();
      const data={ kind:'shiji-gaussian-elimination',version:1,input,step:playback.state().step,
        results:outcomes.map(({strategy,result})=>({strategy,result})),frames };
      const saved=downloadText('消元与主元记录.json',JSON.stringify(data,null,2)+'\n','application/json');
      q('[data-ge-download-status]').textContent=saved?'已下载原方程、两种结果和当前策略的步骤。':'当前浏览器无法下载记录。';
    } else if (onSave && button.hasAttribute('data-ge-save') && !saving) {
      playback.pause();
      const {step}=playback.state();
      const saveStatus=q('[data-ge-save-status]');
      saving=true;
      button.disabled=true;
      try {
        const saved=await onSave({type:'gaussianElimination',parameters:{input},
          result:{...frames[step],observation:note.value.trim()}});
        if (!disposed) saveStatus.textContent=saved===false?'保存失败，请下载计算记录。':'已保存方程、设置和当前步骤。';
      } catch {
        if (!disposed) saveStatus.textContent='保存失败，请稍后再试。';
      } finally {
        saving=false;
        if (!disposed) button.disabled=false;
      }
    }
  });

  return ()=>{
    disposed=true;
    const {step,speed}=playback.state();
    onSuspend?.({ parameters:{input},step,speed,observation:note?.value ?? '' });
    playback.dispose();
    root.remove();
  };
}
