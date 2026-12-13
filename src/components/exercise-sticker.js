export const stickerSrc = pose => 'assets/shiji-stickers/' + pose + '.webp';

export function exerciseSticker(pose, className = '', { lazy = false } = {}) {
  return '<img class="exercise-sticker ' + className + '" data-exercise-pose="' + pose
    + '"' + (lazy ? ' loading="lazy"' : '') + ' src="' + stickerSrc(pose) + '" width="360" height="360" alt="" decoding="async">';
}

export function exerciseHeroArt() {
  return '<div class="exercise-hero-visual" aria-hidden="true">'
    + '<img class="exercise-hero-scene" src="assets/exercise-observatory.webp" width="1536" height="512" alt="" fetchpriority="high">'
    + exerciseSticker('try') + '</div>';
}

export function showExerciseSticker(image, pose) {
  if (image.dataset.exercisePose === pose) return;
  image.src = stickerSrc(pose);
  image.dataset.exercisePose = pose;
}
