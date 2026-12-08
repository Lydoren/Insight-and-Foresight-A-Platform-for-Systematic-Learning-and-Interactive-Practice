import { icon, link } from '../components/ui.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { createStudyServiceDemo, demoStatusLabels } from '../tools/study-service-demo.js';
import { mountStudyServiceChallenge, studyServiceChallenge } from '../components/study-service-challenge.js';
import { mountStudyServiceHandoff, studyServiceHandoff } from '../components/study-service-handoff.js';

const projectAsset = 'assets/studio-study-service.zip';
const routeSteps = [
  ['request', '接口演示', 'data'],
  ['local', '在本机运行', 'code'],
  ['checks', '基线验收', 'project'],
  ['challenge', '筛选挑战', 'research'],
];

const projectSections = [
  ['request', '接口演示'],
  ['local', '本地启动'],
  ['my-checks', '接口验收'],
  ['challenge', '扩展挑战'],
];

export function studyServiceHero() {
  return '<div class="studio-service-opening"><header class="studio-service-hero">'
    + '<picture><source media="(max-width:660px)" srcset="assets/studio-service-acceptance-mobile.jpg">'
    + '<img src="assets/studio-service-acceptance.jpg" alt="拾迹在服务器旁比对两张学习记录" width="791" height="408" fetchpriority="high"></picture>'
    + '<div><span class="studio-service-crumb">项目开发 / 后端入门</span><h1>学习记录服务</h1>'
    + '<p>把一次写入变成可复验的接口交付</p></div></header>'
    + '<nav class="studio-service-topnav" aria-label="学习记录服务工作区">'
    + projectSections.map(([id, title]) => '<button type="button" data-studio-service-jump="' + id + '"'
      + (id === 'my-checks' ? ' aria-current="location"' : '') + '>' + title + '</button>').join('')
    + '</nav></div>';
}
function sectionIndex(active) {
  return '<aside class="studio-service-index"><h2>实现步骤</h2><nav aria-label="学习记录服务实现步骤">'
    + routeSteps.map(([id, title, art]) => '<button type="button" data-studio-service-jump="' + id + '"'
      + (id === active ? ' aria-current="location"' : '') + '>' + illustratedIcon(art)
      + '<span>' + title + '</span>' + icon('arrow') + '</button>').join('')
    + '</nav></aside>';
}

