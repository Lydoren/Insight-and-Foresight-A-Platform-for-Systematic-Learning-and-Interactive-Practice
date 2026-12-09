const question = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint });
const material = (label, href) => ({ label, href });

export const durableStorageCourse = {
  id: 'cs-durable-storage', subject: 'cs', level: '进阶', title: '从追加到可恢复记录',
  summary: '追踪短写、同步与业务确认，用完整事务前缀恢复状态，再复跑中断与同编号重试。',
  focus: '从本机应用写入出发，解释在哪一步可以确认成功，并用重新打开后的日志证明恢复结果。',
  outcome: '交付日志格式、恢复程序、验证样例和记录每次故障时点的复查表。',
  materials: [
    { title: 'Linux write 系统调用 · 返回的实际字节数', url: 'https://man7.org/linux/man-pages/man2/write.2.html' },
    { title: 'Linux fsync 系统调用 · 文件与目录同步', url: 'https://man7.org/linux/man-pages/man2/fsync.2.html' },
    { title: 'SQLite · 写前日志与提交标记', url: 'https://www.sqlite.org/wal.html#how_wal_works' },
    { title: 'PostgreSQL · 写前日志与易失缓存', url: 'https://www.postgresql.org/docs/current/wal-reliability.html' },
  ],
  chapters: [
    {
      slug: 'write-and-flush', title: '从写请求追到持久化确认',
      prerequisites: ['n-cs-io-systems-dma-and-durable-completion', 'n-cs-file-systems-cache-and-flush'],
      body: [
        '应用先把记录编码为字节。库的用户态缓冲可能推迟内核调用，内核又可能先接收字节到页缓存。调用成功时仍要核对实际返回的字节数。遇到短写，只补后续未写的部分，并检查错误。',
        '写齐、当前可读、稳定保存和客户端得到确认各有自己的时点。Linux 本地文件若新建或替换了文件名，还需关注目录项的同步。教学模型假设设备兑现同步请求，终止应用进程则不能用来证明物理掉电的结果。',
      ],
      formula: '核对顺序：记录编码 → 写齐字节 → 同步文件 → 首次发布时检查目录项 → 向调用方确认。',
      scenario: '向预先存在的应用日志追加 12 个字节。第一次写入返回 7，剩余数据暂留在进程内。',
      steps: [
        '保留本次写入的起始位置。下一次从第 8 个字节开始请求余下 5 个字节，并继续检查返回值。',
        '若剩余字节都写齐，记录写入完成的时点。此刻读回可能命中页缓存，持久保存仍需成功同步。',
        '同步失败或未收到返回时，保留本次操作编号与实际观察到的阶段，重启后再用恢复程序核对该编号是否已提交。',
      ],
      mistake: '短写后从第一个字节重写整帧，或把内核已接收全部字节当成业务成功。',
      transfer: '分别让调用返回 7、0 和同步错误，填写待写位置、已读到的内容、确认状态与下一步诊断。',
      materials: [
        material('复查覆盖写和临时文件同步', '#/experiments/reportSave/from/n-cs-file-systems-cache-and-flush'),
        material('用代码复算旧版和新版的恢复', '#/code/report-save-recovery'),
      ],
      questions: [
        question('12 字节首次写进 7 字节，应该从偏移几开始补写？', ['0','5','7','12'], 2,
          '从零计数，第 7 号偏移是尚未写入的首字节，还余 5 字节。', '返回值给出已写的数量。'),
        question('已经尝试同步，但调用方没收到结果。应怎样处理这次操作？', ['换编号再执行一遍','查询恢复后该编号的结果再决定','当成已持久化成功','一定丢弃原编号'], 1,
          '确认消息丢失时，底层结果可能已经持久化。复用编号可以核对原操作。', '业务确认和底层保存处在不同位置。'),
      ],
    },
    {
      slug: 'record-framing', title: '辨认记录边界与损坏',
      prerequisites: ['n-cs-durable-storage-write-and-flush', 'n-cs-first-records-parse-columns', 'n-cs-file-systems-journal-replay'],
      body: [
        '逐条附加记录时，恢复程序需要知道从哪里开始读，读到哪里停止。教学练习把每一帧写成一行 ASCII JSON，最后的 LF 是完整边界。磁盘项目另有带校验的记录。选择格式前还需定义版本、允许的字段和校验覆盖的原始字节。',
        '长度可以找下一帧，校验值可帮助识别损坏，事务协议还要核对顺序、编号和业务条件。简单字节和对重排不敏感，实际使用的校验算法也存在碰撞。恢复时保存停止位置，后续字节只能作为诊断证据；寻找下一行重新提交可能跨过缺失的前置操作。',
      ],
      formula: '长度核对实际编码字节数。教学校验 S=Σ(byte) mod 65536。级联恢复从第一个无法接受的边界停止。',
      scenario: '一个长度为 5 的演示载荷为 ASCII 文本 SET 7，发送侧记录的校验是 323。另一个事务尾上只有完整 JSON 文本 ["COMMIT","T2"]，没有结尾 LF。',
      steps: [
        '使用 ASCII 值 83、69、84、32、55 复算第一条，得到长度 5、字节和 323。',
        '若载荷读成 SET 8，长度仍为 5，字节和变为 324。若读成 TES 7，字节和仍为 323，说明这个简单校验会漏掉顺序变化。',
        '对教学 JSON 行协议检查换行再解析。即使尾部 JSON 能被解析，缺少 LF 时仍是一帧截断，需要记录 partial 并停止。',
      ],
      mistake: '遇到坏帧就扫描下一条 COMMIT，跳过可能改变事务含义的中间数据。',
      transfer: '准备长度错一位、载荷改变一字节、末尾纯截断三个样例，给每个样例标记停止位置和原因。',
      materials: [material('观察编码如何决定字节长度', '#/experiments/textBytes/from/n-cs-first-records-parse-columns')],
      questions: [
        question('把 ASCII 载荷 SET 7 换成 SET 8，长度仍为 5。简单字节和变成多少？', ['322','323','324','329'], 2,
          '最后一字节由 ASCII 55 变成 56，字节和增加 1。', '其余四字节相同。'),
        question('教学日志最后一行 JSON 可解析，文件在 LF 前结束。应怎样处理？', ['按完整 COMMIT 执行','当作截断尾部，保留已经提交的状态','跳过后扫描下一行','直接丢弃整个基线'], 1,
          '这个协议以换行作为完整帧边界，末尾需要 LF。', '先做帧边界判断。'),
      ],
    },
    {
      slug: 'valid-prefix', title: '从有效提交前缀恢复状态',
      prerequisites: ['n-cs-durable-storage-record-framing', 'k-database-transaction', 'n-cs-db-internals-wal-and-recovery'],
      simulation: 'journalCommit',
      body: [
        '应用日志描述业务数据怎样改变。教学协议只有一个活跃事务。BEGIN 建立操作暂存区，SET 和 DEL 必须匹配该事务，完整 COMMIT 通过检查后才把这些操作按原顺序应用到已确认状态。文件系统底层结构日志承担的是文件系统自身恢复，本实验的初始状态和结果是应用层数据。',
        '提交编号与有序操作一起记录。编号相同且操作完全相同的完整事务属于重试，记录重复但不执行第二次。编号相同而操作不同需要停止并报告冲突。暂存区在截断、无效记录或结束时仍未提交，就不会改变已提交状态。',
      ],
      formula: '状态从 initial 开始，只应用有效且首次提交的事务。帧数统计协议接受的完整帧，事务数统计首次接受的 COMMIT。',
      scenario: '初始状态是 {seat:1, queue:2}。T1 先 SET seat=3、再 DEL queue 并提交，之后完整重发相同 T1；结尾 T2 只有 BEGIN 和 SET seat=5。',
      steps: [
        '第一次 T1 的 BEGIN、SET、DEL、COMMIT 共 4 帧。提交后状态为 {seat:3}，首次提交列表为 [T1]。',
        '重复的四帧按序核对操作后，重复列表为 [T1]，当前状态继续保持 {seat:3}。',
        'T2 最后的两个完整帧被解析，但缺少 COMMIT。最终完整帧数是 10，结束原因是 uncommitted，T2 的目标值 5 不进入恢复结果。',
      ],
      mistake: '收到 SET 就改持久快照，或只查编号就把内容不同的重试也标为成功。',
      transfer: '将重发 T1 的 DEL 改为另一把键，再构造完全相同但操作换了顺序的 T1。分别记录第一次拒绝的帧。',
      materials: [material('逐帧观察提交与恢复', '#/experiments/journalCommit/from/n-cs-durable-storage-valid-prefix')],
      questions: [
        question('已经提交一次的 T1 在文件中按相同操作完整出现第二次。恢复会怎样处理？', ['再修改一次状态','计入重复并保留当前状态','清空所有状态','把第二次算作新的首次提交'], 1,
          '编号与操作相同的已提交事务可幂等恢复，第二次只记为重复。', '同时使用事务编号和操作序列。'),
        question('从 {seat:3} 开始读取 T2。BEGIN、SET seat=5 都完整，文件在提交前结束。最后 seat 是多少？', ['0','3','5','原状态被删除'], 1,
          '完整操作帧暂存，完整提交之后才会改变恢复状态。', '区分完整记录与已提交事务。'),
      ],
    },
    {
      slug: 'recovery-acceptance', title: '写出可复跑的故障验收',
      prerequisites: ['n-cs-durable-storage-valid-prefix', 'k-testing-reproduction'],
      body: [
        '验收用同一个初始文件准备三种断点，在提交前、提交写齐但确认前、确认后。观察正在运行时的缓冲区和重启后实际可读的记录，最后核对命令调用方收到的状态。使用固定输入和明确预期记录差异。',
        '用户态确认丢失时，恢复出已经提交的操作后可以用相同编号查询或重试。恢复工具应报告尾部损坏和可用前缀，先留存原日志再处理尾部。学习项目的故障注入验证具备明确协议的重放路径，真实设备、缓存和掉电需要对应环境的测试证据。',
      ],
      formula: '验收证据 = 初始文件 + 请求编号 + 中断时点 + 实际日志 + 恢复状态 + 预期与重复测试。',
      scenario: '提交一次限量预约。应用在最后一次同步之后、返回客户端确认之前停止，客户端只能看到超时。',
      steps: [
        '从原始介质或保留的日志副本读取。记录最后一个有效提交、异常尾部位置和本次恢复的状态。',
        '重新执行恢复，把两次可见状态和已提交编号逐项对比。对已提交的相同请求返回同一结果，再用不同内容验证编号冲突会被拒绝。',
        '在项目中用同一个编号和有序操作构成带长度与 CRC32 的事务帧。默认案例有 153 字节，前 78 字节构成 T1，恢复 reading=12、practice=18。补齐至 156 字节并通过校验后，T2 两项一起变成 25、40。',
        '下载本机版后运行 npm start 查看演示，再运行 npm test。保存实际输入、恢复预期与输出，说明测试用的故障和环境。',
      ],
      mistake: '只展示成功运行的最新状态，省略中断发生的位置与重新打开后的真实数据。',
      transfer: '替换输入模型为同编号但不同内容，再模拟尾部损坏。为两组用例各留下可复做的输入、断点和预期。',
      materials: [
        material('打开日志恢复交付项目', '#/computer-studio/project/journal'),
        material('复习记录复现条件', '#/learn/cs-engineering/testing-reproduction'),
      ],
      questions: [
        question('怎样验证客户端超时后重试的语义？', ['延长界面动画', '同编号同操作重试，再对比提交数量和恢复状态','换编号模拟新操作','只截取客户端超时提示'], 1,
          '同编号同操作重试应得到一致结果，且首次提交的数量不增加。', '同时检查调用结果和持久状态。'),
        question('本机正常结束或杀死进程后数据可恢复，可以用于直接证明什么？', ['任意设备掉电均能恢复','所有设备缓存正确持久化','这次测试的应用中断恢复结果','文件系统以及所有硬件均无故障'], 2,
          '进程中断和掉电覆盖不同的系统层，记录这次测试的明确边界。', '操作系统在应用停止后仍可能运行。'),
      ],
    },
  ],
};
