import { button, esc, icon, link } from '../components/ui.js';
import { introTopic } from '../content/introductory-path.js';
import { studyRows, rawRows, projectRows, cleanRows, summarizeRows, replayOrder, replayRows, joinRows } from '../tools/data-practice.js';

const tasks = {
  'data-structures': {
    title:'读出一次学习用时',
    goal:'找到编号 A03，点选它的用时。',
    hint:'每一行是一次学习。先沿第一列找编号，再沿这一行找到「用时」列。',
  },
  'data-cleaning': {
    title:'找回真实的记录数',
    goal:'A02 被导入了两次。去掉重复记录，保留没有填写的用时。',
    hint:'A05 没有记录用时，A06 明确填了 0。把空白填成 0 会让参与平均的次数多一次。',
  },
  'data-grouping': {
    title:'统计编程总用时',
    goal:'只看 A01 到 A04。切换到按项目分组，找出编程一共用了多少分钟。',
    hint:'只加项目为「编程」的行。分组前后的总用时应该一样。',
  },
  'data-reproducibility': {
    title:'重放一次数据分析',
    goal:'从 7 行原表出发，按上次的顺序重做分析，得到每个项目的平均用时。',
    hint:'原记录先在整张表上去重，再按项目分组，最后计算各组的平均用时。顺序选错时可撤回。',
  },
  'cs-data-application': {
    title:'每次平均学了多久',
    goal:'用去重后的 6 条记录求整体平均用时。跳过空白，保留真实的 0。',
    hint:'每次学习算一份。先合并两组的分钟数，再除以有用时的总次数。两组次数不相等，不能直接平均两个组的均值。',
  },
  'cs-data-transfer': {
    title:'连接后有多少行',
    goal:'把 A01 到 A04 按项目与导师表连接。每匹配一位导师就写一行。先预测，再查看结果。',
    hint:'打字只有一位导师，编程有两位。每条编程记录都会匹配两次，分别列出 A02 和 A04 的匹配结果。',
  },
};
const columns = {id:'编号',topic:'项目',minutes:'用时（分）',mentor:'导师'};
const number = n => Number(n.toFixed(2));
const toggle = (key,label) => `<label><input type="checkbox" data-dp-${key}>${label}</label>`;
const answer = (label,unit) => `<label class="dp-answer">${label}<input type="text" id="dp-answer" maxlength="10"
  inputmode="decimal" autocomplete="off" placeholder="填写数字">${unit}</label>`;

function table(rows, caption, interactive=false) {
  const fields = Object.keys(columns).filter(k => Object.hasOwn(rows[0],k));
  const head = fields.map(k=>'<th scope="col">'+columns[k]+'</th>').join('');
  const body = rows.map(row=>{
    const cells = fields.map(k=>{
      const value = row[k]===null ? '<em>空白</em>' : esc(String(row[k]));
      return interactive ? `<td><button type="button" data-dp-cell="${row.id}-${k}" aria-pressed="false"
        aria-label="${row.id} ${columns[k]} ${value}">${value}</button></td>` : '<td>'+value+'</td>';
    });
    const repeat = row.mentor && rows.some(other=>other!==row && other.id===row.id);
    return '<tr'+(repeat?' class="dp-repeat"':'')+'>'+cells.join('')+'</tr>';
  });
  return `<div class="dp-table"><table aria-label="${caption}">
    <thead><tr>${head}</tr></thead><tbody>${body.join('')}</tbody></table></div>`;
}

function bars(title, values, foot='') {
  const max = Math.max(1,...values.map(([,n])=>n));
  return `<div class="dp-chart"><h3>${title}</h3><div class="dp-plot">${values.map(([label,n])=>
    `<div class="dp-bar" data-label="${label}"><b>${number(n)}</b>
      <i style="--height:${100*n/max}%" aria-hidden="true"></i><span>${label}</span></div>`).join('')}</div>${foot}</div>`;
}

