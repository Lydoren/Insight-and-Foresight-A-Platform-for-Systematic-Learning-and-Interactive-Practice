import { usabilityLabPage, mountUsabilityLab } from './usability-lab.js';

export function prepareWorkbench(segments) {
  return { section: 'research', html: usabilityLabPage(segments.slice(1)), mount: mountUsabilityLab };
}
