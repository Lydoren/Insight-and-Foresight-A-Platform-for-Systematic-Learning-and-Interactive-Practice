import { readFile, writeFile } from 'node:fs/promises';
import { createStageFrame, renderStageFrame, stageHeight, stageResult, stageWidth } from './model.mjs';

try {
  const [input = 'scene.json', output = 'stage.ppm'] = process.argv.slice(2);
  const packet = JSON.parse(await readFile(input,'utf8'));
  const result = stageResult(packet);
  const rgba = renderStageFrame(createStageFrame(result.scene));
  const rgb = Buffer.alloc(stageWidth*stageHeight*3);
  for (let pixel=0;pixel<stageWidth*stageHeight;pixel+=1) {
    rgb.set(rgba.subarray(pixel*4,pixel*4+3),pixel*3);
  }
  const header=Buffer.from('P6\n'+stageWidth+' '+stageHeight+'\n255\n');
  await writeFile(output,Buffer.concat([header,rgb]));
  console.log(JSON.stringify(result,null,2));
  if (result.passed === false) process.exitCode=1;
} catch (error) {
  console.error(error.message);
  process.exitCode=1;
}
