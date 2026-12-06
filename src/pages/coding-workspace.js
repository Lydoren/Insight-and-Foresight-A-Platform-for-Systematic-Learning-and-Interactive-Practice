import { esc, icon, link } from '../components/ui.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { exerciseSticker, showExerciseSticker } from '../components/exercise-sticker.js';
import { bindCodePaint } from '../components/code-paint.js';
import { codingExercises } from '../content/coding-exercises.js';
import { runLearnerCode } from '../tools/code-runner.js';
import { bindCodingEditorTyping } from '../tools/coding-editor-typing.js';
import { downloadNativeCodingExercise } from '../tools/native-coding-download.js';
import { hasBrowserCompiler, runNativeBrowserSuite } from '../tools/native-browser-runner.js';
import { nativeCaseFormat } from '../../assets/native-coding/native-case.mjs';
import { graphBfsExerciseId, graphCodingCase, graphTraversalExerciseId } from '../tools/graph-coding-bridge.js';
import { rasterCodingCase, rasterCoverageExerciseId } from '../tools/raster-coding-bridge.js';
import { affineCodingCase, affineExerciseId } from '../tools/affine-transform.js';
import { cacheCodingCase, cacheTraceExerciseId } from '../tools/cache-coding-bridge.js';
import { pagingCodingCase, pagingExerciseId } from '../tools/paging-coding-bridge.js';
import { schedulingCodingCase, schedulingExerciseId } from '../tools/scheduling-coding-bridge.js';
import { logicGateCodingCase, logicGateExerciseId } from '../tools/logic-gate-bridge.js';
import { intervalCodingCase, intervalExerciseId } from '../tools/interval-merge.js';
import { groupAuditCodingCase, groupAuditExerciseId } from '../tools/grouped-validation-audit.js';
import { pcaCodingCase, pcaExerciseId } from '../tools/pca-reconstruction.js';
import { reportSaveCodingCase, reportSaveExerciseId } from '../tools/report-save-replay.js';
import { dependencyOrderCodingCase, dependencyOrderExerciseId } from '../tools/dependency-order.js';
import { pipelinePracticeCodingCase, pipelinePracticeExerciseId } from '../tools/pipeline-practice.js';
import { eliminationCodingCase, eliminationExerciseId } from '../tools/elimination-workbench.js';
import {
  cableEchoCodingCase, cableEchoExerciseId,
  compilerCodingCase, compilerExerciseId,
  depthBufferCodingCase, depthBufferExerciseId,
  diffuseLightingCodingCase, diffuseLightingExerciseId,
  dnsCacheCodingCase, dnsCacheExerciseId,
  gitMergeCodingCase, gitMergeExerciseId,
  hashIndexCodingCase, hashIndexExerciseId,
  kmeansCodingCase, kmeansExerciseId, kmeansReferenceHref,
  knapsackCodingCase, knapsackExerciseId,
  pathCodingCase, pathExerciseId,
  priorityQueueCodingCase, priorityQueueExerciseId,
  projectionCodingCase, projectionExerciseId, readLabCodingCase, searchCodingReplay,
  reductionCodingCase, reductionExerciseId,
  replicaReadCodingCase, replicaReadExerciseId,
  searchBenchmarkCodingCase, searchBenchmarkExerciseId,
  sensorLogCodingCase, sensorLogExerciseId,
  serviceQueueCodingCase, serviceQueueExerciseId,
  stableSortCodingCase, stableSortExerciseId,
  filteredStudyMinutesExerciseId, studyMinutesCodingCase, studyMinutesExerciseId, studyMinutesReferenceHref,
  thresholdCodingCase, thresholdExerciseId,
  utf8CodingCase, utf8CodingReplay, utf8ExerciseId,
} from '../tools/coding-lab-bridge.js';
import {
  codingLanguages, customInputLimitFor, markCodingComplete, readCodeDraft, readCodingCompletion,
  readCodingLanguage, readCustomCodeInput, sameResult, sourceLimit, writeCodeDraft, writeCodingLanguage,
} from '../tools/coding-workspace.js';

