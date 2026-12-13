import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adjacentProjectionStep, cameraCoordinates, encodeProjection, pixelCell, projectionDerivation,
  projectionStages, screenProjection, spatialProjection,
} from '../src/labs/spatial-projection.js';
import { projectionCodingCase } from '../src/tools/coding-lab-bridge.js';
import { spatialComputingPage } from '../src/pages/spatial-computing.js';
import { screenDiagram, worldDiagram } from '../src/components/spatial-diagrams.js';

function close(actual, expected) {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-9,
    JSON.stringify(actual) + ' ≠ ' + JSON.stringify(expected)));
}

test('相机正对原点时，逐项验算横纵深、像素中心偏移与千分格编码', () => {
  const scene = spatialProjection({ yaw: 0, pitch: 0, vertex: 6 });
  const trace = projectionDerivation(scene);
  assert.equal(trace.point.id, 'A');
  close(trace.relative, [1, 7, 1]);
  close(trace.terms[0], [1, 0, 0]);
  close(trace.terms[1], [0, 0, 1]);
  close(trace.terms[2], [0, 7, 0]);
  close(trace.point.camera, [1, 1, 7]);
  assert.equal(trace.divisor, 7);
  assert.equal(trace.point.screen.scale, 75);
  close(trace.offset, [75, 75]);
  close(trace.center, [210, 150]);
  assert.deepEqual(trace.cell, [285, 75]);
  close(trace.grid, [285 / 140, 2.25]);
  assert.deepEqual(trace.thousandths, [2036, 2250]);
  close(cameraCoordinates(trace.rayStart, scene.camera), [0, 0, 0]);
  close(cameraCoordinates(trace.onPlane, scene.camera), [1/7, 1/7, 1]);
});

test('正交投影使用相机距离，平行射线落在同一基准平面上', () => {
  const scene = spatialProjection({ mode: 'orthographic', yaw: 0, pitch: 0, vertex: 6 });
  const trace = projectionDerivation(scene);
  assert.equal(trace.divisor, 6);
  close(trace.offset, [87.5, 87.5]);
  close([trace.point.screen.x, trace.point.screen.y], [297.5, 62.5]);
  assert.deepEqual(trace.cell, [297, 62]);
  assert.deepEqual(trace.thousandths, [2125, 2375]);
  close(cameraCoordinates(trace.rayStart, scene.camera), [1, 1, 0]);
  close(cameraCoordinates(trace.onPlane, scene.camera), [1, 1, 1]);
});

test('旋转按 X、Y、Z 累积，每步保留中间点', () => {
  const trace = projectionDerivation(spatialProjection({ x: 90, y: 90, z: 90, vertex: 6 }));
  close(trace.point.local, [1, 1, 1]);
  close(trace.rotations[0], [1, -1, 1]);
  close(trace.rotations[1], [1, -1, -1]);
  close(trace.rotations[2], [1, 1, -1]);
  close(trace.rotations[2], trace.point.world);
});

test('像素按左闭右开区间取整，保留越界点的连续投影和编程题输出', () => {
  const view = { width: 420, height: 300 };
  assert.deepEqual(pixelCell({ x:0, y:0 }, view), [0, 0]);
  assert.deepEqual(pixelCell({ x:419.999, y:299.999 }, view), [419, 299]);
  for (const point of [null, { x:420, y:42 }, { x:12, y:300 }, { x:-0.001, y:299 }, { x:0, y:NaN }]) {
    assert.equal(pixelCell(point, view), null);
  }
  const trace = projectionDerivation(spatialProjection({ yaw:0, pitch:0, distance:3.5, focal:4.8, vertex:5 }));
  assert.equal(trace.cell, null);
  close([trace.point.screen.x, trace.point.screen.y], [498, -138]);
  assert.deepEqual(trace.thousandths, [3557, 4380]);
});

