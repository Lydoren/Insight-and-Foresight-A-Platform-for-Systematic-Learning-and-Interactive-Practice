import { codingWorkspacePage, mountCodingWorkspace } from './coding-workspace.js';
import { isCodingCatalogueHash, learningOrigin } from '../core/learning-return.js';
import { recalledPage, rememberPage, restorePage } from '../core/navigation.js';
import { view } from '../core/view-state.js';
import { readCodingWorkspaceRoute } from '../tools/coding-workspace.js';
import { codingCatalogueHref, readCodingCatalogue } from '../tools/coding-catalogue-browse.js';
import { codingExercises } from '../content/coding-exercises.js';
import { prepareCodingTrace } from '../tools/coding-workspace-trace.js';

export function codingWorkspaceRoutePage(id, parameters, hash) {
  const source = learningOrigin(hash)?.hash;
  const catalogueHref = isCodingCatalogueHash(source)
    ? codingCatalogueHref({ ...readCodingCatalogue(source.split('/').slice(3)), from:id }) : undefined;
  const { showTrace, sampleId, language } = readCodingWorkspaceRoute(parameters);
  const fromTyping = parameters?.length === 1 && parameters[0] === 'typing';
  return codingWorkspacePage(id, showTrace, sampleId, { catalogueHref, language, fromTyping });
}

export async function prepareCodingWorkspaceEntry([, id, ...parameters]) {
  const hash = location.hash;
  if (parameters[0]==='trace' && codingExercises.some(exercise => exercise.id===id)) {
    await prepareCodingTrace(id);
  }
  const previous = recalledPage(hash, view);
  return {
    section:'practice',
    html:codingWorkspaceRoutePage(id, parameters, hash),
    afterNavigation() { restorePage(previous); },
    mount(main) {
      const root = main.querySelector('[data-coding-workspace]');
      const unmount = root && mountCodingWorkspace(root);
      return () => {
        rememberPage(hash, view);
        unmount?.();
      };
    },
  };
}
