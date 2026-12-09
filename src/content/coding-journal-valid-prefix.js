import { check, example, links, starters } from './coding-exercise-definition.js';

const begin = id => ['BEGIN', id];
const set = (id, key, value) => ['SET', id, key, value];
const del = (id, key) => ['DEL', id, key];
const commit = id => ['COMMIT', id];
const lines = (...records) => records.map(record => JSON.stringify(record) + '\n').join('');
const output = (state, committed, duplicates, completeFrames, reason = 'end') =>
  ({ state, committed, duplicates, completeFrames, reason });
const txn = [begin('T1'), set('T1', 'seat', 3), del('T1', 'queue'), commit('T1')];
const initial = { seat: 1, queue: 2 };

export const journalValidPrefix = {
  id: 'journal-valid-prefix',
  title: '恢复有效提交前缀',
  level: 'algorithms',
  summary: '读取追加日志，验证记录边界、事务顺序和同编号重试，再恢复已经提交的键值。',
  task: '实现一个重启后的应用日志恢复器。从 initial 开始扫描持久日志，保留每次首次完整提交的结果，并报告在哪一步停止。',
  input: '对象含 initial（键到安全整数的对象）和 log（ASCII 文本）。每条完整帧是一行 JSON 数组，使用 LF 结束。帧为 ["BEGIN",id]、["SET",id,key,value]、["DEL",id,key] 或 ["COMMIT",id]。',
  output: '返回 {state,committed,duplicates,completeFrames,reason}。state 为最后可恢复的完整状态，committed 记录首次提交编号，duplicates 按日志顺序记录通过核对的重复提交。completeFrames 为通过语法和协议验证的完整帧数。',
  constraints: [
    '编号和键由 1～32 个 ASCII 字符组成，首字符必须为英文字母，其余可含字母、数字、下划线和连字符。键可以是 constructor 或 toString。SET 的值必须是安全整数，布尔值和数字字符串不属于整数。',
    '同一时刻只能有一个活跃事务。操作帧和 COMMIT 必须匹配其编号。DEL 遇到没有的键时保持状态不变。空事务也可以提交。',
    '同编号的提交需要比较 SET/DEL 的有序操作、键与值。完全相同才计作重复。冲突的 COMMIT 帧不计入 completeFrames。拒绝一帧后停止读取。',
    '扫描结束且没有活跃事务时 reason 为 end；读完完整帧仍有活跃事务时为 uncommitted。没有 LF 的最后一段是 partial。完整帧违反格式或协议时为 invalid。',
  ],
  pseudocode: [
    '复制初始状态，准备有序的首次提交和重复列表，以及按编号查找已提交操作的表。',
    '按 LF 取完整帧。检查解析结果、字段与当前事务，不通过则立即停止。',
    '提交时比对相同编号已有的有序操作。第一次提交应用暂存的操作，再记录编号与操作串。匹配的重试只记录在重复列表中。',
    '返回最后已提交的状态、完整帧计数及停止原因。离开扫描时丢弃仍未提交的操作。',
  ],
  hints: [
    'JSON 解析成功不能代替 LF 边界判定。一个好用的检查是令最后一行恰好为有效 COMMIT 文本但没有 LF。',
    '记录操作的比较关注原始顺序与每项字段，可以先把解析验证后的操作整理为统一数组。',
    '可以用语言的 Map 或字典保存键值和已见编号。在 JavaScript 中把 Map 转回普通 JSON 对象时，可用 Object.fromEntries。',
  ],
  links: links('cs-durable-storage', 'cs-durable-storage-valid-prefix', 'n-cs-durable-storage-valid-prefix', {
    lab: '#/experiments/journalCommit/from/n-cs-durable-storage-valid-prefix',
  }),
  starters: starters('const { initial, log } = input;', 'initial, log = input["initial"], input["log"]'),
  cases: [
    example('提交后追加未提交事务', {
      initial, log: lines(...txn, begin('T2'), set('T2', 'seat', 5)),
    }, output({ seat:3 }, ['T1'], [], 6, 'uncommitted')),
    example('完成相同重试并保留首次提交状态', {
      initial, log: lines(...txn, ...txn, begin('T2'), set('T2', 'seat', 5)),
    }, output({ seat:3 }, ['T1'], ['T1'], 10, 'uncommitted')),
    check('尾部完整 JSON 缺 LF，按截断处理', {
      initial, log: lines(begin('T1'), set('T1', 'seat', 3)) + JSON.stringify(commit('T1')),
    }, output(initial, [], [], 2, 'partial')),
    check('同编号不同操作，冲突提交帧停止且后续帧不可见', {
      initial, log: lines(...txn, begin('T1'), set('T1', 'seat', 7), del('T1', 'queue'), commit('T1'), begin('T3'), commit('T3')),
    }, output({ seat:3 }, ['T1'], [], 7, 'invalid')),
    check('同编号操作顺序变化，状态即使相同也按冲突处理', {
      initial, log: lines(...txn, begin('T1'), del('T1', 'queue'), set('T1', 'seat', 3), commit('T1')),
    }, output({ seat:3 }, ['T1'], [], 7, 'invalid')),
    check('错号操作不进入可接受前缀', {
      initial, log: lines(begin('T1'), set('T2', 'seat', 3), commit('T1')),
    }, output(initial, [], [], 1, 'invalid')),
    check('原型同名键可保存、覆盖和删除，空事务可重试', {
      initial: { constructor: 5, toString: 1 },
      log: lines(begin('A'), del('A', 'toString'), set('A', 'constructor', 0), commit('A'),
        begin('B'), commit('B'), begin('B'), commit('B')),
    }, output({ constructor: 0 }, ['A', 'B'], ['B'], 8)),
    check('先发现完整坏帧时优先报告该原因', {
      initial, log: lines(...txn) + '\n["BEGIN","B"]',
    }, output({ seat:3 }, ['T1'], [], 4, 'invalid')),
    check('空日志只恢复基线', { initial, log: '' }, output(initial, [], [], 0)),
    check('布尔不能当整数，未提交内容不得泄漏', {
      initial, log: lines(begin('A'), set('A', 'seat', 4), set('A', 'queue', true), commit('A')),
    }, output(initial, [], [], 2, 'invalid')),
  ],
};
