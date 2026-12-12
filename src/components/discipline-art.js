// Decorative atlas; scientific numbers and controls remain HTML/SVG.
const assets = {
  diagnosis: 'diagnostic-scenes.webp',
  validation: 'validation-scenes.webp',
  experiment: 'experiment-scenes.webp',
};
const positions={math:[0,0],cs:[1086,0],physics:[0,362],data:[1086,362]};
let sequence=0;
export function disciplineArt(subject, variant = 'diagnosis') {
 const at=positions[subject];if(!at)return '';
 const id='discipline-art-'+(++sequence),[x,y]=at;
 const asset = Object.hasOwn(assets, variant) ? assets[variant] : assets.diagnosis;
 return `<svg viewBox="${x} ${y} 1086 362" aria-hidden="true" focusable="false"><defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="1086" height="362"/></clipPath></defs><g clip-path="url(#${id})"><image href="assets/${asset}" width="2172" height="724"/></g></svg>`;
}
