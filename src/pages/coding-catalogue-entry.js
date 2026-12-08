import { learningOrigin } from '../core/learning-return.js';
import { recalledPage, rememberPage, restorePage } from '../core/navigation.js';
import { view } from '../core/view-state.js';
import { codingCatalogueHref, readCodingCatalogue } from '../tools/coding-catalogue-browse.js';
import { codingCataloguePage, focusCodingCatalogueCard, mountCodingCatalogue } from './coding-catalogue.js';

let activeCatalogue;

export function prepareCodingCatalogueEntry(segments) {
  const requestedHash = location.hash;
  const browse = readCodingCatalogue(segments.slice(2));
  const practiceSource = learningOrigin(requestedHash)?.hash;
  activeCatalogue?.remember();
  activeCatalogue = undefined;
  const previous = recalledPage(requestedHash,view);
  let root;

  return {
    section:'practice',
    html:codingCataloguePage(browse,{practiceSource}),
    afterNavigation() {
      restorePage(previous);
      if (browse.from) focusCodingCatalogueCard(root,browse.from);
    },
    mount(main,{onHashReplace}) {
      root = main.querySelector('[data-coding-catalogue]');
      let currentHash = requestedHash;
      const page = { remember: () => rememberPage(currentHash,view) };
      activeCatalogue = page;
      const unmount = mountCodingCatalogue(root,browse,updated => {
        if (location.hash !== currentHash) return;
        const hash = codingCatalogueHref(updated);
        if (currentHash !== hash) {
          history.replaceState(history.state,'',hash);
          currentHash = hash;
          onHashReplace(hash);
        }
      });
      return () => {
        if (page===activeCatalogue) {
          page.remember();
          activeCatalogue = undefined;
        }
        unmount();
      };
    },
  };
}
