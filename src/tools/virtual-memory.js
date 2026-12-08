export const memoryPageSize = 16;
const ADDRESS_LIMIT = 128;
const TRACE_ADDRESS_LIMIT = 255;
const TRACE_LIMIT = 24;
const MAPPED_PAGES = 5;
const READ_ONLY_PAGE = 1;
export const defaultTlbCapacity = 2;
export const tlbCapacities = Object.freeze([1, 2, 3, 4]);
export const otherTlbCapacity = capacity => capacity === 3 ? 2 : 3;

export function memoryForecast(snapshot) {
  if (!snapshot?.access) return null;
  const outcome = snapshot.outcome === 'resident' || snapshot.outcome === 'fault' ? snapshot.outcome : 'denied';
  return { tlb: snapshot.tlbResult ?? 'skipped', outcome };
}

export const virtualMemoryScenarios = [
  { id: 'translation', title: '分页、缺页和写保护', trace: 'R2 R4 R18 W19 R34 R6 R50 R82 R3' },
  { id: 'replacement', title: '页框替换对照', trace: 'R1 R17 R33 R49 R1 R17 R65 R1 R17 R33 R49 R65' },
  { id: 'locality', title: '驻留页与 TLB 容量', trace: 'R1 R17 R33 R1 R17 R33 R1 R17 R33' },
];

export function parseMemoryTrace(text) {
  if (typeof text !== 'string') return { accesses: [], error: '请输入访存记录。' };
  const tokens = text.normalize('NFKC')
    .replace(/([RW])\s+(?=[0-9])/gi, '$1')
    .split(/[\s,]+/u).filter(Boolean);
  if (tokens.length > TRACE_LIMIT) {
    return { accesses: [], error: '一条记录最多包含 ' + TRACE_LIMIT + ' 次访问。' };
  }
  const accesses = [];
  for (const token of tokens) {
    const match = /^([RW])([0-9]+)$/i.exec(token);
    if (!match) return { accesses: [], error: '每次访问须使用 R 或 W 和整数地址，例如 R2 或 W 19。' };
    const address = Number(match[2]);
    if (address > TRACE_ADDRESS_LIMIT) {
      return { accesses: [], error: '输入地址须为 0 到 ' + TRACE_ADDRESS_LIMIT + ' 的整数。' };
    }
    accesses.push({ op: match[1].toUpperCase(), address });
  }
  return { accesses, error: null };
}

export function simulateVirtualMemory(accesses, { frameCount = 3, policy = 'lru', tlbCapacity = defaultTlbCapacity } = {}) {
  if (!Number.isInteger(frameCount) || frameCount < 2 || frameCount > 4) {
    throw new RangeError('页框数须为 2 到 4。');
  }
  if (!tlbCapacities.includes(tlbCapacity)) throw new RangeError('TLB 条数须为 1 到 4。');
  const replacement = typeof policy === 'string' ? policy.toLowerCase() : '';
  if (replacement !== 'fifo' && replacement !== 'lru') throw new RangeError('请选择 FIFO 或 LRU。');
  if (!Array.isArray(accesses) || accesses.length > TRACE_LIMIT) throw new RangeError('访存记录至多支持 24 次访问。');

  const pages = Array.from({ length: MAPPED_PAGES }, (_, page) => ({
    page, writable: page !== READ_ONLY_PAGE, frame: null,
  }));
  const frames = Array(frameCount).fill(null);
  const residentOrder = [];
  const stats = { tlbHits: 0, tlbMisses: 0, faults: 0, denied: 0 };
  let tlb = [];

  function rememberTranslation(page, frame) {
    tlb = [{ page, frame }, ...tlb.filter(entry => entry.page !== page)].slice(0, tlbCapacity);
  }

  function makeSnapshot(step, access, result = {}) {
    return {
      step, access,
      page: null, offset: null, tlbResult: null, outcome: null,
      physicalAddress: null, frame: null, evicted: null,
      ...result,
      pages: pages.map(entry => ({ ...entry })),
      frames: [...frames],
      tlb: tlb.map(entry => ({ ...entry })),
      stats: { ...stats },
    };
  }

  function advance(input, index) {
    const { op, address } = input || {};
    if ((op !== 'R' && op !== 'W') || !Number.isInteger(address)) {
      throw new TypeError('访问须包含 R 或 W 和整数地址。');
    }
    const access = { op, address };
    const step = index + 1;
    if (address < 0 || address >= ADDRESS_LIMIT) {
      stats.denied += 1;
      return makeSnapshot(step, access, { outcome: 'range' });
    }

    const page = Math.floor(address / memoryPageSize);
    const offset = address % memoryPageSize;
    const cached = tlb.find(entry => entry.page === page);
    const tlbResult = cached ? 'hit' : 'miss';
    const result = { page, offset, tlbResult };
    if (cached) {
      stats.tlbHits += 1;
      rememberTranslation(page, cached.frame);
    } else {
      stats.tlbMisses += 1;
    }
    const entry = pages[page];
    if (!entry || (op === 'W' && !entry.writable)) {
      stats.denied += 1;
      return makeSnapshot(step, access, { ...result, outcome: entry ? 'protected' : 'unmapped' });
    }

    const fault = entry.frame === null;
    let evicted = null;
    if (fault) {
      let frame = frames.indexOf(null);
      if (frame === -1) {
        evicted = residentOrder.shift();
        frame = pages[evicted].frame;
        pages[evicted].frame = null;
        tlb = tlb.filter(item => item.page !== evicted);
      }
      entry.frame = frame;
      frames[frame] = page;
      residentOrder.push(page);
      stats.faults += 1;
    } else if (replacement === 'lru') {
      residentOrder.splice(residentOrder.indexOf(page), 1);
      residentOrder.push(page);
    }
    if (!cached) rememberTranslation(page, entry.frame);
    return makeSnapshot(step, access, {
      ...result,
      outcome: fault ? 'fault' : 'resident',
      physicalAddress: entry.frame * memoryPageSize + offset,
      frame: entry.frame,
      evicted,
    });
  }

  return [makeSnapshot(0, null), ...Array.from(accesses, advance)];
}
