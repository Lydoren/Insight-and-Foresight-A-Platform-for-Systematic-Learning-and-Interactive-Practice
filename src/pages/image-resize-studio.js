import { icon, link } from '../components/ui.js';
import { projectIndex } from '../components/studio-project-index.js';
import { downloadBlob, storedZip } from '../tools/stored-zip.js';
import { defaultResizeOptions, maxImageSide, resizeBatch, resizeGeometry, resizePresets } from '../tools/image-resize.js';

const samples = {
  landscape: { url: 'assets/studio-resize-lake.webp', name: '山间湖泊' },
  portrait: { url: 'assets/studio-resize-tower.webp', name: '湖心观测塔' },
};
const methods = {
  cover: ['裁切', '保持原比例，用裁剪框内的内容填满。'],
  contain: ['留边', '保持整张图和原比例，空处可保留透明或填入颜色。'],
  stretch: ['拉伸', '横向和纵向分别缩放。观察原图中的比例变化。'],
};

const projectJump = (label, target, glyph) =>
  '<button type="button" data-project-jump="' + target + '" aria-controls="' + target + '">' + icon(glyph) + label + '</button>';

function sourcePicker() {
  return '<section class="rz-panel rz-picker" aria-labelledby="resize-source">'
    + '<h2 tabindex="-1" id="resize-source">选择图片</h2><div class="rz-source-actions">'
    + '<label class="rz-file-control">' + icon('upload') + '打开图片<input type="file" data-resize-file'
    + ' accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" aria-describedby="resize-file-note"></label>'
    + '<button type="button" data-resize-sample="landscape">' + icon('curve') + '横图样例</button>'
    + '<button type="button" data-resize-sample="portrait">' + icon('file') + '竖图样例</button></div>'
    + '<p id="resize-file-note">支持 PNG、JPEG、WebP。图片在当前浏览器处理。</p>'
    + '<p role="status" data-resize-file-status></p></section>';
}

function controls() {
  const input = (key, title) => '<label>' + title + '<input type="number" data-resize-size="' + key
    + '" inputmode="numeric" min="1" max="' + maxImageSide + '" step="1" value="' + defaultResizeOptions[key] + '"></label>';
  const focus = (axis, label) => '<label>' + label + '<input type="range" min="0" max="100" value="50" data-resize-focus="' + axis + '">'
    + '<output data-resize-focus-value="' + axis + '">50%</output></label>';
  return '<aside class="rz-controls" aria-label="图片调整参数"><fieldset class="rz-dimensions"><legend>输出尺寸（像素）</legend><div>'
    + input('width', '宽度') + input('height', '高度') + '</div></fieldset>'
    + '<fieldset class="rz-methods"><legend>调整方式</legend><div>'
    + Object.entries(methods).map(([mode, [label]]) => '<button type="button" data-resize-mode="' + mode
      + '" aria-pressed="' + (mode === defaultResizeOptions.mode) + '">' + label + '</button>').join('') + '</div></fieldset>'
    + '<p class="rz-operation" data-resize-operation></p>'
    + '<fieldset class="rz-focus" data-resize-focus-panel><legend>裁切焦点</legend>' + focus('focusX', '横向') + focus('focusY', '纵向') + '</fieldset>'
    + '<div class="rz-padding" data-resize-padding hidden><label><input type="checkbox" data-resize-fill> 填充留边</label>'
    + '<label>背景颜色<input type="color" value="#fff7ec" data-resize-color disabled></label></div>'
    + '<button type="button" class="project-action" data-resize-download disabled>' + icon('download') + '下载 PNG</button>'
    + '<p role="status" data-resize-status></p></aside>';
}

function batchSection() {
  return '<section class="rz-panel rz-batch" aria-labelledby="resize-batch"><h2 tabindex="-1" id="resize-batch">批量下载</h2>'
    + '<fieldset><legend>选择本次导出的尺寸</legend><div>'
    + resizePresets.map(({ id, title, width, height }) => '<label><input type="checkbox" data-resize-batch="' + id + '" checked>'
      + title + ' <span>' + width + ' × ' + height + '</span></label>').join('')
    + '<label><input type="checkbox" data-resize-batch="current"> 当前尺寸</label></div></fieldset>'
    + '<button type="button" class="project-action" data-resize-export disabled>' + icon('download') + '下载 ZIP</button>'
    + '<p role="status" data-resize-batch-status></p></section>';
}

