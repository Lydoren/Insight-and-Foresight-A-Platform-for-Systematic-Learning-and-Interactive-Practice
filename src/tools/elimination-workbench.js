export const eliminationExerciseId = 'pivot-linear-system';
export const eliminationInputLimit = 24000;
const workLimit = 30000000;
const unit = 1000;

export const eliminationPresets = [
  { id:'small',label:'近零主元',digits:2,rows:[[10,1000,1000],[1000,1000,2000]] },
  { id:'singular',label:'多解',digits:2,rows:[[1000,2000,3000],[2000,4000,6000]] },
  { id:'inconsistent',label:'无解',digits:2,rows:[[1000,2000,3000],[2000,4000,7000]] },
  { id:'three',label:'三元方程',digits:3,rows:[[2000,1000,-1000,8000],[-3000,-1000,2000,-11000],[-2000,1000,2000,-3000]] },
];

const strategies = ['first','largest'];

export function validEliminationInput(input) {
  const { rows, digits, strategy } = input ?? {};
  return strategies.includes(strategy) && (digits === 2 || digits === 3) && Array.isArray(rows) &&
    (rows.length === 2 || rows.length === 3) && [...rows].every(row =>
      Array.isArray(row) && row.length === rows.length+1 &&
      [...row].every(value => Number.isInteger(value) && Math.abs(value) <= eliminationInputLimit));
}

function roundQuotient(numerator, denominator, grid) {
  const cell = Math.abs(denominator) * grid;
  const magnitude = grid * Math.floor((2*Math.abs(numerator)+cell)/(2*cell));
  if (magnitude === 0) return 0;
  return (numerator < 0) === (denominator < 0) ? magnitude : -magnitude;
}

function fits(value) {
  return Math.abs(value) <= workLimit;
}

function residualOf(rows, solution) {
  return rows.map(row => solution.reduce((sum,value,column) => sum + row[column]*value,-row[solution.length]*unit));
}

export function eliminationFrames(input) {
  if (!validEliminationInput(input)) return [];
  const {rows,digits,strategy} = input;
  const n = rows.length;
  const grid = 10**(3-digits);
  const working = rows.map(row => row.map(value => roundQuotient(value,1,grid)));
  const frames = [];
  const solved = Array(n).fill(null);
  let nextRow = 0;
  let swaps = 0;

  function capture(kind, progress = {}) {
    frames.push({ step:frames.length,kind,rows:working.map(row => [...row]),solved:[...solved],swaps,...progress });
  }
  function finish(status) {
    const solution = status === 'unique' ? [...solved] : [];
    capture('result',{ result:{ status,solution,residual:solution.length?residualOf(rows,solution):[],swaps } });
    return frames;
  }

  capture('start');
  for (let column = 0; column < n; column++) {
    let selected = -1;
    for (let row = nextRow; row < n; row++) {
      const magnitude = Math.abs(working[row][column]);
      if (magnitude === 0) continue;
      if (selected < 0 || magnitude > Math.abs(working[selected][column])) selected = row;
      if (strategy === 'first') break;
    }
    if (selected < 0) {
      capture('skip',{column});
      continue;
    }

    capture('pivot',{row:selected,column,value:working[selected][column]});
    if (selected !== nextRow) {
      [working[nextRow],working[selected]] = [working[selected],working[nextRow]];
      swaps++;
      capture('swap',{row:nextRow,source:selected,column});
    }
    const pivot = working[nextRow][column];
    for (let row = nextRow+1; row < n; row++) {
      if (working[row][column] === 0) continue;
      const factor = roundQuotient(working[row][column]*unit,pivot,grid);
      if (!fits(factor)) return finish('overflow');
      const transformed = [...working[row]];
      transformed[column] = 0;
      for (let entry = column+1; entry <= n; entry++) {
        const product = roundQuotient(factor*working[nextRow][entry],unit,grid);
        const value = working[row][entry] - product;
        if (!fits(product) || !fits(value)) return finish('overflow');
        transformed[entry] = value;
      }
      working[row] = transformed;
      capture('eliminate',{row,source:nextRow,column,factor});
    }
    nextRow++;
  }

  if (working.some(row => row.slice(0,n).every(value => value === 0) && row[n] !== 0)) return finish('none');
  if (nextRow < n) return finish('infinite');
  for (let row = n-1; row >= 0; row--) {
    let right = working[row][n];
    for (let column = row+1; column < n; column++) {
      const product = roundQuotient(working[row][column]*solved[column],unit,grid);
      right -= product;
      if (!fits(product) || !fits(right)) return finish('overflow');
    }
    const value = roundQuotient(right*unit,working[row][row],grid);
    if (!fits(value)) return finish('overflow');
    solved[row] = value;
    capture('back',{row,column:row,value});
  }
  return finish('unique');
}

export function eliminationResult(input) {
  return eliminationFrames(input).at(-1)?.result ?? null;
}

function encodeElimination(input,step) {
  if (!Number.isInteger(step) || step < 0 || step >= eliminationFrames(input).length) return null;
  const {rows,digits,strategy} = input;
  const cells = rows.flat().map(value => (value+eliminationInputLimit).toString(36).padStart(4,'0')).join('');
  return 'v1.' + strategy[0] + '.' + digits + '.' + rows.length + '.' + cells + '.' + step;
}

export function readEliminationReplay(token) {
  const match = typeof token === 'string' && /^v1\.([fl])\.([23])\.([23])\.((?:[0-9a-z]{4}){6,12})\.(0|[1-9]\d?)$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [,kind,digits,size,packed,position] = match;
  const n = Number(size);
  if (packed.length !== n*(n+1)*4) return null;
  const values = packed.match(/.{4}/gu).map(value => Number.parseInt(value,36)-eliminationInputLimit);
  const rows = Array.from({length:n},(_,index) => values.slice(index*(n+1),(index+1)*(n+1)));
  const input = { rows,strategy:kind==='f'?'first':'largest',digits:Number(digits) };
  const step = Number(position);
  return encodeElimination(input,step) === token ? { parameters:{input},step } : null;
}

export function eliminationReplayHref(input,step) {
  const token = encodeElimination(input,step);
  return token ? '#/experiments/gaussianElimination/replay/' + token : null;
}

export function eliminationCodingHref(input,step) {
  const token = encodeElimination(input,step);
  return token ? '#/code/' + eliminationExerciseId + '/trace/' + token : null;
}

export function eliminationCodingCase(token) {
  const replay = readEliminationReplay(token);
  if (!replay) return null;
  const {input} = replay.parameters;
  return {
    label:'当前增广矩阵与舍入规则', input, expected:eliminationResult(input),
    replay:{ href:eliminationReplayHref(input,replay.step),label:'回消元实验查看原步骤' },
    note:'代码输出中的解用千分单位整数，原方程残差 Ax−b 用百万分单位整数。'
      + '报告无解或多解时，指的是这次舍入后的工作矩阵。',
  };
}
