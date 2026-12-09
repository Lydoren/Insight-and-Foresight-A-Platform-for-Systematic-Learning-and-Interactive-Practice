import {readFile,writeFile} from 'node:fs/promises';
import {runNativeBatch} from './sqlite.mjs';
try{
  const [filename='scenario.json',output]=process.argv.slice(2);
  const report=await runNativeBatch(JSON.parse(await readFile(filename,'utf8')));
  const json=JSON.stringify(report,null,2)+'\n';
  if(output)await writeFile(output,json);
  console.log(json);
  if(!report.match||!Object.values(report.invariants).every(Boolean)||report.assertion?.passed===false)process.exitCode=1;
}catch(error){console.error(error.message);process.exitCode=1;}
