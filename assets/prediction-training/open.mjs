import {mountPredictionWorkspace,predictionWorkspace} from './assets/prediction-training/player.mjs';

const root=document.querySelector('[data-prediction-offline]');
try{
  const [data,settings]=await Promise.all([fetch('records.txt'),fetch('options.json')]);
  if(!data.ok||!settings.ok)throw new Error('无法读取 records.txt 或 options.json。');
  root.innerHTML=predictionWorkspace({deliverable:false});
  mountPredictionWorkspace(root,{source:await data.text(),options:await settings.json()});
}catch(error){root.textContent=error.message;}