const levels = [
  ['foundation','编程入门','code'], ['algorithms','算法与数据结构','graph'],
  ['systems','系统与工程','systems'], ['research','科研与数据','research'],
];
const tabs = [['prompt','题目'],['examples','示例'],['hints','提示']];
const destinations = [['lesson','回到课程'],['graph','查看知识点'],['lab','看可视化实验'],['project','接着做项目']];
const labInputLabels = {
  [cableEchoExerciseId]:'本次电缆读数',
  'first-sensor-reading':'当前查找数据',
  [utf8ExerciseId]:'当前文字',
  [projectionExerciseId]:'本次实验顶点',
  [rasterCoverageExerciseId]:'本次像素网格',
  [affineExerciseId]:'本次仿射变换',
  [stableSortExerciseId]:'本次排序工单',
  [pathExerciseId]:'本次校园路线',
  [graphBfsExerciseId]:'本次无权图',
  [graphTraversalExerciseId]:'本次无权图',
  [knapsackExerciseId]:'本次限重清单',
  [priorityQueueExerciseId]:'本次任务序列',
  [serviceQueueExerciseId]:'本次排队事件',
  [hashIndexExerciseId]:'本次索引操作',
  [reductionExerciseId]:'当前归约设置',
  [searchBenchmarkExerciseId]:'本次实测配对',
  [thresholdExerciseId]:'本次阈值样本',
  [gitMergeExerciseId]:'本次分支快照',
  [dnsCacheExerciseId]:'本次 DNS 事件',
  [replicaReadExerciseId]:'本次副本读取日志',
  [depthBufferExerciseId]:'本次片元序列',
  [diffuseLightingExerciseId]:'本次光照输入',
  [sensorLogExerciseId]:'本次传感器日志',
  [studyMinutesExerciseId]:'本次学习记录',
  [filteredStudyMinutesExerciseId]:'本次学习记录',
  [kmeansExerciseId]:'本次传感器坐标',
  [cacheTraceExerciseId]:'本次缓存访问',
  [pagingExerciseId]:'本次虚拟页访问',
  [schedulingExerciseId]:'本次调度记录',
  [logicGateExerciseId]:'本次电路的八组输入',
  [intervalExerciseId]:'本次设备预约记录',
  [groupAuditExerciseId]:'本次划分记录',
  [pcaExerciseId]:'本次传感器读数',
  [reportSaveExerciseId]:'本次保存方案与中断点',
  [eliminationExerciseId]:'本次增广矩阵与舍入规则',
  [compilerExerciseId]:'本次编译指令',
  'snapshot-visible-value':'本次事务快照',
};
const exerciseHref = exercise => '#/code/'+exercise.id;
const labReplay = {
  'first-sensor-reading': { href: searchCodingReplay, label: '看同组输入的参考轨迹' },
  [utf8ExerciseId]: { href: utf8CodingReplay, label: '回实验逐步核对同组文字' },
  [studyMinutesExerciseId]: { href: input => studyMinutesReferenceHref(studyMinutesExerciseId,input), label:'查看这组的参考流程' },
  [filteredStudyMinutesExerciseId]: { href: input => studyMinutesReferenceHref(filteredStudyMinutesExerciseId,input), label:'查看这组的参考流程' },
  [kmeansExerciseId]: { href: kmeansReferenceHref, label: '回实验核对同组质心' },
};
const linkLabCases = {
  [cableEchoExerciseId]: cableEchoCodingCase,
  [compilerExerciseId]: compilerCodingCase,
  [utf8ExerciseId]: utf8CodingCase,
  [projectionExerciseId]: projectionCodingCase,
  [rasterCoverageExerciseId]: rasterCodingCase,
  [affineExerciseId]: affineCodingCase,
  [cacheTraceExerciseId]: cacheCodingCase,
  [pagingExerciseId]: pagingCodingCase,
  [schedulingExerciseId]: token => token === undefined ? readLabCodingCase(schedulingExerciseId) : schedulingCodingCase(token),
  [logicGateExerciseId]: logicGateCodingCase,
  [intervalExerciseId]: intervalCodingCase,
  [groupAuditExerciseId]: groupAuditCodingCase,
  [pcaExerciseId]: pcaCodingCase,
  [reportSaveExerciseId]: reportSaveCodingCase,
  [dependencyOrderExerciseId]: dependencyOrderCodingCase,
  [pipelinePracticeExerciseId]: pipelinePracticeCodingCase,
  [eliminationExerciseId]: eliminationCodingCase,
  [stableSortExerciseId]: stableSortCodingCase,
  [pathExerciseId]: pathCodingCase,
  [graphBfsExerciseId]: token => graphCodingCase(graphBfsExerciseId, token),
  [graphTraversalExerciseId]: token => graphCodingCase(graphTraversalExerciseId, token),
  [knapsackExerciseId]: knapsackCodingCase,
  [priorityQueueExerciseId]: priorityQueueCodingCase,
  [serviceQueueExerciseId]: serviceQueueCodingCase,
  [hashIndexExerciseId]: hashIndexCodingCase,
  [reductionExerciseId]: reductionCodingCase,
  [searchBenchmarkExerciseId]: searchBenchmarkCodingCase,
  [thresholdExerciseId]: thresholdCodingCase,
  [gitMergeExerciseId]: gitMergeCodingCase,
  [dnsCacheExerciseId]: dnsCacheCodingCase,
  [replicaReadExerciseId]: replicaReadCodingCase,
  [depthBufferExerciseId]: depthBufferCodingCase,
  [diffuseLightingExerciseId]: diffuseLightingCodingCase,
  [sensorLogExerciseId]: sensorLogCodingCase,
  [studyMinutesExerciseId]: token => studyMinutesCodingCase(studyMinutesExerciseId,token),
  [filteredStudyMinutesExerciseId]: token => studyMinutesCodingCase(filteredStudyMinutesExerciseId,token),
  [kmeansExerciseId]: kmeansCodingCase,
};
const pretty = value => JSON.stringify(value,null,2);
function resultValue(value) {
  const compact=JSON.stringify(value);
  return compact.length<=76?compact:pretty(value);
}
const optionText = item => item.title + (readCodingCompletion(item.id).length ? ' · 曾通过测试' : '');
const casePassed = ({item,response}) => response.ok && (item.custom || sameResult(response.value,item.expected));
const nativeTools = {
  java: 'JDK 17 或更新版本',
  c: '支持 C17 的 GCC、Clang 或 MSVC',
  cpp: '支持 C++17 的 GCC、Clang 或 MSVC',
};
const hasNativePackage = language => Object.hasOwn(nativeTools,language);
const compilerLoad = { java:'约 8 MB', c:'约 25 MB', cpp:'约 28 MB' };
const readyStatus = language => hasBrowserCompiler(language)
  ? '等待运行 · 首次加载 '+compilerLoad[language] : '等待运行';

