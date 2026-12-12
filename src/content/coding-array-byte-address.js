import { check, example, links, withNativeStarters } from './coding-exercise-definition.js';
import { arrayAddressDefault, arrayAddressExerciseId as id } from '../labs/array-address-model.js';

export const arrayByteAddress = {
  id,
  title: '按下标定位记录的首字节',
  level: 'algorithms',
  summary: '为采集芯片计算数组中每条记录的起始地址，逐次拒绝越界请求。',
  task: '芯片把等宽的采样记录连续存入缓冲区，中间没有空隙。读取程序按下标请求记录，可能重复、跳读或越界。请模拟寻址，返回每次请求对应的首字节地址。',
  input: 'base 是第一条记录的起始地址，width 是每条记录占用的字节数，length 是记录总数。indices 按到达顺序列出从 0 开始的下标。',
  output: '返回与 indices 等长的数组。有效请求返回十进制首地址，越界返回 null（Python 用 None）。保留原顺序和重复请求。',
  constraints: [
    '所有输入均为整数。base 和 length 在 0 到 1,000,000 之间，width 在 1 到 64 之间，均含端点。',
    'indices 包含 0 到 128 个下标，每个下标在 −1,000,000 到 1,000,000 之间。',
    '下标必须大于或等于 0 且小于 length。遇到越界请求后，继续处理下一次请求。',
  ],
  pseudocode: [
    '准备一个空的结果数组，依次取出每个下标。',
    '先检查下标范围，越界就在当前位置记下 null。',
    '有效时，用前面所有记录占用的字节数作为偏移量，加上基址后记下结果。',
  ],
  hints: [
    '下标 3 前面有 3 条记录。每条占 4 字节时，共跳过 12 字节。基址为 100 时，这条记录占用 112 到 115，返回 112。',
    '地址 0 也可能有效。空数组上的任何读取都会越界，空请求则直接返回空列表。',
    '请求数最多只有 128。可以逐项算出地址，无需创建包含全部记录的数组。',
  ],
  links: links('cs-sequences', 'cs-sequences-1', 'n-cs-sequences-1', {
    lab: '#/experiments/arrayAddress/from/n-cs-sequences-1',
  }),
  starters: withNativeStarters(id, 'const { base, width, length, indices } = input;',
    'base, width, length, indices = input["base"], input["width"], input["length"], input["indices"]'),
  cases: [
    example('先读首尾，越界两次后再次读取末项', arrayAddressDefault, [100, 112, null, null, 112]),
    example('记录宽 3 字节，按请求顺序跳读',
      { base: 17, width: 3, length: 3, indices: [2, 0, 1, 3, 2] }, [23, 17, 20, null, 23]),
    check('零地址有效，只有一条记录',
      { base: 0, width: 1, length: 1, indices: [-1, 0, 1, 0] }, [null, 0, null, 0]),
    check('缓冲区没有记录',
      { base: 128, width: 8, length: 0, indices: [0, -1, 1] }, [null, null, null]),
    check('未收到请求', { base: 32, width: 2, length: 7, indices: [] }, []),
    check('地址和宽度都取上限',
      { base: 1000000, width: 64, length: 1000000, indices: [999999, 1000000, -1000000, 17] },
      [64999936, null, null, 1001088]),
    check('下标比记录数大很多，随后仍能读到记录',
      { base: 9, width: 5, length: 6, indices: [100, 2, 5, -2, 1] }, [null, 19, 34, null, 14]),
    check('同一条记录连读 128 次',
      { base: 1024, width: 16, length: 8, indices: Array(128).fill(7) }, Array(128).fill(1136)),
  ],
};
