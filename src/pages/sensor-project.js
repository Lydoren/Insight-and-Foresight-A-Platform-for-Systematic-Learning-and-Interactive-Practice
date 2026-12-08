import { projectIndex } from '../components/studio-project-index.js';
import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/storage.js';
import { decodeSensorLogCase, sensorLogCodingHref } from '../tools/coding-lab-bridge.js';
import { mountSensorDashboard, sensorDashboardMarkup } from '../tools/sensor-dashboard.js';
import * as model from '../tools/sensor-log.js';

const projectGuide = '<div class="sn-guide"><h3>从开发板采集</h3>'
  + '<p>Uno Rev3 示例以 115200 波特率输出 A0 的 ADC 原始码。关闭串口时间戳前缀，开始记录后重启板子，再把从表头开始的输出保存为 CSV。'
  + '核对时设置起始 0 ms、周期 20 ms、120 个槽和 ADC 上限 1023，再填写实测参考点。</p>'
  + '<div class="sn-actions"><a href="assets/sensor-capture/sensor-capture.ino" download="sensor-capture.ino">下载 Uno Rev3 采集源码</a>'
  + '<a href="https://docs.arduino.cc/tutorials/uno-rev3/AnalogReadSerial" rel="noreferrer">查看官方 A0 接线示例</a></div></div>';

export function sensorProjectPage(token) {
  const links = '<nav class="sn-project-links" aria-label="项目位置">'
    + link('#/computer-studio/project','‹ 项目开发')
    + link('#/learn/cs-embedded/cs-embedded-greenhouse-logger-case','查看配套课程 '+icon('book'))
    + link('#/computer/path/hardware','硬件与嵌入式路线 '+icon('arrow')) + '</nav>';
  const art = '<picture class="sn-hero-art"><source media="(max-width: 760px)" srcset="assets/sensor-review-shiji-mobile.jpg" '
    + 'width="567" height="171"><img src="assets/sensor-review-shiji.jpg" alt="拾迹用探针和示波器核对采集板的读数" '
    + 'width="668" height="184" fetchpriority="high"></picture>';
  return '<div class="page sensor-project" data-computer-studio="project" data-studio-track="sensor"'
    + (token ? ' data-sensor-token="'+esc(token)+'"' : '') + '><div class="sn-location">' + links + projectIndex('sensor') + '</div>'
    + sensorDashboardMarkup({art,related:projectGuide,online:true}) + '</div>';
}

async function fetchSource(name,signal) {
  const response=await fetch(new URL(name,import.meta.url),{signal});
  if (!response.ok) throw new Error('无法读取实作源码。');
  return response.text();
}

async function saveSensorProject(input,signal) {
  const [settings,interfaceSource,style]=await Promise.all([
    fetchSource('../tools/sensor-log.js',signal),
    fetchSource('../tools/sensor-dashboard.js',signal),
    fetchSource('../styles/sensor-project.css',signal),
  ]);
  if (signal.aborted) return false;
  const seed = JSON.stringify(input,null,2).replace(/</gu,'\\u003c');
  const code = [settings,interfaceSource].join('\n').replace(/<\/script/giu,'<\\/script');
  const css = style.replace(/<\/style/giu,'<\\/style');
  const html = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>传感器记录实作 · 拾迹计算实验室</title>
<style>${css}</style>
<main class="sensor-project sn-offline">${sensorDashboardMarkup()}</main>
<script type="module">
// 模型和交互界面与线上项目使用同一份源码。
${code}
// 下载时的记录和参数。修改这里以后可用下方自检复查模型。
const savedSensorInput = ${seed};
function saveLocalSensorFile(name, contents, mime) {
  const url = URL.createObjectURL(new Blob([contents], {type:mime}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
  return true;
}
mountSensorDashboard(document.querySelector('.sn-offline'), {
  model: {sensorDefaultConfig,sensorExampleCsv,sensorExampleReview,parseSensorCsv,auditSensorLog,sensorAuditCsv,
    verifySensorPoint,compareSensorTolerance,sensorReplayJson,parseSensorReplay},
  initialInput: savedSensorInput,
  download: saveLocalSensorFile,
});
</script>
</html>
`;
  return downloadText('shiji-sensor-log.html',html,'text/html;charset=utf-8');
}

export function mountSensorProject(root) {
  const token = root.dataset.sensorToken;
  const initialInput = token ? decodeSensorLogCase(token) : null;
  return mountSensorDashboard(root,{
    model, initialInput,
    initialMessage:token && !initialInput ? '这条记录链接无法还原，已载入教学样例。' : '',
    download:downloadText, projectDownload:saveSensorProject, makeCodeLink:sensorLogCodingHref,
  });
}
