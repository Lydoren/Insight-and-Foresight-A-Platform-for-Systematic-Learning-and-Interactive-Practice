import { projectionStages } from '../labs/spatial-projection.js';
import { icon } from './ui.js';

export const stageLabels = {
  world: '三维顶点', camera: '相机坐标', projection: '投影缩放', screen: '屏幕像素',
};

const num = n => String(Number(n.toFixed(3)));
const vec = values => '(' + values.map(num).join(', ') + ')';
const factor = n => n < 0 ? '(' + num(n) + ')' : num(n);

export function projectionSummary(trace, step) {
  const { point, offset, cell } = trace;
  const landing = [point.screen.x, point.screen.y];
  const start = step === 'camera' ? '世界坐标 ' + vec(point.world)
    : step === 'projection' ? '相机坐标 ' + vec(point.camera)
    : step === 'screen' ? '偏移 ' + vec(offset) : '(x, y, z) = ' + vec(point.world);
  const label = step === 'camera' ? '相机坐标' : step === 'projection' ? '偏移' : '(u, v) =';
  const end = step === 'camera' ? point.camera : step === 'projection' ? offset : landing;
  return '<span class="sp-brief-start">' + start + '</span><span class="sp-brief-arrow">' + icon('arrow') + '</span>'
    + '<span class="sp-brief-end"><span class="sp-brief-prefix">' + label + ' </span>' + vec(end) + '</span>'
    + (!cell ? '<strong>超出画幅</strong>' : step === 'screen' ? '<strong class="sp-pixel-cell">像素 ' + vec(cell) + '</strong>' : '');
}

function line(title, expression, result) {
  return '<li><strong>' + title + '</strong><span>' + expression + '</span><b>' + result + '</b></li>';
}

function rotateSteps({ config }, { point, rotations }) {
  const axes = [['X', 'y', 'z', 1, 2], ['Y', 'z', 'x', 2, 0], ['Z', 'x', 'y', 0, 1]];
  return {
    lead: '从模型坐标 ' + vec(point.local) + ' 出发。每次旋转保留轴上的分量，另外两个分量按下式更新。',
    rows: axes.map(([axis, a, b, i, j], step) => {
      const input = step ? rotations[step - 1] : point.local;
      const angle = config[axis.toLowerCase()];
      return line('绕 ' + axis + ' 轴更新 (' + a + ', ' + b + ')', 'R(' + num(angle) + '°) · ' + vec([input[i], input[j]])
        + ' ≈ ' + vec([rotations[step][i], rotations[step][j]]), 'P' + ['₁','₂','₃'][step] + ' ≈ ' + vec(rotations[step]));
    }).join(''),
    note: 'R(θ) · (a, b) = (a cos θ − b sin θ, a sin θ + b cos θ)。最后一行给出世界坐标 P。',
  };
}

function cameraSteps({ camera }, { point, relative }) {
  const axes = [['向右 R', 'x', camera.right], ['向上 U', 'y', camera.up], ['向前 F', 'd', camera.forward]];
  return {
    lead: '从相机 C 指向顶点 P 的向量 Δ = ' + vec(point.world) + ' − ' + vec(camera.position) + ' ≈ ' + vec(relative),
    rows: axes.map(([direction, symbol, basis], i) => {
      const expression = basis.map((entry, j) => factor(relative[j]) + ' × ' + factor(entry)).join(' + ');
      return line(direction + ' ' + vec(basis), expression, symbol + ' ≈ ' + num(point.camera[i]));
    }).join(''),
    note: '每行把 Δ 与一个单位方向向量做点积。深度 d 只取向前的分量，侧向移动不会改变它。',
  };
}

function scaleSteps({ config, view }, { point, divisor, offset }) {
  const perspective = view.mode === 'perspective';
  const f = view.focalLength;
  return {
    lead: '画幅 ' + view.width + ' × ' + view.height + '。像素焦距 f = ' + view.height + ' ÷ 2 × ' + num(config.focal) + ' = ' + num(f) + ' px。',
    rows: line('投影比例', 's = f ÷ ' + (perspective ? 'd' : 'D') + ' = ' + num(f) + ' ÷ ' + num(divisor), 's ≈ ' + num(point.screen.scale))
      + line('向右偏移', 'x × s ≈ ' + num(point.camera[0]) + ' × ' + num(point.screen.scale), 'Δx ≈ ' + num(offset[0]) + ' px')
      + line('向上偏移', 'y × s ≈ ' + num(point.camera[1]) + ' × ' + num(point.screen.scale), 'Δy ≈ ' + num(offset[1]) + ' px'),
    note: perspective ? '透视投影除以各点的深度 d。同样大小的物体越远，投影越小。'
      : '此处正交投影用相机到原点的距离 D 统一缩放。同一画面中，比例不随顶点深度变化。',
  };
}

function screenSteps({ view }, { point, center, offset, cell, thousandths }) {
  const { x, y } = point.screen;
  return {
    lead: '从画面中心 ' + vec(center) + ' 出发。列向右增加，行向下增加，所以纵向偏移要用减法。',
    rows: line('水平位置', 'u = ' + center[0] + ' + ' + factor(offset[0]), 'u ≈ ' + num(x) + ' px')
      + line('垂直位置', 'v = ' + center[1] + ' − ' + factor(offset[1]), 'v ≈ ' + num(y) + ' px')
      + line('向下取整', '0 ≤ u &lt; ' + view.width + '，0 ≤ v &lt; ' + view.height, cell ? '⌊u⌋ = ' + cell[0] + '，⌊v⌋ = ' + cell[1] : '不在画幅内'),
    note: '编程题使用向上为正的网格，直接换算连续位置 (3u ÷ ' + view.width + ', 3 − 3v ÷ ' + view.height
      + ')，以千分之一格为单位输出 [' + thousandths.join(', ') + ']。',
  };
}

const calculations = { world: rotateSteps, camera: cameraSteps, projection: scaleSteps, screen: screenSteps };
export function projectionCalculation(scene, trace, step) {
  const { lead, rows, note } = calculations[step](scene, trace);
  return '<h2>第 ' + (projectionStages.indexOf(step) + 1) + ' 步 · ' + stageLabels[step] + ' · 顶点 ' + trace.point.id + '</h2>'
    + '<p>' + lead + '</p><ol>' + rows + '</ol><p>' + note + '</p>';
}
