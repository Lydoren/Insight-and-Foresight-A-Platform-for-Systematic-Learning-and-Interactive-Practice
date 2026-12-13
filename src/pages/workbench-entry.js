import { algorithmWorkbenchPage, mountAlgorithmWorkbench } from './algorithm-workbench.js';

export function prepareWorkbench([, section, token]) {
  return {
    html: algorithmWorkbenchPage(section, token),
    mount: main => {
      const workbench = main.querySelector('[data-trace-mode]');
      return workbench ? mountAlgorithmWorkbench(workbench) : () => {};
    },
  };
}
