// The 16 result exercises share a 4 × 4 atlas. Other scenes are drawn from their data.
let artworkSerial = 0;
export function transferArt({ id }) {
  const tile = Number(id.match(/^transfer-nov-([1-9]|1[0-6])$/)?.[1]) - 1;
  if (!Number.isInteger(tile)) return '';
  const x = (tile % 4) * 384;
  const y = Math.floor(tile / 4) * 256;
  const clip = 'tr-art-' + id + '-' + (++artworkSerial);
  return `<svg class="tr-card-art" viewBox="${x} ${y} 384 256" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">`
    + `<defs><clipPath id="${clip}"><rect x="${x}" y="${y}" width="384" height="256"/></clipPath></defs>`
    + `<g clip-path="url(#${clip})"><image href="assets/transfer-nov-board.webp" width="1536" height="1024"/></g></svg>`;
}
