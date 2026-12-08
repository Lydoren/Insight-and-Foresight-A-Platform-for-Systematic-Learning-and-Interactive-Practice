import { compilerCaseInputLimits as compilerProjectLimits } from '../../assets/expression-cli/case-input.mjs';

export { compilerProjectLimits };

const projectHref = '#/computer-studio/project/compiler';
const labHref = '#/experiments/compilerTrace';
const version = 'v1-';
const tokenLimit = 2400;

function readState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { source, bindings = '', folded = false } = raw;
  if (typeof source !== 'string' || source.length > compilerProjectLimits.source
      || typeof bindings !== 'string' || bindings.length > compilerProjectLimits.bindings
      || typeof folded !== 'boolean') return null;
  return { source, bindings, folded };
}

export function encodeCompilerProjectState(raw) {
  const state = readState(raw);
  if (!state) return null;
  const { source, bindings, folded } = state;
  const bytes = new TextEncoder().encode(JSON.stringify([source, bindings, folded]));
  return version + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
}

export function decodeCompilerProjectState(token) {
  if (typeof token !== 'string' || token.length > tokenLimit || !/^v1-[A-Za-z0-9_-]+$/u.test(token)) return null;
  try {
    const bytes = Uint8Array.from(atob(token.slice(version.length).replaceAll('-', '+').replaceAll('_', '/')),
      character => character.charCodeAt(0));
    const decoded = JSON.parse(new TextDecoder('utf-8', { fatal:true }).decode(bytes));
    if (!Array.isArray(decoded) || decoded.length !== 3) return null;
    const [source, bindings, folded] = decoded;
    const state = readState({ source, bindings, folded });
    return state && encodeCompilerProjectState(state) === token ? state : null;
  } catch {
    return null;
  }
}

export function compilerProjectHref(state) {
  const token = encodeCompilerProjectState(state);
  return token ? projectHref + '/' + token : projectHref;
}

export function compilerReplayHref(state, step) {
  const token = encodeCompilerProjectState(state);
  if (!token) return labHref;
  const frame = Number.isInteger(step) && step >= 0 && step <= compilerProjectLimits.source ? '/' + step : '';
  return labHref + '/replay/' + token + frame;
}
