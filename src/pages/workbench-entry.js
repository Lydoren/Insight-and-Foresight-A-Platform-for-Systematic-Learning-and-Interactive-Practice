import { algorithmWorkbenchPage, mountAlgorithmWorkbench } from './algorithm-workbench.js';
import { spatialComputingPage, mountSpatialComputing } from './spatial-computing.js';
import { usabilityLabPage, mountUsabilityLab } from './usability-lab.js';

export function prepareWorkbench(segments) {
  const [route, section, token] = segments;
  if (route === 'usability-lab') {
    return { section: 'research', html: usabilityLabPage(segments.slice(1)), mount: mountUsabilityLab };
  }
  if (route === 'spatial-computing') {
    return {
      html: spatialComputingPage(section === 'replay' ? (token || '') : undefined),
      mount: mountSpatialComputing,
    };
  }
  return {
    html: algorithmWorkbenchPage(section, token),
    mount: main => {
      const workbench = main.querySelector('[data-trace-mode]');
      return workbench ? mountAlgorithmWorkbench(workbench) : () => {};
    },
  };
}
