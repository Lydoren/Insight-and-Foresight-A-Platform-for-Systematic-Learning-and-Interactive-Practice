const sensorSettings = [
  ['startMs','起始时刻','ms'], ['periodMs','采样周期','ms'], ['slotCount','计划槽位',''],
  ['toleranceMs','时间容差','ms'], ['adcMax','ADC 上限',''],
];
const sensorMarks = {
  kept:'已保留', duplicate:'重复候选', 'off-grid':'超出容差', outside:'窗口外', 'out-of-range':'ADC 超限',
};
const sensorPageSize = 16;
const sensorCsvHeader = 'timestamp_ms,adc_code';
const sensorReviewFields = [['adc','独立 ADC 码',''],['measuredMv','实测电压（mV）',''],['toleranceMv','允许偏差（mV）','']];

export function sensorInputCsv(samples) {
  return [sensorCsvHeader,...samples.map(row=>row.join(',')),''].join('\n');
}

function sensorField(name,label,unit) {
  return '<label class="sn-field"><span>' + label + '</span><input type="number" step="1" name="' + name
    + '" required>' + (unit && unit !== 'mV' ? '<span class="sn-unit">' + unit + '</span>' : '') + '</label>';
}

export function sensorDashboardMarkup({art='', related='', online=false}={}) {
  return '<header class="sn-hero"><div class="sn-hero-copy"><h1><span>传感器</span><wbr><span>记录实作</span></h1>'
    + '<p>把原始 ADC 记录核对成可复验的电压报告。</p></div>' + art + '</header>'
    + '<div class="sn-actions sn-project-actions" aria-label="记录文件">'
    + '<button type="button" class="sn-gold" data-sensor-import>导入记录</button>'
    + '<button type="button" data-sensor-example>载入教学样例</button>'
    + (online ? '<button type="button" class="sn-outline" data-sensor-project-download>下载离线实作</button>' : '')
    + '<button type="button" data-sensor-replay>导出复现记录</button>'
    + '<input type="file" accept=".csv,.json,text/csv,text/plain,application/json" data-sensor-file hidden></div>'
    + '<nav class="sn-stages" aria-label="记录核对步骤"><button type="button" data-sensor-jump="plan" aria-pressed="true">采样设置</button>'
    + '<button type="button" data-sensor-jump="raw" aria-pressed="false">原始记录</button><button type="button" data-sensor-jump="review" aria-pressed="false">校准复验</button></nav>'
    + '<p class="sn-feedback" role="status" data-sensor-feedback></p>'
    + '<div class="sn-workspace"><section class="sn-panel sn-settings"><h2 id="sensor-plan" tabindex="-1">采样与标定</h2>'
    + '<form id="sensor-audit-form" data-sensor-form novalidate><div class="sn-fields">' + sensorSettings.map(args=>sensorField(...args)).join('')
    + '</div><div class="sn-references">'
    + ['A','B'].map(id => '<fieldset><legend>参考点 ' + id + '</legend>'
      + sensorField('code'+id,'原始码','') + sensorField('millivolts'+id,'毫伏','mV') + '</fieldset>').join('')
    + '</div><button class="sn-gold" type="submit">核对记录</button></form></section>'
    + '<section class="sn-panel sn-timeline" aria-labelledby="sensor-timeline"><header>'
    + '<h2 id="sensor-timeline" tabindex="-1">采样时间线</h2><dl class="sn-counts">'
    + '<div><dt>计划</dt><dd data-sensor-count="expected"></dd></div><div><dt>保留</dt><dd data-sensor-count="kept"></dd></div>'
    + '<div><dt>缺样</dt><dd data-sensor-count="missing"></dd></div></dl></header>'
    + '<div class="sn-mode" role="group" aria-label="图表显示">'
    + '<button type="button" data-sensor-plot="timeline" aria-pressed="true">采样时刻</button>'
    + '<button type="button" data-sensor-plot="adc" aria-pressed="false">原始 ADC</button>'
    + '<button type="button" data-sensor-plot="voltage" aria-pressed="false">标定电压</button></div>'
    + '<div class="sn-chart" data-sensor-chart></div><p class="sn-plot-note" role="status" data-sensor-selected></p>'
    + '<div class="sn-compare"><p data-sensor-compare-summary></p><button type="button" data-sensor-strict aria-pressed="false">对照零容差</button>'
    + '<div class="sn-lost" data-sensor-lost></div></div>'
    + '<div class="sn-actions"><button type="button" class="sn-gold" data-sensor-jump="slots">逐槽核对</button>'
    + (online ? '<a class="sn-outline" data-sensor-code href="#/code/sensor-log-audit">写代码核对</a>' : '')
    + '</div><p class="sn-code-note" data-sensor-code-note hidden></p></section>'
    + '<section class="sn-panel sn-review" aria-labelledby="sensor-review"><h2 id="sensor-review" tabindex="-1">独立测量复验</h2>'
    + '<form data-sensor-review-form novalidate><div class="sn-review-fields">' + sensorReviewFields.map(args=>sensorField(...args)).join('')
    + '</div><button type="submit" class="sn-gold">复验测量点</button></form>'
    + '<p class="sn-review-result" data-sensor-review-result role="status"></p></section></div>'
    + '<section class="sn-panel sn-records"><header><h2 id="sensor-records" tabindex="-1">逐槽核对</h2>'
    + '<button type="button" data-sensor-report>导出核对 CSV</button></header>'
    + '<div class="sn-record-top"><div role="group" aria-label="记录表"><button type="button" data-sensor-table="slots" aria-pressed="true">计划槽位</button>'
    + '<button type="button" data-sensor-table="raw" aria-pressed="false">原始记录</button></div><strong data-sensor-source></strong></div>'
    + '<ul class="sn-issues" aria-label="记录异常计数" data-sensor-issues></ul>'
    + '<table class="sn-table"><thead><tr data-sensor-table-head></tr></thead><tbody data-sensor-rows></tbody></table>'
    + '<div class="sn-paging"><button type="button" data-sensor-previous>上一页</button><span data-sensor-page></span>'
    + '<button type="button" data-sensor-next>下一页</button></div>'
    + '<p class="sn-explain">缺样表示这个计划时刻没有可保留的记录。文件本身无法区分漏采、缓存溢出或写入失败。</p></section>'
    + '<section class="sn-panel sn-edit"><header><h2 id="sensor-raw" tabindex="-1">原始 CSV</h2>'
    + '<div class="sn-actions"><button type="button" data-sensor-raw-download>导出原始 CSV</button></div></header>'
    + '<label for="sensor-log-input">粘贴记录后，点击「核对记录」。首行为 <code>timestamp_ms,adc_code</code>，每行是毫秒时间戳和 ADC 原始码。复现 JSON 可用「导入记录」打开。</label>'
    + '<textarea id="sensor-log-input" data-sensor-text rows="5" maxlength="524288" spellcheck="false" wrap="off"></textarea>'
    + '<button type="submit" form="sensor-audit-form" data-sensor-text-submit class="sn-blue">核对记录</button></section>'
    + '<section class="sn-panel sn-checks"><header><h2>交付自检</h2><button type="button" data-sensor-tests>运行自检</button></header>'
    + '<p>先核对缺样、重复和外推。再修改一条记录或容差，导出核对表，并用原始 CSV 复查。</p>'
    + '<p>编辑离线 HTML 时，找到 <code>auditSensorLog</code> 和 <code>runSensorSelfTests</code>，增加你自己的验收情形。</p>'
    + '<p role="status" data-sensor-tests-result></p>' + related + '</section>';
}