export function studyServiceProject({ challengeFirst = false } = {}) {
  const challenge=studyServiceChallenge();
  return (challengeFirst
    ? challenge + '<div class="studio-service-grid">' + sectionIndex('challenge') + '<div class="studio-service-main">'
    : '<div class="studio-service-flow">' + studyServiceHandoff() + '<div class="studio-service-main">')
    + '<section class="studio-service-card" data-studio-service-section="request" aria-labelledby="studio-service-request-title">'
    + '<header class="studio-service-card-head"><h2 id="studio-service-request-title" tabindex="-1">HTTP 请求演示</h2>'
    + '<p>请求与响应由本页模型演示。下载源码后可在本机运行真实服务。</p></header>'
    + '<div class="studio-service-exchange"><div><h3>发出请求</h3><form class="studio-service-form" data-studio-service-form novalidate>'
    + '<label>学习任务<input name="task" type="text" maxlength="120" value="复习二分查找"></label>'
    + '<label>分钟<input name="minutes" type="number" min="1" max="1440" step="1" value="25"></label>'
    + '<div class="studio-service-buttons"><button class="studio-primary" type="submit">提交新记录</button>'
    + '<button class="studio-secondary" type="button" data-service-action="repeat" disabled>重发同一请求</button>'
    + '<button class="studio-secondary" type="button" data-service-action="list">读取记录</button></div>'
    + '<pre class="studio-code" tabindex="0" data-studio-service-request>POST /api/records</pre></form></div>'
    + '<div><h3>响应与记录</h3><div class="studio-service-result" role="status" aria-live="polite">'
    + '<strong data-studio-service-status>等待请求</strong><span data-studio-service-total>0 条记录 · 共 0 分钟</span></div>'
    + '<pre class="studio-code" tabindex="0" data-studio-service-response>提交或读取后显示 JSON 响应。</pre>'
    + '<button class="studio-service-text" type="button" data-service-action="conflict" disabled>用同一键改写分钟</button></div></div></section>'
    + '<section class="studio-service-card studio-service-local" data-studio-service-section="local" aria-labelledby="studio-service-local-title">'
    + '<div><h2 id="studio-service-local-title" tabindex="-1">在本机运行</h2>'
    + '<p>解压 ZIP，进入 <code>studio-study-service</code>。使用 Node.js 20 或更新版本。</p></div>'
    + '<a class="studio-primary studio-service-download" href="' + projectAsset + '" download="拾迹学习记录服务.zip">'
    + icon('download') + '下载项目 ZIP</a>'
    + '<pre class="studio-code" tabindex="0">npm test\nnpm start</pre>'
    + '<p>启动后访问 ' + link('http://127.0.0.1:4191/', '127.0.0.1:4191')
    + '，学习记录保存在 <code>data/study-records.json</code>。</p></section>'
    + '<section class="studio-service-card" data-studio-service-section="checks" aria-labelledby="studio-service-check-title">'
    + '<h2 id="studio-service-check-title" tabindex="-1">基线验收</h2><ol class="studio-service-checks">'
    + '<li><strong>提交与重发</strong><span>第一次返回 201。重发返回 200，同一条记录的编号和总时长保持一致。</span></li>'
    + '<li><strong>核对冲突</strong><span>用同一个请求键提交不同的分钟数，应返回 409。刷新列表后，原记录仍可读取。</span></li>'
    + '<li><strong>重启后核对</strong><span>停止服务再运行 <code>npm start</code>，仍能在页面读到先前记录。</span></li></ol>'
    + '<div class="studio-service-links">' + link('#/learn/cs-api-delivery/cs-api-delivery-contract', '学后端接口与应用部署 ' + icon('arrow'), 'studio-secondary')
    + link('#/computer/deployment', '查看交付课程路线 ' + icon('arrow'), 'studio-secondary')
    + link('#/code/study-service-retry', '用代码实现幂等重试 ' + icon('arrow'), 'studio-secondary')
    + link('#/code/study-service-release', '用代码检查发布结果 ' + icon('arrow'), 'studio-secondary')
    + (challengeFirst?'<button class="studio-primary" type="button" data-studio-service-jump="challenge">回到筛选挑战</button>'
      :'<a class="studio-primary" data-studio-filter-challenge href="#/computer-studio/project/service/filter">开始任务名筛选挑战 ' + icon('arrow') + '</a>')
    + '</div></section></div></div>'+(challengeFirst?'':challenge);
}

export function mountStudyServiceProject(root, signal) {
  mountStudyServiceChallenge(root,signal);
  mountStudyServiceHandoff(root,signal);
  const form = root.querySelector('[data-studio-service-form]');
  const request = root.querySelector('[data-studio-service-request]');
  const response = root.querySelector('[data-studio-service-response]');
  const status = root.querySelector('[data-studio-service-status]');
  const total = root.querySelector('[data-studio-service-total]');
  const repeat = root.querySelector('[data-service-action="repeat"]');
  const conflict = root.querySelector('[data-service-action="conflict"]');
  const model = createStudyServiceDemo();

  function display(result) {
    const { method, request: posted, body, count, status: code, total: minutes } = result;
    request.textContent = method + ' /api/records'
      + (posted ? '\nIdempotency-Key: ' + posted.key + '\n\n' + JSON.stringify(posted.body, null, 2) : '');
    response.textContent = JSON.stringify(body, null, 2);
    status.textContent = demoStatusLabels.get(code);
    status.dataset.status = String(code);
    total.textContent = count + ' 条记录 · 共 ' + minutes + ' 分钟';
    repeat.disabled = conflict.disabled = !model.canReplay;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    display(model.add(String(data.get('task')), Number(data.get('minutes'))));
  }, { signal });

  root.addEventListener('click', event => {
    const action = event.target.closest('[data-service-action]')?.dataset.serviceAction;
    if (action === 'repeat' && model.canReplay) display(model.repeat());
    if (action === 'conflict' && model.canReplay) display(model.changeWithSameKey());
    if (action === 'list') display(model.list());

    const jump = event.target.closest('[data-studio-service-jump]');
    if (!jump) return;
    const next = root.querySelector('[data-studio-service-section="' + jump.dataset.studioServiceJump + '"] h2');
    if (!next) return;
    for (const button of root.querySelectorAll('[data-studio-service-jump]')) {
      if (button === jump) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    }
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'start' });
  }, { signal });
}