test('任意视角和模型下，取景平面交点与三维顶点同像，画面与代码练习使用同一份全精度数据', () => {
  for (const object of ['cube', 'pyramid']) for (const mode of ['perspective', 'orthographic']) {
    for (const yaw of [-180, -73, 0, 45, 180]) for (const pitch of [-80, 0, 48, 80]) {
      const config = { object, mode, yaw, pitch, x:21, y:42, z:-61, focal:4.4, distance:3.6 };
      const expected = projectionCodingCase(encodeProjection(config)).expected;
      for (const [vertex, answer] of expected.entries()) {
        const scene = spatialProjection({ ...config, vertex });
        const trace = projectionDerivation(scene);
        close(trace.terms.map(terms => terms.reduce((sum, term) => sum + term)), trace.point.camera);
        const onPlane = cameraCoordinates(trace.onPlane, scene.camera);
        close([onPlane[2]], [1]);
        const projected = screenProjection(onPlane, scene.view);
        close([projected.x, projected.y], [trace.point.screen.x, trace.point.screen.y]);
        assert.deepEqual(trace.thousandths, answer.grid);
      }
    }
  }
});

test('四步推演可以沿原路返回，起点和终点不会循环跳转', () => {
  assert.deepEqual(projectionStages, ['world', 'camera', 'projection', 'screen']);
  let step = 'world';
  assert.equal(adjacentProjectionStep(step, -1), step);
  for (const id of projectionStages.slice(1)) assert.equal(step = adjacentProjectionStep(step, 1), id);
  assert.equal(adjacentProjectionStep(step, 1), step);
  for (const id of projectionStages.slice(0, -1).reverse()) assert.equal(step = adjacentProjectionStep(step, -1), id);
});

test('回放阶段定位到代入式，代码练习仍只接收真实实验参数', () => {
  const encoded = encodeProjection({ yaw:0, pitch:0, vertex:6 });
  const expressions = [
    ['模型坐标 (1, 1, 1)', '绕 Y 轴更新 (z, x)', 'P₃ ≈ (1, 1, 1)'],
    ['Δ = (1, 1, 1) − (0, -6, 0) ≈ (1, 7, 1)', '向前 F (0, 1, 0)', 'd ≈ 7'],
    ['s = f ÷ d = 525 ÷ 7', 's ≈ 75', 'Δx ≈ 75 px'],
    ['u = 210 + 75', 'v = 150 − 75', '⌊u⌋ = 285，⌊v⌋ = 75', '[2036, 2250]'],
  ];
  for (const [index, stage] of projectionStages.entries()) {
    const html = spatialComputingPage(encoded + '&stage=' + stage);
    assert.ok(html.includes('data-spatial-current="' + stage + '"'));
    assert.ok(html.includes('data-spatial-step="' + stage + '" aria-pressed="true"'));
    assert.match(html, /data-spatial-explain aria-controls="sp-math"/);
    assert.match(html, /href="#\/map\/node\/n-cs-graphics-projection"/);
    const formula = html.match(/<section id="sp-math".*?<\/section>/u)?.[0];
    for (const part of expressions[index]) assert.ok(formula?.includes(part), part);
    assert.equal((formula.match(/<li>/gu) || []).length, 3);
    assert.ok(html.replaceAll('&amp;', '&').includes('/' + encoded + '"'));
  }
  const ortho = spatialComputingPage('yaw=0&pitch=0&mode=orthographic&stage=projection');
  assert.match(ortho, /s = f ÷ D = 525 ÷ 6/);
  assert.match(ortho, /Δy ≈ 87.5 px/);
  const fallback = spatialComputingPage('stage=__proto__');
  assert.match(fallback, /data-spatial-current="world"/);
});

test('越界时保留读数，不在近边缘的位置虚标顶点，三维射线和画框线仍可追踪', () => {
  const scene = spatialProjection({ yaw:0, pitch:0, vertex:5, focal:4.8, distance:3.5 });
  const trace = projectionDerivation(scene);
  for (const compact of [true, false]) {
    const diagram = screenDiagram(scene, 'screen', compact);
    assert.match(diagram, /以左上角为原点的屏幕像素图/);
    assert.doesNotMatch(diagram, /sp-point-active|sp-callout/);
    assert.match(diagram, /sp-projection-line/);
    const world = worldDiagram(scene, { yaw:-179, pitch:70, distance:5, guide:true, step:'camera', compact }, trace);
    assert.doesNotMatch(world + diagram, /NaN|Infinity|undefined/);
    assert.match(world, /sp-selected-ray/);
    assert.match(world, /sp-basis-label/);
  }
  const html = spatialComputingPage(encodeProjection(scene.config) + '&stage=screen');
  assert.match(html, /超出画幅/);
  assert.match(html, /不在画幅内/);
  assert.match(html, /\[3557, 4380\]/);
});