export function imageResizePage() {
  return '<div class="page computer-studio project-frame rz-studio" data-computer-studio="project" data-studio-track="image-tool">'
    + '<header class="project-frame-hero"><picture><source media="(max-width:680px)" srcset="assets/studio-resize-hero-mobile.webp">'
    + '<img src="assets/studio-resize-hero.webp" width="801" height="263" alt="" fetchpriority="high"></picture>'
    + '<div><h1>图片尺寸工具</h1><p>选定尺寸，比较裁切、留白与拉伸。</p></div></header>'
    + '<nav class="project-frame-nav" aria-label="图片工具导航">'
    + projectJump('选择图片', 'resize-source', 'file') + projectJump('预览与调整', 'resize-preview', 'settings')
    + projectJump('批量下载', 'resize-batch', 'download') + projectJump('学习与验收', 'resize-practice', 'book') + '</nav>'
    + projectIndex('image-tool') + sourcePicker()
    + '<section class="rz-panel rz-workspace" aria-labelledby="resize-preview"><h2 tabindex="-1" id="resize-preview">预览与调整</h2>'
    + '<div class="rz-workspace-grid"><figure><figcaption>原图 <span data-resize-source-size></span></figcaption>'
    + '<div class="rz-picture"><canvas width="1" height="1" data-resize-source-canvas aria-label="原图和裁切框"></canvas></div></figure>'
    + '<figure><figcaption>输出预览 <span data-resize-output-size></span></figcaption>'
    + '<div class="rz-picture rz-picture-output"><canvas width="1" height="1" data-resize-output aria-label="输出预览"></canvas></div></figure>'
    + controls() + '</div><details class="rz-mapping"><summary>查看像素映射</summary>'
    + '<dl><div><dt>原图取样窗</dt><dd data-resize-reading="source">—</dd></div>'
    + '<div><dt>输出落点</dt><dd data-resize-reading="destination">—</dd></div></dl></details></section>' + batchSection()
    + '<section class="rz-panel rz-learn" aria-labelledby="resize-practice"><h2 tabindex="-1" id="resize-practice">学习与验收</h2>'
    + '<p>用同一张横图生成方图。把焦点移到边缘并导出裁切版，再导出留边版并核对透明区域。最后用竖图重跑一次。</p><div>'
    + link('#/learn/cs-graphics/cs-graphics-coordinate-spaces', icon('book') + '学坐标变换')
    + link('#/spatial-computing', icon('cube') + '二维与三维实验')
    + link('#/learn/cs-image-verification/cs-image-verification-phase-and-reference', icon('graph') + '核对采样位置')
    + link('#/code/filter-reference-audit', icon('code') + '做图像算子代码题')
    + '<a href="src/tools/image-resize.js" download="resize-geometry.mjs">' + icon('download') + '下载尺寸计算源码</a>'
    + link('#/project/image-tool', icon('notes') + '写验收与交付记录') + '</div></section></div>';
}

function canvasSize(width, height, bound) {
  const scale = Math.min(1, bound / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

function drawOutput(canvas, image, geometry, options, width, height) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(width / options.width, 0, 0, height / options.height, 0, 0);
  if (options.mode === 'contain' && options.background) {
    ctx.fillStyle = options.background;
    ctx.fillRect(0, 0, options.width, options.height);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, ...geometry.source, ...geometry.destination);
}

function drawSource(canvas, image, crop) {
  const [width, height] = canvasSize(image.naturalWidth, image.naturalHeight, 840);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, width, height);
  if (!crop) return;
  const scaleX = width / image.naturalWidth;
  const scaleY = height / image.naturalHeight;
  const [x, y, w, h] = crop.map((value, i) => value * (i % 2 === 0 ? scaleX : scaleY));
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.rect(x, y, w, h);
  ctx.fillStyle = '#04152b85';
  ctx.fill('evenodd');
  ctx.strokeStyle = '#49f7ff';
  const lineWidth = Math.max(2, Math.min(width, height) / 180);
  ctx.lineWidth = lineWidth;
  // Inset the stroke half its width when the crop touches an image edge.
  ctx.strokeRect(x + lineWidth / 2, y + lineWidth / 2, Math.max(0, w - lineWidth), Math.max(0, h - lineWidth));
  ctx.beginPath();
  ctx.setLineDash([lineWidth * 4, lineWidth * 3]);
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
}

