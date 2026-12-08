import { readFile } from 'node:fs/promises';
import { runPrediction } from './model.mjs';

try {
  const [records='records.txt',options='options.json']=process.argv.slice(2);
  const result=runPrediction(await readFile(records,'utf8'),JSON.parse(await readFile(options,'utf8')));
  console.log(JSON.stringify(result,null,2));
  if(result.assertion?.passed===false)process.exitCode=1;
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
