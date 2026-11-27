import { esc } from '../components/ui.js';

// The artwork and labels occupy separate areas. Only the right-hand layer
// changes as a model advances; the instrument and coordinate system stay put.
const plates = {
  integratingFactor: ['./assets/bench-integratingFactor.jpg', '#336a4c'],
  avlRotation: ['./assets/bench-avlRotation.jpg', '#335f80'],
  pipelineCycle: ['./assets/bench-pipelineCycle.jpg', '#335f80'],
  phasePortrait: ['./assets/bench-phasePortrait.jpg', '#336a4c'],
  boundaryGrid: ['./assets/bench-boundaryGrid.jpg', '#336a4c'],
  deadlockBench: ['./assets/bench-deadlockBench.jpg', '#335f80'],
  windowSpectrum: ['./assets/bench-windowSpectrum.jpg', '#416b50'],
  quarterWaveMatch: ['./assets/bench-quarterWaveMatch.jpg', '#87502a'],
  externalMerge: ['./assets/bench-externalMerge.jpg', '#36648a'],
  priorShift: ['./assets/bench-priorShift.jpg', '#27716c'],
  trendDifference: ['./assets/bench-trendDifference.jpg', '#1f716d'],
  spinAnalyzer: ['./assets/bench-spinAnalyzer.jpg', '#95552c'],
  deletedResidual: ['./assets/bench-deletedResidual.jpg', '#1f716d'],
};

export function benchText(x, y, value, attributes = '') {
  return '<text x="' + x + '" y="' + y + '" ' + attributes + '>' + esc(String(value)) + '</text>';
}

export function benchScene(id, { label, kicker, value, unit = '', detail = '', drawing }) {
  const [image, ink] = plates[id];
  const compact = globalThis.matchMedia?.('(max-width: 760px)').matches === true;
  const plate = '<image href="' + image + '" x="0" y="0" width="800" height="480" preserveAspectRatio="none"/>';
  // Keep the subject's instrument visible before scrolling right to inspect the plot.
  const background = compact
    ? '<rect width="464" height="580" fill="#f7f1e8"/><svg x="154" y="25" width="124" height="78" viewBox="0 180 360 300">' + plate + '</svg>'
    : plate;
  const valueStyle = compact && String(value).length > 6 ? 'font-size="37"' : 'font-size="49"';
  return '<svg class="advanced-svg expansion-lab-plot bench-scene" viewBox="' + (compact ? '0 0 464 580' : '0 0 800 480') + '" role="img" aria-label="' + esc(label) + '">'
    + background
    + (compact ? '<g transform="translate(-6,-9) scale(.83)">' : '<g>')
    + '<g font-family="NotoSC,sans-serif" fill="' + ink + '">'
    + benchText(28, 50, kicker, 'font-size="21" font-weight="600"')
    + benchText(28, 109, value, valueStyle + ' font-weight="650"')
    + (unit || detail ? benchText(30, 148, [unit, detail].filter(Boolean).join(' · '), 'font-size="17"') : '')
    + '</g></g><g' + (compact ? ' transform="translate(-316,110)"' : '') + ' font-family="NotoSC,sans-serif" fill="#243e39" font-size="18">' + drawing + '</g></svg>';
}
