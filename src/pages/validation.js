import {
  state, esc, link, icon, learnHref, missing, saveState, notify, downloadText,
} from '../core/context.js';
import { getSubject } from '../core/subjects.js';
import { validationSuites, isValidationValue } from '../content/validation.js';
import { runValidation } from '../tools/validation.js';
import { disciplineArt } from '../components/discipline-art.js';
import { trainingArt, trainingNavigation } from '../components/training-navigation.js';

function parameterControl(parameter, value) {
  if (parameter.options) {
    const options = parameter.options.map(option =>
      '<option value="' + option.value + '"' + (option.value === value ? ' selected' : '')
      + '>' + esc(option.label) + '</option>').join('');
    return '<select id="validation-parameter">' + options + '</select>';
  }
  return '<input id="validation-parameter" type="number" required min="' + parameter.min
    + '" max="' + parameter.max + '" step="' + parameter.step + '" value="' + value + '">';
}

function resultRows(rows) {
  return rows.map(row => '<tr><th scope="row">' + esc(row.title) + '</th>'
    + '<td>' + esc(row.condition) + '</td><td>' + esc(row.expected) + '</td>'
    + '<td>' + esc(row.actual) + '</td><td><span class="validation-verdict '
    + (row.passed ? 'pass">通过' : 'fail">需复核') + '</span></td></tr>').join('');
}

export function validationPage(subject = 'cs') {
  if (!Object.hasOwn(validationSuites, subject)) return missing();
  const suite = validationSuites[subject];
  const { accent, soft } = getSubject(subject).visual;
  const saved = state.validations[subject];
  const value = saved?.value ?? suite.parameter.initial;
  const result = runValidation(subject, value);
  const details = result.rows.map(row =>
    '<li><strong>' + esc(row.title) + '</strong> ' + esc(row.detail) + '</li>').join('');

  return `<div class="page validation-page" data-validation="${subject}" style="--validation-accent:${accent};--validation-soft:${soft}">
    <header class="validation-hero">
      <div><h1>验证工作台</h1><p>同一标准，逐项检验。</p></div>
      <div class="validation-art">${subject === 'cs' ? trainingArt('validate') : disciplineArt(subject, 'validation')}</div>
    </header>
    ${trainingNavigation('validate', subject)}
    <section aria-labelledby="validation-title">
      <h2 id="validation-title">${esc(suite.title)}</h2><p class="validation-intro">${esc(suite.intro)}</p>
      <form id="validation-form" class="validation-controls">
        <label for="validation-parameter">${esc(suite.parameter.label)}</label>
        <div class="validation-input">${parameterControl(suite.parameter, value)} ${esc(suite.parameter.unit)}</div>
        <button class="primary" type="submit">运行验证</button>
        <strong id="validation-count" aria-live="polite">${result.passed} / ${result.total} 项通过</strong>
      </form>
      <h3 id="validation-results">逐项结果</h3>
      <p class="validation-mobile-hint">左右滑动查看完整结果。</p>
      <div class="validation-scroll" tabindex="0" role="region" aria-labelledby="validation-results">
        <table><thead><tr><th scope="col">场景</th><th scope="col">条件</th><th scope="col">预期</th><th scope="col">实际</th><th scope="col">结果</th></tr></thead>
        <tbody>${resultRows(result.rows)}</tbody></table>
      </div>
      <p class="validation-conclusion">${esc(result.conclusion)}</p>
      <details class="validation-disclosure"><summary>查看验证依据</summary>
        <p>${esc(suite.evidence)}</p><ul>${details}</ul><p>${esc(suite.boundary)}</p>
      </details>
      <details class="validation-disclosure"><summary>记录观察</summary>
        <label for="validation-reflection">哪些场景需要复核？下一次会怎么测？</label>
        <textarea id="validation-reflection" maxlength="5000" rows="4">${esc(saved?.reflection || '')}</textarea>
      </details>
      <div class="validation-actions">
        <p id="validation-save-status" role="status">${saved ? '已恢复本机记录' : '观察会自动保存'}</p>
        <button class="secondary" type="button" data-action="validation-export">导出记录 ${icon('download')}</button>
      </div>
    </section>
    <nav class="validation-related" aria-label="继续学习">
      ${link(learnHref(suite.course), '回到相关课程 ' + icon('arrow'))}
      ${link('#/study/' + suite.study, '继续专题研习 ' + icon('arrow'))}
      ${subject === 'cs'
        ? link('#/experiments/searchBenchmark', '对照查找性能 ' + icon('arrow'))
          + link('#/code/first-sensor-reading', '编程定位首条读数 ' + icon('arrow'))
        : link('#/projects/' + subject, '查看学科项目 ' + icon('arrow'))}
    </nav>
  </div>`;
}

