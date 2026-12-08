export const maxImageSide = 2048;
export const defaultResizeOptions = Object.freeze({
  width: 640, height: 640, mode: 'cover', focusX: 0.5, focusY: 0.5, background: null,
});
export const resizePresets = Object.freeze([
  { id: 'square', title: '方形', width: 640, height: 640 },
  { id: 'wide', title: '宽屏', width: 960, height: 540 },
  { id: 'portrait', title: '竖屏', width: 540, height: 960 },
]);
const modes = new Set(['cover', 'contain', 'stretch']);
const isDimension = (size, max) => Number.isInteger(size) && size > 0 && size <= max;
const validFocus = value => Number.isFinite(value) && value >= 0 && value <= 1;

export function resizeGeometry(sourceWidth, sourceHeight, options) {
  const { width, height, mode, focusX, focusY } = options;
  if (![width, height].every(value => isDimension(value, maxImageSide))
    || ![sourceWidth, sourceHeight].every(value => isDimension(value, Number.MAX_SAFE_INTEGER))
    || !modes.has(mode) || ![focusX, focusY].every(validFocus)) return null;

  if (mode === 'cover') {
    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    const cropWidth = Math.min(sourceWidth, width / scale);
    const cropHeight = Math.min(sourceHeight, height / scale);
    return {
      source: [(sourceWidth - cropWidth) * focusX, (sourceHeight - cropHeight) * focusY, cropWidth, cropHeight],
      destination: [0, 0, width, height],
    };
  }
  if (mode === 'contain') {
    const scale = Math.min(width / sourceWidth, height / sourceHeight);
    const scaledWidth = Math.min(width, sourceWidth * scale);
    const scaledHeight = Math.min(height, sourceHeight * scale);
    return {
      source: [0, 0, sourceWidth, sourceHeight],
      destination: [(width - scaledWidth) / 2, (height - scaledHeight) / 2, scaledWidth, scaledHeight],
    };
  }
  return { source: [0, 0, sourceWidth, sourceHeight], destination: [0, 0, width, height] };
}

export function resizeBatch(presetIds, options) {
  const choices = resizePresets.filter(({ id }) => presetIds.includes(id));
  if (presetIds.includes('current')) choices.push(options);
  const entries = new Map();
  for (const { width, height } of choices) {
    if (![width, height].every(value => isDimension(value, maxImageSide))) continue;
    const name = width + 'x' + height;
    if (!entries.has(name)) entries.set(name, { width, height, filename: 'image-' + name + '.png' });
  }
  return [...entries.values()];
}
