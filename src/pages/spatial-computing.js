import { icon, link } from '../components/ui.js';
import { visualSeriesReturnLink } from '../components/visual-series-return.js';
import { normalizedScreenPoint, screenDiagram, screenGridThousandths, worldDiagram } from '../components/spatial-diagrams.js';
import { compareProjectionDistances, decodeProjection, defaultProjection, encodeProjection, spatialProjection } from '../labs/spatial-projection.js';
import { projectionCodingHref } from '../tools/coding-lab-bridge.js';

const firstObserver = { yaw: -34, pitch: 19, distance: 7.8 };
const sliderDefinitions = {
  yaw: ['水平角', -180, 180, 1, '°'],
  pitch: ['俯仰角', -80, 80, 1, '°'],
  focal: ['焦距', 1.4, 4.8, 0.1, ''],
  x: ['绕 X 轴', -180, 180, 1, '°'],
  y: ['绕 Y 轴', -180, 180, 1, '°'],
  z: ['绕 Z 轴', -180, 180, 1, '°'],
  distance: ['相机距离', 3.5, 12, 0.1, ''],
};
const modes = [['perspective', '透视投影'], ['orthographic', '正交投影']];
const readouts = [['world', '世界坐标'], ['camera', '相机坐标'], ['screen', '屏幕坐标']];
const steps = {
  world: { label: '三维场景', icon: 'cube' },
  camera: { label: '相机坐标', icon: 'target' },
  screen: { label: '二维屏幕', icon: 'chart' },
};
const predictions = [[-1, '更近'], [0, '相同'], [1, '更远']];
const formats = { world: 2, camera: 3, screen: 3 };
const sessionKey = Symbol.for('shiji.spatial-computing');
const session = globalThis[sessionKey] ??= { config: { ...defaultProjection }, step: 'world' };

function slider(name, iconName = '') {
  const [label, min, max, step, unit] = sliderDefinitions[name];
  const id = 'sp-control-' + name;
  return '<label class="sp-slider" for="' + id + '"><span>' + (iconName ? icon(iconName) : '') + label
    + '</span><input id="' + id + '" type="range" data-spatial-control="' + name + '" min="' + min + '" max="' + max
    + '" step="' + step + '" value="' + session.config[name] + '"><output for="' + id + '" data-spatial-output="' + name
    + '" aria-live="off">' + session.config[name] + unit + '</output></label>';
}

function toolbarButton(action, label, iconName, more = '') {
  return '<button type="button" data-spatial-action="' + action + '" title="' + label + '" aria-label="' + label + '"' + more + '>'
    + icon(iconName) + '</button>';
}

function vertexButtons(scene) {
  return ['A', 'B', 'C', 'D'].map(id => {
    const index = scene.points.findIndex(vertex => vertex.id === id);
    return '<button type="button" data-spatial-pick="' + index + '" aria-pressed="'
      + (scene.config.vertex === index) + '">顶点 ' + id + '</button>';
  }).join('');
}

function pointOptions(scene) {
  return scene.points.map((point, index) => ({ ...point, index })).sort((a, b) => a.id.localeCompare(b.id))
    .map(point => '<option value="' + point.index + '"' + (point.index === scene.config.vertex ? ' selected' : '') + '>'
      + point.id + '</option>').join('');
}

function tuple(values, precision) {
  return '(' + values.map(value => (Math.abs(value) < 10 ** -precision / 2 ? 0 : value).toFixed(precision)).join(', ') + ')';
}

function readoutText(name, values) {
  const shown = name === 'screen' ? values.map(value => screenGridThousandths(value) / 1000) : values;
  return tuple(shown, formats[name]);
}

function dataValues(scene) {
  const point = scene.points[scene.config.vertex];
  return { world: point.world, camera: point.camera, screen: normalizedScreenPoint(point.screen, scene.view) };
}

function readoutTable(scene) {
  const values = dataValues(scene);
  return '<table><tbody>' + readouts.map(([name, label]) =>
    '<tr><th scope="row">' + label + '</th><td data-spatial-value="' + name + '">'
      + readoutText(name, values[name]) + '</td></tr>').join('') + '</tbody></table>';
}