function loadBrowserImage(url) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => {
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 24_000_000) {
      throw new RangeError('请选择少于 2400 万像素的图片。');
    }
    return image;
  });
}

function makePng(image, options) {
  const output = document.createElement('canvas');
  const geometry = resizeGeometry(image.naturalWidth, image.naturalHeight, options);
  drawOutput(output, image, geometry, options, options.width, options.height);
  return new Promise((resolve, reject) => output.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('无法生成图片'));
  }, 'image/png'));
}

export function mountImageResize(root, signal) {
  const by = selector => root.querySelector(selector);
  const sourceCanvas = by('[data-resize-source-canvas]');
  const outputCanvas = by('[data-resize-output]');
  const status = by('[data-resize-status]');
  const fileStatus = by('[data-resize-file-status]');
  const batchStatus = by('[data-resize-batch-status]');
  const input = by('[data-resize-file]');
  const singleButton = by('[data-resize-download]');
  const batchButton = by('[data-resize-export]');
  const sizeFields = [...root.querySelectorAll('[data-resize-size]')];
  const focusFields = [...root.querySelectorAll('[data-resize-focus]')];
  const modeButtons = [...root.querySelectorAll('[data-resize-mode]')];
  const fill = by('[data-resize-fill]');
  const color = by('[data-resize-color]');
  let current = null;
  let mode = defaultResizeOptions.mode;
  let request = 0;
  let nextPaint = 0;
  let busy = false;
  let loading = false;

  function optionsFromForm() {
    return {
      ...Object.fromEntries(sizeFields.map(field => [field.dataset.resizeSize, field.valueAsNumber])),
      ...Object.fromEntries(focusFields.map(field => [field.dataset.resizeFocus, field.valueAsNumber / 100])),
      mode, background: fill.checked ? color.value : null,
    };
  }
  const chosenSizes = options => resizeBatch([...root.querySelectorAll('[data-resize-batch]:checked')]
    .map(field => field.dataset.resizeBatch), options);

  function update() {
    nextPaint = 0;
    const options = optionsFromForm();
    const geometry = resizeGeometry(current?.image.naturalWidth ?? 1, current?.image.naturalHeight ?? 1, options);
    const sizes = chosenSizes(options);
    singleButton.disabled = busy || loading || !current || !geometry;
    batchButton.disabled = busy || loading || !current || !sizes.length;
    by('[data-resize-focus-panel]').hidden = mode !== 'cover';
    by('[data-resize-padding]').hidden = mode !== 'contain';
    color.disabled = !fill.checked;
    for (const field of sizeFields) field.setAttribute('aria-invalid', String(!field.validity.valid || !Number.isInteger(field.valueAsNumber)));
    for (const field of focusFields) by('[data-resize-focus-value="' + field.dataset.resizeFocus + '"]').textContent = field.value + '%';
    by('[data-resize-operation]').textContent = methods[mode][1];
    by('[data-resize-output-size]').textContent = geometry && current ? options.width + ' × ' + options.height : '';
    const rectangle = coords => {
      const [x, y, width, height] = coords.map(value => Math.round(value * 100) / 100);
      return '起点 (' + x + ', ' + y + ')，大小 ' + width + ' × ' + height;
    };
    for (const name of ['source', 'destination']) {
      by('[data-resize-reading="' + name + '"]').textContent = current && geometry ? rectangle(geometry[name]) : '—';
    }
    if (!current) return;
    const { image } = current;
    drawSource(sourceCanvas, image, mode === 'cover' ? geometry?.source : null);
    if (geometry) drawOutput(outputCanvas, image, geometry, options, ...canvasSize(options.width, options.height, 640));
    else outputCanvas.width = outputCanvas.height = 1;
    if (!busy) status.textContent = geometry ? '' : '宽和高都需要填入 1 到 ' + maxImageSide + ' 的整数。';
  }
  const queuePaint = () => { if (!nextPaint) nextPaint = requestAnimationFrame(update); };

  async function selectImage(url, name, local = false) {
    const id = ++request;
    loading = true;
    fileStatus.textContent = '正在打开图片…';
    queuePaint();
    try {
      const image = await loadBrowserImage(url);
      if (signal.aborted || id !== request) return;
      current = { image, name };
      fileStatus.textContent = '已打开 ' + name + ' · ' + image.naturalWidth + ' × ' + image.naturalHeight;
      by('[data-resize-source-size]').textContent = image.naturalWidth + ' × ' + image.naturalHeight;
    } catch (error) {
      if (signal.aborted || id !== request) return;
      fileStatus.textContent = error instanceof RangeError ? error.message : '无法打开图片。请检查文件是否完整。';
    } finally {
      if (local) URL.revokeObjectURL(url);
      if (!signal.aborted && id === request) {
        loading = false;
        queuePaint();
      }
    }
  }

  async function selectFile(file) {
    if (!file) return;
    const id = ++request;
    loading = true;
    queuePaint();
    try {
      if (file.size > 20 * 1024 * 1024) throw new RangeError('请选择 20 MB 以内的图片。');
      const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      if (signal.aborted || id !== request) return;
      const png = [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => header[i] === value);
      const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
      const riff = String.fromCharCode(...header.subarray(0, 4));
      const webp = riff === 'RIFF' && String.fromCharCode(...header.subarray(8, 12)) === 'WEBP';
      if (!png && !jpeg && !webp) throw new TypeError('请选择真实的 PNG、JPEG 或 WebP 文件。');
      await selectImage(URL.createObjectURL(file), file.name, true);
    } catch (error) {
      if (!signal.aborted && id === request) fileStatus.textContent = error.message || '无法读取图片。';
    } finally {
      if (!signal.aborted && id === request) {
        loading = false;
        queuePaint();
      }
    }
  }

  async function exportImages(batch) {
    if (busy || loading || !current) return;
    const options = optionsFromForm();
    const { image, name } = current;
    if (!batch && !resizeGeometry(image.naturalWidth, image.naturalHeight, options)) {
      update();
      return;
    }
    const selection = batch ? chosenSizes(options) : resizeBatch(['current'], options);
    if (!selection.length) return;
    const message = batch ? batchStatus : status;
    busy = true;
    singleButton.disabled = batchButton.disabled = true;
    message.textContent = '正在生成文件…';
    try {
      const entries = [];
      for (const item of selection) {
        const png = await makePng(image, { ...options, width: item.width, height: item.height });
        if (signal.aborted) return;
        if (!batch) {
          downloadBlob(png, item.filename);
          break;
        }
        entries.push([item.filename, new Uint8Array(await png.arrayBuffer())]);
      }
      if (batch && !signal.aborted) {
        const notes = {
          version: 1, source: { name, width: image.naturalWidth, height: image.naturalHeight },
          mode: options.mode, focusX: options.focusX, focusY: options.focusY,
          background: options.mode === 'contain' ? options.background : null,
          outputs: selection.map(item => ({
            ...item, geometry: resizeGeometry(image.naturalWidth, image.naturalHeight,
              { ...options, width: item.width, height: item.height }),
          })),
        };
        entries.push(['resize-plan.json', new TextEncoder().encode(JSON.stringify(notes, null, 2))]);
        downloadBlob(storedZip(entries), '图片尺寸交付.zip');
      }
      if (!signal.aborted) message.textContent = batch ? '已生成 ' + selection.length + ' 张图片和尺寸清单。' : 'PNG 已生成。';
    } catch {
      if (!signal.aborted) message.textContent = '生成失败。请稍后重试。';
    } finally {
      busy = false;
      if (!signal.aborted) {
        const feedback = message.textContent;
        update();
        message.textContent = feedback;
      }
    }
  }

  root.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target) return;
    const { projectJump, resizeSample, resizeMode } = target.dataset;
    if (projectJump) {
      const heading = by('#' + projectJump);
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    }
    if (resizeSample) {
      const { url, name } = samples[resizeSample];
      void selectImage(url, name);
    }
    if (resizeMode) {
      mode = resizeMode;
      for (const button of modeButtons) button.setAttribute('aria-pressed', String(button === target));
      queuePaint();
    }
    if (target === singleButton || target === batchButton) void exportImages(target === batchButton);
  }, { signal });
  root.addEventListener('input', event => {
    if (event.target !== input) queuePaint();
  }, { signal });
  input.addEventListener('change', () => {
    void selectFile(input.files[0]);
    input.value = '';
  }, { signal });
  const drop = by('.rz-picker');
  drop.addEventListener('dragover', event => event.preventDefault(), { signal });
  drop.addEventListener('drop', event => {
    event.preventDefault();
    void selectFile(event.dataTransfer.files[0]);
  }, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(nextPaint), { once: true });
  update();
  void selectImage(samples.landscape.url, samples.landscape.name);
}
