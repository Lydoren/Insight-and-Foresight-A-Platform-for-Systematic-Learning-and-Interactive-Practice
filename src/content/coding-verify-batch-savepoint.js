import { check, example, links, starters } from './coding-exercise-definition.js';

const request = (id, quantity) => ({ id, quantity });
const input = (initial, policy, requests) => ({ initial, policy, requests });
const output = (remaining, receipts, status = 'committed') => ({ remaining, receipts, status });
const continuing = 'continue';
const atomic = 'all-or-nothing';
const a3 = request('A', 3);
const a1 = request('A', 1);
const c1 = request('C', 1);
const defaultRequests = [a3, a1, c1];

export const verifyBatchSavepoint = {
  id: 'verify-batch-savepoint',
  title: '复算批次保存点与回执',
  level: 'algorithms',
  summary: '逐笔核对库存和唯一回执，按给定策略计算批次执行后的独立验收结果。',
  task: '为库存批次写一个参照程序。给定初始库存和请求顺序，返回真正提交的回执、余额及外层事务结果。',
  input: '对象含 initial、policy、requests。initial 是非负整数库存。policy 为 continue（保留通过项）或 all-or-nothing（整批成功才提交）。requests 按执行顺序提供 {id,quantity}，quantity 是正整数。',
  output: '返回 {remaining,receipts,status}。remaining 为提交或回滚后的最终余额。receipts 是按执行顺序保存的成功回执，每项含 id、quantity。status 为 committed 或 rolled-back。',
  constraints: [
    '初始库存为 0 至 1000，领用数量为 1 至 1000，批次含 0 至 8 笔。编号以英文字母开头，长度 1 至 16，其余字符可为字母、数字、连字符和下划线，区分大小写。',
    '初始已提交回执为空。同一编号可在输入中出现多次。',
    '先核对本笔数量是否超出当前余额。数量足够时才尝试扣减和写入回执。回执编号重复导致本笔失败，扣减需要恢复。',
    '在 continue 策略下，一笔失败只撤销本笔，执行其后的请求并提交最终状态；即使全部请求失败，空结果仍可提交。',
    '在 all-or-nothing 策略下，第一个失败导致整批回滚，并停止后续请求。空批次保留初始库存并返回 committed。',
  ],
  pseudocode: [
    '从初始余额和空回执开始。为已接受的请求编号准备集合。',
    '按顺序检查数量和编号。成功时扣减余额、登记编号与回执；失败时按策略恢复本笔或结束整批。',
    '返回保留下来的余额与回执，核对余额和成功数量之和是否等于初始库存。',
  ],
  hints: [
    '失败请求无需出现在成功回执数组里，即使该笔在数据库实验里暂扣过库存。',
    '没有成功写入回执的编号可以在后续再次出现。已记录的编号只属于通过的请求。',
    '可比较两个策略受到同一条重复编号影响后的结果，避免把局部回滚写成整批失败。',
  ],
  links: links('cs-db-batch-delivery', 'cs-db-batch-delivery-savepoint', 'n-cs-db-batch-delivery-savepoint', {
    lab: '#/experiments/batchSavepoint/from/n-cs-db-batch-delivery-savepoint',
  }),
  starters: starters('const { initial, policy, requests } = input;', 'initial, policy, requests = (input[key] for key in ("initial", "policy", "requests"))'),
  cases: [
    example('重复 A 局部回滚，后续 C 仍可提交', input(5, continuing, defaultRequests), output(1, [a3, c1])),
    example('整批策略首败回退，原余额和空回执恢复', input(5, atomic, defaultRequests), output(5, [], 'rolled-back')),
    check('库存不足的编号之后可以使用更小的数量', input(3, continuing, [a1, request('B', 4), request('B', 2)]),
      output(0, [a1, request('B', 2)])),
    check('整批第一笔数量不足，后续请求不执行', input(3, atomic, [request('A', 4), c1]),
      output(3, [], 'rolled-back')),
    check('零库存，保留策略下全部拒绝也能提交空结果', input(0, continuing, [a1, c1]), output(0, [])),
    check('空批次保留初值', input(7, atomic, []), output(7, [])),
    check('区分大小写，回执顺序与请求一致', input(7, continuing, [request('b', 2), request('B', 4), c1]),
      output(0, [request('b', 2), request('B', 4), c1])),
    check('连续重复回执时每次恢复原余额', input(8, continuing, [a3, a1, request('A', 4), request('B', 5)]),
      output(0, [a3, request('B', 5)])),
    check('整批成功，恰好扣完库存', input(4, atomic, [c1, a3]), output(0, [c1, a3])),
    check('后期库存不足须撤销此前两笔成功', input(5, atomic, [c1, a3, request('B', 2)]), output(5, [], 'rolled-back')),
  ],
};