function stepSelector(step) {
  return '<div class="sp-stage-tabs" role="group" aria-label="坐标变换步骤">'
    + Object.entries(steps).map(([id, item]) => '<button type="button" data-spatial-step="' + id
      + '" aria-pressed="' + (id === step) + '" aria-controls="' + (id === 'screen' ? 'sp-screen-panel' : 'sp-world-panel')
      + '">' + icon(item.icon) + item.label + '</button>').join('') + '</div>';
}

function predictionCard(scene) {
  return '<section class="sp-prediction" aria-labelledby="sp-prediction-title"><div class="sp-prediction-heading"><h2 id="sp-prediction-title">'
    + icon('target') + '先预测，再移动相机</h2><p>同一相机下，透视投影的顶点 <strong data-spatial-prediction-point>' + scene.points[scene.config.vertex].id
    + '</strong> 到画面中心的距离，与正交投影相比会怎样？</p></div><div class="sp-prediction-options" role="group" aria-label="选择距离变化">'
    + predictions.map(([value, label]) => '<button type="button" data-spatial-prediction="' + value + '" aria-pressed="false">' + label + '</button>').join('')
    + '</div><p class="sp-prediction-result" data-spatial-prediction-result role="status"></p></section>';
}

function advancedControls(scene) {
  return '<details class="sp-more"><summary>旋转模型与公式</summary><div class="sp-extra">'
    + '<div class="sp-tuning"><div class="sp-tuning-top"><label for="sp-model">模型'
    + '<select id="sp-model" data-spatial-object><option value="cube"' + (scene.config.object === 'cube' ? ' selected' : '') + '>立方体</option>'
    + '<option value="pyramid"' + (scene.config.object === 'pyramid' ? ' selected' : '') + '>四棱锥</option></select></label>'
    + '<label for="sp-vertex">任意顶点<select id="sp-vertex" data-spatial-vertex-select>' + pointOptions(scene) + '</select></label></div>'
    + slider('x') + slider('y') + slider('z') + slider('distance')
    + '<div class="sp-tuning-buttons"><button type="button" data-spatial-play aria-pressed="false">播放旋转</button>'
    + '<button type="button" data-spatial-action="reset">恢复实验初值</button></div></div>'
    + '<div class="sp-formula"><h2>一个顶点经过三步</h2><ol><li>以模型中心为原点，依次绕 X、Y、Z 轴旋转，得到世界坐标。彩色箭头标出各轴正方向。</li>'
    + '<li>用相机方向向量取坐标。第三个数是朝镜头前方的深度 <var>d</var>。</li>'
    + '<li data-spatial-formula></li></ol><p>二维图的横纵坐标分别放缩到 0 至 3。'
    + link('#/learn/cs-graphics/cs-graphics-projection', '打开投影课程核对公式', 'sp-inline-link') + '。</p>'
    + '<label class="sp-camera-guide"><input type="checkbox" data-spatial-guide> 在三维场景显示相机与取景平面</label></div></div></details>';
}

