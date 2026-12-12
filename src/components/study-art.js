const tiles = ['reliable-calculation','constrained-choice','structure-cost','program-machine','force-design','energy-flow','fair-comparison','trust-prediction','review'];
let sequence=0;
// Decorative imagery only: no claim that the illustration encodes model values.
export function studyArt(id) {
  const index=tiles.indexOf(id);if(index<0)return '';
  const x=(index%3)*512,y=Math.floor(index/3)*1024/3,w=512,h=1024/3,clip='study-art-'+(++sequence);
  return '<svg viewBox="'+[x,y,w,h].join(' ')+'" aria-hidden="true" focusable="false"><defs><clipPath id="'+clip+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath></defs><g clip-path="url(#'+clip+')"><image href="assets/study-scenes.webp" width="1536" height="1024"/></g></svg>';
}
