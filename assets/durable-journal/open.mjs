import {journalWorkspace,mountJournalWorkspace} from './assets/durable-journal/player.mjs';

const root=document.querySelector('[data-journal-offline]');
try{
  const response=await fetch('scenario.json');
  if(!response.ok)throw new Error('无法读取 scenario.json。');
  const scenario=await response.json();
  root.innerHTML=journalWorkspace({deliverable:false});
  mountJournalWorkspace(root,{scenario});
}catch(error){root.textContent=error.message;}
