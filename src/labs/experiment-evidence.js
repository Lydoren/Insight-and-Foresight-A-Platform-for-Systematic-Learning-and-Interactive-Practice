const readers = new WeakMap();

export function registerExperimentReading(host, read) {
  readers.set(host, read);
  return () => {
    if (readers.get(host) === read) readers.delete(host);
  };
}

export function currentExperimentReading(host) {
  const reading = readers.get(host)?.();
  return reading ? structuredClone(reading) : null;
}

export function compareExperimentReading(a, b, metrics) {
  const parameterKeys = new Set([...Object.keys(a.parameters), ...Object.keys(b.parameters)]);
  // The sample arrays identify evidence; the derived sample count is a display metric.
  if (parameterKeys.has('samples')) parameterKeys.delete('count');
  const frameKey = ['binary', 'sort', 'bfs'].includes(a.type) ? 'step'
    : ['motion', 'pendulum', 'cooling'].includes(a.type) ? 'time'
    : a.type === 'projectile' ? 'fraction' : null;
  if (frameKey) parameterKeys.delete(frameKey);
  const changed = [...parameterKeys].filter(key =>
    JSON.stringify(a.parameters[key]) !== JSON.stringify(b.parameters[key]));
  const frameA = frameKey ? a.parameters[frameKey] ?? a.result[frameKey] : null;
  const frameB = frameKey ? b.parameters[frameKey] ?? b.result[frameKey] : null;
  const rows = metrics.map(([key, label, unit = '']) => {
    const before = a.result[key] ?? null;
    const after = b.result[key] ?? null;
    const delta = Number.isFinite(before) && Number.isFinite(after) && Number.isFinite(after - before)
      ? after - before : null;
    return { label, unit, before, after, delta };
  });
  return { changed, frameKey, frameA, frameB, rows };
}