function workbenchArt(hasNative) {
  if (hasNative) return '<picture class="cw-hero-picture cw-native-art">'
    + '<source media="(max-width: 680px)" srcset="assets/native-coding-shiji-mobile.webp" width="536" height="290">'
    + '<img class="cw-hero-scene" src="assets/native-coding-shiji.webp" width="807" height="210" alt="" fetchpriority="high"></picture>';
  return '<picture class="cw-hero-picture"><source media="(max-width: 680px)" srcset="assets/coding-console-shiji-mobile.webp" width="610" height="239">'
    + '<img class="cw-hero-scene" src="assets/coding-console-observatory.webp" alt="" width="1680" height="560" fetchpriority="high"></picture>'
    + exerciseSticker('inspect-console','cw-hero-mascot');
}

function nativeGuide(exercise,language,labCase) {
  return '<details class="cw-native-guide" data-code-native-only><summary>本机编译说明</summary><div class="cw-native-guide-body">'
    + '<ol class="cw-compile-steps"><li>下载</li><li>编译</li><li>核对</li></ol>'
    + '<div class="cw-native-command"><h3>在解压目录运行</h3><div class="cw-native-command-row">'
    + '<pre><code data-code-native-command>node judge.mjs</code></pre><button type="button" data-code-copy-command'
    + ' aria-label="复制本机运行命令">'+icon('file')+'复制</button></div>'
    + '<p>需要 Node.js 20 或更新版本，以及 <strong data-code-native-tools>'+esc(nativeTools[language] ?? '')+'</strong>。</p></div>'
    + '<div class="cw-native-checklist"><h3>题库用例</h3><p>练习包带上当前代码和 '+exercise.cases.length+' 条测试。'
    + (labCase?'从编辑器下载还会带上当前实验的输入与预期值。':'') + '运行后逐条核对预期值与实际值。</p>'
    + '<details><summary>查看用例</summary><ol>'+exercise.cases.map(item=>'<li>'+esc(item.label)+'</li>').join('')
    + '</ol></details></div></div></details>';
}

function labCaseFor(exercise, sampleId) {
  const fromLink=linkLabCases[exercise.id];
  const record=fromLink ? fromLink(sampleId) : readLabCodingCase(exercise.id);
  return record && {...record,label:labInputLabels[exercise.id],lab:true};
}

function graphPracticeLink(id, sampleId) {
  if (![graphBfsExerciseId,graphTraversalExerciseId].includes(id)) return '';
  const first = id===graphBfsExerciseId;
  const next = first?graphTraversalExerciseId:graphBfsExerciseId;
  const href = '#/code/'+next+(graphCodingCase(id,sampleId)?'/trace/'+sampleId:'');
  return link(esc(href),(first?'接着对照深度优先':'先练广度优先')+' '+icon('arrow'));
}

function brief(exercise,tab) {
  if (tab==='examples') return exercise.cases.filter(item=>item.example).map(item=>
    '<section><h3>'+esc(item.label)+'</h3><h4>示例输入</h4><pre>'+esc(pretty(item.input))+'</pre><h4>预期输出</h4><pre>'
    +esc(pretty(item.expected))+'</pre></section>').join('');
  if (tab==='hints') return '<h3>解题提示</h3><ol>'+exercise.hints.map(hint=>'<li>'+esc(hint)+'</li>').join('')
    +'</ol><h3>伪代码思路</h3><ol>'+exercise.pseudocode.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol>'
    +(nativeCaseFormat(exercise.id)==='json'?jsonReference:'');
  return '<p>'+esc(exercise.task)+'</p><dl><dt>输入格式</dt><dd>'+esc(exercise.input)
    +'</dd><dt>输出格式</dt><dd>'+esc(exercise.output)+'</dd></dl>'
    +'<h3>数据范围</h3><ul>'+exercise.constraints.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>';
}

const jsonReference = '<h3>Java、C 与 C++ 的 JSON 接口</h3>'
  +'<p>起始代码已经读取题目字段。按题目要求返回数组、对象或数值，平台会逐项核对。</p>'
  +'<details><summary>Java 接口</summary><pre>'+esc([
    'list.at(i), list.size()', 'value.asLong(), value.asDouble(), value.asString()',
    'value.asBoolean(), value.isNull()',
    'Json.array().add(Json.text("A"))', 'Json.object().put("count", Json.number(1))',
    'Json.bool(true), Json.nil()',
  ].join('\n'))+'</pre></details>'
  +'<details><summary>C 和 C++ 接口</summary><pre>'+esc([
    'json_at(list, i), json_size(list)', 'json_integer(value), json_real(value)', 'json_string(value)',
    'json_boolean_value(value), json_is_null(value)',
    'Json *list = json_array();', 'json_add(list, json_text("A"));',
    'Json *result = json_object();', 'json_set(result, "count", json_number(1));',
    'json_boolean(1), json_null()',
  ].join('\n'))+'</pre><p>读取的值由接口管理。成功加入数组或对象的值由容器管理，返回新建的结果即可。</p></details>';

function resultFields(item,result,replay) {
  const inputLabel = item.custom ? '自定义输入' : item.lab ? '实验输入' : item.example ? '示例输入' : '测试输入';
  const line = result?.kind === 'compile'
    ? /\b(?:Learner\.java|learner\.c(?:pp)?):(\d+)(?::\d+)?:/u.exec(result.error)?.[1] : null;
  return (item.note?'<p>'+esc(item.note)+'</p>':'')
    +'<dl class="cw-result-fields"><div><dt>'+inputLabel+'</dt><dd><pre>'+esc(resultValue(item.input))
    +'</pre></dd></div>'+(!item.custom?'<div><dt>预期输出</dt><dd><pre>'+esc(resultValue(item.expected))+'</pre></dd></div>':'')
    +'<div><dt>实际输出</dt><dd><pre>'+esc(result
      ? result.ok ? resultValue(result.value) : result.error || '程序没有返回结果'
      : '运行后查看结果')+'</pre></dd></div></dl>'
    +(line?'<button type="button" class="cw-diagnostic-jump" data-code-diagnostic-line="'+line+'">定位第 '+line+' 行</button>':'')
    +(result?.log?.length?'<h3>运行日志</h3><pre>'+esc(result.log.join('\n'))+'</pre>':'')
    +(replay?'<nav class="cw-course-links" aria-label="返回实验核对结果">'
      +link(replay.href,esc(replay.label)+' '+icon('arrow'))+'</nav>':'');
}

