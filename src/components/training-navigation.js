// The former subject tabs now connect different ways to practise computing.
const sections = {
  transfer: ['#/transfer', '迁移训练', 'pills', 'pill'],
  compare: ['#/compare/cs', '方法对照', 'validation-tabs', ''],
  diagnose: ['#/diagnose/cs', '问题诊断', 'diagnostic-subjects', ''],
  validate: ['#/validate/cs', '验证台', 'validation-tabs', ''],
};

export function trainingNavigation(current, subject = 'cs') {
  const [href, label, list, item] = sections[current];
  const links = subject === 'cs'
    ? Object.entries(sections).map(([id, [url, title]]) => {
        const active = id === current;
        const cls = [item, active && 'active'].filter(Boolean).join(' ');
        return '<a href="' + url + '" class="' + cls + '"' + (active ? ' aria-current="page"' : '') + '>' + title + '</a>';
      }).join('')
    : '<a href="' + href + '" class="' + item + '">计算机 · ' + label + '</a>';
  return '<nav class="' + list + '" aria-label="计算机训练">' + links + '</nav>';
}

// These are small, decorative examples. The complete problem is always in HTML.
const scenes = {
  transfer: ['contrast', [3, 1, 4, 2]],
  compare: ['compare-notes', [1, 2, 3, 4]],
  diagnose: ['hypothesis', [2, 4, 6, 8]],
  queue: ['dispatch-queue', ['A', 'B', 'C']],
  validate: ['inspect-console', [2, 4, 4, 8]],
};

export function trainingArt(kind) {
  const [pose, values] = scenes[kind];
  const cells = values.map((value, i) => {
    const last = i === values.length - 1;
    const highlight = kind === 'validate' ? value === 4 : kind === 'queue' ? !i : last;
    const x = 345 + (4 - values.length) * 40 + 80 * i;
    const bar = kind === 'transfer' ? 22 * value : 0;
    return '<g transform="translate(' + x + ' ' + (bar ? 207 : 153) + ')">'
      + (bar ? '<rect x="-19" y="' + (-bar - 40) + '" width="38" height="' + bar + '" rx="8" fill="#288782"/>' : '')
      + '<rect x="-34" y="-34" width="68" height="68" rx="14" fill="' + (highlight ? '#ffd580' : '#d4f3ea') + '" stroke="#194759" stroke-width="3"/>'
      + '<text y="13" text-anchor="middle" fill="#143856" font-size="38" font-weight="700">' + value + '</text></g>';
  }).join('');
  return '<svg viewBox="0 0 680 304" aria-hidden="true" focusable="false">'
    + '<path d="M77 199Q454 343 638 151T83 115" fill="none" stroke="#cb9442" stroke-width="3" stroke-dasharray="8 12"/>'
    + '<image href="assets/shiji-stickers/' + pose + '.webp" x="16" y="10" width="284" height="284"/>'
    + cells + '</svg>';
}
