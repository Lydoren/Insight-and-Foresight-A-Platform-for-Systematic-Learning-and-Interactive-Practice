import { icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { reportSaveCodingHref, reportSaveFrames, reportSaveReplayHref } from '../tools/report-save-replay.js';
import { bindPlayback, playbackMarkup } from './playback.js';

export const reportSaveDefinition = {
  label:'采集报告的可靠保存', subject:'cs',
  intro:'在同一份采集报告上比较直接覆盖与临时文件替换，逐步核对内容、恢复结果和成功确认。',
};

const methods = [
  { id:'overwrite', title:'覆盖写入', start:3, steps:['起点','截断','写第一段','写剩余','同步文件','返回成功'] },
  { id:'replace', title:'临时文件替换', start:4, steps:['起点','建暂存','写完整','同步文件','重命名','同步目录','返回成功'] },
];
const defaultMethod = methods[1];
const versions = { old:'旧报告', empty:'空文件', partial:'部分新报告', new:'新报告' };
const temporaryNames = { absent:'无暂存文件', empty:'空暂存文件', new:'新报告待同步', synced:'新报告已同步' };

function actions() {
  const href = reportSaveCodingHref({method:defaultMethod.id,stop:defaultMethod.start});
  return '<div class="rs-actions">' + link(href,icon('code')+'用这组步骤写代码' + icon('arrow'),'rs-code')
    + '<button type="button" data-rs-download>' + icon('download') + '下载记录</button></div>'
    + '<p class="rs-download-status" data-rs-download-status role="status"></p>';
}

export function reportSavePage(back, related) {
  return '<article class="page rs-page" data-lab="reportSave">'
    + '<nav class="rs-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/catalogue/systems',icon('flask')+'系统与硬件实验','text-link')
    + '<span aria-hidden="true">›</span><span aria-current="page">报告保存</span>' + back + '</nav>'
    + '<header class="rs-hero"><div class="rs-title"><h1>采集报告的可靠保存</h1>'
    + '<p>分别看见当前文件、重启结果和保存确认。</p></div>'
    + '<picture><source media="(max-width:680px)" srcset="assets/report-save-shiji-mobile.webp">'
    + '<img src="assets/report-save-shiji.webp" width="1280" height="427" alt="" fetchpriority="high"></picture>'
    + '<div class="rs-hero-actions">' + actions() + '</div></header>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

export function reportSaveThumbnail() {
  return '<img class="rs-thumb" src="assets/report-save-shiji-mobile.webp" width="130" height="69" alt="" loading="lazy">';
}

function stage(name, label, glyph) {
  return '<section class="rs-station rs-' + name + '" aria-label="' + label + '"><h3>'
    + icon(glyph) + label + '</h3><div data-rs-' + name + '></div></section>';
}

function reading(name, label) {
  return '<div><dt>' + label + '</dt><dd data-rs-' + name + '></dd></div>';
}

function workbench(id, inline, canSave) {
  return '<div class="rs-workbench" data-rs-workbench>'
    + (inline ? '<div class="rs-inline">' + actions() + '</div>' : '')
    + '<div class="rs-methods" role="group" aria-label="保存方式">' + methods.map(({ id, title }) =>
      '<button type="button" data-rs-method="' + id + '" aria-pressed="false">' + title + '</button>').join('') + '</div>'
    + '<div class="rs-layout"><section class="rs-board" aria-label="报告保存回放" data-rs-step="0">'
    + '<div class="rs-stations">' + stage('visible','正式文件','file') + stage('temporary','暂存文件','layers')
    + stage('recovery','重启后可能','refresh') + '</div>'
    + '<ol class="rs-phases" data-rs-phases aria-label="选择中断点"></ol>'
    + playbackMarkup(id,{extraSettings:'',settingsLabel:'速度与重播'}) + '</section>'
    + '<section class="rs-check" aria-labelledby="' + id + '-check"><h2 id="' + id + '-check">' + icon('notes')
    + '保存核对</h2><dl>' + reading('reading-visible','按正式文件名读取')
    + reading('reading-recovery','本模型重启后可能')
    + reading('ready','可以确认保存') + reading('ack','程序已返回成功') + '</dl>'
    + '<div class="rs-explain"><strong data-rs-heading></strong><p data-rs-outcome role="status"></p></div>'
    + '<a class="text-link" data-rs-replay>' + icon('route') + '本步回放</a></section></div>'
    + '<details class="rs-assumptions"><summary>实验条件与真实系统的区别</summary>'
    + '<p>实验从一份已持久化的旧报告开始。两种写法都只有一名写入者，正式文件名原本存在，'
    + '临时文件与正式文件同目录。模型假设设备遵守同步请求，只枚举图中的教学结果；不计算出现的概率。</p>'
    + '<p>文件同步用于确认文件内容，原子重命名决定运行时按正式文件名读取哪一版。目录同步用于确认名称变动。'
    + '实际结果取决于操作系统、文件系统、设备和错误处理。普通程序退出不会模拟物理断电。</p><p>'
    + link('#/computer-studio/project/sensor',icon('arrow') + '到温室采集项目生成一份实际报告','text-link') + '</p></details>'
    + (canSave ? '<section class="rs-observation"><label for="' + id + '-note">记录你的观察</label>'
      + '<p>用一句话说明首次读到新报告和可以确认保存之间差了哪一步。</p><textarea id="' + id
      + '-note" rows="2" maxlength="800" data-rs-note></textarea>'
      + '<button type="button" data-rs-save>保存实验记录</button><p data-rs-save-status role="status"></p></section>' : '')
    + '</div>';
}

function documentToken(kind, label) {
  return '<span class="rs-sheet" data-rs-version="' + kind + '"><span aria-hidden="true"></span><strong>'
    + label + '</strong></span>';
}

let counter = 0;
export function mountReportSave(host, { session, onSuspend, onSave } = {}) {
  const page = host.closest('.rs-page');
  host.innerHTML = workbench('report-save-' + (++counter), !page, onSave);
  const root = host.firstElementChild;
  const scope = page ?? root;
  const q = selector => root.querySelector(selector);
  const snapshots = new Map(methods.map(item => [item.id,item.start]));
  const restored = session?.parameters?.input;
  let method = methods.find(item => item.id === restored?.method) ?? defaultMethod;
  let frames = reportSaveFrames(method.id);
  let stop = 0;
  let saving = false;
  let disposed = false;
  const buttons = [...root.querySelectorAll('[data-rs-method]')];
  const phases = q('[data-rs-phases]');
  const code = scope.querySelector('.rs-code');
  const download = scope.querySelector('[data-rs-download]');
  const downloadStatus = scope.querySelector('[data-rs-download-status]');
  const note = q('[data-rs-note]');
  if (note) note.value = session?.observation ?? '';

  function arrangePhases() {
    phases.innerHTML = method.steps.map((label,index) =>
      '<li><button type="button" data-rs-phase="' + index + '" aria-label="' + frames[index].label
      + '">' + label + '</button></li>').join('');
    for (const button of buttons) {
      button.setAttribute('aria-pressed',String(button.dataset.rsMethod === method.id));
    }
  }

  function render(step) {
    stop = step;
    snapshots.set(method.id,stop);
    const { input, temporary, result, explanation, label } = frames[stop];
    const { visible, recovered, ready, acknowledged } = result;
    q('[data-rs-step]').dataset.rsStep = String(step);
    q('[data-rs-visible]').innerHTML = documentToken(visible,versions[visible]);
    q('[data-rs-temporary]').innerHTML = documentToken(temporary,temporaryNames[temporary]);
    q('[data-rs-recovery]').innerHTML = recovered.map(version => documentToken(version,versions[version])).join('');
    q('[data-rs-reading-visible]').textContent = versions[visible];
    q('[data-rs-reading-recovery]').textContent = recovered.map(version => versions[version]).join(' / ');
    for (const [key,value] of [['ready',ready],['ack',acknowledged]]) {
      const badge = q('[data-rs-' + key + ']');
      badge.textContent = value ? '是' : '尚未';
      badge.dataset.rsConfirmed = String(value);
    }
    q('[data-rs-heading]').textContent = label;
    q('[data-rs-outcome]').textContent = explanation;
    for (const button of phases.querySelectorAll('button')) {
      const index = Number(button.dataset.rsPhase);
      button.toggleAttribute('data-rs-done',index < step);
      if (index === step) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    code.href = reportSaveCodingHref(input);
    q('[data-rs-replay]').href = reportSaveReplayHref(input);
  }

  arrangePhases();
  const playback = bindPlayback(root,{
    getMax:()=>frames.length - 1, onFrame:render, interval:1070,
    initialStep:restored?.stop ?? method.start,
  });
  playback.speed(session?.speed);
  q('[data-playback-speed]').value = String(playback.state().speed);
  async function handleClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const nextMethod = methods.find(item => item.id === button.dataset.rsMethod);
    if (nextMethod && nextMethod !== method) {
      method = nextMethod;
      frames = reportSaveFrames(method.id);
      arrangePhases();
      downloadStatus.textContent = '';
      playback.seek(snapshots.get(method.id));
    } else if (button.dataset.rsPhase !== undefined) {
      playback.seek(Number(button.dataset.rsPhase));
    } else if (button === download) {
      playback.pause();
      const payload = { format:'shiji-report-save',version:1,current:frames[stop],timeline:frames };
      const saved = downloadText('采集报告保存回放.json',JSON.stringify(payload,null,2)+'\n','application/json');
      downloadStatus.textContent = saved ? '已下载当前中断点与这套方案的完整步骤。' : '当前浏览器无法下载记录。';
    } else if (button.hasAttribute('data-rs-save') && !saving) {
      playback.pause();
      saving = true;
      button.disabled = true;
      const {input,result} = frames[stop];
      const status = q('[data-rs-save-status]');
      try {
        const saved = await onSave({type:'reportSave',parameters:{input},result:{...result,observation:note.value.trim()}});
        if (!disposed) status.textContent = saved===false ? '保存失败，请下载记录。' : '已保存中断点、结果和观察。';
      } catch {
        if (!disposed) status.textContent = '保存失败，请稍后重试。';
      } finally {
        saving = false;
        if (!disposed) button.disabled = false;
      }
    }
  }
  scope.addEventListener('click',handleClick);
  return () => {
    if (disposed) return;
    disposed = true;
    onSuspend?.({parameters:{input:frames[stop].input},step:stop,speed:playback.state().speed,observation:note?.value ?? ''});
    playback.dispose();
    scope.removeEventListener('click',handleClick);
    root.remove();
  };
}
