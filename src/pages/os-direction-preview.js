import { esc, icon, link } from '../components/ui.js';
import { bindPlayback, playbackMarkup } from '../labs/playback.js';
import { reportSaveReplayHref } from '../tools/report-save-replay.js';
import { defaultOsPreviewSettings, osPreviewModes, osTimeModel } from '../tools/os-direction-preview.js';

const values = [1,2,3,4];
const present = values=>values.length ? values.join('、') : '—';
const styles = ['cpu','ready','device'];
const lanes = ['CPU','就绪','设备'];
const journalRoute = '#/experiments/journalCommit/from/n-cs-durable-storage-valid-prefix';
const storageNames = {absent:'无临时文件',empty:'空文件',partial:'半份新报告',old:'完整旧版',new:'完整新版',synced:'完整且已同步'};
const memoryOutcomes={resident:'命中驻留页',fault:'缺页并装入',unmapped:'页面未映射',protected:'写保护拒绝',range:'超出地址范围'};

const controls=(key,title,options,current)=>'<label>'+title+'<select data-os-option="'+key+'">'
  +options.map(([id,name])=>'<option value="'+id+'"'+(id===current?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';
const numbers=entries=>entries.map(number=>[number,number]);
const rows=entries=>entries.map(([term,value])=>'<div><dt>'+term+'</dt><dd>'+esc(value)+'</dd></div>').join('');

export function osDirectionPreview() {
  return '<section class="os-direction-preview" data-os-preview aria-label="操作系统工作台">'
    +'<nav class="os-parts" aria-label="选择系统过程">'+osPreviewModes.map((mode,index)=>
      '<button type="button" data-os-mode="'+mode.id+'" aria-controls="os-instrument" aria-pressed="'+(index===0)+'">'
      +'<img src="assets/os-direction-'+mode.id+'.webp" alt="" width="131" height="82"><span>'+mode.label+'</span></button>').join('')
    +'</nav><div class="os-board" id="os-instrument">'
    +'<div class="os-visual"><h2 data-os-plot-title>任务状态时间线</h2><div data-os-plot></div>'
    +playbackMarkup('os-direction',{extraSettings:''})+'</div>'
    +'<section class="os-inspector" aria-labelledby="os-inspector-title"><h2 id="os-inspector-title"></h2>'
    +'<dl class="os-measures" data-os-metrics aria-live="polite"></dl><div class="os-options" data-os-options></div>'
    +'<div class="os-actions" data-os-actions></div></section></div>'
    +'<nav class="os-follow" aria-label="继续实践">'
    +link('#/computer/path/journal-delivery',icon('route')+' 按目标学')
    +link(journalRoute,icon('flask')+' 从写入到事务日志')
    +link('#/computer-studio/project/journal',icon('cube')+' 打开恢复实作')+'</nav></section>';
}

function timelineChart({frames,duration}) {
  const convert=time=>(time/duration*100).toFixed(4)+'%';
  const blocks=frames.slice(0,-1).map((frame,i)=>{
    const width=convert(frames[i+1].time-frame.time);
    const at=convert(frame.time);
    return [frame.running,frame.ready.join(' '),frame.blocked.map(task=>task.id).join(' ')].map((label,index)=>
      label ? '<span class="os-block os-block-'+styles[index]+'" style="left:'+at+';width:'+width+'" title="'
        +esc(lanes[index]+' '+label+'，'+frame.time+' 至 '+frames[i+1].time+' ms')+'">'+esc(label)+'</span>' : '');
  });
  const ticks=Array.from({length:6},(_,i)=>Math.round(duration*i/5)).filter((item,index,all)=>index===0||item!==all[index-1]);
  return '<div class="os-timeline" aria-label="CPU、就绪与设备的时间线">'+lanes.map((lane,index)=>
    '<div class="os-timeline-row"><strong>'+lane+'</strong><div>'+blocks.map(items=>items[index]).join('')+'<i data-os-cursor></i></div></div>').join('')
    +'<div class="os-timeline-scale"><strong>毫秒</strong><div>'+ticks.map(time=>'<span style="left:'+convert(time)+'">'+time+'</span>').join('')+'</div></div>'
    +'<ul class="os-legend"><li><i class="os-block-cpu"></i>占用 CPU</li><li><i class="os-block-ready"></i>等待 CPU</li>'
    +'<li><i class="os-block-device"></i>等待设备</li></ul></div>';
}

function memoryChart(frame) {
  const address=frame.access ? frame.access.op+frame.access.address : '等待访存';
  return '<div class="os-memory"><section><h3>虚拟地址</h3><strong>'+address+'</strong><p>'
    +(frame.page===null?'尚无页号与偏移':'页 '+frame.page+' · 偏移 '+frame.offset)+'</p></section>'
    +'<section><h3>TLB</h3><ul>'+frame.tlb.map(item=>'<li'+(item.page===frame.page?' class="os-active-cell"':'')
      +'>页 '+item.page+' → 框 '+item.frame+'</li>').join('')+(frame.tlb.length?'':'<li>空</li>')+'</ul></section>'
    +'<section><h3>物理页框</h3><ul>'+frame.frames.map((page,index)=>'<li'+(index===frame.frame?' class="os-active-cell"':'')
      +'>框 '+index+' · '+(page===null?'空闲':'页 '+page)+'</li>').join('')+'</ul></section></div>';
}

function writeChart(frame) {
  const {visible,recovered,ready,acknowledged}=frame.result;
  return '<p class="os-stage-name">'+frame.label+'</p><div class="os-memory os-write-states">'
    +'<section><h3>正式文件可读</h3><strong>'+storageNames[visible]+'</strong><p>临时文件：'+storageNames[frame.temporary]+'</p></section>'
    +'<section><h3>中断后可能恢复</h3><ul>'+recovered.map(state=>'<li>'+storageNames[state]+'</li>').join('')+'</ul></section>'
    +'<section><h3>写入确认</h3><strong>'+(acknowledged?'已返回成功':ready?'已持久化，尚未返回':'尚未确认持久化')+'</strong>'
    +'<p>本实验采用固定的文件与设备假设。</p></section></div>';
}

const eventFormats={
  arrive:event=>event.task+' 到达', wake:event=>event.task+' 设备完成，回到就绪', expire:event=>event.task+' 时间片用完',
  block:event=>event.task+' 等待设备至 '+event.until+' ms', finish:event=>event.task+' 完成',
  run:event=>event.task+' 获得 CPU', idle:()=> 'CPU 空闲',
};

export function mountOsDirectionPreview(root, options) {
  const preview=root.querySelector('[data-os-preview]');
  if (!preview) return;
  const find=selector=>preview.querySelector(selector);
  const plot=find('[data-os-plot]');
  const inspector=find('#os-inspector-title');
  const metrics=find('[data-os-metrics]');
  const settings={...defaultOsPreviewSettings};
  let model=osTimeModel('schedule',settings);

  const isSchedule=()=>model.chosen.id==='schedule'||model.chosen.id==='io';
  function paint(step) {
    const frame=model.frames[step];
    if (!frame) return;
    if (isSchedule()) {
      for (const marker of plot.querySelectorAll('[data-os-cursor]')) marker.style.left=(frame.time/model.duration*100)+'%';
      metrics.innerHTML=rows([['当前时刻',frame.time+' ms'],['CPU',frame.running??'空闲'],['就绪队列',present(frame.ready)],
        ['本时刻的事件',present(frame.events.map(event=>eventFormats[event.kind](event)))]]);
    } else if (model.chosen.id==='memory') {
      plot.innerHTML=memoryChart(frame);
      metrics.innerHTML=rows([['本次结果',memoryOutcomes[frame.outcome]??'等待访问'],
        ['物理地址',frame.physicalAddress??'—'],['累计缺页',frame.stats.faults],['TLB 命中',frame.stats.tlbHits]]);
    } else {
      plot.innerHTML=writeChart(frame);
      metrics.innerHTML=rows([['本次操作',frame.label],['此刻状态',frame.explanation]]);
    }
    if (model.chosen.id==='save') {
      find('[data-os-actions] .os-primary')?.setAttribute('href',reportSaveReplayHref(frame.input));
    }
  }

  const makeControls=()=>{
    if (model.chosen.id==='memory') return controls('replacement','页框替换',[['lru','LRU'],['fifo','FIFO']],settings.replacement)
      +controls('tlbCapacity','TLB 条数',numbers(values),settings.tlbCapacity);
    if (model.chosen.id==='save') return controls('method','写入方式',[['replace','临时文件替换'],['overwrite','直接覆盖']],settings.method);
    return controls('scheduler','调度策略',[['round-robin','轮转调度'],['fcfs','先来先服务']],settings.scheduler)
      +(model.chosen.id==='io' ? controls('deviceDelay','设备耗时（ms）',numbers([2,3,5,7,10]),settings.deviceDelay)
        : settings.scheduler==='fcfs' ? '' : controls('quantum','时间片（ms）',numbers([1,2,3,4,6]),settings.quantum));
  };
  const playback=bindPlayback(preview,{getMax:()=>model.frames.length-1,onFrame:paint,interval:1100,initialStep:model.initial});

  function show(id,{keepStep=false,focusOption}={}) {
    const selected=playback.state().step;
    const time=model.frames[selected]?.time;
    model=osTimeModel(id,settings);
    for (const item of preview.querySelectorAll('[data-os-mode]')) item.setAttribute('aria-pressed',String(item.dataset.osMode===model.chosen.id));
    inspector.textContent=model.chosen.heading;
    find('[data-os-plot-title]').textContent=isSchedule()?'任务状态时间线':model.chosen.id==='memory'?'地址、翻译与页框':'文件名与可恢复内容';
    find('[data-os-options]').innerHTML=makeControls();
    find('[data-os-actions]').innerHTML=link(model.chosen.lesson,icon('book')+' 学原理')
      +link(model.chosen.lab,icon('flask')+' 做实验','os-primary')
      +(model.chosen.code?link(model.chosen.code,icon('code')+' 写代码'):'');
    if (isSchedule()) plot.innerHTML=timelineChart(model);
    const sameTime=isSchedule()&&Number.isFinite(time)
      ? model.frames.findLastIndex(frame=>frame.time<=time) : selected;
    playback.seek(keepStep?sameTime:model.initial);
    if (focusOption) find('[data-os-option="'+focusOption+'"]')?.focus({preventScroll:true});
  }
  preview.addEventListener('click',event=>{
    const tab=event.target.closest('[data-os-mode]');
    if (tab) show(tab.dataset.osMode);
  },options);
  preview.addEventListener('change',event=>{
    const key=event.target.dataset.osOption;
    if (!Object.hasOwn(settings,key)) return;
    settings[key]=typeof defaultOsPreviewSettings[key]==='number'?Number(event.target.value):event.target.value;
    show(model.chosen.id,{keepStep:true,focusOption:key});
  },options);
  options.signal.addEventListener('abort',()=>playback.dispose(),{once:true});
  show(model.chosen.id);
}
