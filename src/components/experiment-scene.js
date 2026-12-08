import { exerciseSticker } from './exercise-sticker.js';

const scenes = {
  nearClipping: ['near-clipping-shiji', 1260, 663, 590, 427, 'retest'],
  boundedBuffer: ['bounded-buffer-shiji', 1250, 630, 610, 460, 'retry'],
};

export function experimentScene(id, { lesson = false } = {}) {
  const [file, width, height, mobileWidth, mobileHeight, pose] = scenes[id];
  const scene = lesson ? 'lesson-reading-hero-art lesson-reading-generic-art' : 'standalone-experiment-scene';
  const mascot = lesson ? 'lesson-reading-generic-shiji' : 'standalone-experiment-mascot';
  return '<div class="'+scene+'" aria-hidden="true"><picture><source media="(max-width: '+(lesson ? 660 : 680)+'px)"'
    +' srcset="assets/'+file+'-mobile.webp" width="'+mobileWidth+'" height="'+mobileHeight+'">'
    +'<img src="assets/'+file+'.webp" width="'+width+'" height="'+height+'" alt="" fetchpriority="high"></picture>'
    +exerciseSticker(pose, mascot)+'</div>';
}
