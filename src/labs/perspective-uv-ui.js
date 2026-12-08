import { icon,link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { bindPlayback } from './playback.js';
import {
  interpolatePerspectiveUv,perspectiveUvCodingHref,perspectiveUvEvidence,perspectiveUvReplayHref,
  uvDefaultPixel,uvDepthPresets,uvExperimentConfig,uvFrameCount,uvNearestTexel,uvScreenSize,
  uvScreenVertices,uvScreenWeights,uvTextureColor,uvTextureSize,uvVertices,
} from './perspective-uv.js';

export const perspectiveUvDefinition={
  label:'透视纹理插值',subject:'cs',
  intro:'在同一个屏幕像素对照仿射插值与透视正确插值，核对纹理的最近采样。',
};
const stages=['屏幕重心权重','乘以 1/w','加权求和','除以分母'];
const modes={affine:'屏幕直接插值',corrected:'透视正确插值'};
const [screenWidth,screenHeight]=uvScreenSize;
const print=value=>String(Number(value.toFixed(6)));
const pair=values=>'('+values.map(print).join(', ')+')';
const texelKey=values=>values.join(',');
const depthEquals=(a,b)=>a.every((value,index)=>value===b[index]);

export function perspectiveUvPage(back='',related='') {
  const series=back.includes('data-series-return')?'':link('#/computer-visual/series/spatial',icon('cube')+'二维与三维实验','text-link');
  return '<article class="page uv-page" data-lab="perspectiveUv">'
    + '<header class="uv-hero"><div class="uv-hero-copy"><h1>透视纹理插值</h1>'
    + '<p>点选一个像素，看看同一块纹理如何落到斜面上。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/perspective-uv-shiji-mobile.webp">'
    + '<img src="assets/perspective-uv-shiji.webp" width="746" height="175" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="uv-breadcrumb" aria-label="实验位置">'
    + series+back
    + '</nav><div id="simulation-host"></div>'+related+'</article>';
}

export function perspectiveUvThumbnail() {
  return '<img src="assets/perspective-uv-shiji-mobile.webp" width="130" height="46" alt="" loading="lazy">';
}

function mapMarkup(mode,title) {
  const points=uvScreenVertices.map(([x,y])=>(x+.5)+','+(y+.5)).join(' ');
  return '<figure class="uv-map" data-uv-mode="'+mode+'"><div class="uv-map-area">'
    + '<canvas data-uv-raster="'+mode+'" width="'+screenWidth+'" height="'+screenHeight+'" aria-hidden="true"></canvas>'
    + '<svg class="uv-outline" viewBox="0 0 '+screenWidth+' '+screenHeight+'" aria-hidden="true"><polygon points="'+points+'"/>'
    + uvScreenVertices.map(([x,y])=>'<circle cx="'+(x+.5)+'" cy="'+(y+.5)+'" r="3"/>').join('')+'</svg>'
    + uvScreenVertices.map(([x,y],index)=>'<span class="uv-vertex" aria-hidden="true" style="--uv-x:'+((x+.5)/screenWidth*100)
      +'%;--uv-y:'+((y+.5)/screenHeight*100)+'%">'+ 'ABC'[index] +'</span>').join('')
    + '<span class="uv-crosshair" aria-hidden="true"></span>'
    + '<button type="button" data-uv-probe aria-label="'+title+'，选择屏幕像素" aria-describedby="uv-pick-help"></button></div>'
    + '<figcaption>'+title+'</figcaption></figure>';
}

function textureMarkup() {
  const [width,height]=uvTextureSize;
  const cells=[];
  for(let y=0;y<height;y++) {
    for(let x=0;x<width;x++) {
      const rgb=uvTextureColor(x,y);
      cells.push('<span data-uv-texel="'+x+','+y+'" style="--uv-cell:rgb('+rgb.join(',')+')" aria-hidden="true"></span>');
    }
  }
  return '<div class="uv-texture-grid" data-uv-texture role="img">'+cells.join('')+'</div>';
}

function workbench() {
  return '<div class="uv-workbench"><section class="uv-controls" aria-label="顶点深度">'
    + '<div class="uv-presets" role="group" aria-label="倾斜场景">'
    + uvDepthPresets.map(({id,label})=>'<button type="button" data-uv-preset="'+id+'" aria-pressed="false">'+label+'</button>').join('')
    + '</div><div class="uv-ranges">'+[1,2].map(index=>'<label for="uv-depth-'+index+'"><span>'+ 'ABC'[index] +' 深度 <var>w</var></span>'
      + '<input type="range" id="uv-depth-'+index+'" data-uv-depth="'+index+'" min="1" max="6" step="0.5">'
      + '<output for="uv-depth-'+index+'" data-uv-depth-output="'+index+'"></output></label>').join('')+'</div></section>'
    + '<div class="uv-visuals"><section class="uv-screen" aria-labelledby="uv-screen-title"><header><h2 id="uv-screen-title">'
    + icon('graph')+'屏幕像素</h2><p data-uv-pixel></p></header><div class="uv-maps">'
    + Object.entries(modes).map(([mode,title])=>mapMarkup(mode,title)).join('')+'</div>'
    + '<p id="uv-pick-help">点击任一三角面选像素，或聚焦画面后按方向键移动。改变深度时保留屏幕轮廓。</p>'
    + '<p data-uv-pick-message role="status"></p></section>'
    + '<section class="uv-texture" aria-labelledby="uv-texture-title"><h2 id="uv-texture-title">'+icon('layers')+'二维纹理</h2>'
    + '<div class="uv-texture-layout">'+textureMarkup()+'<dl class="uv-sample-key">'
    + '<div data-uv-key="affine"><dt>直接插值</dt><dd><code data-uv-affine></code><span data-uv-affine-cell></span></dd></div>'
    + '<div data-uv-key="corrected"><dt>透视正确</dt><dd><code data-uv-corrected></code><span data-uv-corrected-cell></span></dd></div>'
    + '</dl></div><p>最近格坐标从左上角的 (0, 0) 开始，<var>v</var> 向下。</p></section></div>'
    + '<div class="uv-transport" role="group" aria-label="公式播放控制">'
    + '<button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" data-playback="next">下一步</button>'
    + '<button type="button" class="uv-primary" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<label for="uv-progress"><span>步骤 <output data-playback-position></output></span>'
    + '<input id="uv-progress" type="range" min="0" value="0" data-playback-range></label></div>'
    + '<section class="uv-formulas" aria-labelledby="uv-formula-title"><h2 id="uv-formula-title">计算过程</h2>'
    + '<ol>'+stages.map((title,index)=>'<li><button type="button" data-uv-go="'+index+'"><span>'+(index+1)+'</span>'+title+'</button></li>').join('')
    + '</ol><div class="uv-formula-details" data-uv-stage></div></section>'
    + '<nav class="uv-links" aria-label="可复现记录与编程练习">'
    + '<a data-uv-code class="uv-primary">'+icon('code')+'用代码复算此像素</a>'
    + '<a data-uv-replay>打开当前帧</a><button type="button" data-uv-download>'+icon('download')+'导出像素记录</button>'
    + '</nav><p data-uv-download-status role="status"></p></div>';
}

function tabulate(headers,rows) {
  return '<table><thead><tr>'+headers.map(title=>'<th scope="col">'+title+'</th>').join('')+'</tr></thead><tbody>'
    +rows.map(([title,...values])=>'<tr><th scope="row">'+title+'</th>'+values.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')
    +'</tbody></table>';
}

function formulaDetail(step,config,metrics,cells) {
  let note,table;
  if(step===0) {
    note='由选中像素在屏幕三角形中的位置得到重心权重 λ。三项权重相加等于 1。';
    table=tabulate(['顶点','屏幕权重 λ','裁剪 w','顶点 UV'],
      config.weights.map((value,index)=>['ABC'[index],print(value),print(config.w[index]),pair(uvVertices[index])]));
  } else if(step===1) {
    note='每个顶点的纹理坐标和屏幕权重分别乘以该顶点的 1/w。';
    table=tabulate(['顶点','1/w','(u/w, v/w)','λ/w'],metrics.reciprocal.map((value,index)=>
      ['ABC'[index],print(value),pair(uvVertices[index].map(component=>component*value)),print(metrics.reweighted[index])]));
  } else if(step===2) {
    note='对三项 λ/w 求和，得到分母 '+print(metrics.denominator)+'。分别加总 U 和 V 的贡献，得到分子 '+pair(metrics.numerator)+'。';
    table=tabulate(['顶点','λ/w','(λu/w, λv/w)'],metrics.contributions.map((values,index)=>
      ['ABC'[index],print(metrics.reweighted[index]),pair(values)]));
  } else {
    note='分子 '+pair(metrics.numerator)+' ÷ '+print(metrics.denominator)+' = '+pair(metrics.perspectiveUv)+'。以未舍入的 UV 选择最近纹理格。';
    table=tabulate(['方式','UV','最近纹理格'],[[modes.affine,pair(metrics.affineUv),pair(cells.affine)],
      [modes.corrected,pair(metrics.perspectiveUv),pair(cells.corrected)]]);
  }
  return '<p>'+note+'</p>'+table;
}

let coveredPixels;
function rasterSamples() {
  if (coveredPixels) return coveredPixels;
  coveredPixels=[];
  for(let y=0;y<screenHeight;y++) {
    for(let x=0;x<screenWidth;x++) {
      const weights=uvScreenWeights([x,y]);
      if(weights) coveredPixels.push({index:(y*screenWidth+x)*4,weights});
    }
  }
  return coveredPixels;
}

function paintRaster(canvases,w) {
  const contexts=canvases.map(canvas=>canvas.getContext('2d'));
  if(contexts.some(context=>!context)) return;
  const images=contexts.map(context=>context.createImageData(screenWidth,screenHeight));
  for (const {index,weights} of rasterSamples()) {
    const point=interpolatePerspectiveUv(weights,w);
    const samples=[point.affineUv,point.perspectiveUv];
    for (const [i,image] of images.entries()) {
      const [r,g,b]=uvTextureColor(...uvNearestTexel(samples[i],uvTextureSize));
      image.data[index]=r;
      image.data[index+1]=g;
      image.data[index+2]=b;
      image.data[index+3]=255;
    }
  }
  for (const [index,context] of contexts.entries()) {
    context.putImageData(images[index],0,0);
    canvases[index].dataset.uvRasterDepth=w.join(',');
  }
}

export function mountPerspectiveUv(host,{session,onSuspend}={}) {
  const parameters=session?.parameters;
  const restored=uvExperimentConfig(parameters?.w,parameters?.pixel);
  let config=restored??uvExperimentConfig(uvDepthPresets[1].w,uvDefaultPixel);
  let previousStep=null,pendingRaster=null;
  host.innerHTML=workbench();
  const root=host.firstElementChild;
  const q=selector=>root.querySelector(selector);
  const depthInputs=[...root.querySelectorAll('[data-uv-depth]')];
  const maps=[...root.querySelectorAll('.uv-map')];
  const canvases=[...root.querySelectorAll('[data-uv-raster]')];
  const texture=q('[data-uv-texture]');
  const details=q('[data-uv-stage]');
  const signals=new AbortController(),options={signal:signals.signal};
  const view=root.ownerDocument.defaultView;

  function paint(step) {
    const metrics=interpolatePerspectiveUv(config.weights,config.w);
    const cells={affine:uvNearestTexel(metrics.affineUv,uvTextureSize),corrected:uvNearestTexel(metrics.perspectiveUv,uvTextureSize)};
    const pixelLabel='像素 '+pair(config.pixel);
    q('[data-uv-pixel]').textContent=pixelLabel;
    for (const map of maps) {
      map.style.setProperty('--uv-probe-x',(config.pixel[0]+.5)/screenWidth*100+'%');
      map.style.setProperty('--uv-probe-y',(config.pixel[1]+.5)/screenHeight*100+'%');
      map.querySelector('[data-uv-probe]').setAttribute('aria-label',modes[map.dataset.uvMode]+'，'+pixelLabel+'，选择屏幕像素');
    }
    for (const [mode,uv] of [['affine',metrics.affineUv],['corrected',metrics.perspectiveUv]]) {
      q('[data-uv-'+mode+']').textContent=pair(uv);
      q('[data-uv-'+mode+'-cell]').textContent='格 '+pair(cells[mode]);
    }
    for (const cell of texture.children) {
      cell.toggleAttribute('data-uv-affine-texel',cell.dataset.uvTexel===texelKey(cells.affine));
      cell.toggleAttribute('data-uv-corrected-texel',cell.dataset.uvTexel===texelKey(cells.corrected));
    }
    texture.setAttribute('aria-label','8×8 二维纹理。直接插值取格 '+pair(cells.affine)+'，透视正确插值取格 '+pair(cells.corrected)+'。');
    for (const button of root.querySelectorAll('[data-uv-go]')) {
      if (Number(button.dataset.uvGo)===step) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    details.dataset.uvStage=String(step);
    details.innerHTML=formulaDetail(step,config,metrics,cells);
    if (previousStep!==null && previousStep!==step && !view.matchMedia('(prefers-reduced-motion: reduce)').matches
        && !root.ownerDocument.body.classList.contains('reduce-motion')) {
      details.animate([{opacity:.56,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:250,easing:'ease-out'});
    }
    previousStep=step;
    q('[data-uv-replay]').href=perspectiveUvReplayHref(config,step);
    q('[data-uv-code]').href=perspectiveUvCodingHref(config,step);
    q('[data-uv-download-status]').textContent='';
  }

  function updateControls() {
    for (const field of depthInputs) {
      const index=Number(field.dataset.uvDepth);
      field.value=String(config.w[index]);
      q('[data-uv-depth-output="'+index+'"]').value=print(config.w[index]);
    }
    for (const button of root.querySelectorAll('[data-uv-preset]')) {
      const preset=uvDepthPresets.find(({id})=>id===button.dataset.uvPreset);
      button.setAttribute('aria-pressed',String(depthEquals(config.w,preset.w)));
    }
  }

  updateControls();
  paintRaster(canvases,config.w);
  const playback=bindPlayback(root,{getMax:()=>uvFrameCount-1,initialStep:restored?session.step??0:0,interval:1100,onFrame:paint});
  const message=q('[data-uv-pick-message]');
  function setState(w,pixel) {
    const next=uvExperimentConfig(w,pixel);
    if(!next) {
      message.textContent='这个像素在三角形外，请在彩色面内选取。';
      return;
    }
    message.textContent='';
    const changed=!depthEquals(config.w,next.w);
    config=next;
    if(changed) {
      updateControls();
      if(pendingRaster===null) pendingRaster=view.requestAnimationFrame(()=>{
        pendingRaster=null;
        paintRaster(canvases,config.w);
      });
    }
    playback.seek(playback.state().step);
  }

  root.addEventListener('input',event=>{
    const index=Number(event.target.dataset.uvDepth);
    if(index!==1&&index!==2) return;
    const w=config.w.slice();
    w[index]=Number(event.target.value);
    setState(w,config.pixel);
  },options);

  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const preset=uvDepthPresets.find(item=>item.id===button.dataset.uvPreset);
    if (preset) setState(preset.w,config.pixel);
    else if (button.dataset.uvGo!==undefined) playback.seek(Number(button.dataset.uvGo));
    else if (button.hasAttribute('data-uv-probe')&&event.detail>0) {
      const rect=button.getBoundingClientRect();
      setState(config.w,[Math.floor((event.clientX-rect.left)/rect.width*screenWidth),Math.floor((event.clientY-rect.top)/rect.height*screenHeight)]);
    } else if (button.hasAttribute('data-uv-download')) {
      const evidence=perspectiveUvEvidence(config,playback.state().step);
      const downloaded=downloadText('透视纹理像素记录.json',JSON.stringify(evidence,null,2)+'\n','application/json');
      q('[data-uv-download-status]').textContent=downloaded?'已导出当前像素和步骤。':'下载未完成，请重试。';
    }
  },options);

  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  root.addEventListener('keydown',event=>{
    const movement=arrows[event.key];
    if (!movement||!event.target.hasAttribute('data-uv-probe')) return;
    event.preventDefault();
    setState(config.w,config.pixel.map((value,index)=>value+movement[index]*(event.shiftKey?5:1)));
  },options);

  return ()=>{
    onSuspend?.({parameters:uvExperimentConfig(config.w,config.pixel),step:playback.state().step});
    if(pendingRaster!==null) view.cancelAnimationFrame(pendingRaster);
    playback.dispose();
    signals.abort();
    root.remove();
  };
}
