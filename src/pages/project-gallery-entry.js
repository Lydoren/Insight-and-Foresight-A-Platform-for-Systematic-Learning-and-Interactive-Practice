import { projectGallery, mountProjectGallery } from './project-gallery.js';

export function prepareProjectGalleryEntry(segments) {
  if (segments.length !== 2 || segments[0] !== 'computer-studio' || segments[1] !== 'project') return null;
  return {
    section: 'computer-studio/project',
    title: '项目开发',
    html: projectGallery(),
    mount(main) {
      const controller = new AbortController();
      mountProjectGallery(main.querySelector('[data-computer-studio="project"]'), controller.signal);
      return () => controller.abort();
    },
  };
}
