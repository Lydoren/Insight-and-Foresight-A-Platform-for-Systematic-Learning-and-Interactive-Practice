import { refreshCurriculumProgress } from '../core/curriculum-context.js';
import { current } from '../core/route-segments.js';
import { view } from '../core/view-state.js';
import { recalledPage, rememberPage, restorePage } from '../core/navigation.js';
import { computerModuleById } from '../content/computer-roadmap.js';
import { normalizeGoalPath } from '../tools/goal-route-progress.js';
import { computerRoadmapPage, mountComputerRoadmap } from './computer-roadmap.js';
import { computerGoalPage, mountComputerGoal } from './computer-goal.js';

let activePage;

export function prepareCurriculumEntry(segments) {
  const [route, section, goal, ...tail] = segments;
  if (route !== 'computer' || tail.length) return null;
  const goalPage = section === 'path';
  if (goalPage ? goal !== undefined && !normalizeGoalPath(goal)
    : goal !== undefined || (section !== undefined && !computerModuleById.has(section))) return null;

  const actual = current();
  if (actual.length !== segments.length || actual.some((piece,index) => piece !== segments[index])) return null;
  activePage?.remember();
  activePage = undefined;
  const hash = location.hash;
  const restored = recalledPage(hash, view);
  refreshCurriculumProgress();
  return {
    section: 'computer',
    html: goalPage ? computerGoalPage(goal) : computerRoadmapPage(section),
    mount(main) {
      const target = main.querySelector(goalPage ? '[data-goal-path]' : '[data-cs-module]');
      const dispose = goalPage ? mountComputerGoal(target) : mountComputerRoadmap(target);
      if (restored) restorePage(restored);
      const page = { remember: () => rememberPage(hash, view) };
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
