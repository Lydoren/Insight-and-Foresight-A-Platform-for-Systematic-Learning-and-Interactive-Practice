import { codingCatalogueEntries } from '../src/content/coding-catalogue-data.js';
import { codingExercises } from '../src/content/coding-exercises.js';

export function codingCatalogueRuntimeSources() {
  const resume = codingExercises.map(({id,title,starters}) => ({id,title,starters}));
  return {
    'src/content/coding-catalogue-data.js': 'export const codingCatalogueEntries = '+JSON.stringify(codingCatalogueEntries)+';',
    'src/content/coding-exercises.js': 'export const codingExercises = '+JSON.stringify(resume)+';',
  };
}
