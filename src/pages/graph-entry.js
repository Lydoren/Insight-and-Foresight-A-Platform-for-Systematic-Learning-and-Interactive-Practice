import { current, isSubjectId } from '../core/context.js';
import { computerKnowledgeIds } from '../content/computer-roadmap.js';
import { capturePage, restorePage } from '../core/navigation.js';
import { prepareCourseArt } from '../components/course-art.js';
import {
  isGraphMode, mountKnowledgeController, recalledGraphPage, rememberGraphPage, syncKnowledgeView,
} from '../components/knowledge-controller.js';
import { computerGraphPage, mountComputerGraph } from './computer-graph.js';
import { graph } from './knowledge.js';
import { mountPrerequisiteNetwork, prerequisiteNetworkPage } from './prerequisite-network.js';
import { isPrerequisiteNetwork } from '../tools/prerequisite-network.js';
import { atlasShareId } from '../tools/graph-atlas.js';

let activePage;

function isSupported([route, mode, detail, ...remaining]) {
  if (route !== 'map' || remaining.length) return false;
  if (mode === undefined) return true;
  if (mode === 'node') return computerKnowledgeIds.has(detail);
  if (isGraphMode(mode)) return detail === undefined || isSubjectId(detail);
  return detail === undefined && isSubjectId(mode);
}

export async function prepareGraphEntry(segments) {
  if (isPrerequisiteNetwork(segments)) {
    return { section:'map', html:prerequisiteNetworkPage(segments[3]), mount:mountPrerequisiteNetwork };
  }
  if (!isSupported(segments) && !computerKnowledgeIds.has(atlasShareId(segments))) return null;
  if (segments[1] === 'route') await prepareCourseArt();
  const activeSegments = current();
  if (activeSegments.length !== segments.length
    || activeSegments.some((piece,index) => piece !== segments[index])) return null;
  const hash = location.hash || '#/map';
  activePage?.remember();
  activePage = undefined;
  const restored = recalledGraphPage(hash);
  if (!restored) syncKnowledgeView(segments);
  const index = segments[1] === undefined;
  const renderer = index ? computerGraphPage : graph;
  return {
    section: 'map',
    html: renderer(),
    mount(main, { onHashReplace, decorate } = {}) {
      let currentHash = hash;
      function render() {
        const snapshot = capturePage();
        main.innerHTML = renderer();
        decorate?.();
        restorePage(snapshot);
      }
      const dispose = index ? mountComputerGraph(main.querySelector('[data-cs-graph]')) : mountKnowledgeController(main, {
        render,
        autoLocate: !restored,
        prepareMode: mode => mode === 'route' ? prepareCourseArt() : null,
        replaceHash(href, state) {
          history.replaceState(state,'',href);
          currentHash = location.hash;
          onHashReplace?.(currentHash);
        },
      });
      if (restored) restorePage(restored);
      const page = { remember: () => rememberGraphPage(currentHash) };
      activePage = page;
      return () => {
        if (activePage === page) {
          page.remember();
          activePage = undefined;
        }
        dispose();
      };
    },
  };
}
