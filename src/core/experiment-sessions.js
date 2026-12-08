const sessionKey = Symbol.for('shiji-experiment-sessions');
export const experimentSessions = globalThis[sessionKey] ??= new Map();

export function rememberExperiment(id, snapshot) {
  experimentSessions.delete(id);
  experimentSessions.set(id, snapshot);
  if (experimentSessions.size > 24) experimentSessions.delete(experimentSessions.keys().next().value);
}