const zero = toggle('zero','用 0 填补空白');
const cleaned = cleanRows(rawRows,{dedupe:true});
const matches = joinRows(studyRows,projectRows);
const total = rows => summarizeRows(rows,'all')[0];
const board = (a,b) => `<div class="dp-board">${a}${b}</div>`;
const live = '<div data-dp-live></div>';
function exercise(id) {
  const records = table(studyRows,'四次学习记录',id==='data-structures');
  switch (id) {
    case 'data-structures':
      return board(records,bars('每次学习用时',studyRows.map(r=>[r.id,r.minutes])));
    case 'data-cleaning':
      return `<div class="dp-choices">${toggle('dedupe','去掉重复记录')}${zero}</div>` + live;
    case 'data-grouping':
      return `<div class="dp-choices" role="group" aria-label="分组方式">
        <button type="button" data-dp-group="all" aria-pressed="true">全部记录</button>
        <button type="button" data-dp-group="topic" aria-pressed="false">按项目分组</button></div>`
        + board(records,live) + answer('编程合计','分钟');
    case 'data-reproducibility':
      return `<div class="dp-choices dp-picks">${[2,0,1].map(i=>
        `<button type="button" data-dp-pick="${i}">${replayOrder[i]}</button>`).join('')}
        <button type="button" data-dp-undo>撤回一步</button></div>` + live;
    case 'cs-data-application':
      return `<div class="dp-choices">${zero}</div>` + live + answer('整体平均','分钟');
    case 'cs-data-transfer':
      return board('<div><h3>学习记录</h3>'+records+'</div>',
          '<div><h3>项目与导师</h3>'+table(projectRows,'项目与导师')+'</div>')
        + answer('连接结果','行') + '<div data-dp-joined hidden></div>';
  }
}

export function renderDataPractice({chapter, course, key, chapters, index}, state, goalReturn) {
  const id = chapter.id;
  const task = tasks[id];
  if (!task || course.id!=='cs-data') return '';
  const next = chapters[index+1];
  const onward = next ? ['#/learn/'+course.id+'/'+next.id,'下一节 · '+introTopic(next.id)]
    : goalReturn ? [goalReturn.hash,'回到目标路线'] : ['#/computer/path/first-project','进入项目 · 任务看板'];
  return `<section class="dp-panel" aria-labelledby="dp-title" data-data-practice="${id}" data-shiji="data"
    data-lesson-key="${esc(key)}" data-completed="${state.completed.includes(key)}" data-solved="false">
    <div class="dp-head"><h2 id="dp-title">${icon('table')}${task.title}</h2>
      <button type="button" data-dp-reset>${icon('refresh')}重练</button></div>
    <p class="dp-goal">${task.goal}</p>
    ${exercise(id)}
    <div class="dp-summary" role="status" aria-atomic="true" data-dp-feedback></div>
    <div class="dp-actions">
      <button type="button" data-dp-check>${icon('check')}核对答案</button>
      <button type="button" data-dp-hint aria-expanded="false" aria-controls="dp-tip">${icon('help')}查看提示</button>
    </div>
    <p id="dp-tip" hidden>${task.hint}</p>
    <div class="dp-success" hidden><span data-dp-record></span>${link(onward[0],esc(onward[1])+icon('arrow'))}</div>
  </section>`;
}

function recordButton(panel) {
  panel.querySelector('[data-dp-record]').innerHTML = panel.dataset.solved!=='true' ? ''
    : panel.dataset.completed==='true' ? icon('check')+' 已完成本节'
    : button('complete',icon('check')+' 记录本节完成','', 'data-key="'+esc(panel.dataset.lessonKey)+'"');
}

function groupNotes(groups, mean) {
  return '<div class="dp-notes">'+groups.map(g=>'<div><b>'+g.name+'</b> '
    + (mean ? g.sum+' ÷ '+g.count+' '+(Number.isInteger(g.mean)?'=':'≈')+' '+number(g.mean)
      : g.ids.join(' + '))+'</div>').join('')+'</div>';
}

function replay(order) {
  const {steps,groups,error} = replayRows(order);
  const rows = steps.length ? cleaned : rawRows;
  const list = '<ol class="dp-process">'+replayOrder.map((_,i)=>
    '<li><b>'+(order[i] || '等待选择')+'</b><span>'+(steps[i]?.note ||
       (i===steps.length && order[i] ? error : ''))+'</span></li>').join('')+'</ol>';
  const preview = groups.length ? bars('平均用时（分）',groups.map(g=>[g.name,g.mean]))
    : steps.length===2 ? bars('有效用时次数',summarizeRows(rows).map(g=>[g.name,g.count]))
    : table(rows,'分析中的学习记录');
  return board(preview,list);
}

