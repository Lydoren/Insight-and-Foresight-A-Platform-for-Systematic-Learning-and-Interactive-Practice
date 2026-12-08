import { readFile } from 'node:fs/promises';
import { runPlanCase } from './model.mjs';

try {
  const path = process.argv[2] || 'case.json';
  const data = JSON.parse(await readFile(path, 'utf8'));
  const run = runPlanCase(data);
  console.log(JSON.stringify(run, null, 2));
  if (!run.independent.baseline.passed || run.independent.changed?.passed === false || run.assertion?.passed === false) {
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