export function spatialComputingPage(replay) {
  if (typeof replay === 'string') {
    session.config = decodeProjection(replay);
    const replayStep = new URLSearchParams(replay).get('stage');
    session.step = Object.hasOwn(steps, replayStep) ? replayStep : 'world';
  }
  const scene = spatialProjection(session.config);
  const step = session.step || 'world';
  const cameraStage = step === 'camera';
  return '<article class="page spatial-computing" data-spatial-computing data-spatial-current="' + step + '">'
    + '<header class="sp-hero"><div class="sp-hero-copy"><h1>空间计算实验室</h1><p>转动相机，看三维顶点落到二维屏幕。</p></div>'
    + '<picture class="sp-hero-visual" aria-hidden="true"><source media="(max-width:760px)" srcset="assets/shiji-spatial-prism-mobile.webp">'
    + '<img class="sp-hero-art" src="assets/shiji-spatial-prism.webp" alt="" width="668" height="199" fetchpriority="high"></picture></header>'
    + stepSelector(step)
    + '<div class="sp-workspace"><section id="sp-world-panel" class="sp-world sp-panel" data-spatial-stage aria-labelledby="sp-world-heading">'
    + '<header><h2 id="sp-world-heading">' + icon('cube') + '<span data-spatial-world-title>' + (cameraStage ? '相机取景' : '三维场景')
    + '</span></h2><div class="sp-tools" role="group" aria-label="三维视图操作">'
    + toolbarButton('drag', '拖动旋转视图', 'route', ' aria-pressed="true"')
    + toolbarButton('view-reset', '重置视图', 'refresh') + toolbarButton('zoom-in', '放大视图', 'plus')
    + toolbarButton('zoom-out', '缩小视图', 'minus') + toolbarButton('enlarge', '展开三维场景', 'expand', ' aria-pressed="false"')
    + '</div></header><p class="sr-only" id="sp-world-help">可拖动模型或用方向键改变观察视角。左右视图用同一组顶点。</p>'
    + '<div class="sp-drawing" data-spatial-world tabindex="0" aria-label="三维场景视图" aria-describedby="sp-world-help">'
    + worldDiagram(scene, { ...firstObserver, guide: cameraStage }) + '</div>'
    + '<p class="sp-camera-line" data-spatial-camera-line' + (cameraStage ? '' : ' hidden') + '>深度是顶点沿镜头朝向的距离。<strong data-spatial-depth>'
    + scene.points[scene.config.vertex].camera[2].toFixed(3) + '</strong></p></section>'
    + '<section id="sp-screen-panel" class="sp-screen sp-panel" aria-labelledby="sp-screen-heading"><h2 id="sp-screen-heading">' + icon('chart')
    + '二维屏幕</h2><div class="sp-drawing" data-spatial-screen>' + screenDiagram(scene) + '</div></section>'
    + '<section class="sp-controls sp-panel" aria-label="投影与顶点控制"><div class="sp-sliders">' + slider('yaw', 'refresh')
    + slider('pitch', 'curve') + slider('focal', 'target') + '</div>'
    + '<div class="sp-selects"><div class="sp-mode-tabs" role="group" aria-label="投影类型">'
    + modes.map(([mode, label]) => '<button type="button" data-spatial-mode="' + mode + '" aria-pressed="'
      + (scene.config.mode === mode) + '">' + icon('cube') + label + '</button>').join('')
    + '</div><div class="sp-point-tabs" role="group" aria-label="选择一个顶点" data-spatial-picks>' + vertexButtons(scene) + '</div></div></section>'
    + '<section class="sp-readout sp-panel" aria-labelledby="sp-readout-heading"><div>'
    + '<h2 id="sp-readout-heading">' + icon('table') + '顶点坐标 <span data-spatial-active>' + scene.points[scene.config.vertex].id
    + '</span></h2>' + readoutTable(scene) + '</div><p data-spatial-outside hidden>该点已移出屏幕范围。</p>'
    + link(projectionCodingHref(scene.config), icon('code') + '用当前参数写代码', 'button secondary sp-use-current')
    + '</section></div>'
    + predictionCard(scene) + advancedControls(scene)
    + '<nav class="sp-related" aria-label="配套学习入口">'
    + link('#/computer-visual', icon('arrow', 'sp-back-arrow') + '返回可视化实验')
    + link('#/learn/cs-graphics/cs-graphics-coordinate-spaces', icon('expand') + '学习图形坐标空间')
    + link('#/experiments/depthBuffer', icon('layers') + '继续实验：三维遮挡', 'sp-next-lab')
    + visualSeriesReturnLink('#/spatial-computing') + '</nav>'
    + '<div class="sp-share"><button class="button secondary" type="button" data-spatial-share>复制实验参数链接</button>'
    + '<input class="sp-share-url" aria-label="实验参数链接" data-spatial-share-url readonly hidden>'
    + '<p role="status" data-spatial-share-status></p></div></article>';
}

