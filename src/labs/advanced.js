import { icon } from '../components/ui.js';
import { cacheAddressWorkbench } from './cache-address-workbench.js';
import { inquiryMiniSVG } from './inquiry-visuals.js';
import {labScene} from './scenes.js';
import { inquiryDefinitions } from './inquiry-config.js';
import { expansionDefinitions } from './expansion.js';
import { advancedDefinitions, defaultParameters } from './advanced-config.js';
import { advancedModels } from './advanced-models.js';
import { advancedVisual, labEscape as esc, labNumber as num } from './advanced-visuals.js';
import { bindPlayback, playbackMarkup } from './playback.js';
import { downloadText } from '../core/download.js';
import { modelFeedback } from './learning-path-feedback.js';
import { hasTrajectoryComparison, compareLabConditions, labComparisonVisual, comparisonTable, comparisonCSVRows } from './comparison.js';
import { displayLabMetric as metricValue, labMetricUnit as metricUnit, makePacket, packetText } from './reproduction.js';
import { reductionCodingHref, serviceQueueCodingHref, utf8CodingHref } from '../tools/coding-lab-bridge.js';
import { reductionFrameStatus } from './expansion-cs.js';
import { rasterCodingHref } from '../tools/raster-coding-bridge.js';
import { cacheCodingHref } from '../tools/cache-coding-bridge.js';
import { bindLogicGateWorkspace, logicGateWorkspace } from './logic-gate-ui.js';

export function experimentReadingsCSV(id, parameters, result, baseline) {
  const config = advancedDefinitions[id];
  const entries = [['状态','项目','值','单位']];
  function addSnapshot(label, step, conditions, readings) {
    entries.push([label,'实验',config.label,''],[label,'进度',step,'步']);
    for (const [key,title,,,,,unit] of config.fields) {
      entries.push([label,title,conditions[key],unit]);
    }
    if (config.select) {
      const [key,title,options] = config.select;
      entries.push([label,title,options.find(([value])=>value===conditions[key])?.[1],'']);
    }
    for (const [key,title,unit=''] of config.metrics) {
      entries.push([label,title,metricValue(id,key,unit,readings[key]),metricUnit(key,unit)]);
    }
  }
  addSnapshot('当前',result.step,parameters,result);
  if (baseline) addSnapshot('对照',baseline.parameters.step,baseline.parameters,baseline.metrics);
  if (baseline) entries.push(...comparisonCSVRows(compareLabConditions(id,parameters,baseline.parameters,result.step)));
  const cell = value => '"' + String(value ?? '').replaceAll('"','""') + '"';
  return '\uFEFF' + entries.map(row=>row.map(cell).join(',')).join('\r\n') + '\r\n';
}
const colors={math:'#59705a',cs:'#416b9a',physics:'#9b683c',data:'#27848a'};

function rasterCodePanel(id) {
 return '<section class="raster-code-panel" aria-labelledby="'+id+'-code-title">'
   +'<span class="raster-code-shiji" aria-hidden="true"></span>'
   +'<div class="raster-code-copy"><h3 id="'+id+'-code-title">像素覆盖核对</h3><p data-raster-code-progress></p></div>'
   +'<a class="raster-code-entry" data-raster-code-entry>'+icon('code')+'用当前网格写代码</a></section>';
}

