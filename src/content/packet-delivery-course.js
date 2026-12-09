const question = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint });
const material = (label, href) => ({ label, href });
const lab = '#/experiments/packetRoute/from/n-cs-packet-delivery-hop-by-hop';

export const packetDeliveryCourse = {
  id: 'cs-packet-delivery', subject: 'cs', level: '进阶', title: '报文怎样逐跳到达',
  summary: '计算子网边界，逐跳记录最长前缀、链路与剩余 TTL，用离线拓扑验证故障和修复。',
  focus: '从主机首次交付走到每台路由器的本地决策，再将拓扑、转发轨迹和验收用例交给同伴复现。',
  outcome: '为同一份离线拓扑交付正常路径、失败位置、一次明确修改和可复查结果。',
  materials: [
    { title: 'RFC 1812 · IPv4 路由器的下一跳选择', url: 'https://www.rfc-editor.org/rfc/rfc1812.html#section-5.2.4.3' },
    { title: 'RFC 1812 · TTL 与转发', url: 'https://www.rfc-editor.org/rfc/rfc1812.html#section-5.3.1' },
    { title: 'RFC 5737 · 文档专用地址', url: 'https://www.rfc-editor.org/rfc/rfc5737.html#section-3' },
  ],
  chapters: [
    {
      slug: 'local-or-gateway', title: '从子网确定第一跳',
      prerequisites: ['n-cs-address-routing-subnet-boundaries', 'n-cs-local-networks-local-delivery-case'],
      body: [
        '在单网卡的教学主机上，先用直连前缀核对目标 IP 是否在同一子网。目标处在同一链路时，当前链路交付给目标接口。目标在外部网段且没有更具体的主机路由时，当前链路交付给配置的默认网关。',
        '以太网帧的目的地址标识同一链路的接收接口。没有地址转换和隧道时，分组的目的 IP 各跳保持一致。交换机按帧地址转发，路由器则按分组地址查表并为下一段链路准备新的帧。课程使用文档网段和合成拓扑。',
      ],
      formula: '在本例的单网卡主机上，比对目标 IP 与本机 IP 经本机掩码保留的前缀。',
      scenario: '主机为 192.0.2.10/26，网关为 192.0.2.1。两次分别访问 192.0.2.60 和 192.0.2.70。',
      steps: [
        '主机的 /26 覆盖 192.0.2.0 至 192.0.2.63。网关与主机都处于该块内。',
        '目标 .60 属于同一块，链路接收者是 .60 对应的接口，IP 目的仍是 .60。',
        '目标 .70 位于 .64 至 .127。第一跳的链路接收者改为网关 .1 的接口，IP 目的继续保存 .70。',
      ],
      mistake: '只比较前三组十进制数字，或把送给网关的帧误写成以网关为最终 IP 目的。',
      transfer: '保持主机与网关不变，把本机前缀改到 /27。重新划出块边界，复查 .30、.33 和 .60 的第一链路接收者。',
      materials: [material('观察本地交换机如何转发帧', '#/experiments/switchLearning/from/n-cs-local-networks-switch-learning')],
      questions: [
        question('192.0.2.10/26 访问 192.0.2.70 时，第一段以太网帧交给哪一方？',
          ['192.0.2.1 的网关接口','192.0.2.70 的最终接口','192.0.2.63 的广播地址','上一跳的发送端'], 0,
          '目标已超出 .0 至 .63，使用本机配置的网关。', '用 /26 找到块的末尾。'),
        question('一切条件不变，帧交给网关时 IP 目的写什么？',
          ['192.0.2.1','192.0.2.10','192.0.2.70','0.0.0.0'], 2,
          '链路接收者改为网关接口，分组仍送往原目标。', '把两个协议字段分开看。'),
      ],
    },
    {
      slug: 'hop-by-hop', title: '逐跳核对最长前缀',
      prerequisites: ['n-cs-packet-delivery-local-or-gateway', 'n-cs-address-routing-longest-prefix', 'n-cs-address-routing-forwarding-hop'],
      simulation: 'packetRoute',
      body: [
        '每台路由器独立按相同的目的 IP 查自己的表。先筛出覆盖该地址的 CIDR，再取掩码最长的候选。只有前缀长度相同时，离线实验才按输入表的先后顺序定夺。真实路由决策的同优先级处理可能依赖策略、代价与设备配置。',
        '选定前缀后再检查下一跳的链路。目标处在合成直连出口时，本题用 direct 表示之后不再经过另一台路由器。直接送达主机前仍有路由器的一次转发，之后主机接收不再减 TTL。逐跳报告可核对前缀、下一跳和剩余 TTL。',
      ],
      formula: '长度 p 的块大小为 2^(32−p)。筛选覆盖目的 IP 的项，再按 p 从大到小取首个候选。',
      scenario: '从 R1 发往 198.51.100.42，初始 TTL=6。正常逐跳样例从 R1 到 R2、再到 R3，最后 R3 将分组转发到目标直连网段。',
      steps: [
        'R1 的 /0、198.51.100.0/24 与 198.51.100.128/25 都指向 R4。目标 .42 落在 .0 至 .127，因此命中更具体的 198.51.100.0/25，先到 R2。',
        '在每台路由器重复查表，保持最终目标不变。经过 R1 发出后剩 5，R2 发出后剩 4，R3 向直连目标发出后剩 3。',
        '输出只记录触及的路由器，因此路径是 [R1,R2,R3]，状态 delivered，剩余 TTL 为 3。另把每跳匹配前缀保留在学习报告中。',
      ],
      mistake: '把首跳的表项当成整段路径，或在成功送达后还给最终主机减一次 TTL。',
      transfer: '保持初始路由器，分别改目的地址与转发表顺序。先画出被匹配前缀的区间，再用实验复查经过哪些路由器。',
      materials: [material('逐步观察分组走到哪里', lab)],
      questions: [
        question('198.51.100.42 同时匹配 /0、198.51.100.0/24 和 198.51.100.0/25。选哪项？',
          ['/0','198.51.100.0/24','198.51.100.0/25','198.51.100.128/25'], 2,
          '三条都覆盖 .42，/25 指定的前缀位最多。', '先筛匹配，然后比前缀位数。'),
        question('正常路径 R1→R2→R3，R3 直连转发到最终主机，最初 TTL=6。到达时还剩几？',
          ['2','3','4','6'], 1, '三台路由器各减一，到主机时还剩 3。', '最后一跳也由路由器发出。'),
      ],
    },
    {
      slug: 'packet-failures', title: '辨认无路由、断链和 TTL 耗尽',
      prerequisites: ['n-cs-packet-delivery-hop-by-hop', 'n-cs-network-performance-receiver-and-path'],
      body: [
        '教学模型按查表、链路可达、TTL 更新的顺序记录每次尝试。没有匹配项时报告 no-route。选中的非直连下一跳没有启用链路时报告 link-down。两种结果都停在本地并保留本次尝试前的 TTL。',
        '有可用出口才执行本模型的一次 TTL 减一，降至零立即停止并报告 ttl-expired。若两个路由器逐跳互指，路径会重复出现它们直到耗尽。短时停止的状态和位置能帮助检查不同条件，真实网络里的等待或无回应还需要其他证据。',
      ],
      formula: '先按前缀选定下一跳，再检查链路，最后把本次转发的 TTL 减一。',
      scenario: '固定 R1→R2→R3 与目标 198.51.100.42。用同一基线分别删去 R2 的目标路由、关闭 R2 至 R3 链路、把初始 TTL 改为 3。',
      steps: [
        '删去 R2 所有覆盖目标的项时，从 R1 到 R2 剩 5；R2 查表失败，停在 [R1,R2] 并报告 no-route。',
        '恢复表项后关闭 R2 至 R3 的链路，R2 仍可选中 R3，结果换成 link-down。因为没有执行该次转发，仍剩 5。',
        '重新启用链路，初始 TTL=3。R1、R2 发出后各剩 2、1，R3 再减到 0 并停止。路径包含 R3，状态 ttl-expired。',
      ],
      mistake: '看到超时就猜测断链，或在同一次查表中自动绕过已经选中的断开路径。',
      transfer: '保持 R1 到 R2 的链路，令 R2 针对同一目的返回 R1；写出初始 TTL=4 时每次触及的路由器和停止位置。',
      materials: [
        material('编写可复算的逐跳诊断', '#/code/packet-route-trace'),
        material('用队列实验对比经过链路时的等待', '#/experiments/queueFeedback/from/n-cs-network-performance-queue-feedback'),
      ],
      questions: [
        question('R2 已选中 R3，但两者之间的边不在启用链路表中。R2 此次进入时 TTL=5。结果怎样？',
          ['no-route，TTL=5','link-down，TTL=5','ttl-expired，TTL=0','delivered，TTL=4'], 1,
          '这一步选出了下一跳，链路检查失败后停止。', '先判断表项和链路是哪一种失败。'),
        question('R1、R2 互相指为下一跳且链路正常，初始 TTL=4。模型会怎样结束？',
          ['在第一次到 R2 时成功','在 R1 处缺少表项','从 R2 转发又访问一次 R1','路径为 R1、R2、R1、R2，剩余 TTL=0'], 3,
          '第四次触及 R2 时 TTL 减为 0，停止且不再发出。', 'TTL 耗尽前会重复访问已经经过的路由器。'),
      ],
    },
    {
      slug: 'topology-acceptance', title: '提交拓扑和故障复查记录',
      prerequisites: ['n-cs-packet-delivery-packet-failures', 'n-cs-network-performance-service-audit', 'k-testing-reproduction'],
      body: [
        '先保存拓扑版本、链路、每台设备的有序转发表、目标与初始 TTL。跑一遍已知正常的基线，然后一次改变一项。把第一处偏差、预期状态和实测轨迹并排保存，再让同伴用相同输入独立复跑。',
        '故障后的手动重配属于新的拓扑条件。恢复一条链路和修改路由表要留在两次对照中。验收用同一目标验证修复，再用一个对照目的地址检查是否误改了无关转发。转发结果描述离线表中的可达性，应用响应和传输时间由其他检查补充。',
      ],
      formula: '验收材料包含基线、唯一变更、目标、TTL、路径、停止理由与可复跑输入。',
      scenario: '拓扑项目的目标是 198.51.100.42。主表经过 R1→R2→R4，备表经过 R1→R3→R4。最后由 R4 发给直连主机。',
      steps: [
        '用相同目标与初始 TTL=6 复跑两版表。主表经过 R1、R2、R4，备表经过 R1、R3、R4，送达主机后都剩 3。报告也列出最后接收的主机地址。',
        '只关闭 R2 至 R4，主表将停在 R2，状态 link-down，剩余 5。保持断链，选择备表的测试流，仍经 R3、R4 到达，剩余 3。',
        '在离线工作台提交故障后可复现的配置。再从 R4 送往它自身的接口 198.51.100.1，验证这次本机交付保留原 TTL。另用 203.0.113.42 验证项目没有匹配表项时在 R1 停止。',
        '下载后运行 npm start 复核报告，npm test 重新验收。可用 npm run view 打开离线工作区，自己改变一条链路或前缀并记录预期。',
      ],
      mistake: '同时改目标、链路与 TTL，最后无法从轨迹解释究竟哪一项改善了结果。',
      transfer: '让同伴只读你给的拓扑和预期，重跑基线、断链与重配三次，再注明结果能支持哪些关于当前离线网络的结论。',
      materials: [
        material('打开离线拓扑实作', '#/computer-studio/project/topology'),
        material('复习怎样记录复现条件', '#/learn/cs-engineering/testing-reproduction'),
      ],
      questions: [
        question('要证明某次断链正是失败原因，应如何构造对照？',
          ['每次选不同目标','只改变该边的启用状态，其他输入保持原样','同时换目标、TTL 和路由表','只保留最终通过记录'], 1,
          '控制其他输入可以把轨迹差异与指定链路变化对照。', '找出唯一变化条件。'),
        question('重配之后，除了原目标的恢复结果，还推荐核对哪项？',
          ['相同首跳的另一个目标是否保持原有转发行为','把所有目标都放进默认项','只看动画亮度','跳过记录剩余 TTL'], 0,
          '对照目的可发现新安装的前缀意外覆盖了原本无关的地址。', '复查修复可能涉及的地址范围。'),
      ],
    },
  ],
};
