const courseId = 'cs-engineering';
const mergeId = 'testing-branch-merge';
const verificationId = 'testing-merge-verification';

const lessons = [
  {
    id: mergeId,
    title: '读懂分支与三方合并',
    prerequisites: [
      ['testing-version', 'k-testing-version', '先分清提交、工作区和暂存区，再看两个分支分别指向哪项提交。'],
    ],
    body: [
      '每次提交指向父提交。分支名指向当前的顶端提交，提交时该分支向前移动。两条分支的顶端可能落在同一条历史上，也可能从一个共同版本分开。合并基点是在双方祖先中选出的共同起点，本课的每组历史都只有一个基点。',
      '先沿父提交判断祖先。如果功能分支的顶端已在 main 的历史里，功能分支已经包含。如果 main 的顶端是功能分支的祖先，默认允许快进时，main 可以前移直接指向功能分支的顶端。只有两边都各自向前提交时，才需要合并分叉的修改。',
      '三方合并同时对照基点、当前分支和要纳入的功能分支。实验把整个文件作为比较单位。双方结果相同就取共同版本，只有一方修改就取修改方，双方对同一文件做了不同改动就标记冲突。实际 Git 能依据文本中的差异块合并同一文件的独立编辑，也会处理重命名等情况。',
      '看到冲突时，先查两个修改的目的和报告要求，再选保留一侧或写一个新版本。解决冲突后应重新检查完整配置。下一章会复跑合并结果，检查即使文件之间能自动合并，应用是否仍符合约束。',
    ],
    formula: 'B 与 C 相同 → 取共同结果。仅一侧与 A 不同 → 取修改侧。B 与 C 均不同于 A 且彼此不同 → 由评审决定。',
    scenario: '报告分页原来是 20 条。main 把 page-size.txt 改为 40，feature 改为 60。报告仍使用 JSON。你需要把两个分支合进下一版。',
    keyPoints: [
      '先用提交祖先关系判断已经包含、可以快进或产生分叉。',
      '分叉时分别拿当前版和功能版与共同基点比较。',
      '文件冲突需要结合改动目的人工决策，并在合并后复查结果。',
    ],
    steps: [
      '先看已包含情形。功能分支指向 A，main 指向 A 的后代 B。A 的修改已通过历史保留，main 继续指向 B。',
      '再看快进情形。main 指向 A，功能分支指向 A 的后代 B。允许快进时，把 main 指到 B，无需创建额外的合并提交。',
      '如果两边从 A 分开，一方把页大小改为 60，另一方把报告格式改为 CSV，两项改动分属两个文件，可以自动组合。还要在下一章运行限制检查。',
      '在冲突预设里，两边都改了相同的 page-size.txt。20 是共同起点，40 和 60 都是新值。保持 JSON 时两者都是合法配置，最终按分页需求选择，再核对相应读数。',
    ],
    mistake: '仅比较末端差异就偏向较新的时间戳或较大的数值，会漏掉祖先关系和修改目的。两份末端内容不同，仍可能是快进。',
    transfer: '在推演台比较四组历史。先预测是否创建合并提交，再逐项写出哪些文件需要决策。把冲突例的产品要求改为每页不超过 50 条，解释为何要选 40 或协商一个新值。',
  },
  {
    id: verificationId,
    title: '复跑合并结果与回归测试',
    prerequisites: [
      [mergeId, 'n-' + mergeId, '先按提交历史和基点找出候选版本，再检验这个候选版本的行为。'],
      ['testing-boundaries', 'k-testing-boundaries', '把合并后 CSV 每页 50 条的边界写成能复跑的用例。'],
    ],
    body: [
      '评审先检查文件内容能否合在一起，再检查合成后的应用能否通过约定的行为测试。两个分支各自在旧环境通过测试，也可能合出从未被测试过的新组合。应在合并候选版本上复跑测试，再记录测试范围、预期与实际。',
      '报告应用接受 1 到 100 条的 JSON 分页，CSV 每页最多 50 条。共同版本是 JSON 每页 20 条。main 把页大小改成 60，仍然输出 JSON。feature 把输出改成 CSV，仍然每页 20 条。两个文件各只改一边，可以自动组合为 CSV 每页 60 条，最终结果超过限制。',
      '在本机的独立练习仓库提交共同版本。用 git switch -c feature 建功能分支并记录它的修改，再用 git switch main 切到主分支提交另一项修改。运行 git status --short 确认工作区和暂存区干净，用 git log --graph --oneline --all 看分支历史，用 git merge-base main feature 找共同提交。在 main 运行 git merge --no-ff --no-commit feature 可在记录合并提交前检查候选版本。',
      '如果 Git 标出冲突，用 git status 确定涉及的文件，结合共同版本和两边意图编辑这些文件，再用 git add 暂存已解决的文件。用 git diff --cached 对照即将记录的变更，在合并候选版本上复跑项目的测试。测试通过后才用 git commit 记录合并。若仍在一次未完成的合并中，可以用 git merge --abort 返回合并前状态。',
    ],
    formula: '原始范围 1 ≤ 页大小 ≤ 100；当格式为 CSV 时还要满足 页大小 ≤ 50。',
    scenario: '两个提交分别通过 JSON 60 条与 CSV 20 条的检查。逐文件核对后得到 CSV 60 条。用 49、50、51 验证 CSV 限制，再检查旧的 JSON 60 条是否仍能导出。',
    keyPoints: [
      '先比较文件内容，再验证合成后的功能和数据约束。',
      '保留首次失败的 CSV 60 条用例，补入 50 与 51 的边界和相邻的 JSON 用例。',
      '评审记录应写明共同版本、两边改动、合并结果和验收读数。',
    ],
    steps: [
      '分别核对两条分支。main 的 JSON 60 条在 1 到 100 条范围内，feature 的 CSV 20 条满足 CSV 的上限。',
      '三方比较合并了两项独立变更。记录合并候选为 page-size.txt 存 60，report-format.txt 存 csv，再检查两个值组合的完整约束。',
      'CSV 60 条超额 10 条。把 CSV 页大小改为 50，核对 49 和 50 可通过，51 与原来的 60 被拒绝。JSON 60 条仍应通过。',
      '在交付记录中写清检查了哪些输入，与队友核对为何选这个页大小。保留能复跑的脚本与失败结果，再记录通过的合并版本。',
    ],
    mistake: '文件能自动合并只说明逐文件比较没有发现需要人工选择的改动。沿用两条分支各自的检查结果会漏掉 CSV 60 条。',
    transfer: '给自己的任务看板找两项会同时影响功能的变化。例如一侧扩大标题长度，一侧调整导出格式的限制。先为旧行为写用例，再让同伴从干净副本复查组合后的边界。',
  },
];

