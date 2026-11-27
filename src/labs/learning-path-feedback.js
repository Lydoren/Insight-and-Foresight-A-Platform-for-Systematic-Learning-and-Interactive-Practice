const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const format = value => typeof value==='number' ? Number(value.toPrecision(8)).toString() : String(value);

export function modelFeedback(result) {
  if (!result.explanation) return '';
  const rows=(result.checks||[]).map(check=>'<li><strong>'+escape(check.label)+'</strong>：'
    +escape(format(check.actual))+'；核对值 '+escape(format(check.expected))+' <span>'
    +(check.pass?'一致':'需要复查')+'</span></li>').join('');
  return '<section class="lab-step-explanation"><h3>当前步骤</h3><p>'+escape(result.explanation)+'</p>'
    +(rows?'<details class="lab-numerical-checks"><summary>核对当前数值</summary><ul>'+rows+'</ul></details>':'')+'</section>';
}
