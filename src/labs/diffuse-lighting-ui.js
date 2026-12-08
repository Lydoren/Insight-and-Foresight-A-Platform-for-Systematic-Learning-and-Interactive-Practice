import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { diffuseLightingCodingHref } from '../tools/coding-lab-bridge.js';
import {
  diffuseLightingPlan, diffuseLightingPresets, diffuseResult, encodeDiffuseLightingConfig,
} from '../tools/diffuse-lighting.js';
import { diffuseStarter } from '../tools/diffuse-starter.js';
import { createPlayback } from './playback.js';
import { cameraCoordinates, orbitCamera, screenProjection } from './spatial-projection.js';

const chapter = '#/learn/cs-graphics/cs-graphics-diffuse-lighting';
const directory = '#/computer-visual/catalogue/spatial';
const exercise = '#/code/diffuse-lighting';
const materials = { slate: '青蓝', white: '白色', amber: '琥珀' };
const format = number => Number(number.toFixed(3)).toString();
const drawingNumber = number => Number(number.toFixed(2));
const rgb = channels => 'rgb(' + channels.join(',') + ')';

export const diffuseLightingDefinition = {
  label: '三维光照实验台',
  subject: 'cs',
  intro: '转动平面和光源，用向量点积解释二维像素的颜色。',
};

const codingLink = () => '<a data-dl-code href="' + exercise + '">' + icon('code') + '写代码核对</a>';
const downloadButton = label => '<button type="button" data-dl-export>' + icon('download') + label + '</button>';

export function diffuseLightingPage(back, related) {
  return '<div class="page dl-page" data-lab="diffuseLighting"><header class="dl-hero"><div class="dl-hero-copy">'
    + '<nav aria-label="实验位置">' + link(directory, '‹ 二维／三维空间', 'text-link') + back + '</nav>'
    + '<h1>三维光照实验台</h1><p>旋转平面和光源，观察角度如何改变亮度。</p>'
    + '<div class="dl-actions">' + codingLink() + downloadButton('下载实作源码') + '</div></div>'
    + '<img src="assets/diffuse-lighting-shiji.webp" width="450" height="304" decoding="async" alt="拾迹调节台灯，照亮一块青蓝色平面"></header>'
    + '<section aria-label="光照实验"><div id="simulation-host"></div></section>' + related + '</div>';
}

export function diffuseLightingThumbnail() {
  return '<img class="dl-thumbnail" src="assets/diffuse-lighting-shiji.webp" width="110" height="74" alt="拾迹用台灯照亮青蓝色平面" loading="lazy">';
}

function scene({ input, shading, angle }, yaw) {
  const camera = orbitCamera(yaw, 31, 20);
  const view = { width: 560, height: 264, distance: 20, focalLength: 1050, mode: 'orthographic' };
  const center = [0, 0, 0];
  const point = vector => {
    const { x, y } = screenProjection(cameraCoordinates(vector, camera), view);
    return [drawingNumber(x), drawingNumber(y + 22)];
  };
  const line = (a, b, style) => '<path class="' + style + '" d="M' + point(a) + 'L' + point(b) + '"/>';
  const ground = Array.from({ length: 13 }, (_, index) => (index - 6) * .55).map(value =>
    line([value, -3.3, -1.62], [value, 3.3, -1.62], 'dl-grid')
    + line([-3.3, value, -1.62], [3.3, value, -1.62], 'dl-grid')).join('');
  const tangent = [input.normal[2], 0, -input.normal[0]];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) =>
    [u * tangent[0] * 1.49, v * .96, u * tangent[2] * 1.49]);
  const footprint = corners.map(([x, y]) => point([x, y, -1.61])).join(' ');
  const plane = corners.map(point).join(' ');

  function arrow(vector, length, label, style) {
    const [startX, startY] = point(center);
    const [endX, endY] = point(vector.map(component => component * length));
    const dx = endX - startX;
    const dy = endY - startY;
    const size = Math.hypot(dx, dy);
    const ux = size ? dx / size : 0;
    const uy = size ? dy / size : -1;
    const baseX = endX - 12 * ux;
    const baseY = endY - 12 * uy;
    const head = [[endX, endY], [baseX + 6 * uy, baseY - 6 * ux], [baseX - 6 * uy, baseY + 6 * ux]]
      .map(coordinate => coordinate.map(drawingNumber).join(',')).join(' ');
    const textX = endX + (label === 'N' ? -17 : 16);
    return '<g class="' + style + '"><path d="M' + startX + ',' + startY + 'L' + endX + ',' + endY + '"/>'
      + '<polygon points="' + head + '"/><text x="' + textX + '" y="' + (endY - 8) + '">' + label + '</text></g>';
  }

  return '<svg viewBox="0 0 560 264" role="img" aria-label="法线与光源方向的夹角为 ' + format(angle)
    + ' 度">' + ground + '<polygon class="dl-footprint" points="' + footprint + '"/>'
    + '<polygon class="dl-sheet" points="' + plane + '" fill="' + rgb(shading.srgb) + '"/>'
    + arrow(input.light, 2.22, 'L', 'dl-light') + arrow(input.normal, 1.63, 'N', 'dl-normal')
    + '<circle cx="' + point(center)[0] + '" cy="' + point(center)[1] + '" r="3.5" fill="#fff7e3"/></svg>';
}

