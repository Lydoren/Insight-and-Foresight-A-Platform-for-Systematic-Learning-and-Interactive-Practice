import {readFile,writeFile} from 'node:fs/promises';
import {topologyReport} from './model.mjs';

try{
  const [file='topology.json',destination]=process.argv.slice(2);
  const report=topologyReport(JSON.parse(await readFile(file,'utf8')));
  const data=JSON.stringify(report,null,2)+'\n';
  if(destination)await writeFile(destination,data);
  console.log(data);
  if(report.passed!==report.total)process.exitCode=1;
}catch(error){console.error(error.message);process.exitCode=1;}