export function appendGitMergeLessons(state) {
  const chapters = lessons.map(({ prerequisites, scenario, steps, mistake, transfer, ...lesson }) => ({
    ...lesson,
    concepts: ['n-' + lesson.id],
    prerequisiteChapters: prerequisites.map(([id]) => id),
    simulation: 'gitMerge',
    example: scenario,
    depth: { scenario, steps, mistake, transfer },
  }));
  const knowledge = chapters.map((chapter, index) => ({
    id: chapter.concepts[0], label: chapter.title, subject: 'cs', courseId, chapterId: chapter.id,
    description: chapter.body.join('\n'), formula: chapter.formula, example: chapter.example,
    prerequisites: lessons[index].prerequisites.map(([, concept]) => concept), experiment: 'gitMerge',
  }));
  return {
    ...state,
    courses: state.courses.map(course => course.id === courseId ? {
      ...course,
      summary: course.summary + '通过分支、三方合并和回归检查练习协作交付。',
      chapters: course.chapters.flatMap(chapter => chapter.id === 'testing-version' ? [chapter, ...chapters] : [chapter]),
      concepts: [...course.concepts, ...knowledge.map(node => node.id)],
    } : course),
    knowledge: [...state.knowledge, ...knowledge],
    edges: [
      ...state.edges,
      ...lessons.flatMap(lesson => lesson.prerequisites.map(([, from, explanation]) => ({
        from, to: 'n-' + lesson.id, type: '前置', explanation,
      }))),
      {
        from: 'n-' + verificationId, to: 'k-testing-reproduction', type: '关联',
        explanation: '把共同版本、合并候选和失败用例保存为可交给另一位开发者的复现记录。',
      },
    ],
  };
}

