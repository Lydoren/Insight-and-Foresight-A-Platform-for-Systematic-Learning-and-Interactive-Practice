import { esc, icon, link } from '../components/ui.js';
import { independentProjects, runnableProjects } from '../components/studio-project-index.js';
import { downloadText } from '../core/download.js';

const stages = [
  ['play', '跑通示例', '按说明打开示例，跑通一个使用场景。'],
  ['settings', '修改一处', '改一项真实功能，写明用户如何操作。'],
  ['check', '验证边界', '用空输入、重复操作等场景核对结果。'],
  ['download', '导出交付', '提交源码、运行方法与实际验收记录。'],
];

const jump = (id, label) =>
  '<button type="button" data-gallery-jump="' + id + '" aria-controls="' + id + '">' + label + '</button>';

function projectCard({ id, title, href, deliverable, cardArt = 'assets/studio-project-card-' + id + '.webp' }, index) {
  return '<li class="pd-card"><a href="' + esc(href) + '" data-studio-project-link="' + esc(id) + '">'
    + '<img src="' + esc(cardArt) + '" alt="" width="404" height="131" decoding="async"'
    + (index >= 3 ? ' loading="lazy"' : '') + '>'
    + '<div><h3>' + esc(title) + '</h3><p>' + esc(deliverable) + '</p><span class="pd-card-action">'
    + '<span>进入项目</span>' + icon('arrow') + '</span></div></a></li>';
}

export function projectGallery() {
  return '<div class="page computer-studio project-frame pd-gallery" data-computer-studio="project">'
    + '<header class="project-frame-hero"><picture><source media="(max-width:680px)" srcset="assets/studio-independent-hero-mobile.webp">'
    + '<img src="assets/studio-independent-hero.webp" width="897" height="283" alt="" fetchpriority="high"></picture>'
    + '<div><h1>项目开发</h1><p>从运行示例到独立交付。</p><div class="pd-hero-actions">'
    + '<a data-studio-open-first-project href="#/computer-studio/project/quiz" class="project-action">' + icon('play') + '做第一个项目</a>'
    + jump('studio-pick-project', '挑选项目') + '</div></div></header>'
    + '<nav class="project-frame-nav" aria-label="项目总览导航">' + jump('studio-pick-project', '选一个项目')
    + jump('studio-delivery-route', '交付路线') + jump('studio-delivery-template', '验收模板') + '</nav>'
    + '<section class="pd-catalogue" aria-labelledby="studio-pick-project" data-studio-project-index="gallery">'
    + '<h2 id="studio-pick-project" tabindex="-1">选一个项目</h2><ul class="pd-cards">'
    + runnableProjects.map(projectCard).join('') + '</ul><div class="pd-independent">'
    + '<h3 id="studio-independent-projects">自主选题</h3><ul>'
    + independentProjects.map(({ id, title, href }) =>
      '<li><a href="' + esc(href) + '" data-studio-project-link="' + esc(id) + '">'
      + esc(title) + icon('arrow') + '</a></li>').join('') + '</ul></div></section>'
    + '<section class="pd-delivery" aria-labelledby="studio-delivery-route"><h2 id="studio-delivery-route" tabindex="-1">交付路线</h2><ol>'
    + stages.map(([symbol, title, detail]) => '<li>' + icon(symbol) + '<div><h3>' + title + '</h3><p>' + detail + '</p></div></li>').join('')
    + '</ol></section><section class="pd-template" aria-labelledby="studio-delivery-template"><h2 tabindex="-1" id="studio-delivery-template">验收模板</h2>'
    + '<p>为每次验收写下输入、预期和实际结果，并让同学照运行说明复验。</p><div>'
    + '<button type="button" class="project-action" data-gallery-template>' + icon('download') + '下载验收模板</button>'
    + link('#/open-assignments', icon('book') + '查看开放作业', 'pd-assignment-link') + '</div><p data-gallery-feedback role="status"></p></section></div>';
}

export function mountProjectGallery(root, signal) {
  const template = '# 项目验收\n\n## 交付内容\n\n- 项目及版本\n- 运行环境和步骤\n- 本次新增功能\n\n'
    + '## 复验记录\n\n| 场景 | 输入与操作 | 预期 | 实际 | 是否通过 |\n| --- | --- | --- | --- | --- |\n'
    + '| 正常流程 |  |  |  |  |\n| 边界条件 |  |  |  |  |\n| 刷新或重启 |  |  |  |  |\n\n## 证据与待修问题\n';
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const id = button.dataset.galleryJump;
    if (id) {
      const target = root.querySelector('#' + id);
      target.scrollIntoView({ block:'start' });
      target.focus({ preventScroll:true });
    }
    if (button.hasAttribute('data-gallery-template')) {
      const saved = downloadText('项目验收模板.md', template, 'text/markdown');
      root.querySelector('[data-gallery-feedback]').textContent = saved ? '已生成验收模板。' : '下载未能完成。';
    }
  }, { signal });
}