export function mountDataPractice(main, previous) {
  const panel = main.querySelector('[data-data-practice]');
  if (!panel) return;
  if (previous?.dataset.lessonKey===panel.dataset.lessonKey) {
    previous.dataset.completed = panel.dataset.completed;
    previous.querySelector('.dp-success a').replaceWith(panel.querySelector('.dp-success a'));
    panel.replaceWith(previous);
    recordButton(previous);
    return previous;
  }
  const id = panel.dataset.dataPractice;
  const get = selector => panel.querySelector(selector);
  const control = name => get('[data-dp-'+name+']');
  const field = get('#dp-answer');
  const success = get('.dp-success');
  const order = [];
  let selected;
  let grouping = 'all';

  function feedback(text, state='ready') {
    const solved = state==='pass';
    panel.dataset.solved = String(solved);
    panel.dataset.state = state;
    success.hidden = !solved;
    recordButton(panel);
    control('feedback').textContent = text;
  }
  function refresh() {
    switch (id) {
      case 'data-structures': {
        const row = studyRows.find(row=>row.id===selected?.id);
        for (const cell of panel.querySelectorAll('[data-dp-cell]')) {
          const hit = cell.dataset.dpCell===selected?.cell;
          cell.setAttribute('aria-pressed',String(hit));
          cell.closest('tr').classList.toggle('dp-selected',cell.dataset.dpCell.startsWith(row?.id+'-'));
        }
        for (const bar of panel.querySelectorAll('.dp-bar')) bar.classList.toggle('dp-selected',bar.dataset.label===row?.id);
        return feedback(row ? row.id+'　'+row.topic+'　'+row.minutes+' 分钟' : '点选表格中的一格，观察对应的柱子。');
      }
      case 'data-cleaning': {
        const rows = cleanRows(rawRows,{dedupe:control('dedupe').checked,fillZero:control('zero').checked});
        const {sum,count} = total(rows);
        control('live').innerHTML = board(table(rows,'处理后的记录'),bars('记录数与有效次数',
          [['原表',rawRows.length],['当前',rows.length],['有用时',count]]));
        return feedback('合计 '+sum+' 分钟，'+count+' 个用时参加计算。');
      }
      case 'data-grouping': {
        for (const el of panel.querySelectorAll('[data-dp-group]')) el.setAttribute('aria-pressed',String(el.dataset.dpGroup===grouping));
        const groups = summarizeRows(studyRows,grouping);
        control('live').innerHTML = bars('合计用时（分）',groups.map(g=>[g.name,g.sum]),groupNotes(groups,false));
        return feedback(groups.length+' 组，共 '+total(studyRows).sum+' 分钟。');
      }
      case 'data-reproducibility': {
        for (const el of panel.querySelectorAll('[data-dp-pick]')) el.disabled = order.includes(replayOrder[Number(el.dataset.dpPick)]);
        control('undo').disabled = !order.length;
        control('live').innerHTML = replay(order);
        const result = replayRows(order);
        return feedback(result.steps.length<order.length ? '顺序有误，撤回后再试。'
          : order.length===3 ? '已完成重放，请核对结果。' : '请选择第 '+(order.length+1)+' 步。');
      }
      case 'cs-data-application': {
        const rows = cleanRows(cleaned,{fillZero:control('zero').checked});
        const groups = summarizeRows(rows);
        control('live').innerHTML = board(table(rows,'去重后的记录'),bars('平均用时（分）',
          groups.map(g=>[g.name,g.mean]),groupNotes(groups,true)));
        const {sum,count} = total(rows);
        return feedback('总用时 '+sum+' 分钟，参与平均的有 '+count+' 次。');
      }
      case 'cs-data-transfer':
        control('joined').hidden = true;
        return feedback('先数每条记录能匹配几位导师，再把行数相加。');
    }
  }
  function verify() {
    const fail = message => feedback(message,'error');
    const pass = message => feedback(message,'pass');
    const value = field?.value.trim();
    if (field && (!/^\d+(?:\.\d+)?$/u.test(value) || !Number.isSafeInteger(Number(value)))) {
      return fail('请填写一个非负整数，只写数字即可。');
    }
    switch (id) {
      case 'data-structures':
        if (selected?.id!=='A03') return fail('先看编号列。请在 A03 这一行找用时。');
        if (selected.key!=='minutes') return fail('行找对了。再看列标题，点选「用时」下的数字。');
        return pass('A03 这次打字用了 18 分钟。即使给表格重新排序，编号也能帮你找到它。');
      case 'data-cleaning':
        if (!control('dedupe').checked) return fail('两行 A02 来自同一次学习，重复计入会多算 25 分钟。');
        if (control('zero').checked) return fail('A05 缺少用时。补成 0 会多算一次，请保留空白。');
        return pass('去重后有 6 行。A05 空白，A06 为 0，只有 5 个有效用时。');
      case 'data-grouping':
        if (grouping!=='topic') return fail('现在把所有项目算在了一起。先点「按项目分组」。');
        if (Number(value)!==summarizeRows(studyRows).find(g=>g.name==='编程').sum)
          return fail('只看编程的 A02 和 A04。把这两行的分钟数相加。');
        return pass('编程 25 + 15 = 40 分钟。再加打字的 30 分钟，与全表 70 分钟相符。');
      case 'data-reproducibility': {
        const result = replayRows(order);
        return result.ok ? pass('两组的平均用时已复现。保留原表和步骤，别人也能重做。') : fail(result.error);
      }
      case 'cs-data-application':
        if (control('zero').checked) return fail('A05 没填用时。去掉补零选项，再确认分母。');
        if (Number(value)!==total(cleaned).mean) return fail(Number(value)===15
          ? '直接平均两组会得到 15。打字有 3 次，编程只有 2 次，用总时长除以总次数。'
          : '用所有有效用时的总和除以次数。A06 贡献 0 分钟，也贡献一次。');
        return pass('70 ÷ 5 = 14 分钟。按两组各自的次数计算，(10 × 3 + 20 × 2) ÷ 5 也得到 14。');
      case 'cs-data-transfer': {
        const joined = control('joined');
        joined.innerHTML = '<h3>按项目连接的结果</h3>'+table(matches,'连接结果');
        joined.hidden = false;
        if (Number(value)!==matches.length) return fail('数一数结果表。A02 和 A04 都匹配了两位导师，各出现两次。');
        return pass('共 6 行。连接后直接求和会算出 '+total(matches).sum+' 分钟。按原表的 4 个编号各算一次，真实用时是 '+total(studyRows).sum+' 分钟。');
      }
    }
  }
  function hint(open) {
    const el = control('hint');
    el.setAttribute('aria-expanded',String(open));
    el.innerHTML = icon('help')+(open?'收起提示':'查看提示');
    get('#dp-tip').hidden = !open;
  }
  function check() {
    verify();
    const target = success.hidden ? control('feedback') : success;
    target.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  panel.addEventListener('click',event=>{
    const el = event.target.closest('button');
    if (!el || el.disabled) return;
    const data = el.dataset;
    if ('dpHint' in data) {
      const open = get('#dp-tip').hidden;
      hint(open);
      if (open) get('#dp-tip').scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if ('dpCheck' in data) return check();
    if ('dpReset' in data) {
      order.length = 0;
      selected = undefined;
      grouping = 'all';
      if (field) field.value = '';
      for (const box of panel.querySelectorAll('input[type="checkbox"]')) box.checked = false;
      hint(false);
    } else if ('dpCell' in data) {
      const [id,key] = data.dpCell.split('-');
      selected = {id,key,cell:data.dpCell};
    } else if ('dpGroup' in data) {
      grouping = data.dpGroup;
    } else if ('dpPick' in data) {
      order.push(replayOrder[Number(data.dpPick)]);
    } else if ('dpUndo' in data) order.pop();
    else return;
    refresh();
    if (el.disabled) {
      const next = get('[data-dp-pick]:not(:disabled)') ?? control('check');
      next.focus({preventScroll:true});
    }
  });
  panel.addEventListener('change',event=>{
    if (event.target.type==='checkbox') refresh();
  });
  field?.addEventListener('input',()=>{
    if (control('joined')) control('joined').hidden = true;
    feedback('已修改答案，点「核对答案」检查。');
  });
  field?.addEventListener('keydown',event=>{
    if (event.key==='Enter' && !event.isComposing) {
      event.preventDefault();
      check();
    }
  });
  refresh();
  return panel;
}