function sensorTimeChart(slots, mode, selected) {
  const number = value => Number(value.toFixed(2));
  const left = mode === 'timeline' ? 48 : 90;
  const x = index => number(slots.length === 1 ? 360 : left + (672-left) * index / (slots.length - 1));
  const field = mode === 'adc' ? 'adc' : 'calibratedMv';
  const series = slots.map(slot=>slot[field]).filter(value=>value !== null);
  const min = Math.min(0,...series);
  const max = Math.max(1,...series);
  const y = value => number(mode === 'timeline' ? 79 : 153 - 112*(value-min)/(max-min));
  const unit = mode === 'voltage' ? ' mV' : '';
  const last = slots.at(-1).scheduledMs;
  const intervals = last >= 1_000_000 ? 3 : 6;
  const ticks = new Set(Array.from({length:intervals+1},(_,i)=>Math.round(i*(slots.length-1)/intervals)));
  let stroke = '';
  const marks = slots.map((slot,index)=>{
    const tick = x(index);
    const filled = slot.sampleIndex !== null;
    if (filled && mode !== 'timeline') stroke += (index && slots[index-1].sampleIndex !== null ? 'L' : 'M') + tick + ',' + y(slot[field]);
    if (slots.length > 144 && !ticks.has(index) && index !== selected && filled) return '';
    const px = mode === 'timeline' || filled ? y(slot[field]) : 170;
    const label = ticks.has(index)
    ? '<text x="' + tick + '" y="214">' + slot.scheduledMs + '</text>' : '';
    const line = mode === 'timeline' ? '<path class="sn-stem" d="M' + tick + ',87V185"/>' : '';
    return '<g data-sensor-dot="' + index + '">' + line + '<circle class="' + (filled ? 'sn-kept' : 'sn-missing')
      + (index === selected ? ' sn-selected' : '') + '" cx="' + tick + '" cy="' + px + '" r="' + (slots.length > 144 ? 4 : 8)
      + '"><title>' + slot.scheduledMs + ' ms · ' + (filled
        ? (mode === 'timeline' ? '已保留' : slot[field] + unit) : '缺样') + '</title></circle>' + label + '</g>';
  }).join('');
  const tickLabel = value => Math.abs(value)>=1_000_000
    ? value.toExponential(0).replace('+','')
    : number(value);
  const grid = mode === 'timeline' ? '' : [min,(min+max)/2,max].map(value=>
    '<path class="sn-gridline" d="M' + (left-2) + ',' + y(value) + 'H674"/><text class="sn-y-tick" x="' + (left-7)
    + '" y="' + (y(value)+5) + '">' + tickLabel(value) + '</text>').join('');
  return '<svg viewBox="0 0 720 226" role="img" aria-label="' + (mode === 'timeline'
    ? '采样计划中的已保留和缺样时刻，横轴单位为毫秒' : (mode === 'adc' ? '原始 ADC' : '标定毫伏值') + '随计划时刻的变化，折线在缺样处断开')
    + '"><path class="sn-axis" d="M' + (left-2) + ',185H674"/>' + grid + '<path class="sn-series" d="' + stroke + '"/>'
    + marks + '</svg>';
}

