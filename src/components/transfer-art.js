// Generated scene paintings are decorative; all task conditions are rendered as text/SVG separately.
const boards={
 math:['linear-context','vector-context','conditional-context','scale-context','budget-context','route-context'],
 cs:['validation-context','queue-context','interval-context','pagination-context','cache-context','retry-context'],
 physics:['energy-context','force-context','lens-context','power-context','buoyancy-context','thermal-path-context'],
 data:['weighted-context','precision-context','stratified-context','sampling-context','forecast-context','lift-context'],
};
let artworkSerial=0;
export function transferArt(task){
 const november=Number(task.id.match(/^transfer-nov-(\d+)$/)?.[1]);
 const isNovember=Number.isInteger(november)&&november>=1&&november<=16;
 const index=isNovember?november-1:boards[task.subject]?.indexOf(task.id);if(index===undefined||index<0)return '';
 const columns=isNovember?4:3,w=isNovember?384:512,h=isNovember?256:512;
 const x=index%columns*w,y=Math.floor(index/columns)*h;
 const clip='tr-art-'+task.id+'-'+(++artworkSerial),file=isNovember?'transfer-nov-board.webp':'transfer-art-'+task.subject+(task.subject==='math'?'.webp':'.png');
 return '<svg class="tr-card-art" viewBox="'+[x,y,w,h].join(' ')+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><defs><clipPath id="'+clip+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath></defs><g clip-path="url(#'+clip+')"><image href="assets/'+file+'" width="1536" height="1024"/></g></svg>';
}
