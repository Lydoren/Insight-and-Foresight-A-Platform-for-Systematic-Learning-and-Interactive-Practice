import {mountTopologyWorkspace,topologyWorkspace} from './assets/topology-acceptance/player.mjs';

const root=document.querySelector('[data-topology-offline]');
try{
  const result=await fetch('topology.json');
  if(!result.ok)throw new Error('无法读取 topology.json。');
  const data=await result.json();
  root.innerHTML=topologyWorkspace({deliverable:false});
  mountTopologyWorkspace(root,{data});
}catch(error){root.textContent=error.message;}
