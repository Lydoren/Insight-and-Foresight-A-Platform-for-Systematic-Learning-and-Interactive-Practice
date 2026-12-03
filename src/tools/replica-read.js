export const replicaReadPolicies = Object.freeze({
  nearby:'允许旧读',
  own:'读己之写',
  session:'读己之写＋单调读',
});

const maxVersion = 9999;
const maxEvents = 24;
const maxTokenLength = 8192;
const replicaIds = ['X','Y'];
const initial = Object.freeze({
  committed:31,
  replicas:Object.freeze({
    X:Object.freeze({applied:31,online:true}),
    Y:Object.freeze({applied:31,online:true}),
  }),
});
const commit = (at,version,own) => ({at,kind:'commit',version,own});
const apply = (at,replica,version) => ({at,kind:'apply',replica,version});
const online = (at,replica,available) => ({at,kind:'online',replica,online:available});
const read = (at,preferred) => ({at,kind:'read',preferred});

const lagPrefix = [commit(1,32,true),read(2,'X'),apply(3,'Y',32),read(4,'X'),apply(5,'X',32)];
const switchEvents = [...lagPrefix,commit(6,33,false),apply(7,'Y',33),read(8,'Y'),read(9,'X')];

function preset(label, events) {
  return Object.freeze({label,initial,events:Object.freeze(events.map(event=>Object.freeze(event)))});
}

export const replicaReadCases = Object.freeze({
  lag:preset('提交和应用滞后',[...lagPrefix,read(6,'X')]),
  switch:preset('切换读取副本',switchEvents),
  offline:preset('离线与恢复',[
    ...switchEvents,online(10,'Y',false),read(11,'X'),apply(12,'X',33),read(13,'X'),
    online(14,'X',false),read(15,'X'),online(16,'X',true),read(17,'X'),
  ]),
});

function isVersion(value, maximum=maxVersion) {
  return Number.isInteger(value) && value>=0 && value<=maximum;
}

function snapshotReplicas(replicas) {
  return {X:{...replicas.X},Y:{...replicas.Y}};
}

function readInitial(state) {
  const {committed,replicas}=state??{};
  if (!isVersion(committed) || !replicas || !replicaIds.every(id=>{
    const entry=Object.hasOwn(replicas,id) ? replicas[id] : null;
    return isVersion(entry?.applied,committed) && typeof entry.online==='boolean';
  })) return null;
  return {
    committed:committed||0,
    replicas:Object.fromEntries(replicaIds.map(id=>[id,{applied:replicas[id].applied||0,online:replicas[id].online}])),
  };
}

export function replicaReadFloor(policy,lastWrite,lastRead) {
  if (policy==='nearby') return null;
  if (policy==='own'||lastRead===null) return lastWrite;
  return lastWrite===null ? lastRead : Math.max(lastWrite,lastRead);
}

function readResult(at,preferred,required,replicas) {
  const other=preferred==='X'?'Y':'X';
  const eligible=id=>replicas[id].online && (required===null || replicas[id].applied>=required);
  const replica=[preferred,other].find(eligible)??null;
  if (replica) return {at,preferred,status:'read',replica,version:replicas[replica].applied,required};
  const status=replicaIds.some(id=>replicas[id].online)?'wait':'unavailable';
  return {at,preferred,status,replica:null,version:null,required};
}

export function replicaReadTrace(input) {
  const {policy,initial:rawInitial,events}=input??{};
  const starting=readInitial(rawInitial);
  if (typeof policy!=='string' || !Object.hasOwn(replicaReadPolicies,policy)
      || !starting || !Array.isArray(events) || events.length>maxEvents) return null;
  const {replicas}=starting;
  let committed=starting.committed;
  let lastWrite=null;
  let lastRead=null;
  let previousAt=0;
  const summary={served:0,stale:0,ownMiss:0,regression:0,rerouted:0,wait:0,unavailable:0};
  const frames=[];
  const reads=[];

  function capture(at,event,record=null) {
    frames.push({
      at,event,committed,replicas:snapshotReplicas(replicas),
      lastWrite,lastRead,read:record ? {...record} : null,summary:{...summary},
    });
  }

  capture(0,null);
  for (const raw of events) {
    const {kind,version,own,replica,online:available,preferred}=raw??{};
    const at=raw?.at || 0;
    if (!Number.isSafeInteger(raw?.at) || at<previousAt) return null;
    previousAt=at;
    switch(kind) {
      case 'commit':
        if (!isVersion(version) || version!==committed+1 || typeof own!=='boolean') return null;
        committed=version;
        if (own) lastWrite=version;
        capture(at,commit(at,version,own));
        break;
      case 'apply':
        if (!replicaIds.includes(replica) || !replicas[replica].online || !isVersion(version,committed)
            || version<replicas[replica].applied) return null;
        replicas[replica].applied=version||0;
        capture(at,apply(at,replica,version||0));
        break;
      case 'online':
        if (!replicaIds.includes(replica) || typeof available!=='boolean') return null;
        replicas[replica].online=available;
        capture(at,online(at,replica,available));
        break;
      case 'read': {
        if (!replicaIds.includes(preferred)) return null;
        const record=readResult(at,preferred,replicaReadFloor(policy,lastWrite,lastRead),replicas);
        if (record.status==='read') {
          const version=record.version;
          summary.served++;
          if (version<committed) summary.stale++;
          if (lastWrite!==null&&version<lastWrite) summary.ownMiss++;
          if (lastRead!==null&&version<lastRead) summary.regression++;
          if (record.replica!==preferred) summary.rerouted++;
          lastRead=lastRead===null ? version : Math.max(lastRead,version);
        } else {
          summary[record.status]++;
        }
        reads.push(record);
        capture(at,read(at,preferred),record);
        break;
      }
      default:
        return null;
    }
  }
  return {frames,reads,summary};
}

export function replicaReadPlan(config) {
  const {scenario,policy}=config??{};
  const selected=typeof scenario==='string'&&Object.hasOwn(replicaReadCases,scenario) ? replicaReadCases[scenario] : null;
  if (!selected && scenario!=='custom') return null;
  const {initial,events}=selected??config;
  const result=replicaReadTrace({policy,initial,events});
  if (!result) return null;
  const first=result.frames[0];
  const input={
    policy,initial:{committed:first.committed,replicas:snapshotReplicas(first.replicas)},
    events:result.frames.slice(1).map(frame=>({...frame.event})),
  };
  return {scenario,input,...result};
}

export function encodeReplicaReadConfig(config) {
  const plan=replicaReadPlan(config);
  if (!plan) return null;
  return plan.scenario==='custom' ? 'custom.'+encodeURIComponent(JSON.stringify(plan.input))
    : plan.scenario+'.'+plan.input.policy;
}

export function decodeReplicaReadConfig(token) {
  if (typeof token!=='string'||token.length>maxTokenLength) return null;
  if (!token.startsWith('custom.')) {
    const match=/^(lag|switch|offline)\.(nearby|own|session)$/u.exec(token);
    return match?.[0]===token ? {scenario:match[1],policy:match[2]} : null;
  }
  try {
    const config={...JSON.parse(decodeURIComponent(token.slice('custom.'.length))),scenario:'custom'};
    return encodeReplicaReadConfig(config)===token ? config : null;
  } catch {
    return null;
  }
}
