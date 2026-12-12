// Shared by the circuit animation and the coding workspace, without loading the other experiments.
export function gates({ gate }, frame = 0) {
  const totalSteps = 7;
  const step = Math.round(Math.min(totalSteps, Math.max(0, Number(frame) || 0)));
  const a = (step >> 2) & 1, b = (step >> 1) & 1, c = step & 1;
  const first = gate === 'OR' ? a | b : gate === 'XOR' ? a ^ b : a & b;
  return { a, b, c, first, output: first ^ c, gate, totalSteps, step };
}