export function codingWorkspacePage(id, showTrace = false, sampleId, { catalogueHref } = {}) {
  const catalogue = typeof catalogueHref === 'string' && /^#\/code\/catalogue(?:[/?]|$)/u.test(catalogueHref)
    ? catalogueHref : '#/code/catalogue';
  const exercise = id ? codingExercises.find(item=>item.id===id) : codingExercises[0];
  if (!exercise) return '<section class="page cw-page"><h1>找不到这道代码题</h1>'
    +link(catalogue,'返回题目目录','button primary')+'</section>';
  const language = readCodingLanguage(exercise);
  const languages = Object.entries(codingLanguages).filter(([key])=>Object.hasOwn(exercise.starters,key));
  const hasNative = languages.some(([key])=>hasNativePackage(key));
  const native = hasNativePackage(language);
  const source = readCodeDraft(exercise.id,language) ?? exercise.starters[language];
  const sample = exercise.cases.find(item=>item.example);
  const labCase = showTrace ? labCaseFor(exercise, sampleId) : null;
  const customLimit = customInputLimitFor(exercise.id);
  const customInput = (labCase ?? sample).input;
  const formattedInput = pretty(customInput);
  const initialInput = formattedInput.length <= customLimit ? formattedInput : JSON.stringify(customInput);
  const neighbouring = codingExercises.filter(item=>item.level===exercise.level);
  const compact = globalThis.matchMedia?.('(max-width: 680px)').matches;
  const paths = levels.map(([key,title,image])=>{
    const first = codingExercises.find(item=>item.level===key);
    if(!first)return '';
    const destination = key===exercise.level ? exercise : first;
    return '<a href="'+exerciseHref(destination)+'"'+(key===exercise.level?' aria-current="location"':'')+'>'
      +illustratedIcon(image)+'<span>'+esc(title)+'</span>'+icon('arrow')+'</a>';
  }).join('');
  return '<article class="page cw-page" data-coding-workspace="'+esc(exercise.id)+'"'
    +(hasNative?' data-code-native-task':'')+(native?' data-code-compiled':'')
    +(labCase?' data-coding-trace':'')
    +(labCase&&linkLabCases[exercise.id]&&sampleId!==undefined?' data-coding-sample="'+esc(sampleId)+'"':'')+'>'
    +'<header class="cw-hero"><div class="cw-hero-copy"><div class="cw-hero-text"><h1>代码工作台</h1><p>'
    +(hasNative?'在同一道题里练习不同语言。':'用 JavaScript 或 Python 解决真实任务。')+'</p></div>'
    +'<nav class="cw-hero-nav" aria-label="代码工作台导航"><a class="cw-return" data-coding-catalogue-return href="'+esc(catalogue)+'">'
    +'<span aria-hidden="true">‹</span> 返回题目目录</a>'+link('#/practice/cs','章节练习','cw-return')+'</nav></div>'
    +workbenchArt(hasNative)+'</header>'
    +'<nav class="cw-paths" aria-label="代码任务方向">'+paths+'</nav>'
    +'<div class="cw-workspace"><section class="cw-task" aria-labelledby="cw-task-title">'
    +'<h2 id="cw-task-title" class="cw-panel-title">'+illustratedIcon('practice')+'任务与输入</h2><h3 class="cw-problem">'+esc(exercise.title)+'</h3>'
    +'<label class="cw-task-picker" for="cw-task-select"><span class="cw-picker-full">本组任务</span>'
    +'<span class="cw-picker-compact" aria-hidden="true">换题 ﹀</span><select id="cw-task-select" aria-label="本组任务，换一道题">'
    +neighbouring.map(item=>'<option value="'+esc(item.id)+'"'+(item===exercise?' selected':'')+'>'+esc(optionText(item))+'</option>').join('')
    +'</select></label><p class="cw-task-summary">'+esc(exercise.summary)+'</p>'
    +'<details class="cw-task-details"'+(compact?'':' open')+'><summary>题目说明与提示</summary><div class="cw-task-reference">'
    +'<div class="cw-tabs" role="group" aria-label="查看题目资料">'
    +tabs.map(([key,title])=>'<button type="button" data-code-tab="'+key+'" aria-pressed="'+(key==='prompt')+'">'+title+'</button>').join('')
    +'</div><div class="cw-brief" data-code-brief>'+brief(exercise,'prompt')+'</div>'
    +'<nav class="cw-course-links" aria-label="相关学习">'+destinations.map(([key,title])=>exercise.links[key]
      ?link(esc(exercise.links[key]),title+' '+icon('arrow')):'').join('')
    +graphPracticeLink(exercise.id,sampleId)+'</nav></div></details></section>'
    +'<section class="cw-editor" aria-labelledby="cw-editor-title"><header><h2 id="cw-editor-title">'+icon('code')+'代码编辑器</h2>'
    +'<div class="cw-languages" role="group" aria-label="编程语言">'+languages.map(([key,title])=>
      '<button type="button" data-code-language="'+key+'" aria-pressed="'+(key===language)+'">'+title+'</button>').join('')
    +'</div></header><div class="cw-actions" role="group" aria-label="运行代码">'
    +'<button type="button" class="cw-run" data-code-run="example">'+icon('play')+'运行示例</button>'
    +'<button type="button" class="cw-check" data-code-run="all">'+icon('flask')+'运行全部测试</button>'
    +(hasNative?'<button type="button" data-code-download-native="suite" data-code-native-only>'+icon('download')+'下载练习包</button>':'')
    +(labCase?'<button type="button" data-code-run="lab">运行'+esc(labCase.label)+'</button>':'')
    +'<button type="button" data-code-stop aria-label="停止运行" disabled><span class="cw-stop-full">停止运行</span>'
    +'<span class="cw-stop-compact" aria-hidden="true">停止</span></button></div>'
    +'<div class="cw-inline-result"><p data-code-inline-feedback data-code-phase="idle" role="status" aria-atomic="true">'+readyStatus(language)+'</p>'
    +'<button type="button" data-code-output aria-controls="cw-results">看结果 <span aria-hidden="true">↓</span></button></div>'
    +'<div class="cw-editor-body"><pre aria-hidden="true" data-code-lines></pre>'
    +'<div class="cw-code-surface"><div class="cw-code-paint" aria-hidden="true" data-code-paint>'
    +'<pre data-code-print></pre></div>'
    +'<textarea id="cw-source" aria-label="代码编辑器" data-code-source maxlength="'+sourceLimit+'" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off">\n'
    +esc(source)+'</textarea></div></div><footer class="cw-editor-footer"><p class="cw-draft" data-code-draft>草稿按题目和语言分别保存。</p>'
    +'<div class="cw-edit-tools" role="group" aria-label="编辑操作"><button type="button" data-code-indent>缩进</button>'
    +'<button type="button" data-code-outdent>取消缩进</button><button type="button" data-code-reset>恢复起始代码</button>'
    +'<button type="button" data-code-undo hidden>撤销恢复</button></div></footer></section>'
    +'<section class="cw-results" id="cw-results" aria-labelledby="cw-results-title"><header class="cw-results-head"><h2 id="cw-results-title" class="cw-panel-title" tabindex="-1">'+illustratedIcon('lab')
    +'运行结果</h2>'
    +'<button type="button" data-code-return-editor>返回编辑器 <span aria-hidden="true">↑</span></button></header>'
    +'<div class="cw-run-status">'+exerciseSticker('think','exercise-sticker-reactive')
    +'<p data-code-status>等待运行</p></div><div class="cw-case-list" data-code-cases role="group" aria-label="查看测试结果"></div>'
    +'<div class="cw-result-body" data-code-result>'+resultFields(labCase ?? sample, undefined, labCase?.replay)+'</div>'
    +'<details class="cw-custom-panel"><summary>试一组自定义输入</summary>'
    +'<label for="cw-custom-input">输入 JSON</label><textarea id="cw-custom-input" data-code-custom-input aria-describedby="cw-custom-error"'
    +' maxlength="'+customLimit+'" spellcheck="false" autocapitalize="off" autocomplete="off" rows="5">'+esc(initialInput)+'</textarea>'
    +'<p id="cw-custom-error" role="alert" data-code-custom-error hidden></p>'
    +'<div class="cw-custom-actions"><button type="button" data-code-run="custom">运行自定义输入</button>'
    +'<button type="button" data-code-stop-custom disabled>停止运行</button>'
    +(hasNative?'<button type="button" data-code-download-native="custom" data-code-native-only>随练习包下载此输入</button>':'')
    +'</div></details>'+(hasNative?nativeGuide(exercise,language,labCase):'')+'</section></div></article>';
}

