export const arrayAddressExerciseId = 'array-byte-address';
export const arrayAddressDefault = Object.freeze({
  base: 100, width: 4, length: 4, indices: Object.freeze([0, 3, 4, -1, 3]),
});

const integerIn = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;

function readInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const { base, width, length, indices } = input;
  if (!integerIn(base, 0, 1000000) || !integerIn(width, 1, 64)
    || !integerIn(length, 0, 1000000) || !Array.isArray(indices) || indices.length > 128) return null;
  const copy = [...indices];
  if (!copy.every(i => integerIn(i, -1000000, 1000000))) return null;
  return { base, width, length, indices: copy };
}

export function arrayAddressPlan(input) {
  const config = readInput(input);
  if (!config) return null;
  const { base, width, length, indices } = config;
  // 只展开本次请求。即使有一百万条记录，也无需分配整段内存。
  const requests = indices.map(index => {
    if (index < 0 || index >= length) return { index, valid: false, offset: null, address: null, end: null };
    const offset = index * width;
    const address = base + offset;
    return { index, valid: true, offset, address, end: address + width - 1 };
  });
  return { input: config, requests, result: requests.map(request => request.address) };
}

function encode(input, step) {
  const config = readInput(input);
  if (!config || !integerIn(step, 0, config.indices.length)) return null;
  const { base, width, length, indices } = config;
  return ['v1', step, base, width, length, ...indices].join('.');
}

export function readArrayAddressReplay(token) {
  if (typeof token !== 'string' || token.length > 1200 || !/^v1\.[\d.-]+$/u.test(token)) return null;
  const [step, base, width, length, ...indices] = token.slice(3).split('.').map(Number);
  const config = { base, width, length, indices };
  return encode(config, step) === token ? { parameters: { config }, step } : null;
}

export function arrayAddressReplayHref(input, step = 0) {
  const token = encode(input, step);
  return token ? '#/experiments/arrayAddress/replay/' + token : null;
}

export function arrayAddressCodingHref(input, step = 0) {
  const token = encode(input, step);
  return token ? '#/code/' + arrayAddressExerciseId + '/trace/' + token : null;
}

export function arrayAddressCodingCase(token) {
  const entry = readArrayAddressReplay(token);
  if (!entry) return null;
  const { parameters: { config: input }, step } = entry;
  return {
    input, expected: arrayAddressPlan(input).result,
    replay: { href: arrayAddressReplayHref(input, step), label: '回到原来的寻址步骤' },
    note: '按收到的顺序处理全部请求。返回实验后会回到刚才观察的位置。',
  };
}
