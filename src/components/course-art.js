import { expansionDefinitions } from '../labs/expansion.js';
import { advancedMiniSVG } from '../labs/advanced.js';
import { icon } from './ui.js';
import { courseDiagram } from './course-diagrams.js';
const novemberCourses=['math-complex','math-optimization','cs-sequences','cs-trees','cs-graphs','cs-architecture','cs-memory','cs-compilers','physics-statics','physics-transport','data-exploration','data-evaluation'];

// Each rectangle contains one illustration only. The boards are 1536 × 1024;
// their page headings, course captions and neighbouring artwork stay outside
// these viewports. Keep mappings explicit so unrelated courses never share art.
export const courseArtRegions = Object.freeze({
  'math-basics':        { board: 'math',    box: [18, 142, 374, 305] },
  'math-geometry':      { board: 'math',    box: [423, 140, 330, 305] },
  'math-linear':        { board: 'math',    box: [783, 202, 365, 235] },
  'math-calculus':      { board: 'math',    box: [1160, 140, 363, 307] },
  'math-probability':   { board: 'math',    box: [18, 560, 374, 303] },
  'math-discrete':      { board: 'math',    box: [410, 561, 342, 300] },
  'math-modeling':      { board: 'math',    box: [782, 562, 360, 299] },
  'cs-programming':    { board: 'cs',      box: [24, 155, 362, 325] },
  'cs-algorithms':     { board: 'cs',      box: [418, 158, 374, 322] },
  'cs-data':           { board: 'cs',      box: [800, 141, 332, 338] },
  'cs-web':            { board: 'cs',      box: [1151, 150, 375, 327] },
  'cs-database':       { board: 'cs',      box: [22, 555, 365, 329] },
  'cs-systems':        { board: 'cs',      box: [410, 546, 370, 340] },
  'cs-engineering':    { board: 'cs',      box: [792, 586, 360, 298] },
  'physics-motion':     { board: 'physics', box: [15, 141, 492, 305] },
  'physics-waves':      { board: 'physics', box: [538, 125, 468, 329] },
  'physics-circuits':   { board: 'physics', box: [1030, 146, 490, 306] },
  'physics-thermal':    { board: 'physics', box: [9, 575, 517, 330] },
  'physics-control':    { board: 'physics', box: [540, 570, 452, 335] },
  'physics-engineering': { board: 'physics', box: [1005, 538, 531, 387] },
  'data-quality':       { board: 'data',    box: [24, 134, 493, 329] },
  'data-inference':     { board: 'data',    box: [544, 153, 456, 313] },
  'data-regression':    { board: 'data',    box: [1036, 132, 478, 328] },
  'data-classification': { board: 'data',    box: [18, 550, 492, 353] },
  'data-timeseries':    { board: 'data',    box: [532, 567, 471, 332] },
  'data-communication': { board: 'data',    box: [1021, 545, 493, 357] },
});

const coreArtCourses = [
  'math-multivariable', 'math-algebraic-structures', 'math-real-analysis', 'cs-computability',
  'cs-concurrent', 'cs-ai-foundations', 'physics-rotation', 'physics-thermodynamics',
  'physics-modern', 'data-pipeline', 'data-statistical-models', 'data-model-training',
];

const bridgeArtCourses = [
  'math-proof', 'math-spectral', 'math-vector-calculus', 'math-random-variables',
  'cs-program-design', 'cs-os', 'cs-hci', null,
  'physics-measurement', 'physics-electromagnetism', 'physics-quantum', null,
  'data-features', 'data-logistic', 'data-model-explanation', null,
];

const advancedArtCourses = [
  'math-complex-analysis', 'cs-complexity', 'physics-analytical-mechanics', 'data-dimension',
  'math-metric-topology', 'cs-embedded', 'physics-statistical', 'data-neural',
  'math-pde', 'cs-graphics', 'physics-solid-state', 'data-operations',
];

const courseExperiment = Object.fromEntries(Object.entries(expansionDefinitions).map(([id, lab]) => [lab.courseId, id]));
export const courseObservatoryArt = Object.freeze({
  'cs-knowledge-reasoning': ['course-rule-observatory.webp', 632, 149],
  'cs-local-networks': ['course-switch-observatory.webp', 652, 153],
});

let artworkInstance = 0;

export function prepareCourseArt() {
  return null;
}

function boardArt(courseId, file, index, rows = 3) {
  const h = 1024 / rows;
  const x = index % 4 * 384;
  const y = Math.floor(index / 4) * h;
  const clipId = 'course-board-' + courseId + '-' + (++artworkInstance);
  return '<svg class="cv-course-illustration" viewBox="' + [x, y, 384, h].join(' ') + '" aria-hidden="true" focusable="false">'
    + '<defs><clipPath id="' + clipId + '"><rect x="' + x + '" y="' + y + '" width="384" height="' + h + '"/></clipPath></defs>'
    + '<g clip-path="url(#' + clipId + ')"><image href="assets/' + file + '" width="1536" height="1024"/></g></svg>';
}

export function courseArt(courseId,{fallback}={}) {
  if (Object.hasOwn(courseObservatoryArt, courseId)) {
    const [file, width, height] = courseObservatoryArt[courseId];
    return '<svg class="cv-course-illustration" viewBox="0 0 ' + width + ' ' + height + '" aria-hidden="true" focusable="false">'
      + '<image href="assets/' + file + '" width="' + width + '" height="' + height + '"/></svg>';
  }
  const advancedIndex = advancedArtCourses.indexOf(courseId);
  if (advancedIndex >= 0) return boardArt(courseId, 'course-advanced-board.jpg', advancedIndex);
  const bridgeIndex = bridgeArtCourses.indexOf(courseId);
  if (bridgeIndex >= 0) return boardArt(courseId, 'course-bridge-board.jpg', bridgeIndex, 4);
  const coreIndex = coreArtCourses.indexOf(courseId);
  if (coreIndex >= 0) return boardArt(courseId, 'course-core-board.jpg', coreIndex);
  const novelIndex = novemberCourses.indexOf(courseId);
  if (novelIndex >= 0) return boardArt(courseId, 'course-nov-board.webp', novelIndex);
  if (Object.hasOwn(courseExperiment, courseId)) return advancedMiniSVG(courseExperiment[courseId]);
  const region = Object.hasOwn(courseArtRegions, courseId) ? courseArtRegions[courseId] : null;
  if (!region) return courseDiagram(courseId) || fallback || '<span class="cv-course-art-fallback">' + icon('book') + '</span>';
  const [x, y, width, height] = region.box;
  const clipId = 'course-art-clip-' + courseId + '-' + (++artworkInstance);
  return '<svg class="cv-course-illustration" viewBox="' + region.box.join(' ')
    + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">'
    + '<defs><clipPath id="' + clipId + '" clipPathUnits="userSpaceOnUse">'
    + '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height
    + '"/></clipPath></defs><g clip-path="url(#' + clipId + ')">'
    + '<image href="assets/course-' + region.board + '-board.webp" width="1536" height="1024"/>'
    + '</g></svg>';
}