export function mountSpatialComputing(host) {
  const root = host.matches?.('[data-spatial-computing]') ? host : host.querySelector?.('[data-spatial-computing]');
  if (!root) return () => {};
  const doc = root.ownerDocument;
  const browser = doc.defaultView;
  const controller = new AbortController();
  const opts = { signal: controller.signal };
  const world = root.querySelector('[data-spatial-world]');
  const screen = root.querySelector('[data-spatial-screen]');
  const stage = root.querySelector('[data-spatial-stage]');
  const stepButtons = [...root.querySelectorAll('[data-spatial-step]')];
  const predictionButtons = [...root.querySelectorAll('[data-spatial-prediction]')];
  const predictionResult = root.querySelector('[data-spatial-prediction-result]');
  const vertexSelect = root.querySelector('[data-spatial-vertex-select]');
  const picks = root.querySelector('[data-spatial-picks]');
  const play = root.querySelector('[data-spatial-play]');
  const codingLink = root.querySelector('.sp-use-current');
  const reduce = browser.matchMedia('(prefers-reduced-motion: reduce)');
  const tracking = { pointer: null, moved: false, drag: true };
  let config = { ...session.config };
  let observer = { ...firstObserver };
  let currentStep = session.step || 'world';
  let scene = spatialProjection(config);
  let frame = null;
  let previousTime = 0;

  root.querySelector('[data-spatial-share]').addEventListener('click', async () => {
    stopPlayback();
    const url = new URL('#/spatial-computing/replay/' + encodeProjection(config) + '&stage=' + currentStep, browser.location.href).href;
    const field = root.querySelector('[data-spatial-share-url]');
    const status = root.querySelector('[data-spatial-share-status]');
    try {
      await browser.navigator.clipboard.writeText(url);
      field.hidden = true;
      status.textContent = '已复制链接。打开链接可复现实验参数和顶点读数。';
    } catch {
      field.hidden = false;
      field.value = url;
      field.focus();
      field.select();
      status.textContent = '链接已选中，可以手动复制。';
    }
  }, opts);

  function drawWorld() {
    world.innerHTML = worldDiagram(scene, { ...observer, guide: Boolean(observer.guide || currentStep === 'camera') });
  }

  function selectStep(next) {
    currentStep = next;
    session.step = next;
    root.dataset.spatialCurrent = next;
    for (const button of stepButtons) button.setAttribute('aria-pressed', button.dataset.spatialStep === next);
    const showCamera = next === 'camera';
    root.querySelector('[data-spatial-world-title]').textContent = showCamera ? '相机取景' : '三维场景';
    root.querySelector('[data-spatial-camera-line]').hidden = !showCamera;
    drawWorld();
  }

  function clearPrediction() {
    predictionResult.textContent = '';
    for (const button of predictionButtons) button.setAttribute('aria-pressed', 'false');
  }

  function checkPrediction(answer) {
    const result = compareProjectionDistances(scene);
    const correct = result.comparison === Number(answer);
    const expected = predictions.find(([value]) => value === result.comparison)[1];
    for (const button of predictionButtons) button.setAttribute('aria-pressed', button.dataset.spatialPrediction === answer);
    predictionResult.textContent = `${correct ? '预测正确' : '预测有偏差'}。透视下${expected}。透视 ${result.perspective.toFixed(3)} 像素，`
      + `正交 ${result.orthographic.toFixed(3)} 像素。两种投影分别除以顶点深度 ${result.depth.toFixed(3)} 和相机距离 ${config.distance.toFixed(3)}。`;
  }

  function update(next, newShape = false) {
    const previous = config;
    scene = spatialProjection(next);
    config = scene.config;
    session.config = config;
    if (Object.keys(config).some(name => name !== 'mode' && previous[name] !== config[name])) clearPrediction();
    const values = dataValues(scene);
    for (const [name, setting] of Object.entries(sliderDefinitions)) {
      const input = root.querySelector('[data-spatial-control="' + name + '"]');
      const display = Number(config[name].toFixed(name === 'focal' || name === 'distance' ? 1 : 0)) + setting[4];
      input.value = config[name];
      input.setAttribute('aria-valuetext', display);
      const fill = (config[name] - setting[1]) / (setting[2] - setting[1]) * 100;
      input.style.setProperty('--sp-range-fill', fill.toFixed(2) + '%');
      root.querySelector('[data-spatial-output="' + name + '"]').textContent = display;
    }
    if (newShape) {
      vertexSelect.innerHTML = pointOptions(scene);
      picks.innerHTML = vertexButtons(scene);
    }
    vertexSelect.value = config.vertex;
    root.querySelector('[data-spatial-object]').value = config.object;
    for (const button of root.querySelectorAll('[data-spatial-pick]')) button.setAttribute('aria-pressed', +button.dataset.spatialPick === config.vertex);
    for (const button of root.querySelectorAll('[data-spatial-mode]')) button.setAttribute('aria-pressed', button.dataset.spatialMode === config.mode);
    for (const [name, coordinates] of Object.entries(values)) {
      root.querySelector('[data-spatial-value="' + name + '"]').textContent = readoutText(name, coordinates);
    }
    root.querySelector('[data-spatial-active]').textContent = scene.points[config.vertex].id;
    root.querySelector('[data-spatial-prediction-point]').textContent = scene.points[config.vertex].id;
    root.querySelector('[data-spatial-depth]').textContent = values.camera[2].toFixed(3);
    codingLink.href = projectionCodingHref(config);
    root.querySelector('[data-spatial-outside]').hidden = values.screen.every(value => value >= 0 && value <= 3);
    root.querySelector('[data-spatial-formula]').textContent = config.mode === 'perspective'
      ? '把相机坐标的 x、y 乘以 f / d。深度不同，比例也不同。'
      : '对所有点使用同一个比例 f / D。D 是相机到模型原点的距离。';
    screen.innerHTML = screenDiagram(scene);
    drawWorld();
  }

  function setZoom(amount) {
    observer.distance = Math.max(5, Math.min(13, observer.distance + amount));
    drawWorld();
  }

  function revolve(yaw, pitch) {
    observer.yaw = (observer.yaw + yaw + 540) % 360 - 180;
    observer.pitch = Math.max(-70, Math.min(70, observer.pitch + pitch));
    drawWorld();
  }

  function enlarge(value) {
    stage.classList.toggle('sp-enlarged', value);
    const button = stage.querySelector('[data-spatial-action=enlarge]');
    button.setAttribute('aria-pressed', value);
    button.setAttribute('aria-label', value ? '收起三维场景' : '展开三维场景');
    button.title = value ? '收起三维场景' : '展开三维场景';
    if (value) {
      stage.setAttribute('role', 'dialog');
      stage.setAttribute('aria-modal', 'true');
    } else {
      stage.removeAttribute('role');
      stage.removeAttribute('aria-modal');
    }
    button.focus({ preventScroll: true });
  }

  function stopPlayback() {
    if (frame !== null) browser.cancelAnimationFrame(frame);
    frame = null;
    play.textContent = prefersStill() ? '旋转一步' : '播放旋转';
    play.setAttribute('aria-pressed', 'false');
  }

  function prefersStill() {
    return reduce.matches || doc.body.classList.contains('reduce-motion');
  }

  function stepFrame(time) {
    if (prefersStill() || doc.hidden) { stopPlayback(); return; }
    if (time - previousTime >= 28) {
      const angle = Math.min(4, (time - previousTime) / 24);
      previousTime = time;
      update({ ...config, z: (config.z + angle + 540) % 360 - 180 });
    }
    frame = browser.requestAnimationFrame(stepFrame);
  }

  root.addEventListener('input', event => {
    const name = event.target.dataset.spatialControl;
    if (!Object.hasOwn(sliderDefinitions, name)) return;
    stopPlayback();
    update({ ...config, [name]: +event.target.value });
  }, opts);

  root.addEventListener('change', event => {
    if (event.target.matches('[data-spatial-object]')) {
      stopPlayback();
      update({ ...config, object: event.target.value, vertex: defaultProjection.vertex }, true);
    }
    if (event.target === vertexSelect) update({ ...config, vertex: +vertexSelect.value });
    if (event.target.matches('[data-spatial-guide]')) {
      observer.guide = event.target.checked;
      drawWorld();
    }
  }, opts);

  root.addEventListener('click', event => {
    if (event.target.closest('.sp-use-current')) stopPlayback();
    const selected = event.target.closest('[data-spatial-pick],[data-spatial-vertex]');
    if (selected && !tracking.moved) {
      const vertex = Number(selected.dataset.spatialPick ?? selected.dataset.spatialVertex);
      update({ ...config, vertex });
    }
    tracking.moved = false;
    const mode = event.target.closest('[data-spatial-mode]')?.dataset.spatialMode;
    if (mode) update({ ...config, mode });
    const step = event.target.closest('[data-spatial-step]')?.dataset.spatialStep;
    if (step) selectStep(step);
    const prediction = event.target.closest('[data-spatial-prediction]')?.dataset.spatialPrediction;
    if (prediction !== undefined) checkPrediction(prediction);
    const action = event.target.closest('[data-spatial-action]');
    switch (action?.dataset.spatialAction) {
      case 'drag':
        tracking.drag = !tracking.drag;
        action.setAttribute('aria-pressed', tracking.drag);
        world.classList.toggle('sp-freeze-drag', !tracking.drag);
        break;
      case 'view-reset': observer = {...firstObserver, guide: observer.guide}; drawWorld(); break;
      case 'zoom-in': setZoom(-1); break;
      case 'zoom-out': setZoom(1); break;
      case 'enlarge': enlarge(!stage.classList.contains('sp-enlarged')); break;
      case 'reset':
        stopPlayback();
        observer = {...firstObserver};
        root.querySelector('[data-spatial-guide]').checked = false;
        update(defaultProjection, config.object !== defaultProjection.object);
        selectStep('world');
        break;
    }
    if (!event.target.closest('[data-spatial-play]')) return;
    if (frame !== null) { stopPlayback(); return; }
    if (prefersStill()) {
      update({ ...config, z: (config.z + 555) % 360 - 180 });
      return;
    }
    previousTime = browser.performance.now();
    play.textContent = '暂停旋转';
    play.setAttribute('aria-pressed', 'true');
    frame = browser.requestAnimationFrame(stepFrame);
  }, opts);

  world.addEventListener('keydown', event => {
    const turns = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] };
    if (!Object.hasOwn(turns, event.key)) return;
    event.preventDefault();
    revolve(...turns[event.key]);
  }, opts);
  root.addEventListener('keydown', event => {
    if (!stage.classList.contains('sp-enlarged')) return;
    if (event.key === 'Escape') enlarge(false);
    if (event.key !== 'Tab') return;
    const first = stage.querySelector('button');
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      world.focus();
    } else if (!event.shiftKey && event.target === world) {
      event.preventDefault();
      first.focus();
    }
  }, opts);
  world.addEventListener('pointerdown', event => {
    if (!tracking.drag || !event.isPrimary || event.button !== 0) return;
    tracking.pointer = event.pointerId;
    tracking.x = event.clientX;
    tracking.y = event.clientY;
    tracking.moved = false;
  }, opts);
  world.addEventListener('pointermove', event => {
    if (tracking.pointer !== event.pointerId) return;
    const horizontal = event.clientX - tracking.x;
    const vertical = event.clientY - tracking.y;
    if (!tracking.moved && Math.hypot(horizontal, vertical) < 4) return;
    if (!tracking.moved) world.setPointerCapture(event.pointerId);
    tracking.x = event.clientX;
    tracking.y = event.clientY;
    tracking.moved = true;
    revolve(horizontal * 0.45, vertical * 0.45);
  }, opts);
  for (const type of ['pointerup', 'pointercancel','lostpointercapture']) {
    world.addEventListener(type, event => { if (tracking.pointer === event.pointerId) tracking.pointer = null; }, opts);
  }
  world.addEventListener('pointerleave', () => { if (!tracking.moved) tracking.pointer = null; }, opts);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) stopPlayback(); }, opts);
  reduce.addEventListener('change', stopPlayback, opts);
  update(config);
  stopPlayback();
  return () => { stopPlayback(); controller.abort(); };
}
