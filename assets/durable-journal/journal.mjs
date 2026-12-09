import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {appendJournal,readJournal,runJournalFileScenario} from './store.mjs';

async function contents(path){return JSON.parse(await readFile(path,'utf8'));}

try{
  const [verb,path,payload]=process.argv.slice(2);
  let report;
  if(!verb||verb==='demo'){
    const scenario=await contents(path??'scenario.json');
    const temp=await mkdtemp(join(tmpdir(),'shiji-journal-'));
    try{report=await runJournalFileScenario(join(temp,'journal.bin'),scenario);}
    finally{await rm(temp,{recursive:true,force:true});}
    if(report.passed===false)process.exitCode=1;
  }else if(verb==='append'&&path&&payload){
    const ack=await appendJournal(path,await contents(payload));
    report={ack,recovered:await readJournal(path)};
  }else if(verb==='inspect'&&path){
    report=await readJournal(path);
    if(report.status==='corrupt')process.exitCode=1;
  }else{
    throw new Error('用法：demo [scenario.json]、append 日志文件 事务JSON、inspect 日志文件。');
  }
  console.log(JSON.stringify(report,null,2));
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
