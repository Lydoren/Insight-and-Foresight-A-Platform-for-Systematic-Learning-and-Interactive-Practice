import { esc,icon,link } from './ui.js';
import { studyServiceQueryComparison } from '../tools/study-service-acceptance.js';

const presetQueries = [
  ['read','试搜 Read','Read'],['chinese','搜中文','二分'],['special','搜 C++ &','C++ &'],
  ['missing','无匹配','不存在的任务'],['clear','清空',''],
];

function recordsMarkup(records) {
  return records.length ? records.map(({task,minutes})=>'<tr><td>'+esc(task)+'</td><td>'+minutes+'</td></tr>').join('')
    : '<tr><td colspan="2">没有匹配的记录</td></tr>';
}

function responseCard(side,title,result) {
  return '<article class="service-filter-response" data-service-filter-result="'+side+'"><header><h3>'+title+'</h3>'
    +'<p><strong data-service-filter-count>'+result.records.length+'</strong> 条 · <strong data-service-filter-minutes>'
    +result.totalMinutes+'</strong> 分钟</p></header>'
    +'<table><thead><tr><th scope="col">任务名</th><th scope="col">分钟</th></tr></thead><tbody>'
    +recordsMarkup(result.records)+'</tbody></table></article>';
}

function copyButton(target,label) {
  return '<button class="service-filter-copy" type="button" data-service-filter-copy="'+target+'" aria-label="'+label+'">'
    +icon('copy')+'复制</button>';
}

function localChecks() {
  return '<section class="service-filter-checks" aria-labelledby="service-filter-checks-title">'
    +'<h3 id="service-filter-checks-title">在本机验收</h3><ol>'
    +'<li><h4>先确认基础功能</h4><p>解压项目，进入 <code>studio-study-service</code>，使用 Node.js 20 或更新版本。</p>'
    +'<div class="service-filter-command"><code>npm test</code>'+copyButton('npm test','复制基础测试命令')+'</div></li>'
    +'<li><h4>看清失败，再修改筛选</h4><p>先跑扩展验收，观察哪些 GET 请求仍返回全量。解析 <code>q</code>，按任务名包含匹配，'
    +'去掉查询首尾空白并忽略大小写。保留倒序，只合计命中的分钟。读取过程保持原始记录。</p>'
    +'<div class="service-filter-command"><code>npm run check:extension</code>'
    +copyButton('npm run check:extension','复制扩展验收命令')+'</div></li>'
    +'<li><h4>复跑并交付</h4><p>重新运行两套测试，用 <code>npm start</code> 打开本地网页。'
    +'在表单验证无匹配、清空筛选和新增记录后刷新，交付源码、启动方式与实际验收结果。</p>'
    +'<div class="service-filter-command"><code>npm start</code>'+copyButton('npm start','复制启动命令')+'</div></li>'
    +'</ol></section>';
}

export function studyServiceChallenge() {
  const view=studyServiceQueryComparison();
  return '<section class="studio-service-filter studio-service-card" data-studio-service-section="challenge" aria-labelledby="service-filter-title">'
    +'<div class="service-filter-head"><h2 id="service-filter-title" tabindex="-1">'+icon('list')+'先看验收，再改服务</h2>'
    +'<div class="service-filter-presets" role="group" aria-label="查询预设">'
    +presetQueries.map(([id,label])=>'<button type="button" class="studio-secondary" data-service-filter-case="'+id
      +'" aria-pressed="'+(id==='read')+'">'+esc(label)+'</button>').join('')+'</div></div>'
    +'<p class="service-filter-intro">用四条固定示例对照两种响应。下载项目后，扩展验收会向本机服务发送真实请求。</p>'
    +'<form class="service-filter-form" data-service-filter-form><label for="service-filter-query">任务名关键字</label>'
    +'<input id="service-filter-query" type="text" value="Read" maxlength="120" autocomplete="off" data-service-filter-query>'
    +'<button class="studio-primary" type="submit">对照响应</button></form>'
    +'<div class="service-filter-command"><code data-service-filter-request>GET '+esc(view.path)+'</code>'
    +copyButton('request','复制请求示例')+'</div>'
    +'<div class="service-filter-pair">'
    +responseCard('before','当前服务',view.before)+responseCard('expected','目标响应',view.expected)+'</div>'
    +'<p class="sr-only" data-service-filter-announcement role="status" aria-live="polite"></p>'
    +'<p class="service-filter-copy-status" data-service-filter-copy-status role="status"></p>'
    +localChecks()+'<div class="service-filter-route">'
    +link('#/computer-studio/project/service','返回接口演示 '+icon('arrow'),'studio-secondary')
    +link('#/computer/path/first-project/engineering','返回第一次独立交付 '+icon('arrow'),'studio-secondary')
    +link('#/learn/cs-api-delivery/cs-api-delivery-verification','学习接口验收 '+icon('arrow'),'studio-secondary')
    +'</div></section>';
}

export function mountStudyServiceChallenge(root,signal) {
  const challenge=root.querySelector('.studio-service-filter');
  const query=challenge.querySelector('[data-service-filter-query]');
  const form=challenge.querySelector('[data-service-filter-form]');
  const request=challenge.querySelector('[data-service-filter-request]');
  const target=challenge.querySelector('[data-service-filter-result="expected"]');
  const announcement=challenge.querySelector('[data-service-filter-announcement]');
  const copyStatus=challenge.querySelector('[data-service-filter-copy-status]');
  const buttons=[...challenge.querySelectorAll('[data-service-filter-case]')];

  function update() {
    const {path,expected}=studyServiceQueryComparison(query.value);
    request.textContent='GET '+path;
    target.querySelector('[data-service-filter-count]').textContent=String(expected.records.length);
    target.querySelector('[data-service-filter-minutes]').textContent=String(expected.totalMinutes);
    target.querySelector('tbody').innerHTML=recordsMarkup(expected.records);
    announcement.textContent='目标响应 '+expected.records.length+' 条，合计 '+expected.totalMinutes+' 分钟。';
    copyStatus.textContent='';
    buttons.forEach((button,index)=>button.setAttribute('aria-pressed',String(presetQueries[index][2]===query.value)));
  }

  form.addEventListener('submit',event=>{ event.preventDefault(); update(); },{signal});
  challenge.addEventListener('click',async event=>{
    const trigger=event.target.closest('button');
    if (!trigger) return;
    const selected=presetQueries.find(item=>item[0]===trigger.dataset.serviceFilterCase);
    if (selected) {
      query.value=selected[2];
      update();
    } else if (trigger.dataset.serviceFilterCopy) {
      const action=trigger.dataset.serviceFilterCopy;
      const text=action==='request'?request.textContent:action;
      try {
        await navigator.clipboard.writeText(text);
        copyStatus.textContent='已复制。';
      } catch {
        copyStatus.textContent='可选中命令文本直接复制。';
      }
    }
  },{signal});
}
