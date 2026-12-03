export const dnsCacheDomain = 'lab.example.test';

const oldAddress = '192.0.2.10';
const newAddress = '198.51.100.20';
const documentationAddress = /^(?:192\.0\.2|198\.51\.100|203\.0\.113)\.(0|[1-9][0-9]{0,2})$/u;
const maxDnsTtl = 2 ** 31 - 1;

function preset(scenario, label, oldTtl, newTtl) {
  return Object.freeze({ label, config: Object.freeze({ scenario, oldTtl, cutoverAt:180, newTtl }) });
}

export const dnsCacheCases = Object.freeze({
  late: preset('late', '直接切换', 300, 60),
  early: preset('early', '提前降 TTL', 300, 60),
  zero: preset('zero', 'TTL 为 0', 0, 0),
});

const inRange = (value, lower, upper) => Number.isSafeInteger(value) && value >= lower && value <= upper;
const copy = value => value === null ? null : {...value};

function validRecord({address, ttl} = {}) {
  const octet = typeof address === 'string' && documentationAddress.exec(address);
  return Boolean(octet && Number(octet[1]) <= 255 && inRange(ttl, 0, maxDnsTtl));
}

export function dnsCacheTrace(input) {
  const {initial, events} = input ?? {};
  if (!validRecord(initial ?? {}) || !Array.isArray(events)) return null;
  let authority = {address:initial.address, ttl:initial.ttl};
  const caches = {A:null, B:null};
  const frames = [];
  const answers = [];
  let previousAt = 0;

  function recordFrame(at, event, answer, expired) {
    frames.push({
      at, event, authority:{...authority},
      caches:{A:copy(caches.A), B:copy(caches.B)}, answer:copy(answer), expired,
    });
  }

  recordFrame(0, null, null, false);
  for (const entry of events) {
    const {at, kind} = entry ?? {};
    if (!Number.isSafeInteger(at) || at < previousAt) return null;
    previousAt = at;

    if (kind === 'publish') {
      if (!validRecord(entry)) return null;
      const {address, ttl} = entry;
      authority = {address, ttl};
      recordFrame(at, {at, kind, address, ttl}, null, false);
      continue;
    }

    const resolver = entry?.resolver;
    if (kind !== 'query' || (resolver !== 'A' && resolver !== 'B')) return null;
    const stored = caches[resolver];
    const expired = stored !== null && at >= stored.expiresAt;
    let answer;
    if (stored !== null && !expired) {
      answer = {at, resolver, address:stored.address, source:'cache', ttl:stored.expiresAt-at};
    } else {
      const {address, ttl} = authority;
      const expiresAt = at+ttl;
      if (!Number.isSafeInteger(expiresAt)) return null;
      caches[resolver] = ttl===0 ? null : {address, storedAt:at, expiresAt};
      answer = {at, resolver, address, source:'authority', ttl};
    }
    answers.push(answer);
    recordFrame(at, {at, kind, resolver}, answer, expired);
  }
  return {frames, answers};
}

function validatedConfig(raw) {
  const {scenario, oldTtl, cutoverAt, newTtl} = raw ?? {};
  if (typeof scenario !== 'string' || !Object.hasOwn(dnsCacheCases, scenario)
      || !inRange(oldTtl,0,600) || !inRange(cutoverAt,121,900) || !inRange(newTtl,0,600)) return null;
  return {scenario, oldTtl, cutoverAt, newTtl};
}

export function encodeDnsCacheConfig(raw) {
  const config = validatedConfig(raw);
  return config ? [config.scenario, config.oldTtl, config.cutoverAt, config.newTtl].join('.') : null;
}

export function decodeDnsCacheConfig(token) {
  if (typeof token !== 'string') return null;
  const match = /^(late|early|zero)\.(0|[1-9][0-9]{0,2})\.([1-9][0-9]{2})\.(0|[1-9][0-9]{0,2})$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [, scenario, oldTtl, cutoverAt, newTtl] = match;
  return validatedConfig({scenario, oldTtl:Number(oldTtl), cutoverAt:Number(cutoverAt), newTtl:Number(newTtl)});
}

const query = (at,resolver) => ({at,kind:'query',resolver});
const publish = (at,address,ttl) => ({at,kind:'publish',address,ttl});
const queryBoth = at => [query(at,'A'),query(at,'B')];

export function dnsCachePlan(raw) {
  const config = validatedConfig(raw);
  if (!config) return null;
  const {scenario, oldTtl, cutoverAt, newTtl} = config;
  const initial = {address:oldAddress, ttl:oldTtl};
  const before = [query(0,'A')];
  if (scenario === 'early') before.push(publish(60,oldAddress,newTtl));
  before.push(query(120,'B'),query(cutoverAt-1,'A'));
  if (cutoverAt!==121) before.push(query(cutoverAt-1,'B'));

  // The last frame before the address change preserves each resolver's real old deadline.
  const priorCaches = dnsCacheTrace({initial,events:before}).frames.at(-1).caches;
  const stillOld = Object.values(priorCaches)
    .filter(entry=>entry?.address===oldAddress && entry.expiresAt>cutoverAt)
    .map(entry=>entry.expiresAt);
  const overlapUntil = Math.max(cutoverAt,...stillOld);
  const probeTimes = [...new Set([300,420,...stillOld])].filter(at=>at>cutoverAt).sort((left,right)=>left-right);
  if (!probeTimes.length) probeTimes.push(cutoverAt+Math.max(1,newTtl));

  const events = [...before,publish(cutoverAt,newAddress,newTtl),...queryBoth(cutoverAt),...probeTimes.flatMap(queryBoth)];
  const input = {initial,events};
  return {config,input,...dnsCacheTrace(input),overlapUntil};
}
