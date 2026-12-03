export function diffuseStarter(config, modelSource) {
  // Keep the shipped model readable and share the very same formulas with the lab.
  const source = modelSource.replace(/<\/script/giu, '<\\/script');
  const initial = JSON.stringify(config).replace(/</gu, '\\u003c');
  return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>拾迹 · 光照实作</title>
<style>
  :root {color-scheme:dark;background:#05182f;color:#fff5dc;font:17px/1.55 system-ui,sans-serif}
  * {box-sizing:border-box}
  body {max-width:1260px;margin:auto;padding:clamp(13px,3vw,36px)}
  header {border-top:1px solid #6defef;padding:clamp(10px,2.8vw,34px) 12px 13px}
  h1,h2 {margin:0 0 .4rem;border-left:.19em solid #ffd36f;padding-left:.39em;line-height:1.2}
  h1 {font-size:clamp(2rem,5.4vw,4.2rem)}
  h2 {font-size:clamp(1.45rem,2.6vw,2.24rem)}
  p {margin:.4rem 0 .75rem}
  .columns {display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:14px}
  section {min-width:0;border:1px solid #9dc3e2;border-radius:10px;padding:clamp(15px,2.3vw,26px);background:#071f3a}
  .tests {margin-top:14px}
  .field {min-height:44px;display:grid;grid-template-columns:5rem minmax(0,1fr) 3.2rem;align-items:center;gap:.5rem;font-weight:690}
  input {width:100%;min-width:0;margin:0;accent-color:#67edf8}
  input[name=lightAngle] {accent-color:#ffd36f}
  output {font-variant-numeric:tabular-nums;text-align:right}
  select {grid-column:2/-1;min-height:42px;padding:.38rem .66rem;border:1px solid #6defef;border-radius:6px;background:#06192f;color:inherit;font:inherit}
  .readings,.verify {display:flex;flex-wrap:wrap;align-items:center;gap:.8rem;margin-top:.9rem}
  .swatch {width:clamp(69px,13vw,133px);aspect-ratio:1;border:2px solid #fff5dc;border-radius:10px}
  dl {flex:1 0 11rem;margin:0}
  dl div {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 .55rem;padding:.46rem .65rem;border:1px solid #6defef;border-radius:8px}
  dl div+div {margin-top:.54rem;border-color:#ffd36f}
  dd {margin:0;font-weight:690}
  button {min-height:44px;border:0;border-radius:7px;padding:.48rem .85rem;background:#ffd36f;color:#091c30;font:700 1rem/1.2 system-ui,sans-serif;cursor:pointer}
  :focus-visible {outline:2px solid #73f0fa;outline-offset:4px}
  @media (max-width:690px) {.columns{grid-template-columns:1fr}}
</style>
<header><h1>光照实作</h1><p>修改角度和材质，核对输出值。</p></header>
<main>
  <div class="columns">
    <section>
      <h2>输入</h2>
      <form>
        <label class="field" for="normal">法线角度<input id="normal" name="normalAngle" type="range" min="-90" max="90"><output for="normal"></output></label>
        <label class="field" for="light">光源方向<input id="light" name="lightAngle" type="range" min="-180" max="180"><output for="light"></output></label>
        <label class="field" for="strength">光强<input id="strength" name="strength" type="range" min="0" max="100"><output for="strength"></output></label>
        <label class="field" for="material">材质<select id="material" name="material"><option value="slate">青蓝</option><option value="white">白色</option><option value="amber">琥珀</option></select></label>
      </form>
    </section>
    <section>
      <h2>输出</h2>
      <div class="readings"><div class="swatch" aria-hidden="true"></div><dl>
        <div><dt>线性 RGB</dt><dd id="linear"></dd></div>
        <div><dt>8 位 sRGB</dt><dd id="encoded"></dd></div>
      </dl></div>
      <p id="angle"></p>
    </section>
  </div>
  <section class="tests"><h2>自检与修改</h2>
    <p>用文本编辑器打开这份 HTML。找到 <code>shadeDiffuse</code> 查看计算，再给 <code>checks</code> 增加一个用例。</p>
    <div class="verify"><button type="button">运行自检</button><output id="status" role="status">尚未运行自检</output></div>
  </section>
</main>
<script type="module">
// 光照模型与在线实验一致。这个文件可以离线打开。
${source}

// 下载时的实验参数。修改这里可以更换起始场景。
const startingConfig = ${initial};
const form = document.querySelector('form');
const fields = form.elements;
const select = selector => document.querySelector(selector);
const format = value => String(Number(value.toFixed(3)));
Object.entries(startingConfig).forEach(([name, value]) => { fields.namedItem(name).value = value; });

function render() {
  const normalAngle = fields.normalAngle.valueAsNumber;
  const lightAngle = fields.lightAngle.valueAsNumber;
  const strength = fields.strength.valueAsNumber;
  const { angle, input, shading } = diffuseLightingPlan({ normalAngle, lightAngle, strength, material: fields.material.value });
  for (const field of form.querySelectorAll('input')) {
    form.querySelector('output[for="' + field.id + '"]').value = field.value + (field.name === 'strength' ? '%' : '°');
  }
  select('.swatch').style.backgroundColor = 'rgb(' + shading.srgb.join(',') + ')';
  select('#linear').textContent = diffuseResult(input).linearMilli.map(channel => channel / 1000).join(' / ');
  select('#encoded').textContent = shading.srgb.join(' / ');
  select('#angle').textContent = '夹角 ' + format(angle) + '° · 漫反射系数 ' + format(shading.cosine);
}

// 已知答案用例，以便改动模型后重新核对暗部编码、斜照和背光。
const checks = [
  { name:'正照', light:[0,0,1], material:[.001,.5,1], srgb:[3,188,255] },
  { name:'斜照', light:[Math.sqrt(3),0,1], material:[.25,.5,.8], srgb:[99,137,170] },
  { name:'背光', light:[0,0,-1], material:[1,1,1], srgb:[0,0,0] },
];
select('button').addEventListener('click', () => {
  const failures = checks.filter(({ light, material, srgb }) => {
    const result = shadeDiffuse({ normal:[0,0,1], light, material, strength:1 });
    return !result || result.srgb.some((channel, index) => channel !== srgb[index]);
  });
  select('#status').value = failures.length
    ? '自检未通过 · ' + failures.map(({ name }) => name).join('、')
    : '已通过 ' + checks.length + ' 项自检';
});
form.addEventListener('input', render);
render();
</script>
</html>
`;
}
