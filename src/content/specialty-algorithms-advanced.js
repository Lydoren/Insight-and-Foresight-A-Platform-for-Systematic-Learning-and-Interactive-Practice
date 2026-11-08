export const advancedAlgorithmStages = [
  {
    "id": "design-methods",
    "title": "算法设计策略",
    "foundation": [
      "cs-algorithms",
      "cs-sequences"
    ],
    "bridge": "先把问题拆成可合并的子问题，再学习何时可以当场做出选择，最后处理必须保留多种可能的情形。",
    "lessons": [
      {
        "id": "merge-sort",
        "title": "归并排序",
        "intro": "两份日志各自按时间排好。要把它们合成一份，比较两份日志的首条记录即可。归并排序把同样的操作用于一份无序日志，先递归排好两半，再合并成完整序列。",
        "steps": [
          "将序列从中点分成两半。长度为 0 或 1 时直接返回，递归会在这里结束。",
          "为两段有序序列各设一个指针。把较小的当前值放入输出并推进对应指针。键相同时先取左侧，保留原来相同键的先后。",
          "任一段用尽时，直接追加另一段剩余部分。每一层处理的元素总数为 n，层数为 O(log n)，所以总时间为 O(n log n)。"
        ],
        "example": {
          "input": "[7, 2, 5, 2, 9, 1]",
          "process": "左半递归排成 [2, 5, 7]，右半排成 [1, 2, 9]。合并时依次取右 1、左 2、右 2、左 5、左 7，最后接上右 9。",
          "result": "1 2 2 5 7 9"
        },
        "boundary": "本例按可比较的整数升序排列。代码会创建临时序列，峰值额外空间为 O(n)，另有 O(log n) 层递归。对相同键的记录，稳定性取决于相等时选左。",
        "questions": [
          {
            "id": "merge-sort-stability",
            "prompt": "左段为 [(2, A), (4, B)]，右段为 [(2, C), (3, D)]。按第一列升序稳定归并，记录标识的输出顺序是什么？",
            "options": [
              "C、A、D、B",
              "A、C、D、B",
              "A、D、C、B",
              "A、B、C、D"
            ],
            "answer": 1,
            "explanation": "第一个键为 2 的记录先从左侧取 A，下一步取 C，然后取键 3 的 D 和键 4 的 B。"
          },
          {
            "id": "merge-sort-cost",
            "prompt": "两段已升序的长度分别为 4 和 5。归并时，只比较两段当前首项，最坏需要比较多少次？",
            "options": [
              "4 次",
              "5 次",
              "8 次",
              "20 次"
            ],
            "answer": 2,
            "explanation": "每次比较放入一个元素。剩最后一个元素时另一段已用尽，直接追加。最多比较 4 + 5 − 1 = 8 次。"
          }
        ],
        "code": {
          "expected": "1 2 2 5 7 9",
          "python": String.raw`def merge_sort(values):
    if len(values) <= 1:
        return values[:]

    mid = len(values) // 2
    left = merge_sort(values[:mid])
    right = merge_sort(values[mid:])
    merged = []
    i = j = 0

    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged


print(*merge_sort([7, 2, 5, 2, 9, 1]))`,
          "javascript": String.raw`function mergeSort(values) {
    if (values.length <= 1) return values.slice();

    const mid = Math.floor(values.length / 2);
    const left = mergeSort(values.slice(0, mid));
    const right = mergeSort(values.slice(mid));
    const merged = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
        if (left[i] <= right[j]) merged.push(left[i++]);
        else merged.push(right[j++]);
    }
    return merged.concat(left.slice(i), right.slice(j));
}

console.log(mergeSort([7, 2, 5, 2, 9, 1]).join(' '));`,
          "cpp": String.raw`#include <iostream>
#include <vector>

std::vector<int> merge_sort(const std::vector<int>& values) {
    if (values.size() <= 1) return values;

    const auto mid = values.begin() + values.size() / 2;
    const auto left = merge_sort(std::vector<int>(values.begin(), mid));
    const auto right = merge_sort(std::vector<int>(mid, values.end()));
    std::vector<int> merged;
    merged.reserve(values.size());
    auto i = left.begin();
    auto j = right.begin();

    while (i != left.end() && j != right.end()) {
        if (*i <= *j) merged.push_back(*i++);
        else merged.push_back(*j++);
    }
    merged.insert(merged.end(), i, left.end());
    merged.insert(merged.end(), j, right.end());
    return merged;
}

int main() {
    const auto result = merge_sort({7, 2, 5, 2, 9, 1});
    for (const int value : result) std::cout << value << ' ';
    std::cout << '\n';
}`
        }
      },
      {
        "id": "interval-scheduling",
        "title": "区间调度",
        "intro": "一间实验室收到多份预约，每份占用一段时间。若目标是接纳最多份互不冲突的预约，就每次选择结束最早的可用预约，为下一次选择留出时间。",
        "steps": [
          "把预约表示为半开区间 [开始, 结束)。前一项结束时刻等于后一项开始时刻时可以衔接。",
          "按结束时间从小到大排序。扫描时只接受开始时间不早于上一个已选区间结束时间的预约。",
          "任取一组最优方案，把它的第一项替换成结束最早的项，后续选择仍然可行。重复这个替换，可以解释每次贪心选择为何不会减少最大预约数。"
        ],
        "example": {
          "input": "[1,4)、[3,5)、[0,6)、[5,7)、[8,9)、[5,9)",
          "process": "先选 [1,4)。排序后跳过与它冲突的 [3,5)、[0,6)，再选 [5,7)。同为 9 结束时先检查 [5,9)，它冲突，随后选 [8,9)。",
          "result": "1-4 5-7 8-9"
        },
        "boundary": "区间持续时间为正，每项价值相同，资源只有一份。若不同预约的收益不同，最大化总收益需要换用带权区间调度等方法。",
        "questions": [
          {
            "id": "interval-scheduling-greedy",
            "prompt": "按开始最早选择 [0,10)、[1,2)、[2,3) 时只得到 1 项。按结束最早选择能得到几项？",
            "options": [
              "0 项",
              "1 项",
              "2 项",
              "3 项"
            ],
            "answer": 2,
            "explanation": "先选 [1,2)，再选 [2,3)。它们只在边界相接，在半开区间约定下不冲突。"
          },
          {
            "id": "interval-scheduling-weight",
            "prompt": "[0,4) 的收益是 10，[0,2) 和 [2,4) 的收益各是 3。若目标改为总收益最大，应怎样选择？",
            "options": [
              "选 [0,4)，收益 10",
              "选两个短区间，收益 6",
              "三个全选，收益 16",
              "任选一项都等价"
            ],
            "answer": 0,
            "explanation": "两个短区间可衔接，总收益为 6。长区间和任一个短区间都冲突，单选长区间得到 10。"
          }
        ],
        "code": {
          "expected": "1-4 5-7 8-9",
          "python": String.raw`def select_intervals(intervals):
    ordered = sorted(intervals, key=lambda interval: (interval[1], interval[0]))
    selected = []
    for start, end in ordered:
        if not selected or start >= selected[-1][1]:
            selected.append((start, end))
    return selected


intervals = [(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]
print(" ".join(f"{start}-{end}" for start, end in select_intervals(intervals)))`,
          "javascript": String.raw`function selectIntervals(intervals) {
    const ordered = intervals.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const selected = [];
    for (const [start, end] of ordered) {
        if (selected.length === 0 || start >= selected[selected.length - 1][1]) {
            selected.push([start, end]);
        }
    }
    return selected;
}

const intervals = [[1, 4], [3, 5], [0, 6], [5, 7], [8, 9], [5, 9]];
console.log(selectIntervals(intervals).map(([start, end]) => start + '-' + end).join(' '));`,
          "cpp": String.raw`#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using Interval = std::pair<int, int>;

std::vector<Interval> select_intervals(std::vector<Interval> intervals) {
    std::sort(intervals.begin(), intervals.end(), [](const Interval& a, const Interval& b) {
        if (a.second != b.second) return a.second < b.second;
        return a.first < b.first;
    });
    std::vector<Interval> selected;
    for (const auto& interval : intervals) {
        if (selected.empty() || interval.first >= selected.back().second) {
            selected.push_back(interval);
        }
    }
    return selected;
}

int main() {
    const auto result = select_intervals({{1, 4}, {3, 5}, {0, 6}, {5, 7}, {8, 9}, {5, 9}});
    for (const auto& [start, end] : result) std::cout << start << '-' << end << ' ';
    std::cout << '\n';
}`
        }
      },
      {
        "id": "knapsack",
        "title": "0/1 背包",
        "intro": "巡检人员要在固定载重内选择工具，每件工具最多带一次。最高单件价值或最高价值密度都可能让剩余容量无法利用。动态规划记录每个容量的最佳结果。",
        "steps": [
          "设 dp[c] 为已经考虑过的工具在容量 c 下可以达到的最高总价值。开始时还没有物品，所有容量的值都是 0。",
          "处理重量 w、价值 v 的一件工具时，对可容纳它的容量比较两种选择。保留 dp[c] 表示不选，dp[c−w]+v 表示选入。",
          "把容量从大到小更新。读取 dp[c−w] 时它还保留上一轮的值，因此本轮工具不会被重复选入。最终读取目标容量。"
        ],
        "example": {
          "input": "物品（重量，价值）为 (2,3)、(3,4)、(4,6)，容量 5。",
          "process": "第一件让 dp[2…5] 达到 3。第二件处理 c=5 时读取上一轮 dp[2]=3，得到 7。第三件只可单独放入或与已处理物品比较，不能把 7 再提高。",
          "result": "7"
        },
        "boundary": "容量和重量为非负整数，本例物品重量严格为正。时间 O(nC)，空间 O(C)，其中 C 是容量上限。容量很大或重量带小数时，应先重新选择状态表示。",
        "questions": [
          {
            "id": "knapsack-descending",
            "prompt": "只有一件重量 2、价值 3 的物品，容量 4。若错误地按 2、3、4 的顺序更新，dp[4] 会变成多少？",
            "options": [
              "0",
              "2",
              "3",
              "6"
            ],
            "answer": 3,
            "explanation": "dp[2] 已在本轮变成 3，再更新 dp[4] 时读取到它，加上当前物品价值得到 6，相当于同一件物品被用了两次。"
          },
          {
            "id": "knapsack-optimum",
            "prompt": "物品 (2,5)、(3,7)、(4,10)，容量 5，每件至多选一次。最大价值是多少？",
            "options": [
              "10",
              "12",
              "15",
              "22"
            ],
            "answer": 1,
            "explanation": "重量 2 和重量 3 的物品可同时装入，价值 12。重量 4 的物品只能单独装入，价值 10。"
          }
        ],
        "code": {
          "expected": "7",
          "python": String.raw`def best_value(items, capacity):
    dp = [0] * (capacity + 1)
    for weight, value in items:
        for available in range(capacity, weight - 1, -1):
            dp[available] = max(dp[available], dp[available - weight] + value)
    return dp[capacity]


print(best_value([(2, 3), (3, 4), (4, 6)], 5))`,
          "javascript": String.raw`function bestValue(items, capacity) {
    const dp = Array(capacity + 1).fill(0);
    for (const [weight, value] of items) {
        for (let available = capacity; available >= weight; available--) {
            dp[available] = Math.max(dp[available], dp[available - weight] + value);
        }
    }
    return dp[capacity];
}

console.log(bestValue([[2, 3], [3, 4], [4, 6]], 5));`,
          "cpp": String.raw`#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using Item = std::pair<int, long long>;

long long best_value(const std::vector<Item>& items, int capacity) {
    std::vector<long long> dp(capacity + 1, 0);
    for (const auto& [weight, value] : items) {
        for (int available = capacity; available >= weight; --available) {
            dp[available] = std::max(dp[available], dp[available - weight] + value);
        }
    }
    return dp[capacity];
}

int main() {
    std::cout << best_value({{2, 3}, {3, 4}, {4, 6}}, 5) << '\n';
}`
        }
      }
    ]
  },
  {
    "id": "graph-decisions",
    "title": "图上的顺序与代价",
    "foundation": [
      "cs-graphs",
      "cs-trees"
    ],
    "bridge": "先用入度和队列安排依赖顺序，再加入边权寻找从一个起点出发的路线，最后比较连接所有节点的总成本。",
    "lessons": [
      {
        "id": "topological-sort",
        "title": "拓扑排序",
        "intro": "实验报告生成前要先清洗数据，清洗前又要完成采集。把“必须先做”的关系表示为有向边，就可以用拓扑排序找到满足依赖的一种安排。",
        "steps": [
          "记录每个节点的入度，也就是还有多少条前置任务指向它。先把入度为 0 的节点放入队列。",
          "取出一个入度为 0 的节点加入顺序，沿其出边给后继节点的入度减 1。后继节点首次变为 0 时加入队列。",
          "队列耗尽时检查输出长度。若输出节点数少于总数，剩余图中有环，依赖条件无法全部满足。"
        ],
        "example": {
          "input": "节点 0–4，按顺序录入边 0→2、1→3、1→2、2→4、3→4。",
          "process": "先把 0、1 入队。取出 0 后，2 仍依赖 1。取出 1 后，3 和 2 按边录入顺序进入队列。3 和 2 都取出后，4 才能加入。",
          "result": "0 1 3 2 4"
        },
        "boundary": "用于有向依赖图，时间和空间都是 O(V+E)。同一时刻若有多个零入度节点，选择顺序不同可得到多个合法结果。代码按初始节点编号和出边录入顺序排队。",
        "questions": [
          {
            "id": "topological-sort-ready",
            "prompt": "有边 A→C、B→C、C→D。仅取出 A 并更新入度后，队列中下一项有哪些？",
            "options": [
              "只有 B",
              "B 和 C",
              "C 和 D",
              "只有 D"
            ],
            "answer": 0,
            "explanation": "C 还依赖 B，入度为 1。D 依赖 C。只有初始零入度的 B 仍在队列中。"
          },
          {
            "id": "topological-sort-cycle",
            "prompt": "有边 A→B、B→A，另有孤立节点 C。运行拓扑排序会得到什么？",
            "options": [
              "A、B、C 全部排好",
              "只输出 A",
              "输出 C 后识别到环",
              "输出 B 和 C"
            ],
            "answer": 2,
            "explanation": "只有 C 初始入度为 0。取出 C 后，A 和 B 的入度仍各为 1，输出不足 3 个，说明剩下的依赖有环。"
          }
        ],
        "code": {
          "expected": "0 1 3 2 4",
          "python": String.raw`from collections import deque


def topological_order(size, edges):
    outgoing = [[] for _ in range(size)]
    degree = [0] * size
    for start, end in edges:
        outgoing[start].append(end)
        degree[end] += 1

    queue = deque(node for node in range(size) if degree[node] == 0)
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for neighbor in outgoing[node]:
            degree[neighbor] -= 1
            if degree[neighbor] == 0:
                queue.append(neighbor)

    return order if len(order) == size else None


order = topological_order(5, [(0, 2), (1, 3), (1, 2), (2, 4), (3, 4)])
print("CYCLE" if order is None else " ".join(map(str, order)))`,
          "javascript": String.raw`function topologicalOrder(size, edges) {
    const outgoing = Array.from({ length: size }, () => []);
    const degree = Array(size).fill(0);
    for (const [start, end] of edges) {
        outgoing[start].push(end);
        degree[end]++;
    }

    const queue = [];
    for (let node = 0; node < size; node++) {
        if (degree[node] === 0) queue.push(node);
    }

    const order = [];
    for (let head = 0; head < queue.length; head++) {
        const node = queue[head];
        order.push(node);
        for (const neighbor of outgoing[node]) {
            degree[neighbor]--;
            if (degree[neighbor] === 0) queue.push(neighbor);
        }
    }
    return order.length === size ? order : null;
}

const order = topologicalOrder(5, [[0, 2], [1, 3], [1, 2], [2, 4], [3, 4]]);
console.log(order === null ? 'CYCLE' : order.join(' '));`,
          "cpp": String.raw`#include <iostream>
#include <optional>
#include <queue>
#include <utility>
#include <vector>

using Edge = std::pair<int, int>;

std::optional<std::vector<int>> topological_order(int size, const std::vector<Edge>& edges) {
    std::vector<std::vector<int>> outgoing(size);
    std::vector<int> degree(size, 0);
    for (const auto& [start, end] : edges) {
        outgoing[start].push_back(end);
        ++degree[end];
    }

    std::queue<int> queue;
    for (int node = 0; node < size; ++node) {
        if (degree[node] == 0) queue.push(node);
    }

    std::vector<int> order;
    while (!queue.empty()) {
        const int node = queue.front();
        queue.pop();
        order.push_back(node);
        for (const int neighbor : outgoing[node]) {
            if (--degree[neighbor] == 0) queue.push(neighbor);
        }
    }
    if (order.size() != degree.size()) return std::nullopt;
    return order;
}

int main() {
    const auto order = topological_order(5, {{0, 2}, {1, 3}, {1, 2}, {2, 4}, {3, 4}});
    if (order) {
        for (const int node : *order) std::cout << node << ' ';
    } else {
        std::cout << "CYCLE";
    }
    std::cout << '\n';
}`
        }
      },
      {
        "id": "dijkstra",
        "title": "非负权最短路径",
        "intro": "校园小车要从仓库驶往多个站点，各段道路的行驶时间不同。Dijkstra 算法不断确认当前最近的站点，并尝试经由该站点缩短其他站点的暂定路程。",
        "steps": [
          "起点距离设为 0，其余设为无穷大。每轮在线性扫描中找到尚未确认且暂定距离最小的节点。",
          "确认该节点的最短距离，遍历它的出边。若经它前往邻点的距离更小，就替换邻点的暂定距离，这一步叫松弛。",
          "重复到没有有限距离的待确认节点为止。剩下距离为无穷大的节点从起点不可达。非负边权保证绕经未确认节点不会推翻已确认距离。"
        ],
        "example": {
          "input": "从 0 出发，边 0→1(8)、0→2(3)、2→1(2)、1→3(1)、2→3(6)。节点 4 无入边。",
          "process": "确认 0 后，1 和 2 的暂定距离为 8 和 3。先确认 2，将 1 改为 5，3 改为 9。再确认 1，把 3 改为 6。节点 4 始终不可达。",
          "result": "0 5 3 6 INF"
        },
        "boundary": "仅用于非负边权，距离以节点编号顺序输出。本例线性挑选节点，时间 O(V²+E)，稀疏图可进一步使用优先队列。整数距离与候选和应在所用数值类型的精确范围内。",
        "questions": [
          {
            "id": "dijkstra-relaxation",
            "prompt": "节点 2 的已确认距离为 3。边 2→1 的权重为 2，节点 1 的原暂定距离为 8。松弛后节点 1 的距离是多少？",
            "options": [
              "2",
              "3",
              "5",
              "8"
            ],
            "answer": 2,
            "explanation": "从起点到 2 用 3，再走 2→1 用 2，总长 5，小于原来的 8，所以改成 5。"
          },
          {
            "id": "dijkstra-negative",
            "prompt": "若边 0→1 为 2、0→2 为 5、2→1 为 −6，直接按最小暂定距离确认节点有何风险？",
            "options": [
              "确认 1 时可能把 2 当成最短距离",
              "任何路径都不可达",
              "所有暂定距离会立刻相等",
              "图会自动多出一条回边"
            ],
            "answer": 0,
            "explanation": "节点 1 会先以 2 被确认，但经过 2 的真实距离为 5−6=−1。负边破坏了先确认较近节点的保证。"
          }
        ],
        "code": {
          "expected": "0 5 3 6 INF",
          "python": String.raw`def shortest_paths(size, edges, source):
    outgoing = [[] for _ in range(size)]
    for start, end, weight in edges:
        outgoing[start].append((end, weight))

    distance = [float("inf")] * size
    settled = [False] * size
    distance[source] = 0
    for _ in range(size):
        node = -1
        for candidate in range(size):
            if not settled[candidate] and (node == -1 or distance[candidate] < distance[node]):
                node = candidate
        if node == -1 or distance[node] == float("inf"):
            break

        settled[node] = True
        for neighbor, weight in outgoing[node]:
            distance[neighbor] = min(distance[neighbor], distance[node] + weight)
    return distance


edges = [(0, 1, 8), (0, 2, 3), (2, 1, 2), (1, 3, 1), (2, 3, 6)]
print(" ".join("INF" if value == float("inf") else str(value)
               for value in shortest_paths(5, edges, 0)))`,
          "javascript": String.raw`function shortestPaths(size, edges, source) {
    const outgoing = Array.from({ length: size }, () => []);
    for (const [start, end, weight] of edges) outgoing[start].push([end, weight]);

    const distance = Array(size).fill(Infinity);
    const settled = Array(size).fill(false);
    distance[source] = 0;
    for (let round = 0; round < size; round++) {
        let node = -1;
        for (let candidate = 0; candidate < size; candidate++) {
            if (!settled[candidate] && (node === -1 || distance[candidate] < distance[node])) {
                node = candidate;
            }
        }
        if (node === -1 || distance[node] === Infinity) break;

        settled[node] = true;
        for (const [neighbor, weight] of outgoing[node]) {
            distance[neighbor] = Math.min(distance[neighbor], distance[node] + weight);
        }
    }
    return distance;
}

const edges = [[0, 1, 8], [0, 2, 3], [2, 1, 2], [1, 3, 1], [2, 3, 6]];
console.log(shortestPaths(5, edges, 0).map(value => value === Infinity ? 'INF' : value).join(' '));`,
          "cpp": String.raw`#include <algorithm>
#include <iostream>
#include <limits>
#include <tuple>
#include <utility>
#include <vector>

using Edge = std::tuple<int, int, long long>;
constexpr long long infinity = std::numeric_limits<long long>::max();

std::vector<long long> shortest_paths(int size, const std::vector<Edge>& edges, int source) {
    std::vector<std::vector<std::pair<int, long long>>> outgoing(size);
    for (const auto& [start, end, weight] : edges) outgoing[start].push_back({end, weight});

    std::vector<long long> distance(size, infinity);
    std::vector<bool> settled(size, false);
    distance[source] = 0;
    for (int round = 0; round < size; ++round) {
        int node = -1;
        for (int candidate = 0; candidate < size; ++candidate) {
            if (!settled[candidate] && (node == -1 || distance[candidate] < distance[node])) {
                node = candidate;
            }
        }
        if (node == -1 || distance[node] == infinity) break;

        settled[node] = true;
        for (const auto& [neighbor, weight] : outgoing[node]) {
            if (weight < infinity - distance[node]) {
                distance[neighbor] = std::min(distance[neighbor], distance[node] + weight);
            }
        }
    }
    return distance;
}

int main() {
    const std::vector<Edge> edges{{0, 1, 8}, {0, 2, 3}, {2, 1, 2}, {1, 3, 1}, {2, 3, 6}};
    for (const long long value : shortest_paths(5, edges, 0)) {
        if (value == infinity) std::cout << "INF";
        else std::cout << value;
        std::cout << ' ';
    }
    std::cout << '\n';
}`
        }
      },
      {
        "id": "kruskal",
        "title": "最小生成树",
        "intro": "给多个站点铺设管线时，希望所有站点相连且总施工费最低。Kruskal 先比较每条候选连接的成本，再用并查集判断加边是否会形成环。",
        "steps": [
          "把无向边按权重从小到大排序。开始时每个节点属于自己的连通分量。",
          "扫描一条边时，分别查询两端所属分量。若分量不同，选入该边并合并分量。若已在同一个分量，选边会产生环。",
          "考虑当前分量与其余节点形成的切分。新选边是跨过此切分的最轻边之一。若某棵包含已选边的最优树还没有它，加入后沿形成的环换掉另一条跨边，代价不增加。选满 V−1 条边即得到生成树，边扫完仍未选满则原图不连通。"
        ],
        "example": {
          "input": "5 个站点，候选边（两端，费用）为 0–1:1、1–2:2、0–2:3、1–3:4、2–3:5、3–4:6、2–4:8。",
          "process": "选费用 1 和 2 后，0、1、2 已相连，跳过费用 3。选费用 4 接入 3，跳过费用 5，再选费用 6 接入 4。",
          "result": "13"
        },
        "boundary": "用于无向加权图，可以包含负权边。目标是连接所有节点的总费用，路线从某个指定起点到终点的长度另算。边排序耗时 O(E log E)，并查集用路径压缩和按大小合并。",
        "questions": [
          {
            "id": "kruskal-cycle",
            "prompt": "已选边 0–1 和 1–2。扫描到边 0–2 时，应如何处理？",
            "options": [
              "直接选入以降低费用",
              "跳过，两端已连通",
              "删去所有已选边",
              "只有权重为 0 才能判断"
            ],
            "answer": 1,
            "explanation": "0 与 2 已能经 1 相互到达，再加 0–2 会形成 0–1–2–0 的环。"
          },
          {
            "id": "kruskal-disconnected",
            "prompt": "4 个站点只提供候选边 0–1:2 和 2–3:3。算法扫描完的结果是什么？",
            "options": [
              "最小生成树权重 5",
              "最小生成树权重 2",
              "最小生成树权重 3",
              "图不连通，没有覆盖全部站点的生成树"
            ],
            "answer": 3,
            "explanation": "两个分量之间没有候选连接。只选得到两条边，少于 4−1=3，因此无法生成覆盖全部站点的树。"
          }
        ],
        "code": {
          "expected": "13",
          "python": String.raw`def minimum_tree_weight(size, edges):
    parent = list(range(size))
    component_size = [1] * size

    def root(node):
        while node != parent[node]:
            parent[node] = parent[parent[node]]
            node = parent[node]
        return node

    total = 0
    used = 0
    for start, end, weight in sorted(edges, key=lambda edge: (edge[2], edge[0], edge[1])):
        a, b = root(start), root(end)
        if a == b:
            continue
        if component_size[a] < component_size[b]:
            a, b = b, a
        parent[b] = a
        component_size[a] += component_size[b]
        total += weight
        used += 1
        if used == size - 1:
            break
    return total if used == size - 1 else None


edges = [(0, 1, 1), (1, 2, 2), (0, 2, 3), (1, 3, 4), (2, 3, 5), (3, 4, 6), (2, 4, 8)]
weight = minimum_tree_weight(5, edges)
print("DISCONNECTED" if weight is None else weight)`,
          "javascript": String.raw`function minimumTreeWeight(size, edges) {
    const parent = Array.from({ length: size }, (_, node) => node);
    const componentSize = Array(size).fill(1);
    function root(node) {
        while (node !== parent[node]) {
            parent[node] = parent[parent[node]];
            node = parent[node];
        }
        return node;
    }

    const ordered = edges.slice().sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]);
    let total = 0;
    let used = 0;
    for (const [start, end, weight] of ordered) {
        let a = root(start);
        let b = root(end);
        if (a === b) continue;
        if (componentSize[a] < componentSize[b]) [a, b] = [b, a];
        parent[b] = a;
        componentSize[a] += componentSize[b];
        total += weight;
        if (++used === size - 1) break;
    }
    return used === size - 1 ? total : null;
}

const edges = [[0, 1, 1], [1, 2, 2], [0, 2, 3], [1, 3, 4], [2, 3, 5], [3, 4, 6], [2, 4, 8]];
const weight = minimumTreeWeight(5, edges);
console.log(weight === null ? 'DISCONNECTED' : weight);`,
          "cpp": String.raw`#include <algorithm>
#include <iostream>
#include <numeric>
#include <optional>
#include <tuple>
#include <utility>
#include <vector>

using Edge = std::tuple<int, int, long long>;

std::optional<long long> minimum_tree_weight(int size, std::vector<Edge> edges) {
    std::vector<int> parent(size);
    std::vector<int> component_size(size, 1);
    std::iota(parent.begin(), parent.end(), 0);
    const auto root = [&parent](int node) {
        while (node != parent[node]) {
            parent[node] = parent[parent[node]];
            node = parent[node];
        }
        return node;
    };

    std::sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) {
        const auto& [u1, v1, w1] = a;
        const auto& [u2, v2, w2] = b;
        return std::tie(w1, u1, v1) < std::tie(w2, u2, v2);
    });
    long long total = 0;
    int used = 0;
    for (const auto& [start, end, weight] : edges) {
        int a = root(start);
        int b = root(end);
        if (a == b) continue;
        if (component_size[a] < component_size[b]) std::swap(a, b);
        parent[b] = a;
        component_size[a] += component_size[b];
        total += weight;
        if (++used == size - 1) break;
    }
    if (used != size - 1) return std::nullopt;
    return total;
}

int main() {
    const std::vector<Edge> edges{{0, 1, 1}, {1, 2, 2}, {0, 2, 3}, {1, 3, 4}, {2, 3, 5}, {3, 4, 6}, {2, 4, 8}};
    const auto weight = minimum_tree_weight(5, edges);
    if (weight) std::cout << *weight;
    else std::cout << "DISCONNECTED";
    std::cout << '\n';
}`
        }
      }
    ]
  }
];