function cosinePlot() {
  const x = angle => 45 + 2 * angle;
  const y = value => drawingNumber(145 - 120 * value);
  const h = [0, .25, .5, .75, 1].map(value => '<path d="M45,' + y(value) + 'H405"/><text class="dl-tick-y" x="37" y="'
    + (y(value) + 6) + '">' + value + '</text>').join('');
  const v = [0, 30, 60, 90, 120, 150, 180].map(value => '<path d="M' + x(value) + ',25V145"/><text x="'
    + x(value) + '" y="171">' + value + '°</text>').join('');
  const curve = Array.from({ length: 61 }, (_, index) => {
    const angle = index * 3;
    return (index ? 'L' : 'M') + x(angle) + ',' + y(Math.max(0, Math.cos(angle * Math.PI / 180)));
  }).join('');
  return '<svg viewBox="0 0 430 182" role="img" aria-label="夹角从零到一百八十度的截断余弦曲线">'
    + '<g class="dl-ticks">' + h + v + '</g><path class="dl-curve" d="' + curve + '"/>'
    + '<path class="dl-guide" data-dl-guide/><circle class="dl-marker" data-dl-marker r="6"/></svg>';
}

function slider(name, label, min, max) {
  return '<label class="dl-slider"><span>' + label + '</span><input type="range" data-dl-field="' + name
    + '" min="' + min + '" max="' + max + '" step="1"><span aria-hidden="true" data-dl-value="' + name + '"></span></label>';
}

function workspace(isLesson) {
  const options = Object.entries(materials).map(([id, label]) => '<option value="' + id + '">' + label + '</option>').join('');
  return '<div class="dl-workspace"><div class="dl-panels"><section class="dl-panel"><h2>三维光照</h2>'
    + '<div class="dl-scene" data-dl-scene></div><div class="dl-legend"><span class="dl-normal-key">N · 平面法线</span>'
    + '<span class="dl-light-key">L · 指向光源</span></div><div class="dl-controls">'
    + slider('normalAngle', '平面法线', -90, 90) + slider('lightAngle', '光源方向', -180, 180)
    + slider('yaw', '观察方向', -180, 180) + slider('strength', '光强', 0, 100)
    + '</div><div class="dl-setups"><label>材质 <select data-dl-field="material">' + options + '</select></label>'
    + '<button type="button" data-dl-scan aria-pressed="false">▶ 播放角度扫描</button></div>'
    + '<div class="dl-cases" role="group" aria-label="角度预设">' + diffuseLightingPresets.map(({ id, label }) =>
      '<button type="button" data-dl-case="' + id + '" aria-pressed="false">' + esc(label) + '</button>').join('') + '</div></section>'
    + '<section class="dl-panel dl-result"><h2>二维亮度</h2><div class="dl-swatch-row">'
    + '<div class="dl-swatch" data-dl-swatch></div><div><span>8 位 sRGB</span><strong data-dl-rgb></strong></div></div>'
    + '<h3>夹角和漫反射系数</h3><div class="dl-plot">' + cosinePlot() + '</div>'
    + '<p class="dl-angle-summary"><span>夹角 <output data-dl-angle></output></span>'
    + '<span>点积 <output data-dl-dot></output></span><span>截断后 <output data-dl-cosine></output></span></p>'
    + '<dl class="dl-readings"><div><dt>线性光量</dt><dd data-dl-linear></dd></div>'
    + '<div><dt>sRGB 编码</dt><dd data-dl-encoded></dd></div></dl></section></div>'
    + '<p class="dl-model-note">观察方向只转动视角。模型使用一束白色方向光，线性 RGB 由材质、光强和截断后的点积相乘得到。</p>'
    + '<nav class="dl-next" aria-label="光照实作后续">' + (isLesson ? link('#/experiments/diffuseLighting','打开完整实验 ↗')
      : link(chapter,'课程讲解 ›'))
    + '<a data-dl-code href="' + exercise + '">编程练习 ›</a>' + downloadButton('实作下载')
    + '<a data-dl-replay>复现实验 ›</a></nav><p role="status" data-dl-status class="dl-status"></p></div>';
}