function sensorCell(label,value,style='') {
  return '<td class="' + style + '" data-label="' + label + '">' + (value ?? '—') + '</td>';
}

export function runSensorSelfTests(model) {
  const samples = model.parseSensorCsv(model.sensorExampleCsv);
  const run = config => model.auditSensorLog({config,samples});
  const usual = run(model.sensorDefaultConfig);
  const strict = run({...model.sensorDefaultConfig,toleranceMs:0});
  const checks = [
    ['保留和缺样',usual.summary.kept===5 && usual.slots.filter(slot=>slot.sampleIndex===null).map(slot=>slot.scheduledMs).join() === '60,100'],
    ['重复和外推',usual.rows[2].status==='duplicate' && usual.slots[4].calibratedMv===4750 && usual.slots[4].extrapolated],
    ['严格时刻',strict.slots.filter(slot=>slot.sampleIndex !== null).map(slot=>slot.scheduledMs).join()==='0,80,120'],
  ];
  return {total:checks.length,failed:checks.filter(([,ok])=>!ok).map(([label])=>label)};
}

export function mountSensorDashboard(root,{model,initialInput,initialMessage='',download,projectDownload,makeCodeLink}={}) {
  const handler = new AbortController();
  const options = {signal:handler.signal};
  const query = selector => root.querySelector(selector);
  const form = query('[data-sensor-form]');
  const file = query('[data-sensor-file]');
  const textarea = query('[data-sensor-text]');
  const feedback = query('[data-sensor-feedback]');
  const headings = query('[data-sensor-table-head]');
  const tableRows = query('[data-sensor-rows]');
  const chart = query('[data-sensor-chart]');
  const code = query('[data-sensor-code]');
  const downloadButton = query('[data-sensor-project-download]');
  const report = query('[data-sensor-report]');
  const replay = query('[data-sensor-replay]');
  const raw = query('[data-sensor-raw-download]');
  const reviewForm = query('[data-sensor-review-form]');
  const reviewResult = query('[data-sensor-review-result]');
  const reviewFields = [...reviewForm.querySelectorAll('input')];
  const strictButton = query('[data-sensor-strict]');
  const contextualTip = query('[data-sensor-code-note]');
  const fields = [...form.querySelectorAll('input')];
  let plotMode = 'timeline';
  let tableMode = 'slots';
  let page = 0;
  let selected = 0;
  let request = 0;
  let busy = false;
  let strictActive = false;

  function snapshot(text, config, source, verification) {
    const samples = model.parseSensorCsv(text);
    const audit = model.auditSensorLog({config,samples});
    const input={config:audit.config,samples};
    return {text,source,audit,input,comparison:model.compareSensorTolerance(input,audit),
      review:verification?model.verifySensorPoint(audit.config,verification):null};
  }
  let current = initialInput
    ? snapshot(sensorInputCsv(initialInput.samples),initialInput.config,'复现记录',initialInput.verification)
    : snapshot(model.sensorExampleCsv,model.sensorDefaultConfig,'教学样例',model.sensorExampleReview);

  function fillInputs() {
    for (const field of fields) field.value = current.audit.config[field.name];
    for (const field of reviewFields) field.value = current.review?.point[field.name] ?? '';
    textarea.value = current.text;
  }
  function readConfig() {
    return Object.fromEntries(fields.map(field=>[field.name,field.valueAsNumber]));
  }

  function syncActions() {
    const changed = textarea.value !== current.text.replace(/\r\n/gu,'\n')
      || fields.some(field=>field.valueAsNumber !== current.audit.config[field.name]);
    report.disabled = changed;
    raw.disabled = changed;
    const reviewPending = reviewFields.some(field=>field.value!==String(current.review?.point[field.name] ?? ''));
    replay.disabled = changed || reviewPending;
    strictButton.disabled = changed;
    reviewForm.querySelector('button').disabled=changed;
    if (downloadButton) downloadButton.disabled = changed || busy || reviewPending;
    if (code) {
      const linked = makeCodeLink(current.input);
      contextualTip.hidden = linked.includes('/trace/') || changed;
      contextualTip.textContent = contextualTip.hidden ? '' : '当前日志较长。代码区可运行内置小样例，完整记录可下载后复查。';
      code.toggleAttribute('data-disabled',changed);
      if (changed) {
        code.removeAttribute('href');
        code.setAttribute('aria-disabled','true');
      } else {
        code.href = linked;
        code.removeAttribute('aria-disabled');
      }
    }
    return changed;
  }

  function showChart() {
    const slots = (strictActive?current.comparison.strict:current.audit).slots;
    chart.innerHTML = sensorTimeChart(slots,plotMode,selected);
    const slot = slots[selected];
    query('[data-sensor-selected]').textContent = (strictActive?'零容差 · ':'')+'计划 ' + slot.scheduledMs + ' ms · '
      + (slot.sampleIndex===null ? '缺样' : '实际 ' + slot.timestampMs + ' ms · ADC ' + slot.adc + ' · '
        + slot.calibratedMv + ' mV' + (slot.extrapolated ? '（外推）' : ''));
  }

  function paintComparison() {
    const {strict,lost}=current.comparison;
    query('[data-sensor-compare-summary]').textContent='当前容差 '+current.audit.config.toleranceMs+' ms · 保留 '+current.audit.summary.kept
      +' ｜ 零容差 · 保留 '+strict.summary.kept;
    strictButton.setAttribute('aria-pressed',String(strictActive));
    strictButton.textContent=strictActive?'返回当前容差':'对照零容差';
    query('[data-sensor-lost]').innerHTML=lost.length
      ? '<span>新增缺样</span>'+lost.slice(0,8).map(item=>'<button type="button" data-sensor-lost-slot="'+item.index+'">'
        +item.scheduledMs+' ms</button>').join('')+(lost.length>8?'<span>另有 '+(lost.length-8)+' 槽</span>':'')
      : '<span>收紧容差未新增缺样。</span>';
  }

  function paintReview() {
    const item=current.review;
    reviewResult.dataset.result=item ? (item.passed?'passed':'failed') : 'waiting';
    const sign=item?.residualMv>0?'+':'';
    reviewResult.textContent=item
      ? '预测 '+item.predictedMv+' mV · 实测差 '+sign+item.residualMv+' mV · '+(item.passed?'通过':'超出允许偏差')
        +(item.extrapolated?' · 该码位于参考区间外':'')+(current.source==='教学样例'?' · 教学示例值':'')
      : '填写不同于 A、B 的 ADC 码和实测值，用来判断这条标定线能否预测新读数。';
  }

  function paintTable() {
    const recordSlots = tableMode === 'slots';
    const all = recordSlots ? current.audit.slots : current.audit.rows;
    const total = Math.max(1,Math.ceil(all.length/sensorPageSize));
    page = Math.max(0,Math.min(total-1,page));
    const labels = recordSlots ? ['计划时刻','实际时刻','原始 ADC','标定电压','状态'] : ['CSV 行','实际时刻','原始 ADC','归入槽位','状态'];
    headings.innerHTML = labels.map(label=>'<th scope="col">' + label + '</th>').join('');
    tableRows.innerHTML = all.slice(page*sensorPageSize,(page+1)*sensorPageSize).map((item,i)=>{
      const index = page*sensorPageSize+i;
      const time = value => value === null ? '—' : value + ' ms';
      if (!recordSlots) return '<tr>' + sensorCell(labels[0],item.index+2) + sensorCell(labels[1],time(item.timestampMs))
        + sensorCell(labels[2],item.adc) + sensorCell(labels[3],time(item.scheduledMs))
        + sensorCell(labels[4],sensorMarks[item.status],item.status!=='kept'?'sn-alert':'') + '</tr>';
      const open = item.sampleIndex !== null;
      const button = '<button type="button" data-sensor-slot="' + index + '" aria-pressed="' + (index===selected) + '">'
        + time(item.scheduledMs) + '</button>';
      return '<tr>' + sensorCell(labels[0],button) + sensorCell(labels[1],time(item.timestampMs)) + sensorCell(labels[2],item.adc)
        + sensorCell(labels[3],open ? item.calibratedMv+' mV' : null)
        + sensorCell(labels[4],open ? (item.extrapolated ? '标定外推' : '已保留') : '缺样',!open||item.extrapolated?'sn-alert':'') + '</tr>';
    }).join('') || '<tr><td colspan="5">文件只有表头，当前没有原始数据行。</td></tr>';
    query('[data-sensor-page]').textContent = (page+1) + ' / ' + total + ' 页';
    query('[data-sensor-previous]').disabled = page===0;
    query('[data-sensor-next]').disabled = page===total-1;
  }

  function activate(control,value) {
    for (const button of root.querySelectorAll('[data-sensor-' + control + ']')) {
      button.setAttribute('aria-pressed',String(button.getAttribute('data-sensor-' + control)===value));
    }
  }

  function paint() {
    const {summary} = current.audit;
    for (const metric of root.querySelectorAll('[data-sensor-count]')) {
      metric.textContent = summary[metric.dataset.sensorCount];
    }
    query('[data-sensor-source]').textContent = '来源 · ' + current.source;
    query('[data-sensor-issues]').innerHTML = [
      ['重复',summary.duplicate], ['超出容差',summary.offGrid], ['窗口外',summary.outside],
      ['ADC 超限',summary.outOfRange], ['标定外推',summary.extrapolated],
    ].map(([label,count])=>'<li>' + label + ' <strong>' + count + '</strong></li>').join('');
    showChart();
    paintComparison();
    paintReview();
    paintTable();
    syncActions();
  }

  function apply(text,settings,source,verification) {
    try {
      current = snapshot(text,settings,source,verification);
      fillInputs();
      selected=0;
      strictActive=false;
      page=0;
      paint();
      feedback.textContent = '已核对 ' + current.input.samples.length + ' 条原始记录。';
    } catch (error) {
      feedback.textContent = error.message+' 仍显示上次通过核对的记录。';
      const line=Number(/^第 (\d+) 行/u.exec(error.message)?.[1]);
      if(source==='粘贴或编辑' && Number.isInteger(line)) {
        const rows=textarea.value.split('\n');
        const start=rows.slice(0,line-1).reduce((offset,row)=>offset+row.length+1,0);
        textarea.focus();
        textarea.setSelectionRange(start,start+(rows[line-1]?.length ?? 0));
      }
    }
  }

  function jump(id) {
    const target = query('#sensor-' + id);
    target.scrollIntoView({block:'start'});
    target.focus({preventScroll:true});
  }

  form.addEventListener('submit',event=>{
    event.preventDefault();
    ++request;
    const source = textarea.value === current.text.replace(/\r\n/gu,'\n') ? current.source : '粘贴或编辑';
    const changed=syncActions();
    apply(textarea.value,readConfig(),source,changed?null:current.review?.point);
  },options);
  function changed() {
    ++request;
    feedback.textContent = syncActions() ? '有未核对的修改。点击「核对记录」更新图表和导出。' : '';
  }
  form.addEventListener('input',changed,options);
  textarea.addEventListener('input',changed,options);
  reviewForm.addEventListener('input',()=>{
    ++request;
    reviewResult.dataset.result='waiting';
    reviewResult.textContent='复验数据已修改，请点击「复验测量点」。';
    syncActions();
  },options);
  reviewForm.addEventListener('submit',event=>{
    event.preventDefault();
    if(syncActions())return;
    try {
      const point=Object.fromEntries(reviewFields.map(field=>[field.name,field.valueAsNumber]));
      current.review=model.verifySensorPoint(current.audit.config,point);
      paintReview();
    } catch (error) {
      reviewResult.dataset.result='failed';
      reviewResult.textContent=error.message;
    }
    syncActions();
  },options);
  file.addEventListener('change',async()=>{
    const selectedFile = file.files[0];
    if (!selectedFile) return;
    const id = ++request;
    file.value='';
    if (selectedFile.size>524288) {
      feedback.textContent='CSV 与复现 JSON 文件需小于 512 KB。';
      return;
    }
    try {
      const text = (await selectedFile.text()).replace(/^\uFEFF/u,'');
      if(handler.signal.aborted || id!==request)return;
      if(/\.json$/iu.test(selectedFile.name) || text.trimStart().startsWith('{')) {
        const imported=model.parseSensorReplay(text);
        apply(sensorInputCsv(imported.samples),imported.config,'复现记录 · '+selectedFile.name,imported.verification);
      } else apply(text,readConfig(),'本地 CSV · '+selectedFile.name);
    } catch (error) {
      if (!handler.signal.aborted && id===request) feedback.textContent=error.message+' 仍显示上次通过核对的记录。';
    }
  },options);

  root.addEventListener('click',async event=>{
    const target = event.target.closest('button,[data-sensor-dot]');
    if (!target) return;
    if (target.matches('[data-sensor-import]')) file.click();
    if (target.matches('[data-sensor-example]')) {
      ++request;
      apply(model.sensorExampleCsv,model.sensorDefaultConfig,'教学样例',model.sensorExampleReview);
    }
    if (target.matches('[data-sensor-jump]')) {
      const key = target.dataset.sensorJump;
      if(target.closest('.sn-stages'))for(const button of root.querySelectorAll('.sn-stages button')) {
        button.setAttribute('aria-pressed',String(button===target));
      }
      if (key === 'voltage') {
        plotMode='voltage';
        activate('plot',plotMode);
        showChart();
        jump('timeline');
      } else {
        if (key === 'slots') {
          tableMode='slots';
          page=Math.floor(selected/sensorPageSize);
          activate('table',tableMode);
          paintTable();
        }
        jump(key==='slots'?'records':key);
      }
    }
    if (target.matches('[data-sensor-plot]')) {
      plotMode=target.dataset.sensorPlot;
      activate('plot',plotMode);
      showChart();
    }
    if (target.matches('[data-sensor-table]')) {
      tableMode=target.dataset.sensorTable;
      page=0;
      activate('table',tableMode);
      paintTable();
    }
    if(target===strictButton) {
      strictActive=!strictActive;
      paintComparison();
      showChart();
    }
    const position = target.dataset.sensorSlot ?? target.dataset.sensorDot ?? target.dataset.sensorLostSlot;
    if (position !== undefined) {
      const index = Number(position);
      if (current.audit.slots[index]) {
        if(target.hasAttribute('data-sensor-lost-slot')&&!strictActive) {
          strictActive=true;
          strictButton.setAttribute('aria-pressed','true');
          strictButton.textContent='返回当前容差';
        }
        selected=index;
        showChart();
        if (tableMode==='slots') {
          page=Math.floor(selected/sensorPageSize);
          paintTable();
          if (target.matches('[data-sensor-slot]')) query('[data-sensor-slot="'+index+'"]').focus();
        }
      }
    }
    if (target.matches('[data-sensor-previous],[data-sensor-next]')) {
      page += target.matches('[data-sensor-next]') ? 1 : -1;
      paintTable();
    }
    if (target.matches('[data-sensor-report],[data-sensor-raw-download]')) {
      const exportRaw = target.matches('[data-sensor-raw-download]');
      const saved = download(exportRaw?'sensor-raw.csv':'sensor-audit.csv',
        exportRaw?current.text:model.sensorAuditCsv(current.audit),'text/csv;charset=utf-8');
      feedback.textContent=saved?'已导出 CSV。':'导出失败，请重试。';
    }
    if (target===replay) {
      const file=model.sensorReplayJson({...current.input,verification:current.review?.point});
      feedback.textContent=download('sensor-replay.json',file,'application/json;charset=utf-8')
        ? '已导出复现记录，可在本页重新导入。' : '导出失败，请重试。';
    }
    if (target.matches('[data-sensor-tests]')) {
      const {total,failed} = runSensorSelfTests(model);
      query('[data-sensor-tests-result]').textContent = failed.length ? '未通过 · ' + failed.join('、') : '已通过 ' + total + ' 项自检。';
    }
    if (target===downloadButton && !busy) {
      busy=true;
      syncActions();
      try {
        const saved=await projectDownload({...current.input,verification:current.review?.point},handler.signal);
        if (!handler.signal.aborted) feedback.textContent=saved?'已生成离线 HTML。':'下载失败，请重试。';
      } catch {
        if (!handler.signal.aborted) feedback.textContent='下载失败，请重试。';
      } finally {
        busy=false;
        if (!handler.signal.aborted) syncActions();
      }
    }
  },options);

  fillInputs();
  paint();
  feedback.textContent=initialMessage;
  return ()=>handler.abort();
}
