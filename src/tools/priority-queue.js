export const priorityQueueSamples = Object.freeze({
  queue: ['入队 A 8', '入队 B 3', '入队 C 5', '入队 D 3', '取出',
    '入队 E 1', '取出', '取出', '取出', '取出'].join('\n'),
  ties: ['入队 A 4', '入队 B 4', '入队 C 2', '入队 D 4', '取出',
    '取出', '取出', '取出', '取出'].join('\n'),
  empty: ['取出', '入队 A -2', '取出', '取出', '入队 A 0', '取出'].join('\n'),
});

const maxOperations = 18;
const maxLiveTasks = 7;
const taskId = /^[A-Z][A-Z0-9]{0,2}$/u;
const pushPattern = /^入队\s+([A-Z][A-Z0-9]{0,2})\s+([+-]?\d{1,2})$/u;
const compareTasks = (a, b) => a.priority - b.priority || a.arrival - b.arrival;
const comparisonReason = (a, b) => a.priority === b.priority
  ? '优先级相等，比较入队序号。' : '优先级数字越小，越先处理。';

export function readPriorityQueueCommands(source) {
  if (typeof source !== 'string' || source.length > 512) {
    throw new RangeError('请输入不超过 512 个字符的操作。');
  }
  const lines = source.split(/\r\n?|\n/u).map(line => line.trim()).filter(Boolean);
  const operations = lines.map((line, index) => {
    if (line === '取出') return { type: 'pop' };
    const match = pushPattern.exec(line);
    if (!match) throw new RangeError('第 ' + (index + 1) + ' 项应写成「入队 A 8」或「取出」。');
    return { type: 'push', id: match[1], priority: Number(match[2]) || 0 };
  });
  priorityQueueTrace(operations);
  return operations;
}

export function formatPriorityQueueCommands(operations) {
  return operations.map(operation => operation.type === 'pop' ? '取出'
    : '入队 ' + operation.id + ' ' + operation.priority).join('\n');
}

export function encodePriorityQueue(operations) {
  priorityQueueTrace(operations);
  return encodeURIComponent(formatPriorityQueueCommands(operations));
}

export function decodePriorityQueue(token) {
  if (typeof token !== 'string' || token.length > 1024) return null;
  try {
    const source = decodeURIComponent(token);
    const operations = readPriorityQueueCommands(source);
    return encodeURIComponent(formatPriorityQueueCommands(operations)) === token ? operations : null;
  } catch {
    return null;
  }
}

export function priorityQueueTrace(operations) {
  if (!Array.isArray(operations) || operations.length < 1 || operations.length > maxOperations) {
    throw new RangeError('请输入 1 到 ' + maxOperations + ' 项操作。');
  }
  const heap = [];
  const output = [];
  const frames = [];
  let arrival = 0;
  let operation = 0;
  let comparisons = 0;
  let swaps = 0;

  function record(phase, message, active = []) {
    frames.push({ heap: heap.map(task => ({ ...task })), output: [...output], active,
      phase, message, operation, comparisons, swaps });
  }

  function compare(first, second, message) {
    comparisons++;
    record('compare', message + comparisonReason(heap[first], heap[second]), [first, second]);
    return compareTasks(heap[first], heap[second]);
  }

  function swap(first, second, message) {
    [heap[first], heap[second]] = [heap[second], heap[first]];
    swaps++;
    record('swap', message, [first, second]);
  }

  function insert(task) {
    heap.push(task);
    let current = heap.length - 1;
    record('push', '将 ' + task.id + ' 追加到数组末尾，保持完全二叉树形状。', [current]);
    while (current > 0) {
      const parent = Math.floor((current - 1) / 2);
      if (compare(current, parent, '比较 ' + heap[current].id + ' 与它的父节点 ' + heap[parent].id + '。') >= 0) break;
      swap(current, parent, '较早处理的任务交换到父节点位置。');
      current = parent;
    }
  }

  function take() {
    const first = heap[0];
    output.push(first?.id ?? null);
    if (!first) {
      record('pop', '队列为空，本次取出记为 null。');
      return;
    }
    const last = heap.pop();
    if (!heap.length) {
      record('pop', '取出 ' + first.id + ' 后，队列为空。');
      return;
    }
    heap[0] = last;
    record('pop', '取出堆顶 ' + first.id + '，将末尾的 ' + last.id + ' 移到堆顶。', [0]);
    let parent = 0;
    while (2 * parent + 1 < heap.length) {
      const left = 2 * parent + 1;
      const right = left + 1;
      let child = left;
      if (right < heap.length && compare(left, right, '先比较两个子节点，找出先处理的候选。') > 0) {
        child = right;
      }
      if (compare(parent, child, '比较候选子节点 ' + heap[child].id + ' 与父节点 ' + heap[parent].id + '。') <= 0) break;
      swap(parent, child, '让先处理的子节点上移，原父节点继续向下检查。');
      parent = child;
    }
  }

  record('initial', '开始时队列为空。每次操作完成后核对父节点与子节点的顺序。');
  for (const command of operations) {
    operation++;
    if (command?.type === 'push') {
      const { id, priority } = command;
      if (typeof id !== 'string' || !taskId.test(id) || !Number.isInteger(priority) || priority < -99 || priority > 99) {
        throw new RangeError('第 ' + operation + ' 项要求使用大写任务编号和 -99 到 99 的整数优先级。');
      }
      if (heap.some(task => task.id === id)) {
        throw new RangeError('第 ' + operation + ' 项的任务 ' + id + ' 仍在队列中。');
      }
      if (heap.length >= maxLiveTasks) {
        throw new RangeError('第 ' + operation + ' 项会超过队列同时容纳的 ' + maxLiveTasks + ' 个任务。');
      }
      insert({ id, priority, arrival: ++arrival });
    } else if (command?.type === 'pop') {
      take();
    } else {
      throw new RangeError('第 ' + operation + ' 项应为入队或取出。');
    }
    record('complete', heap.length
      ? '本项操作完成。堆顶为 ' + heap[0].id + '，其处理顺序最靠前。'
      : '本项操作完成。当前队列为空。');
  }
  return frames;
}
