import { readFile } from 'node:fs/promises';
import { runDashboard } from './model.mjs';

try {
  const [input = 'records.txt', settings = 'filters.json'] = process.argv.slice(2);
  const source = await readFile(input, 'utf8');
  const options = JSON.parse(await readFile(settings, 'utf8'));
  const dashboard = runDashboard(source, options);
  console.log(JSON.stringify(dashboard, null, 2));
  if (!dashboard.independent || dashboard.assertion?.passed === false) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
