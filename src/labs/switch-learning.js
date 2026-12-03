export const switchPorts = [
  {port:1,station:'A'}, {port:2,station:'B'}, {port:3,station:'C'}, {port:4,station:'D'},
];
export const switchSequence = [
  {source:'A',destination:'B',ingress:1},
  {source:'B',destination:'A',ingress:2},
  {source:'A',destination:'B',ingress:1},
  {source:'C',destination:'广播',ingress:3},
];
export const switchOutcomeLabels = {
  'unknown':'向其他端口泛洪', 'unicast':'单播转发', 'broadcast':'广播转发', 'filtered':'同端口过滤',
};

export function switchLearningFrames(sequence = switchSequence) {
  const table = new Map();
  const frames = [{step:0, frame:null, table:[], egress:[], outcome:null}];
  for(const frame of sequence) {
    const {source,destination,ingress} = frame;
    const previous = table.get(source);
    table.set(source,ingress);
    const knownPort = table.get(destination);
    let outcome, egress;
    if(destination==='广播'||knownPort===undefined) {
      outcome=destination==='广播'?'broadcast':'unknown';
      egress=switchPorts.map(({port})=>port).filter(port=>port!==ingress);
    } else if(knownPort===ingress) {
      outcome='filtered';
      egress=[];
    } else {
      outcome='unicast';
      egress=[knownPort];
    }
    frames.push({
      step:frames.length, frame:{...frame}, outcome, egress,
      learning:previous===undefined?'new':previous===ingress?'refresh':'move',
      table:[...table].map(([address,port])=>({address,port})),
    });
  }
  return frames;
}

export const switchFrames = switchLearningFrames();

export function matchesSwitchPrediction(egress, chosen) {
  return egress.length===chosen.size&&egress.every(port=>chosen.has(port));
}
