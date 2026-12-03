const edge = ([ax,ay],[bx,by],[px,py]) => (bx-ax)*(py-ay)-(by-ay)*(px-ax);

// The existing screen-space convention uses a positive oriented area and y increasing downward.
export function triangleSample([a,b,c], point, rule) {
  const edges = [[b,c],[c,a],[a,b]];
  const signed = edges.map(([start,end])=>edge(start,end,point));
  const area = edge(a,b,c);
  const covered = signed.every((value,i)=>{
    if (value>0) return true;
    if (value<0 || rule==='inside') return false;
    if (rule==='inclusive') return true;
    const [[ax,ay],[bx,by]]=edges[i];
    return by<ay || (by===ay && bx>ax);
  });
  return { covered, weights:signed.map(value=>value/area), signed, area };
}
