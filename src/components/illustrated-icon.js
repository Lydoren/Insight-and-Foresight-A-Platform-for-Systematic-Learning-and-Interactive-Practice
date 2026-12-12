import { shellArt } from './shell-art.js';

const names = new Set(['home','course','lab','graph','practice','project','notes','search','code','research','systems','data','calendar','journal','settings','image-resize']);

export function illustratedIcon(name) {
  if (!names.has(name)) return '';
  return '<img class="illustrated-icon" src="assets/learning-icons/'+name+'.webp" width="128" height="128" alt="" decoding="async">';
}

// Nine 64 px tiles, in the same order as learning-icons/navigation.webp.
const navTiles = ['home','lab','course','graph','practice','project','notes','code','research'];
export function smallIllustratedIcon(name) {
  const tile = navTiles.indexOf(name);
  if (tile < 0) return illustratedIcon(name);
  const position = 100 * tile / (navTiles.length - 1);
  return '<img class="illustrated-icon nav-tile" src="' + shellArt('learning-icons/navigation.webp') + '" width="23" height="23"'
    + ' alt="" style="object-position:' + position + '% center" decoding="async">';
}
