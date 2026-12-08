import { mountStageWorkspace, stageWorkspace } from './assets/render-stage/player.mjs';

const root=document.querySelector('[data-offline-stage]');
try {
  const response=await fetch('scene.json');
  if(!response.ok) throw new Error('无法读取 scene.json。');
  const packet=await response.json();
  root.innerHTML=stageWorkspace({deliverable:false});
  mountStageWorkspace(root,{packet});
} catch (error) {
  root.textContent=error.message;
}