export function mountAdvanced(host,type,{onSave,session,onSuspend}={}){
 const config=advancedDefinitions[type];if(!config)throw new RangeError('未知实验');
 const isExpansion = Object.hasOwn(expansionDefinitions, type);
 const hasInstrument = config.instrument;
 const isReduction = type === 'parallelReduction';
 const isRaster = type === 'triangleRaster';
 const isLogic = type === 'gates';
 const insideWorkspace = Boolean(host.closest?.('[data-experiment-workspace]'));
 const showCacheWorkbench = type === 'cacheAddress' && insideWorkspace;
 const scrollableChart = (hasInstrument || isReduction) && !showCacheWorkbench;
 const presets = (config.presets || []).map(([label], index) => '<button type="button" class="text-link" data-advanced-preset="' + index + '">' + esc(label) + '</button>').join('');
 const p=Object.assign(defaultParameters(config), session?.parameters);
 let result=advancedModels[type](p,0),comparison=null,disposed=false,busy=false,baseline=session?.baseline ?? null;const id='advanced-'+type;
 const fields=config.fields.map(([key,label,min,max,step,v,unit])=>`<label class="lab-field" for="${id}-${key}"><span>${esc(label)}<output data-advanced-output="${key}">${v} ${unit}</output></span><input id="${id}-${key}" data-advanced-param="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"><small>${min} ${unit}<span>${max} ${unit}</span></small></label>`).join('');
 const select=config.select?`<label class="lab-field" for="${id}-select"><span>${config.select[1]}</span><select id="${id}-select" data-advanced-select="${config.select[0]}">${config.select[2].map(([v,label])=>`<option value="${esc(v)}" ${v===config.select[3]?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`:'';
 const rasterPanelMarkup = isRaster ? rasterCodePanel(id) : '';
 const recordMarkup = `<section class="advanced-record"><label for="${id}-note">${insideWorkspace ? '我的预测与观察' : '实验记录'}</label><textarea id="${id}-note" maxlength="1200" placeholder="记录你的预测、参数改变、观察结果与解释…"></textarea><div><button type="button" data-advanced-action="save" class="primary">保存实验记录</button><span role="status" class="advanced-save-status"></span></div></section>`;
 host.innerHTML=`<section class="lab-advanced${isExpansion ? ' lab-expansion' : ''}${hasInstrument ? ' lab-instrument' : ''}${isReduction ? ' lab-parallel-reduction' : ''}${isLogic ? ' logic-gate-lab' : ''} subject-${config.subject}" style="--lab-accent:${colors[config.subject]}">${rasterPanelMarkup}${isLogic ? logicGateWorkspace(id) : `<div class="advanced-workspace"><div class="advanced-main"><div class="advanced-visual"${scrollableChart ? ' tabindex="0" role="region" aria-label="实验图，可在窄屏横向滚动"' : ''}></div>${scrollableChart ? '<p class="lab-chart-scroll-hint">左右滑动查看全图</p>' : ''}${isReduction ? '<p class="reduction-visual-summary" aria-hidden="true"></p>' : ''}${showCacheWorkbench ? playbackMarkup(id) : ''}</div><aside class="lab-controls"><div class="advanced-control-heading"><h3>实验参数</h3><button type="button" data-advanced-action="reset" class="text-link">重置</button></div>${fields}${select}${presets ? '<div class="lab-presets" role="group" aria-label="快速对照条件">' + presets + '</div>' : ''}${config.controlReadout ? '<div class="lab-control-readout"></div>' : ''}</aside></div>${showCacheWorkbench ? '' : playbackMarkup(id)}`}${hasInstrument ? '' : '<div class="advanced-formula">' + esc(config.formula) + '</div>'}<div class="advanced-metrics" aria-live="off"></div><div class="advanced-model-feedback"></div>${insideWorkspace ? `<section class="exp-evidence exp-evidence-advanced" aria-labelledby="exp-evidence-start"><h2 id="exp-evidence-start" tabindex="-1">${icon('flask')}预测与核对</h2><p>先写下预测并固定读数，再改变条件。对照结果后，把观察和解释补进记录。</p>${recordMarkup}` : ''}<div class="advanced-baseline-tools"><button type="button" data-advanced-action="baseline" class="button secondary">固定当前读数作对照</button><button type="button" data-advanced-action="seek-baseline" class="text-link" hidden>回到对照步</button><button type="button" data-advanced-action="restore-baseline" class="text-link" hidden>恢复对照条件</button><button type="button" data-advanced-action="clear-baseline" class="text-link" hidden>清除对照</button><button type="button" data-advanced-action="export" class="button secondary">导出读数 CSV</button><button type="button" data-advanced-action="reproduce-export" class="button secondary">导出实验文件</button><span class="advanced-baseline-status" role="status"></span></div>${insideWorkspace ? '</section>' : ''}<div class="advanced-bottom"><section class="advanced-observe"><h3>观察与解释</h3><p>${esc(config.guide)}</p><details><summary>模型条件与计算说明</summary>${hasInstrument ? '<p class="advanced-formula">' + esc(config.formula) + '</p>' : ''}<p>${esc(config.assumption)}</p></details></section>${insideWorkspace ? '' : recordMarkup}</div></section>`;
 const root=host.firstElementChild,q=s=>root.querySelector(s);
 const logic = isLogic ? bindLogicGateWorkspace(root, {
   seek: step => playback.seek(step),
   setGate: gate => { p.gate = gate; playback.seek(result.step); },
   refresh: () => update(result.step),
 }) : null;
 const rasterPanel = isRaster ? q('.raster-code-panel') : null;
 const rasterCodeLink = isRaster ? q('[data-raster-code-entry]') : null;
 const rasterProgress = isRaster ? q('[data-raster-code-progress]') : null;
 const utf8CodeLink = type === 'textBytes' ? host.ownerDocument.createElement('a') : null;
 if (utf8CodeLink) {
   utf8CodeLink.className = 'button secondary';
   utf8CodeLink.dataset.utf8CodingEntry = '';
   utf8CodeLink.textContent = '用当前文字做代码题';
   q('.lab-controls').append(utf8CodeLink);
 }
 const reductionCodeLink = isReduction ? host.ownerDocument.createElement('a') : null;
 if (reductionCodeLink) {
   reductionCodeLink.className = 'button secondary';
   reductionCodeLink.dataset.reductionCodingEntry = '';
   reductionCodeLink.textContent = '用当前归约设置做代码题';
   q('.lab-controls').append(reductionCodeLink);
 }
 const queueCodeLink = type === 'queueFeedback' ? host.ownerDocument.createElement('a') : null;
 if (queueCodeLink) {
   queueCodeLink.className = 'button secondary';
   queueCodeLink.dataset.queueCodingEntry = '';
   queueCodeLink.textContent = '用已完成轮次练习排队';
   q('.lab-controls').append(queueCodeLink);
 }
 const cacheCodeLink = type === 'cacheAddress' ? host.ownerDocument.createElement('a') : null;
 if (cacheCodeLink) {
   cacheCodeLink.className = 'button secondary';
   cacheCodeLink.dataset.cacheCodingEntry = '';
   cacheCodeLink.textContent = '用这组地址做代码题';
   q('.lab-controls').append(cacheCodeLink);
 }
 const displayedValue = (key, unit, value) => metricValue(type,key,unit,value);
 const updateMetrics = () => {
   q('.advanced-metrics').innerHTML = config.metrics.map(([key,label,unit='']) => {
     const current = displayedValue(key, unit, result[key]);
     const reference = displayedValue(key, unit, baseline?.metrics[key]);
     const delta = Number.isFinite(current) && Number.isFinite(reference) ? current - reference : null;
     const differenceUnit = metricUnit(key, unit) === '%' ? ' 个百分点' : (unit ? ' ' + unit : '');
     const comparison = baseline ? '<span class="advanced-baseline-value">' + (hasTrajectoryComparison(type)?'固定第 '+baseline.parameters.step+' 步 ':'对照 ') + (Number.isFinite(reference) ? num(reference) + ' ' + esc(metricUnit(key, unit)) : '—')
       + (delta !== null ? ' · 变化 ' + (delta > 0 ? '+' : '') + num(delta) + esc(differenceUnit) : '') + '</span>' : '';
     return '<div><span>' + esc(label) + '</span><strong>' + num(current)
       + '<small>' + esc(metricUnit(key, unit)) + '</small></strong>' + comparison + '</div>';
   }).join('');
 };
 const update = step => {
   result = advancedModels[type](p, step);
   if (utf8CodeLink) utf8CodeLink.href = utf8CodingHref(p.sample);
   if (reductionCodeLink) reductionCodeLink.href = reductionCodingHref(p);
   if (queueCodeLink) queueCodeLink.href = serviceQueueCodingHref(p, result.step);
   if (cacheCodeLink) {
     const href = cacheCodingHref({ linePower: result.offsetBits, workload: p.workload }, result.step);
     if (href) cacheCodeLink.href = href;
     else cacheCodeLink.removeAttribute('href');
   }
   if (rasterPanel) {
     rasterCodeLink.href = rasterCodingHref(p, result.step);
     rasterProgress.textContent = '已扫描 '+result.step+' / '+result.totalSteps+' 行';
     rasterPanel.setAttribute('data-raster-complete', String(result.step===result.totalSteps));
   }
   comparison=compareLabConditions(type,p,baseline?.parameters,result.step);
   if (logic) logic.render(result, baseline);
   else q('.advanced-visual').innerHTML = labComparisonVisual(comparison) ?? (showCacheWorkbench ? cacheAddressWorkbench(result) : labScene(type,p,result) ?? advancedVisual(type,p,result));
   if (isReduction) q('.reduction-visual-summary').textContent = '第 ' + result.step + ' / ' + result.totalSteps + ' 轮 · ' + reductionFrameStatus(result);
   if (config.controlReadout) q('.lab-control-readout').innerHTML = config.controlReadout(result);
   updateMetrics();
   const feedback = q('.advanced-model-feedback');
   const checksOpen = feedback.querySelector?.('.lab-numerical-checks')?.open;
   const tableOpen = feedback.querySelector?.('.lab-comparison-table')?.open;
   feedback.innerHTML = modelFeedback(result)+comparisonTable(comparison);
   if (checksOpen) feedback.querySelector?.('.lab-numerical-checks')?.setAttribute('open', '');
   if (tableOpen) feedback.querySelector?.('.lab-comparison-table')?.setAttribute('open', '');
 };
 const playback=bindPlayback(root,{getMax:()=>result.totalSteps,onFrame:update,interval:config.frameInterval ?? (type==='heatDiffusion'||type==='bandDispersion'?75:['complex','series','leastSquares','lever','collision','conduction','refraction','abtest','pca','roc','forecast','spring','trig','waves','induction','buoyancy','vector','projection','taylor','rc','resonance','bayes','selection'].includes(type)?55:400)});
 if(hasTrajectoryComparison(type))q('[data-advanced-action="baseline"]').textContent='固定条件并开启轨迹对照';
 const fieldRange = ([key,,min,max]) => config.fieldBounds?.[key]?.(p) || [min,max];
 const sync = () => {
   for (const field of config.fields) {
     const [key,,,,,,unit] = field;
     const [min,max] = fieldRange(field);
     p[key] = Math.max(min, Math.min(max, p[key]));
     const parameter = q(`[data-advanced-param="${key}"]`);
     if (config.fieldBounds?.[key]) {
       parameter.min = min;
       parameter.max = max;
     }
     parameter.value = p[key];
     q(`[data-advanced-output="${key}"]`).textContent = num(p[key]) + ' ' + unit;
   }
   if (config.select && !logic) q('[data-advanced-select]').value = p[config.select[0]];
   playback.reset();
 };
 if (session) {
   sync();
   playback.seek(session.step);
   playback.speed(session.speed ?? 1);
   q('[data-playback-speed]').value = playback.state().speed;
   q('textarea').value = session.observation ?? '';
   if (baseline) {
     for (const action of ['clear-baseline','seek-baseline','restore-baseline']) q('[data-advanced-action="'+action+'"]').hidden = false;
     q('.advanced-baseline-status').textContent = '已固定第 ' + baseline.parameters.step + ' 步读数';
   }
 }
 const input = event => {
   const key = event.target.dataset.advancedParam;
   if (!Object.hasOwn(p, key) || !config.fields.some(field => field[0] === key)) return;
   const value = Number(event.target.value);
   if (!Number.isFinite(value)) return;
   p[key] = value;
   sync();
 };
 const change=e=>{if(e.target.dataset.advancedSelect&&config.select){p[config.select[0]]=e.target.value;playback.reset();}};
 const click = async event => {
   const preset = event.target.closest('[data-advanced-preset]')?.dataset.advancedPreset;
   if (preset !== undefined) {
     const conditions = config.presets?.[Number(preset)]?.[1];
     if (!conditions) return;
     Object.assign(p, conditions);
     sync();
     return;
   }
   const action = event.target.closest('[data-advanced-action]')?.dataset.advancedAction;
   if (action === 'reproduce-export') {
     playback.pause();
     const status = q('.advanced-baseline-status');
     try {
       const packet = makePacket(type, p, result.step);
       const saved = downloadText(type + '-实验条件.json', packetText(packet), 'application/json');
       status.textContent = saved
         ? '已导出第 0 步和第 ' + packet.samples[1].step + ' 步，可在实验复现中打开。'
         : '无法下载实验文件，请检查浏览器设置。';
     } catch (error) {
       status.textContent = error.message;
     }
     return;
   }
   if (action === 'export') {
     playback.pause();
     const saved = downloadText(type + '-readings.csv', experimentReadingsCSV(type,p,result,baseline), 'text/csv;charset=utf-8');
     q('.advanced-baseline-status').textContent = saved ? '已导出当前读数' + (baseline ? '与对照' : '') : '无法下载读数，请检查浏览器设置';
     return;
   }
   if (action === 'restore-baseline' && baseline) {
     const { step, ...conditions } = baseline.parameters;
     Object.assign(p, conditions);
     sync();
     playback.seek(step);
     q('.advanced-baseline-status').textContent = '已恢复对照参数与第 ' + result.step + ' 步';
     return;
   }
   if (action === 'seek-baseline' && baseline) {
     playback.seek(baseline.parameters.step);
     const atEnd = result.step < baseline.parameters.step;
     q('.advanced-baseline-status').textContent = atEnd
       ? '当前条件只到第 ' + result.step + ' 步。对照为第 ' + baseline.parameters.step + ' 步。'
       : '已回到对照的第 ' + result.step + ' 步';
     return;
   }
   if (action === 'baseline' || action === 'clear-baseline') {
     playback.pause();
     baseline = action === 'baseline'
       ? { parameters: { ...p, step: result.step }, metrics: Object.fromEntries(config.metrics.map(([key]) => [key, result[key]])) }
       : null;
     q('[data-advanced-action="clear-baseline"]').hidden = !baseline;
     q('[data-advanced-action="seek-baseline"]').hidden = !baseline;
     q('[data-advanced-action="restore-baseline"]').hidden = !baseline;
     q('.advanced-baseline-status').textContent = baseline ? '已固定第 ' + result.step + ' 步读数' : '';
     update(result.step);
     return;
   }
   if (action === 'reset') {
     logic?.clearPrediction();
     Object.assign(p, defaultParameters(config));
     sync();
   }
   if (action !== 'save' || busy) return;
   if (typeof onSave !== 'function') {
     q('.advanced-save-status').textContent = '当前页面未连接保存。';
     return;
   }
   playback.pause();
   busy = true;
   q('[data-advanced-action="save"]').disabled = true;
   const record = JSON.parse(JSON.stringify({
     type,
     parameters: { ...p, step: result.step },
     result: { ...result, observation: q('textarea').value.trim(), ...(baseline ? { baseline } : {}), ...(comparison?{comparison:{step:comparison.step,changes:comparison.changes,rows:comparison.rows}}:{}) },
   }));
   try {
     const ok = await onSave(record);
     if (!disposed) q('.advanced-save-status').textContent = ok === false ? '保存失败，请导出记录备份。' : '已保存参数、当前状态与观察。';
   } catch {
     if (!disposed) q('.advanced-save-status').textContent = '保存失败，请稍后重试。';
   } finally {
     busy = false;
     if (!disposed) q('[data-advanced-action="save"]').disabled = false;
   }
 };
 root.addEventListener('input',input);root.addEventListener('change',change);root.addEventListener('click',click);
 const viewport = root.querySelector('.bench-scene') ? globalThis.matchMedia?.('(max-width: 760px)') : null;
 const relayout = () => update(result.step);
 viewport?.addEventListener?.('change', relayout);
 return()=>{
   if(disposed)return;
   disposed=true;
   viewport?.removeEventListener?.('change', relayout);
   onSuspend?.({parameters:{...p},step:result.step,speed:playback.state().speed,baseline,observation:q('textarea').value});
   playback.dispose();
   logic?.dispose();
   root.removeEventListener('input',input);root.removeEventListener('change',change);root.removeEventListener('click',click);root.remove();
 };
}
export function advancedMiniSVG(type){
 if (Object.hasOwn(expansionDefinitions, type)) {
   const parameters = defaultParameters(expansionDefinitions[type]);
   const model = advancedModels[type];
   return advancedVisual(type, parameters, model(parameters, model(parameters, 0).totalSteps));
 }
 if(['complex','series','leastSquares','linearProgram','linkedList','heap','instruction','paging','lever','collision','conduction','refraction','abtest','pca','roc','forecast'].includes(type)){const p=defaultParameters(advancedDefinitions[type]);return labScene(type,p,advancedModels[type](p,0));}
 if(Object.hasOwn(inquiryDefinitions,type))return inquiryMiniSVG(type);
 const c=advancedDefinitions[type];if(!c)return '';
 const shapes={
 bisection:'<path d="M25 75Q75 25 130 18M45 25V85M110 25V85M77 40V85"/><circle cx="77" cy="48" r="5"/>',
 trig:'<circle cx="38" cy="51" r="23"/><path d="M38 51L52 33M62 51Q78 5 94 51T126 51"/>',
 euler:'<path d="M22 25L48 45L74 59L100 70L132 75M22 25Q70 79 132 86"/>',
 bernoulli:'<path d="M20 80H140M20 38L37 70L54 42L70 58L86 45L103 53L120 48L140 51"/><path d="M20 51H140" stroke-dasharray="4 4"/>',
 gates:'<path d="M45 24H62Q91 24 91 51Q91 78 62 78H45ZM15 35H45M15 67H45M91 51H132"/><circle cx="138" cy="51" r="6"/>',
 dfs:'<path d="M35 25L80 50L125 25M80 50L80 85M80 50L135 85"/><circle cx="35" cy="25" r="8"/><circle cx="80" cy="50" r="8"/><circle cx="125" cy="25" r="8"/><circle cx="80" cy="85" r="8"/>',
 retry:'<path d="M25 15V95M135 15V95M25 28L135 38M135 49L25 59M25 70L95 80M95 74L105 86M105 74L95 86"/>',
 lru:'<rect x="20" y="30" width="34" height="47" rx="5"/><rect x="64" y="30" width="34" height="47" rx="5"/><rect x="108" y="30" width="34" height="47" rx="5"/><path d="M125 22Q80 2 38 22M38 22L45 10"/>',
 waves:'<path d="M15 45Q31 12 47 45T79 45T111 45T143 45M15 64Q31 88 47 64T79 64T111 64T143 64"/>',
 spring:'<path d="M20 20V85M20 50H30L37 30L47 70L57 30L67 70L77 30L87 70L97 50H110M15 88H145"/><rect x="110" y="31" width="30" height="40" rx="6"/>',
 buoyancy:'<path d="M25 15V92H140V15M25 55H140"/><rect x="59" y="30" width="44" height="47" rx="5"/><path d="M81 30V10M75 16L81 10L87 16"/>',
 induction:'<ellipse cx="80" cy="50" rx="28" ry="35"/><path d="M15 28H145M15 72H145M80 50L125 15M125 15L114 17"/>',
 kmeans:'<circle cx="35" cy="31" r="5"/><circle cx="48" cy="48" r="5"/><circle cx="27" cy="58" r="5"/><circle cx="109" cy="35" r="5"/><circle cx="127" cy="56" r="5"/><circle cx="99" cy="63" r="5"/><path d="M30 43H48M39 34V52M105 49H123M114 40V58"/>',
 bootstrap:'<path d="M35 25H125V88H35ZM55 40H65M78 40H88M101 40H111M55 60H65M78 60H88M101 60H111M48 17Q80 0 117 17"/>',
 split:'<path d="M20 85H145M20 15V85M90 15V90"/><circle cx="35" cy="70" r="5"/><circle cx="55" cy="58" r="5"/><circle cx="75" cy="53" r="5"/><circle cx="106" cy="30" r="5"/><circle cx="130" cy="20" r="5"/>',
 confounding:'<path d="M20 85H145M30 85V45H50V85M58 85V25H78V85M95 85V30H113V85M122 85V50H140V85"/>'};
 return '<svg viewBox="0 0 160 112" aria-hidden="true" style="color:'+colors[c.subject]+'"><rect x="7" y="7" width="146" height="94" rx="14" fill="currentColor" opacity=".05"/><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+shapes[type]+'</g></svg>';
}
