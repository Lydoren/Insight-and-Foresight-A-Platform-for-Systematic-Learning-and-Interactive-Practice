// The two adjustable weights are point masses; the unchanged disk/rail/hub form I₀.
// Time is simulated time, not browser wall time. No energy is added by decoration.
const baseInertia = 0.02;
const totalSteps = 160;
const duration = 4;

export const coveragePhysicsDefinitions = {
  rotorInertia: {
    subject: 'physics',
    label: '配重半径与转动惯量',
    intro: '把配重向外移动，再比较同一净力矩下的转速和能量。',
    courseId: 'physics-rotation',
    chapterId: 'physics-rotation-inertia',
    instrument: true,
    frameInterval: 45,
    fields: [
      ['radius', '配重到轴心', 0.04, 0.30, 0.01, 0.20, 'm'],
      ['mass', '每块配重质量', 0.10, 0.80, 0.05, 0.50, 'kg'],
      ['torque', '恒定净力矩', -0.12, 0.12, 0.01, 0.08, 'N·m'],
    ],
    presets: [
      ['配重靠近轴心', { radius: 0.08, mass: 0.50, torque: 0.08 }],
      ['配重移到外侧', { radius: 0.28, mass: 0.50, torque: 0.08 }],
      ['反向力矩', { radius: 0.20, mass: 0.50, torque: -0.08 }],
      ['无净力矩', { radius: 0.20, mass: 0.50, torque: 0 }],
    ],
    formula: 'I = I₀ + 2mr²；α = τ净 / I；ω = αt；θ = αt²/2；W净 = τ净θ = Iω²/2。I₀ = 0.020 kg·m²。',
    assumption: '固定轴，从静止开始；两块配重各按质点处理。圆盘、滑轨与轴承的固定惯量并入 I₀。配重半径在每次演示中保持不变，施加的是已扣除阻力的恒定净力矩。配重外观只表示装置结构，不用于反推球体自身惯量。',
    guide: '先预测配重移远后角加速度的变化，再播放到相同时间比较。暂停核对净力矩做功和转动动能。改变参数后从静止重新开始。',
    metrics: [
      ['inertia', '转动惯量', 'kg·m²'],
      ['alpha', '角加速度', 'rad/s²'],
      ['omega', '角速度', 'rad/s'],
      ['kinetic', '转动动能', 'J'],
    ],
  },
};

function bounded(value, lower, upper, fallback) {
  return Number.isFinite(value) ? Math.min(upper, Math.max(lower, value)) : fallback;
}

function rotorInertia(parameters = {}, frame = 0) {
  const radius = bounded(parameters.radius, 0.04, 0.30, 0.20);
  const mass = bounded(parameters.mass, 0.10, 0.80, 0.50);
  const torque = bounded(parameters.torque, -0.12, 0.12, 0.08);
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const time = duration * step / totalSteps;
  const inertia = baseInertia + 2 * mass * radius ** 2;
  const alpha = torque / inertia;
  const omega = time === 0 ? 0 : alpha * time;
  const angle = time === 0 ? 0 : 0.5 * alpha * time ** 2;
  const kinetic = 0.5 * inertia * omega ** 2;
  const work = torque * angle || 0;
  return {
    step, totalSteps, time, radius, mass, torque, baseInertia,
    inertia, alpha, omega, angle, kinetic, work,
    turns: angle / (2 * Math.PI), energyError: work - kinetic,
    complete: step === totalSteps,
  };
}

export const coveragePhysicsModels = { rotorInertia };

let instance = 0;
const fmt = (value, digits = 2) => Number(value).toFixed(digits).replace(/^-0\.00$/, '0.00');
const polar = (cx, cy, radius, angle) => [cx + radius * Math.cos(angle), cy - radius * Math.sin(angle)];
function trail(cx, cy, radius, from, to) {
  const count = Math.max(2, Math.ceil(Math.abs(to - from) * 24));
  return Array.from({ length: count + 1 }, (_, index) => {
    const [x, y] = polar(cx, cy, radius, from + (to - from) * index / count);
    return `${index ? 'L' : 'M'}${fmt(x)} ${fmt(y)}`;
  }).join(' ');
}

