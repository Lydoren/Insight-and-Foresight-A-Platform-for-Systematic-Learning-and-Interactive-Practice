import { icon } from './ui.js';

// Inspected illustration boards: 42 has six independent subjects in a 3×2
// grid; 43 has four in a 2×2 grid. Clips exclude neighbouring artwork.
export const projectArtRegions = Object.freeze({
  survey: { file:'assets/project-mixed-v4.webp', box:[0,45,512,445] },
  'image-tool': { file:'assets/project-mixed-v4.webp', box:[520,45,494,415] },
  schedule: { file:'assets/project-mixed-v4.webp', box:[1024,50,512,430] },
  dashboard: { file:'assets/project-mixed-v4.webp', box:[0,540,512,455] },
  model: { file:'assets/project-mixed-v4.webp', box:[518,560,496,430] },
  'learning-web': { file:'assets/project-mixed-v4.webp', box:[1030,530,506,465] },
  'p-motion-record': { file:'assets/project-science-v4.webp', box:[0,0,768,512] },
  'p-measurement-design': { file:'assets/project-science-v4.webp', box:[768,0,768,512] },
  'd-experiment-comparison': { file:'assets/project-science-v4.webp', box:[0,512,768,512] },
  'd-prediction-audit': { file:'assets/project-science-v4.webp', box:[768,512,768,512] },
});

export function projectArt(projectId) {
  const region = Object.hasOwn(projectArtRegions, projectId) ? projectArtRegions[projectId] : null;
  if (!region) return '<span class="project-art-pending" aria-hidden="true">' + icon('cube') + '</span>';
  const [x,y,width,height]=region.box, clipId='project-art-clip-'+projectId;
  return '<svg class="project-illustration" data-project-art="' + projectId + '" viewBox="' + region.box.join(' ')
    + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">'
    + '<defs><clipPath id="' + clipId + '" clipPathUnits="userSpaceOnUse"><rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '"/></clipPath></defs>'
    + '<g clip-path="url(#' + clipId + ')"><image href="' + region.file + '" width="1536" height="1024"/></g></svg>';
}
