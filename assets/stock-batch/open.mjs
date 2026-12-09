import {batchWorkspace,mountBatchWorkspace} from './assets/stock-batch/player.mjs';

const target=document.querySelector('[data-batch-offline]');
try{
  const response=await fetch('scenario.json');
  if(!response.ok)throw new Error('无法读取 scenario.json。');
  const scenario=await response.json();
  target.innerHTML=batchWorkspace({deliverable:false});
  mountBatchWorkspace(target,{scenario});
}catch(error){target.textContent=error.message;}