function rotorVisual(_parameters, result) {
  const id = `rotor-inertia-${++instance}-`;
  const paint = key => `url(#${id}${key})`;
  const { radius, mass, angle, time, torque, work, kinetic } = result;
  const cx = 320, cy = 202, diskRadius = 170;
  const offset = radius / 0.30 * 138;
  const ballRadius = 13 + (mass - 0.10) / 0.70 * 8;
  const degrees = angle * 180 / Math.PI;
  const grid = Array.from({ length: 26 }, (_, n) => `<path d="M${n * 26} 0V430"/>`).join('')
    + Array.from({ length: 17 }, (_, n) => `<path d="M0 ${n * 26}H640"/>`).join('');
  const grain = Array.from({ length: 68 }, (_, n) => {
    const r = 31 + n * 2.02;
    return `<circle cx="${cx}" cy="${cy}" r="${fmt(r)}" fill="none" stroke="${n % 3 ? '#6d4c16' : '#fff0bb'}" stroke-width="${n % 4 ? '.42' : '.8'}" opacity="${n % 3 ? '.16' : '.38'}"/>`;
  }).join('');
  const ticks = Array.from({ length: 36 }, (_, n) => {
    const a = n * Math.PI / 18;
    const [x1, y1] = polar(cx, cy, diskRadius - (n % 3 ? 6 : 10), a);
    const [x2, y2] = polar(cx, cy, diskRadius - 2, a);
    return `<path d="M${fmt(x1)} ${fmt(y1)}L${fmt(x2)} ${fmt(y2)}" stroke="#674f27" stroke-opacity=".45" stroke-width="${n % 3 ? .6 : 1}"/>`;
  }).join('');
  const weights = [-1, 1].map(sign => {
    const x = cx + sign * offset;
    return `<ellipse cx="${fmt(x + 2)}" cy="${cy + 9}" rx="${fmt(ballRadius + 2)}" ry="${fmt(ballRadius * .63)}" fill="#4c2d12" opacity=".3" filter="${paint('soft')}"/>
      <circle cx="${fmt(x)}" cy="${cy}" r="${fmt(ballRadius)}" fill="${paint('bronze')}" stroke="#8d4f20" stroke-width=".7"/>
      <ellipse cx="${fmt(x - ballRadius * .3)}" cy="${fmt(cy - ballRadius * .36)}" rx="${fmt(ballRadius * .34)}" ry="${fmt(ballRadius * .18)}" fill="#ffe3a8" opacity=".32"/>`;
  }).join('');
  let motion = '';
  if (Math.abs(angle) > 0.015) {
    const direction = Math.sign(angle);
    const sweep = Math.min(Math.abs(angle), 1.65);
    const end = angle - direction * .25;
    motion = [0, 1, 2, 3].map(n => {
      const from = end - direction * sweep * (1 - n * .20);
      return `<path d="${trail(cx, cy, 181, from, end)}" fill="none" stroke="${n === 3 ? '#ffdd86' : '#e5ab3b'}" stroke-width="${10 - n * 2.4}" opacity="${.07 + n * .10}" stroke-linecap="round" ${n < 2 ? `filter="${paint('soft')}"` : ''}/>`;
    }).join('');
  }
  return `<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 430" role="img" aria-label="双配重转盘，半径 ${fmt(radius)} 米，每块质量 ${fmt(mass)} 千克，时间 ${fmt(time)} 秒，角位移 ${fmt(angle)} 弧度，净功 ${fmt(work, 3)} 焦耳，转动动能 ${fmt(kinetic, 3)} 焦耳。">
    <defs>
      <linearGradient id="${id}paper" x2="1" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#efe2cd"/></linearGradient>
      <linearGradient id="${id}brass" x1=".12" y1=".08" x2=".87" y2=".93"><stop stop-color="#9b6b26"/><stop offset=".16" stop-color="#f3d48a"/><stop offset=".35" stop-color="#bd8b38"/><stop offset=".48" stop-color="#f4d78d"/><stop offset=".66" stop-color="#b98531"/><stop offset=".87" stop-color="#f6d68a"/><stop offset="1" stop-color="#98702a"/></linearGradient>
      <radialGradient id="${id}bronze" cx=".28" cy=".23" r=".8"><stop stop-color="#ffe6b0"/><stop offset=".2" stop-color="#dfa358"/><stop offset=".58" stop-color="#b66c2b"/><stop offset="1" stop-color="#69401e"/></radialGradient>
      <linearGradient id="${id}steel" x2="1" y2="1"><stop stop-color="#fff9dd"/><stop offset=".3" stop-color="#84775a"/><stop offset=".51" stop-color="#e6ddbc"/><stop offset=".75" stop-color="#8e805c"/><stop offset="1" stop-color="#f9e7ac"/></linearGradient>
      <linearGradient id="${id}rail" x2="0" y2="1"><stop stop-color="#fff0ba"/><stop offset=".35" stop-color="#d7b264"/><stop offset=".6" stop-color="#a27c37"/><stop offset="1" stop-color="#f7dfa0"/></linearGradient>
      <filter id="${id}soft" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="3"/></filter>
      <filter id="${id}shadow" x="-.15" y="-.15" width="1.3" height="1.4"><feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="#6b4d29" flood-opacity=".27"/></filter>
    </defs>
    <rect width="640" height="430" fill="${paint('paper')}"/>
    <g fill="none" stroke="#b99156" stroke-width=".6" opacity=".22">${grid}</g>
    <circle cx="${cx}" cy="${cy}" r="175" fill="#b58b43" stroke="#98702b" stroke-width="1" filter="${paint('shadow')}"/>
    <circle cx="${cx}" cy="${cy}" r="172" fill="#f8e4ac" stroke="#ffe9ac" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="${diskRadius}" fill="${paint('brass')}" stroke="#9b772d" stroke-width="1"/>
    ${grain}${motion}
    <g transform="rotate(${fmt(-degrees, 4)} ${cx} ${cy})">
      ${ticks}
      <path d="M${cx + 156} ${cy}l7 -4v8Z" fill="#fff3b9" stroke="#8b6a2c" stroke-width=".6"/>
      <rect x="160" y="193" width="320" height="22" rx="11" fill="#644a21" opacity=".3"/>
      <rect x="160" y="191" width="320" height="20" rx="10" fill="${paint('rail')}" stroke="#74581f" stroke-width="1.2"/>
      <path d="M171 197H300M340 197H469" stroke="#685326" stroke-width="7" stroke-linecap="round"/>
      <path d="M171 198H300M340 198H469" stroke="#fff1b1" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
      ${weights}
    </g>
    <circle cx="${cx}" cy="${cy + 2}" r="24" fill="#594b31"/>
    <circle cx="${cx}" cy="${cy}" r="23" fill="${paint('steel')}" stroke="#5e5036" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="17" fill="#f0e6c9" stroke="#6e6248" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="12" fill="${paint('steel')}"/>
    <g fill="#594526" font-family="inherit" font-size="15" font-variant-numeric="tabular-nums">
      <text x="24" y="31">${fmt(time)} s</text>
      <text x="616" y="31" text-anchor="end">τ净 ${fmt(torque)} N·m</text>
      <path d="M35 387H605" stroke="#b1915c" stroke-opacity=".4"/>
      <text x="35" y="412">θ ${fmt(angle)} rad</text>
      <text x="320" y="412" text-anchor="middle">净功 ${fmt(work, 3)} J</text>
      <text x="605" y="412" text-anchor="end">动能 ${fmt(kinetic, 3)} J</text>
    </g>
  </svg>`;
}

export const coveragePhysicsVisuals = { rotorInertia: rotorVisual };
