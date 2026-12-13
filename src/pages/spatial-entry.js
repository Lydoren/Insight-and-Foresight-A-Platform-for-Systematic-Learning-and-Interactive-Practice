import { spatialComputingPage, mountSpatialComputing } from './spatial-computing.js';

export function prepareWorkbench([, section, token]) {
  return {
    html: spatialComputingPage(section === 'replay' ? (token || '') : undefined),
    mount: mountSpatialComputing,
  };
}