export function mountDiffuseLighting(host, { session, onSuspend } = {}) {
  const page = host.closest('.dl-page');
  host.innerHTML = workspace(!page);
  const scope = page || host;
  const query = selector => host.querySelector(selector);
  const fields = [...host.querySelectorAll('[data-dl-field]')];
  const cases = [...host.querySelectorAll('[data-dl-case]')];
  const codeLinks = scope.querySelectorAll('[data-dl-code]');
  const downloads = scope.querySelectorAll('[data-dl-export]');
  const sceneHost = query('[data-dl-scene]');
  const yawField = query('[data-dl-field="yaw"]');
  const swatch = query('[data-dl-swatch]');
  const marker = query('[data-dl-marker]');
  const guide = query('[data-dl-guide]');
  const status = query('[data-dl-status]');
  const scan = query('[data-dl-scan]');
  let plan = diffuseLightingPlan(session?.parameters) ?? diffuseLightingPlan();
  let yaw = typeof session?.yaw === 'number' ? session.yaw : 26;
  let drag = null;
  let suspended = false;
  let sourceRequest;

  function drawScene() {
    sceneHost.innerHTML = scene(plan, yaw);
    yawField.setAttribute('aria-valuetext', yaw + ' 度');
    query('[data-dl-value="yaw"]').textContent = yaw + '°';
  }

  function paint() {
    const { config, shading, angle } = plan;
    for (const field of fields) {
      const key = field.dataset.dlField;
      const value = key === 'yaw' ? yaw : config[key];
      field.value = value;
      const output = query('[data-dl-value="' + key + '"]');
      if (output) {
        output.textContent = value + (key === 'strength' ? '%' : '°');
        field.setAttribute('aria-valuetext', key === 'strength' ? value + '%' : value + ' 度');
      }
    }
    for (const button of cases) {
      const preset = diffuseLightingPresets.find(item => item.id === button.dataset.dlCase);
      button.setAttribute('aria-pressed', String(config.normalAngle === preset.config.normalAngle
        && config.lightAngle === preset.config.lightAngle));
    }
    drawScene();
    const encoded = shading.srgb.join(' / ');
    swatch.style.backgroundColor = rgb(shading.srgb);
    query('[data-dl-rgb]').textContent = encoded;
    query('[data-dl-angle]').textContent = format(angle) + '°';
    query('[data-dl-dot]').textContent = format(shading.dot);
    query('[data-dl-cosine]').textContent = format(shading.cosine);
    const { linearMilli } = diffuseResult(plan.input);
    query('[data-dl-linear]').textContent = linearMilli.map(channel => channel / 1000).join(' / ');
    query('[data-dl-encoded]').textContent = encoded;
    const x = drawingNumber(45 + 2 * angle);
    const y = drawingNumber(145 - 120 * shading.cosine);
    marker.setAttribute('cx', x);
    marker.setAttribute('cy', y);
    guide.setAttribute('d', 'M' + x + ',145V' + y);
    for (const code of codeLinks) code.href = diffuseLightingCodingHref(config) || exercise;
    query('[data-dl-replay]').href = '#/experiments/diffuseLighting/replay/' + encodeDiffuseLightingConfig(config);
  }

  const player = createPlayback({
    getMax: () => 36,
    interval: 80,
    onFrame(step) {
      if (!player.state().running) return;
      const { config } = plan;
      const direction = config.normalAngle > 0 ? -1 : 1;
      plan = diffuseLightingPlan({ ...config, lightAngle: config.normalAngle + direction * 5 * step });
      paint();
    },
    onState({ running }) {
      scan.textContent = running ? 'Ⅱ 暂停角度扫描' : '▶ 播放角度扫描';
      scan.setAttribute('aria-pressed', String(running));
    },
  });

  function input(event) {
    const field = event.target;
    const key = field.dataset.dlField;
    if (!key) return;
    if (key === 'yaw') {
      yaw = field.valueAsNumber;
      drawScene();
      return;
    }
    player.reset();
    plan = diffuseLightingPlan({ ...plan.config, [key]: key === 'material' ? field.value : field.valueAsNumber });
    paint();
  }

  async function save() {
    const { config } = plan;
    for (const button of downloads) button.disabled = true;
    status.textContent = '正在准备可离线运行的源码。';
    try {
      sourceRequest ??= fetch(new URL('../tools/diffuse-lighting.js', import.meta.url)).then(response => {
        if (!response.ok) throw new Error('读取光照模型失败');
        return response.text();
      });
      const source = await sourceRequest;
      if (suspended) return;
      const saved = downloadText('shiji-diffuse-lighting.html', diffuseStarter(config, source), 'text/html;charset=utf-8');
      status.textContent = saved ? '已生成单文件实作。双击 HTML 可离线运行。' : '下载未完成，请重试。';
    } catch {
      sourceRequest = null;
      status.textContent = '读取源码失败，请重试。';
    } finally {
      for (const button of downloads) button.disabled = false;
    }
  }

  function click(event) {
    const presetButton = event.target.closest('[data-dl-case]');
    if (presetButton) {
      player.reset();
      const { config: preset } = diffuseLightingPresets.find(({ id }) => id === presetButton.dataset.dlCase);
      plan = diffuseLightingPlan({ ...plan.config, normalAngle: preset.normalAngle, lightAngle: preset.lightAngle });
      paint();
    }
    if (event.target.closest('[data-dl-scan]')) {
      if (player.state().running) player.pause();
      else player.play();
    }
    if (event.target.closest('[data-dl-export]')) void save();
  }

  function startDrag(event) {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, start: event.clientX, yaw };
    sceneHost.setPointerCapture(event.pointerId);
  }
  function moveDrag(event) {
    if (drag?.id !== event.pointerId) return;
    yaw = Math.min(180, Math.max(-180, Math.round(drag.yaw + (event.clientX - drag.start) * .65)));
    yawField.value = yaw;
    drawScene();
  }
  function endDrag(event) {
    if (drag?.id === event.pointerId) drag = null;
  }
  const visibility = () => { if (document.hidden) player.pause(); };
  sceneHost.addEventListener('pointerdown', startDrag);
  sceneHost.addEventListener('pointermove', moveDrag);
  sceneHost.addEventListener('lostpointercapture', endDrag);
  document.addEventListener('visibilitychange', visibility);
  host.addEventListener('input', input);
  scope.addEventListener('click', click);
  paint();

  return () => {
    suspended = true;
    onSuspend?.({ parameters: plan.config, yaw });
    player.dispose();
    sceneHost.removeEventListener('pointerdown', startDrag);
    sceneHost.removeEventListener('pointermove', moveDrag);
    sceneHost.removeEventListener('lostpointercapture', endDrag);
    document.removeEventListener('visibilitychange', visibility);
    host.removeEventListener('input', input);
    scope.removeEventListener('click', click);
  };
}
