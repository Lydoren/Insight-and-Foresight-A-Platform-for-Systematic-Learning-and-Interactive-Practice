// Generated scene paintings are decorative; all task conditions are rendered as text/SVG separately.
const boards={
 math:['linear-context','vector-context','conditional-context','scale-context','budget-context','route-context'],
 cs:['validation-context','queue-context','interval-context','pagination-context','cache-context','retry-context'],
 physics:['energy-context','force-context','lens-context','power-context','buoyancy-context','thermal-path-context'],
 data:['weighted-context','precision-context','stratified-context','sampling-context','forecast-context','lift-context'],
};
export function transferArt(task){
 const index=boards[task.subject]?.indexOf(task.id);if(index===undefined||index<0)return '';
 const x=index%3*512,y=Math.floor(index/3)*512;
 const clip='tr-art-'+task.id;
 return '<svg class="tr-card-art" viewBox="'+x+' '+y+' 512 512" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><defs><clipPath id="'+clip+'"><rect x="'+x+'" y="'+y+'" width="512" height="512"/></clipPath></defs><g clip-path="url(#'+clip+')"><image href="assets/transfer-art-'+task.subject+'.png" width="1536" height="1024"/></g></svg>';
}