function currentValidation() {
  const subject = document.querySelector('[data-validation]')?.dataset.validation;
  if (!Object.hasOwn(validationSuites, subject)) return null;
  const suite = validationSuites[subject];
  const saved = state.validations[subject];
  return { subject, suite, value: saved?.value ?? suite.parameter.initial };
}

function inputValue() {
  const raw = document.querySelector('#validation-parameter').value;
  return raw.trim() ? Number(raw) : NaN;
}

function saveRecord(subject, value) {
  const reflection = document.querySelector('#validation-reflection').value.slice(0, 5000);
  state.validations[subject] = { value, reflection };
  return saveState(state);
}

export function handleValidationSubmit(event, render) {
  if (event.target.id !== 'validation-form') return false;
  event.preventDefault();
  const current = currentValidation();
  const value = inputValue();
  if (!current || !isValidationValue(current.subject, value)) {
    notify('请按允许的范围和步长填写参数');
    return true;
  }
  const saved = saveRecord(current.subject, value);
  render();
  notify(saved ? '验证已更新，参数已保存' : '验证已更新，保存失败，请导出记录');
  return true;
}

export function handleValidationInput(event) {
  const { id } = event.target;
  if (id !== 'validation-parameter' && id !== 'validation-reflection') return;
  const current = currentValidation();
  if (!current) return;
  if (id === 'validation-parameter') {
    const count = document.querySelector('#validation-count');
    if (inputValue() !== current.value) {
      count.textContent = '参数已修改，待运行';
    } else {
      const result = runValidation(current.subject, current.value);
      count.textContent = result.passed + ' / ' + result.total + ' 项通过';
    }
    return;
  }
  document.querySelector('#validation-save-status').textContent = saveRecord(current.subject, current.value)
    ? '观察已保存' : '保存失败，请导出记录';
}

export function handleValidationAction(action) {
  if (action !== 'validation-export') return false;
  const current = currentValidation();
  if (!current) return true;
  const { suite, subject, value } = current;
  if (inputValue() !== value) {
    notify('请先运行修改后的参数，再导出结果');
    return true;
  }
  const result = runValidation(subject, value);
  const parameter = suite.parameter.options?.find(option => option.value === value)?.label
    ?? (value + ' ' + suite.parameter.unit).trim();
  const rows = result.rows.map(row =>
    '### ' + row.title + '\n\n- 条件：' + row.condition + '\n- 预期：' + row.expected
    + '\n- 实际：' + row.actual + '\n- 结果：' + (row.passed ? '通过' : '需复核')
    + '\n- 依据：' + row.detail).join('\n\n');
  const reflection = document.querySelector('#validation-reflection').value.trim();
  const text = '# 验证工作台 · ' + suite.title + '\n\n' + suite.parameter.label + '：' + parameter
    + '\n\n' + result.passed + ' / ' + result.total + ' 项通过。\n\n' + rows
    + '\n\n## 验证依据\n\n' + suite.evidence + '\n\n' + suite.boundary + '\n\n' + result.conclusion
    + '\n\n## 我的观察\n\n' + (reflection || '未填写') + '\n';
  notify(downloadText('验证工作台-' + subject + '.md', text, 'text/markdown')
    ? '验证记录已导出' : '导出失败，请重试');
  return true;
}