export function mountCodingWorkspace(root) {
  const exercise = codingExercises.find(item=>item.id===root.dataset.codingWorkspace);
  if (!exercise) return ()=>{};
  const live = new AbortController();
  const options = {signal:live.signal};
  const source = root.querySelector('[data-code-source]');
  const drawEditor=bindCodePaint({
    source,
    gutter:root.querySelector('[data-code-lines]'),
    paint:root.querySelector('[data-code-paint]'),
    print:root.querySelector('[data-code-print]'),
    signal:live.signal,
  });
  const status = root.querySelector('[data-code-status]');
  const inlineStatus = root.querySelector('[data-code-inline-feedback]');
  const outputHeading = root.querySelector('#cw-results-title');
  const owner = root.ownerDocument;
  const viewport = owner.defaultView;
  const sticker = root.querySelector('.cw-run-status [data-exercise-pose]');
  const draft = root.querySelector('[data-code-draft]');
  const cases = root.querySelector('[data-code-cases]');
  const result = root.querySelector('[data-code-result]');
  const undoButton = root.querySelector('[data-code-undo]');
  const resetButton = root.querySelector('[data-code-reset]');
  const indentButton = root.querySelector('[data-code-indent]');
  const outdentButton = root.querySelector('[data-code-outdent]');
  const stopButton = root.querySelector('[data-code-stop]');
  const customStop = root.querySelector('[data-code-stop-custom]');
  const customInput = root.querySelector('[data-code-custom-input]');
  const customError = root.querySelector('[data-code-custom-error]');
  const runButtons = [...root.querySelectorAll('[data-code-run]')];
  const downloadButtons = [...root.querySelectorAll('[data-code-download-native]')];
  const toolRequirements = root.querySelector('[data-code-native-tools]');
  const sample = exercise.cases.find(item=>item.example);
  const labCase = root.hasAttribute('data-coding-trace') ? labCaseFor(exercise,root.dataset.codingSample) : null;
  let language = readCodingLanguage(exercise);
  let pending = null;
  let downloading = false;
  let completed = [];
  let displayedCase = labCase ?? sample;
  let displayedMode = null;
  let activeCase = 0;
  let previousSource = null;
  let editorLocation = null;

  bindCodingEditorTyping(source,{language:()=>language,indentButton,outdentButton,signal:live.signal});

  if (inlineStatus) {
    inlineStatus.setAttribute('role','status');
    inlineStatus.setAttribute('aria-atomic','true');
    status.removeAttribute('role');
    status.removeAttribute('aria-live');
  }

  const save = () => {
    draft.textContent=writeCodeDraft(exercise.id,language,source.value)
      ? '草稿已保存在此浏览器。' : '当前浏览器未保存草稿。本次打开期间保留。';
  };

  function drawResults() {
    const listed=completed[0]?.item.custom?[]:completed;
    cases.innerHTML=listed.map(({item,response},index)=>
      '<button type="button" data-code-case="'+index+'" aria-pressed="'+(index===activeCase)+'">'
      +esc(item.label)+' · '+(casePassed({item,response})?'通过':'待修正')+'</button>').join('');
    const selected = completed[activeCase];
    const item=selected?.item ?? displayedCase;
    const linkBack=selected && !item.custom ? labReplay[exercise.id] : null;
    const replayHref=linkBack?.href(item.input);
    const replay=item.replay ?? (replayHref?{href:replayHref,label:linkBack.label}:null);
    result.innerHTML=resultFields(item,selected?.response,replay);
  }

  function setBlocked(button,blocked) {
    button.disabled=blocked && owner.activeElement!==button;
    if(blocked)button.setAttribute('aria-disabled','true');
    else button.removeAttribute('aria-disabled');
  }

  function setRunning(running,mode) {
    for (const button of [...runButtons,...downloadButtons]) setBlocked(button,running || downloading);
    setBlocked(stopButton,!running);
    setBlocked(customStop,!running||mode!=='custom');
    source.readOnly=running;
    customInput.readOnly=running;
    for (const button of [indentButton,outdentButton,resetButton,undoButton]) button.disabled=running;
  }

  function report(message, pose, phase, summary=message) {
    if(status.textContent!==message)status.textContent=message;
    if(inlineStatus){
      inlineStatus.dataset.codePhase=phase;
      if(inlineStatus.textContent!==summary)inlineStatus.textContent=summary;
    }
    showExerciseSticker(sticker,pose);
  }

  function stop() {
    const job=pending;
    pending=null;
    job?.controller.abort();
    setRunning(false);
    return job;
  }

  function resetResults(mode=null,item=labCase??sample) {
    completed=[];
    activeCase=0;
    displayedMode=mode;
    displayedCase=item;
    drawResults();
  }

  function changed(message, pose='think') {
    stop();
    resetResults();
    report(message,pose,'stale','代码已改，请重新运行');
    drawEditor(language);
  }

  function customCase(parsed) {
    return {custom:true,label:'自定义输入',input:parsed.error?customInput.value:parsed.input};
  }

  function clearCustomError() {
    customError.hidden=true;
    customError.textContent='';
    customInput.removeAttribute('aria-invalid');
  }

  function showCustomError(message) {
    customError.hidden=false;
    customError.textContent=message;
    customInput.setAttribute('aria-invalid','true');
    customInput.focus();
  }

  function updateExecutionMode() {
    const native = hasNativePackage(language);
    root.toggleAttribute('data-code-compiled',native);
    if (toolRequirements) toolRequirements.textContent = native ? nativeTools[language] : '';
  }

  async function downloadNative(mode) {
    if (!hasNativePackage(language) || downloading || pending) return;
    if (!source.value.trim()) {
      report('请先编写代码。','think','idle');
      source.focus();
      return;
    }
    const custom = mode === 'custom';
    const parsed = custom ? readCustomCodeInput(customInput.value,exercise.id) : null;
    clearCustomError();
    if (parsed?.error) {
      showCustomError(parsed.error);
      report('自定义输入有误。','retry','error');
      return;
    }
    const program = source.value;
    const exportLanguage = language;
    const extraCase = parsed ? {label:'自定义输入',input:parsed.input} : labCase;
    const customText = custom ? customInput.value : null;
    const isCurrent = () => !live.signal.aborted && language === exportLanguage && source.value === program
      && (!custom || customInput.value === customText);
    downloading=true;
    for (const button of [...downloadButtons,...runButtons]) setBlocked(button,true);
    report('正在准备练习包…','think','running');
    try {
      await downloadNativeCodingExercise({exercise,language:exportLanguage,source:program,extraCase},{signal:live.signal});
      if (isCurrent()) report('练习包已生成。解压后运行 node judge.mjs。','inspect-console','downloaded','练习包已生成');
    } catch (error) {
      if (isCurrent()) {
        if (custom) showCustomError(error instanceof Error ? error.message : '无法准备本机练习包。');
        report(error instanceof Error ? error.message : '无法准备本机练习包。','retry','error');
      }
    } finally {
      downloading=false;
      for (const button of [...downloadButtons,...runButtons]) setBlocked(button,Boolean(pending));
    }
  }

  async function copyNativeCommand() {
    const code = root.querySelector('[data-code-native-command]');
    try {
      await viewport.navigator.clipboard.writeText(code.textContent);
      if (!live.signal.aborted && hasNativePackage(language) && !pending) report('已复制本机运行命令。','think','idle');
    } catch {
      if (live.signal.aborted || !hasNativePackage(language) || pending) return;
      const selection = viewport.getSelection();
      if (!selection) return;
      const range = owner.createRange();
      range.selectNodeContents(code);
      selection.removeAllRanges();
      selection.addRange(range);
      report('已选中命令，可以复制。','think','idle');
    }
  }

  function compactOutput(value) {
    const simple=value===null || ['number','boolean','string'].includes(typeof value);
    const text=simple ? JSON.stringify(value) : '';
    return text && text.length<=20 ? text : '';
  }

  function captureEditor() {
    return {
      language,value:source.value,start:source.selectionStart,end:source.selectionEnd,direction:source.selectionDirection,
      editorX:source.scrollLeft,editorY:source.scrollTop,pageX:viewport.scrollX,pageY:viewport.scrollY,
    };
  }

  function visibleEditor() {
    const box=source.getBoundingClientRect();
    const header=owner.querySelector('#header');
    const top=Math.max(0,header?.getBoundingClientRect().bottom ?? 0,viewport.visualViewport?.offsetTop ?? 0);
    const bottom=Math.min(viewport.innerHeight,(viewport.visualViewport?.height ?? viewport.innerHeight)+(viewport.visualViewport?.offsetTop ?? 0));
    return Math.min(box.bottom,bottom)-Math.max(box.top,top)>=Math.min(48,box.height);
  }

  function showResults() {
    if(visibleEditor() || !editorLocation)editorLocation=captureEditor();
    outputHeading.scrollIntoView({block:'start',behavior:'instant'});
    outputHeading.focus({preventScroll:true});
  }

  function returnToEditor() {
    const saved=editorLocation?.language===language && editorLocation.value===source.value ? editorLocation : captureEditor();
    source.focus({preventScroll:true});
    source.setSelectionRange(saved.start,saved.end,saved.direction);
    viewport.scrollTo({left:saved.pageX,top:saved.pageY,behavior:'instant'});
    if(!visibleEditor())source.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    source.scrollLeft=saved.editorX;
    source.scrollTop=saved.editorY;
    drawEditor(language);
  }

  function locateDiagnostic(line) {
    const lines = source.value.split('\n');
    if (!Number.isSafeInteger(line) || line < 1 || line > lines.length) return;
    const start = lines.slice(0,line-1).reduce((offset,text)=>offset+text.length+1,0);
    source.scrollIntoView({block:'nearest',behavior:'instant'});
    source.focus({preventScroll:true});
    source.setSelectionRange(start,start+lines[line-1].length);
    drawEditor(language);
  }

  async function run(mode) {
    const all=mode==='all';
    const lab=mode==='lab';
    const custom=mode==='custom';
    if(lab&&!labCase)return;
    if (pending || downloading || !source.value.trim()) {
      if (!pending && !downloading)report('请先编写题目要求的函数。','think','idle','请先写代码');
      return;
    }
    const parsed=custom ? readCustomCodeInput(customInput.value,exercise.id) : null;
    if(parsed?.error) {
      resetResults('custom',customCase(parsed));
      showCustomError(parsed.error);
      report('请修正自定义输入后再运行。','retry','error','自定义输入有误');
      return;
    }
    if(custom)clearCustomError();
    const selected=all?exercise.cases:[custom?customCase(parsed):lab?labCase:sample];
    const job={
      controller:new AbortController(),mode,total:selected.length,program:source.value,language,
      customText:custom?customInput.value:null,
    };
    pending=job;
    resetResults(mode,selected[0]);
    setRunning(true,mode);
    try{
      if (hasBrowserCompiler(job.language)) {
        const outcomes = await runNativeBrowserSuite({
          exercise:exercise.id, language:job.language, source:job.program, inputs:selected.map(item=>item.input),
        },{
          signal:job.controller.signal,
          onStage:stage=>{
            if (pending!==job) return;
            const caption = stage.phase==='load' ? '加载编译器 · '+stage.loaded+' / '+stage.total
              : stage.phase==='compile' ? '正在编译 '+codingLanguages[job.language] : '运行用例 · '+(stage.index+1)+' / '+stage.total;
            report(caption,'try','running');
          },
          onCase:(response,index)=>{
            if (pending!==job) return;
            completed.push({item:selected[index],response});
            drawResults();
          },
        });
        if (pending!==job || job.controller.signal.aborted) return;
        completed=outcomes.map((response,index)=>({item:selected[index],response}));
        drawResults();
        if (custom && outcomes[0]?.kind==='input') showCustomError(outcomes[0].error);
      } else {
        for (const [index,item] of selected.entries()) {
          const progress=(index+1)+' / '+selected.length;
          report('正在运行第 '+progress+' 项','retest','running','运行中 · '+progress);
          const signal=job.controller.signal;
          const response=await runLearnerCode({language:job.language,source:job.program,input:item.input},{signal});
          if(pending!==job || signal.aborted)return;
          if(source.value!==job.program || language!==job.language){
            changed('代码已修改，可以重新运行。','read-code');
            return;
          }
          if(custom && customInput.value!==job.customText){
            customChanged();
            return;
          }
          completed.push({item,response});
          drawResults();
          if(response.kind==='timeout' || response.kind==='unavailable')break;
        }
      }
      const passed=completed.filter(casePassed).length;
      const firstFailure=completed.findIndex(entry=>!casePassed(entry));
      if(firstFailure>=0){activeCase=firstFailure;drawResults();}
      const success=passed===selected.length;
      if(all&&success) {
        markCodingComplete(exercise.id,job.language);
        root.querySelector('#cw-task-select').selectedOptions[0].textContent=optionText(exercise);
      }
      const message=custom ? (success?'自定义输入运行完成。':'自定义输入运行出错。')
        : lab ? (success?'实验记录与预期结果一致。':'实验记录结果待核对。')
        : passed+' / '+selected.length+' 项通过'+(completed.length<selected.length?'，其余测试未运行。':'。');
      const failure=completed[firstFailure]?.response;
      const cause=failure?.kind==='timeout' ? '运行超时' : failure?.kind==='unavailable' ? '运行环境未启动'
        : failure?.kind==='compile' ? '编译出错' : failure?.kind==='input' ? '输入有误'
        : failure && !failure.ok ? '运行出错' : null;
      const output=success&&!all ? compactOutput(completed[0].response.value) : '';
      const suffix=output?' · 输出 '+output:'';
      const summary=custom ? (success?'自定义输入运行完成'+suffix:cause??'自定义输入运行出错')
        : lab ? (success?'实验结果一致'+suffix:cause??'实验结果待核对')
        : !all ? (success?'示例通过'+suffix:cause??'示例结果待核对')
        : passed+' / '+selected.length+' 项通过'+(cause?' · '+cause:'');
      const phase=success?'passed':failure?.ok?'failed':'error';
      report(message,success ? custom?'inspect-console':all?'celebrate':'match' : 'retry',phase,summary);
    }catch{
      if(pending===job)report('运行未完成。请检查代码或稍后重试。','retry','error','运行未完成');
    }finally{
      if(pending===job){
        pending=null;
        setRunning(false);
      }
    }
  }

  function customChanged() {
    clearCustomError();
    if (downloading) report('输入已改，可下载新版练习包。','think','stale');
    if(displayedMode!=='custom')return;
    stop();
    resetResults('custom',customCase(readCustomCodeInput(customInput.value,exercise.id)));
    report('自定义输入已修改，可以重新运行。','read-code','stale','输入已改，请重新运行');
  }

  root.addEventListener('click',event=>{
    const tab=event.target.closest('[data-code-tab]');
    if(tab){
      for(const control of root.querySelectorAll('[data-code-tab]'))control.setAttribute('aria-pressed',String(control===tab));
      root.querySelector('[data-code-brief]').innerHTML=brief(exercise,tab.dataset.codeTab);
      return;
    }
    const switchTo=event.target.closest('[data-code-language]')?.dataset.codeLanguage;
    if(switchTo && switchTo!==language && Object.hasOwn(exercise.starters,switchTo)){
      stop();
      language=switchTo;
      writeCodingLanguage(language);
      previousSource=null;
      undoButton.hidden=true;
      source.value=readCodeDraft(exercise.id,language)??exercise.starters[language];
      for(const button of root.querySelectorAll('[data-code-language]'))button.setAttribute('aria-pressed',String(button.dataset.codeLanguage===language));
      clearCustomError();
      updateExecutionMode();
      resetResults();
      report('已切换到 '+codingLanguages[language]+'。','think','idle',readyStatus(language));
      drawEditor(language);
      return;
    }
    const selected=event.target.closest('[data-code-case]');
    if(selected){
      activeCase=Number(selected.dataset.codeCase);
      drawResults();
      cases.querySelector('[data-code-case="'+activeCase+'"]')?.focus({preventScroll:true});
      return;
    }
    const nativeMode=event.target.closest('[data-code-download-native]')?.dataset.codeDownloadNative;
    if(nativeMode){void downloadNative(nativeMode);return;}
    if(event.target.closest('[data-code-copy-command]')){void copyNativeCommand();return;}
    const runMode=event.target.closest('[data-code-run]')?.dataset.codeRun;
    if(runMode){void run(runMode);return;}
    if(event.target.closest('[data-code-stop],[data-code-stop-custom]')){
      const stopped=stop();
      if(stopped){
        const summary=completed.length ? '已停止 · 完成 '+completed.length+' / '+stopped.total+' 项' : '运行已停止';
        report('运行已停止。','think','stopped',summary);
      }
      return;
    }
    if(event.target.closest('[data-code-output]')){
      showResults();
      return;
    }
    if(event.target.closest('[data-code-return-editor]')){
      returnToEditor();
      return;
    }
    const locate = event.target.closest('[data-code-diagnostic-line]');
    if (locate) {
      locateDiagnostic(Number(locate.dataset.codeDiagnosticLine));
      return;
    }
    if(event.target.closest('[data-code-reset]')){
      previousSource=source.value;
      source.value=exercise.starters[language];
      undoButton.hidden=false;
      changed('已恢复起始代码。');
      save();
      return;
    }
    if(event.target.closest('[data-code-undo]')&&previousSource!==null){
      source.value=previousSource;
      previousSource=null;
      undoButton.hidden=true;
      changed('已恢复之前的草稿。');
      save();
      source.focus();
    }
  },options);
  root.querySelector('#cw-task-select').addEventListener('change',event=>{
    location.hash='#/code/'+event.target.value;
  },options);
  source.addEventListener('focusout',()=>{editorLocation=captureEditor();},options);
  source.addEventListener('input',()=>{
    previousSource=null;
    undoButton.hidden=true;
    changed('代码已修改，可以重新运行。','read-code');
    save();
  },options);
  customInput.addEventListener('input',customChanged,options);
  source.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&!event.isComposing){
      event.preventDefault();
      void run(event.shiftKey?'all':'example');
    }
  },options);
  report(readyStatus(language),'think','idle');
  drawEditor(language);
  return ()=>{stop();live.abort();};
}
