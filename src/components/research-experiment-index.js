import { computerResearchDirections } from '../content/computer-research-directions.js';
import { illustratedIcon } from './illustrated-icon.js';
import { esc, icon, link } from './ui.js';

const template = `# 科研复现报告

## 问题与比较对象
- 研究问题和可检验的预测：
- 参照与候选使用的共同输入：

## 实验条件与复跑步骤
- 输入、版本、参数、随机种子和运行环境：
- 运行命令、操作顺序与重复次数：

## 原始结果与核对
- 原始数据或逐步日志的位置：
- 本方向要求记录的指标、计算方法与结果：
- 边界用例、失败记录或不同条件下的结果：

## 结论与适用范围
- 证据支持的观察及其适用条件：
- 同伴可复核的下一步：
`;

const templateHref = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(template);

function directionCard({ id, icon: emblem, outcome, path, actions }) {
  return '<article class="rei-card" data-research-direction="' + esc(id) + '">'
    + '<header>' + illustratedIcon(emblem) + '<h3>' + esc(path.title) + '</h3></header>'
    + '<p>' + esc(outcome) + '</p><nav aria-label="' + esc(path.title + '实作入口') + '">'
    + actions.map(action => '<a data-research-action="' + esc(action.id) + '" href="' + esc(action.href) + '"'
      + ' aria-label="' + esc(action.caption + ' ' + action.label) + '" title="' + esc(action.label) + '">'
      + esc(action.caption) + '</a>').join('') + '</nav>'
    + link('#/computer/path/' + id, '查看完整路线 ' + icon('arrow'), 'rei-route') + '</article>';
}

export function researchExperimentIndex() {
  return '<details class="research-experiment-index" data-research-index><summary>'
    + illustratedIcon('research') + '<strong>按研究方向找实作</strong><span class="rei-summary-directions">'
    + computerResearchDirections.map(({ shortName }) => '<span>' + esc(shortName) + '</span>').join('') + '</span>'
    + icon('arrow', 'rei-arrow') + '</summary>'
    + '<div class="rei-panel"><div class="rei-grid">' + computerResearchDirections.map(directionCard).join('') + '</div>'
    + '<a class="rei-template" data-research-template href="' + esc(templateHref) + '" download="科研复现报告模板.md">'
    + icon('download') + '下载报告模板（Markdown）</a></div></details>';
}
