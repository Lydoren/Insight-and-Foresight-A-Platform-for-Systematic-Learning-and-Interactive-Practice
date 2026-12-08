import { computerResearchDirections } from '../content/computer-research-directions.js';
import { computerVisualLabLabels } from '../content/computer-visual-content.js';
import { researchExperimentHref } from '../tools/computer-visual-route.js';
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
const directionArt = {
  'research-algorithms': 'algorithms', 'research-systems': 'systems', 'research-graphics': 'graphics',
  'research-software-reliability': 'reliability', 'research-ai-data': 'ai-data', 'research-hci': 'hci',
};

function directionCard({ id, shortName, outcome, path, actions }, filters) {
  const experiment = actions.find(action => action.id === 'experiment');
  const experimentTitle = computerVisualLabLabels[experiment.href.split('/')[2]] || experiment.label;
  const primaryHref = researchExperimentHref(experiment.href, filters);
  return '<article class="rei-card" data-research-direction="' + esc(id) + '">'
    + '<a class="rei-experiment" data-research-action="experiment" href="' + esc(primaryHref) + '"'
    + ' data-research-experiment="' + esc(experiment.href) + '">'
    + '<img src="assets/research-card-' + directionArt[id] + '.webp" width="256" height="256" alt="" decoding="async">'
    + '<h3>' + esc(shortName) + '</h3><span class="rei-experiment-title"><strong>' + esc(experimentTitle) + '</strong>'
    + icon('arrow') + '</span></a>'
    + '<nav id="rei-resources-' + esc(id) + '" aria-label="' + esc(path.title + '学习资源') + '">'
    + actions.filter(action => action.id !== 'experiment').map(action => '<a data-research-action="' + esc(action.id)
      + '" href="' + esc(action.href) + '" aria-label="' + esc(action.caption + ' ' + action.label) + '">'
      + esc(action.caption) + '</a>').join('') + '</nav>'
    + '<div class="rei-more"><p>' + esc(outcome) + '</p>'
    + link('#/computer/path/' + id, '查看完整路线 ' + icon('arrow'), 'rei-route') + '</div></article>';
}

export function researchExperimentIndex(filters) {
  return '<section class="research-experiment-index" data-research-index aria-label="科研方向">'
    + '<div class="rei-grid" id="rei-directions">'
    + computerResearchDirections.map(direction => directionCard(direction, filters)).join('') + '</div>'
    + '<button class="rei-resources-toggle" type="button" data-research-resources aria-expanded="false" aria-controls="rei-directions">'
    + '先修课程、报告与完整路线' + icon('arrow') + '</button>'
    + '<a class="rei-template" data-research-template href="' + esc(templateHref) + '" download="科研复现报告模板.md">'
    + icon('download') + '下载报告模板</a></section>';
}
