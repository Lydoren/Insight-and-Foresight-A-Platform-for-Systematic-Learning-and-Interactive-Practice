import { normalizeStudioState } from '../tools/computer-studio.js';

const storageKey = 'zhiwei-computer-studio-v1';
export function readStudioState() {
  try {
    return normalizeStudioState(JSON.parse(window.localStorage.getItem(storageKey)));
  } catch {
    return normalizeStudioState(null);
  }
}

export function saveStudioState(state) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(normalizeStudioState(state)));
    return true;
  } catch {
    return false;
  }
}