const questions = [
  [mergeId, 'contained', '找已经包含的修改', 'main 指向 B，功能分支指向其父提交 A。默认合入功能分支时，main 往哪里移动？',
    ['仍指向 B', '退回 A', '先退回 A 再新建 B', '指向空提交'], 0,
    'A 已是 B 的祖先，功能分支的历史已被包含，main 保留在 B。',
    '沿 main 的父提交逐个查找 A。'],
  [mergeId, 'fast-forward', '判断能否快进', 'main 指向 A，功能分支指向 A 的直接后代 C。允许快进时，Git 可以怎样合入功能分支？',
    ['建立一份只有 A 的新提交', 'main 直接指向 C', '先挑选一个文件的内容', '把 C 改为 A 的父提交'], 1,
    '功能分支的历史已经包含 A。只需把 main 移到 C，原有提交历史仍然完整。',
    '检查从功能分支沿父提交能否到达 main。'],
  [mergeId, 'divergence', '从双边改动识别冲突', '共同版本每页 20 条，main 改为 40，feature 改为 60。实验按文件比较时怎样处理 page-size.txt？',
    ['取 40，因为 main 名字固定', '取 60，因为数值更大', '标记冲突，按业务要求选择', '回到 20，跳过两边变化'], 2,
    '两边相对于 20 都做了改动，且结果不同。应先看要求和两边改动目的，再选出要交付的值。',
    '先分别将 40 和 60 与共同版本 20 比较。'],
  [verificationId, 'combined', '核对组合后的约束', '共同版本是 JSON 20 条。main 改成 JSON 60 条，feature 改成 CSV 20 条。CSV 每页最多 50 条。自动合成后会怎样？',
    ['保留 JSON 20 条，验收通过', '形成 CSV 60 条，验收失败', '形成 CSV 60 条，验收通过', '总报告数自动变成 50 条'], 1,
    '两项独立变化可以合并，但合成的 CSV 60 条比 CSV 上限多 10 条。必须修正并复跑用例。',
    '先推导两文件的合并值，再应用 CSV 的上限。'],
  [verificationId, 'boundary', '选择组合边界与回归输入', '已将 CSV 页大小调整为 50。下面哪组用例能复查 CSV 的 50 条边界，同时检查原有 JSON 60 条？',
    ['只运行 CSV 50 条', '只运行 JSON 49、50、51 条', '只生成 CSV 49 和 50 条', '核对 CSV 50 通过、CSV 51 失败、JSON 60 通过'], 3,
    'CSV 50 与 51 分别检验上限本身和紧邻的非法值。JSON 60 用来保护原先能够正常导出的组合。',
    '既要测试新限制的两侧，也要检查此前有效的格式。'],
  [verificationId, 'release', '选择合并后的证据', '冲突已处理且文件已暂存。哪一项能为交付报告提供最直接的新证据？',
    ['本次合并版本的测试记录，含失败复现与相邻正常用例', '两条分支早先的通过截图', '只截图显示没有冲突标记', '只复制 Git 的提交编号'], 0,
    '必须检查实际要交付的组合。记录合并版本、具体输入、预期及结果，才便于同伴复跑。',
    '区分先前各自的版本和真正要交付的合并版本。'],
];

export const gitMergeQuestions = questions.map(([chapterId, slug, title, prompt, choices, answer, explanation, hint]) => ({
  id: 'q-' + chapterId + '-' + slug, subject: 'cs', courseId, chapterId, title,
  concept: 'n-' + chapterId, prompt, choices, answer, explanation,
  hints: [hint], reasoning: [explanation], source: '平台原创教学练习',
}));
