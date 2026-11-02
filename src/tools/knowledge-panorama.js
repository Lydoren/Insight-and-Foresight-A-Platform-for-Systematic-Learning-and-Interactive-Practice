// Course-level coordinates use the same curriculum data as the series pages.
export function buildPanorama(courses, systems, dependencies, {subject='all',query=''}={}) {
  const byId=new Map(courses.map(c=>[c.id,c])), terms=String(query).trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  let y=0;
  const lanes=Object.entries(systems).filter(([id])=>subject==='all'||id===subject).map(([id,system])=>{
    const height=Math.max(3,...system.stages.map(s=>s.courseIds.length))*48+66;
    const nodes=system.stages.flatMap((stage,column)=>stage.courseIds.filter(key=>byId.has(key)).map((key,row)=>{
      const course=byId.get(key), text=[course.title,...course.chapters.map(ch=>ch.title)].join(' ').toLocaleLowerCase();
      return {id:key,course,stage:stage.title,column,x:200+column*252,y:y+48+row*48,matches:terms.every(t=>text.includes(t))};
    }));
    const lane={id,title:system.title,y,height,nodes,stages:system.stages};y+=height;return lane;
  });
  const nodes=lanes.flatMap(l=>l.nodes), positions=new Map(nodes.map(n=>[n.id,n]));
  const edges=nodes.flatMap(to=>(dependencies[to.id]||[]).filter(id=>positions.has(id)).map(id=>({from:positions.get(id),to})));
  return {lanes,nodes,edges,width:1230,height:y,matched:nodes.filter(n=>n.matches).length};
}
