import { readStudioState, saveStudioState } from '../core/studio-state.js';
import { hasTypingDrill, typingStudioPage, mountTypingStudio } from './typing-studio.js';

export function prepareTypingEntry([route, mode, requested, ...rest]) {
  if (route !== 'computer-studio' || (mode && mode !== 'typing') || (requested && !hasTypingDrill(requested)) || rest.length) return null;
  const record = readStudioState();
  return {
    section: 'computer',
    title: '键盘练习',
    html: typingStudioPage(record, requested),
    mount(main) {
      const controller = new AbortController();
      mountTypingStudio(main.querySelector('[data-computer-studio="typing"]'), record, {
        signal: controller.signal, saveState: saveStudioState,
      });
      return () => controller.abort();
    },
  };
}
